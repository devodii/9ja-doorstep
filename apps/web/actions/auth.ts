import "server-only";

import { hash } from "@node-rs/argon2";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes } from "node:crypto";

import { and, eq, getTableColumns, gt, is, isNull, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { cookies, headers } from "next/headers";

import { db } from "@/db";
import * as schema from "@/db/schema";
import { apiKeys, sessions, accounts } from "@/db/schema";
import type { Role } from "@/lib/status";
import type { Operation, Policy } from "@/lib/typescript";

export type Principal = {
  kind: "session" | "api_key" | "system";
  role: Role;
  accountId: string | null;
  merchantId: string | null;
  branchId: string | null;
  label: string;
};

export const SESSION_COOKIE = "9jd_session";

export const hashPassword = (password: string) => hash(password);
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");

type Schema = typeof schema;
type Grants = Policy<Schema, Principal>;

const tableNames = new Map<PgTable, keyof Grants>(
  Object.entries(schema).flatMap(([name, table]) => (is(table, PgTable) ? [[table, name as keyof Grants]] : []))
);

const ALL = { select: true, insert: true, update: true, delete: true } as const;
const READ = { select: true } as const;

const branchRows = { own: ({ branchId }: Principal) => ({ branchId }) };
const merchantRows = { own: ({ merchantId }: Principal) => ({ merchantId }) };
const ownAccount = { own: ({ accountId }: Principal) => ({ id: accountId }) };

const POLICY: Record<Role, Grants> = {
  admin: Object.fromEntries([...tableNames.values()].map((name) => [name, ALL])) as Grants,
  staff: {
    orders: { select: true, insert: true, update: true, ...branchRows },
    orderEvents: { select: true, insert: true },
    accounts: { ...READ, ...branchRows },
    zones: { ...READ, ...branchRows },
    settlements: { ...READ, ...branchRows },
    merchants: READ,
    branches: READ,
    riderPositions: READ,
  },
  rider: {
    orders: {
      select: true,
      update: ["status", "statusReason", "statusNote", "collectedAmount", "paymentMethod", "scheduledAt"],
      own: ({ accountId }) => ({ riderId: accountId }),
    },
    orderEvents: { select: true, insert: true },
    accounts: { ...READ, ...ownAccount },
    zones: READ,
    riderPositions: { select: true, insert: true, update: true, own: ({ accountId }) => ({ riderId: accountId }) },
  },
  merchant: {
    orders: {
      select: true,
      insert: true,
      update: [
        "externalRef",
        "recipientName",
        "recipientPhone",
        "recipientPhone2",
        "recipientEmail",
        "address",
        "zoneId",
        "items",
        "image",
        "codAmount",
        "scheduledAt",
        "deadlineAt",
        "isUrgent",
        "status",
      ],
      ...merchantRows,
    },
    orderEvents: { select: true, insert: true },
    accounts: { ...READ, ...ownAccount },
    merchants: { ...READ, own: ({ merchantId }) => ({ id: merchantId }) },
    settlements: { ...READ, ...merchantRows },
    apiKeys: { ...ALL, ...merchantRows },
    webhookEndpoints: { ...ALL, ...merchantRows },
    branches: READ,
    zones: READ,
  },
};

const grantFor = (p: Principal, table: PgTable) => POLICY[p.role][tableNames.get(table)!];

export function scope(p: Principal, table: PgTable) {
  const columns = getTableColumns(table);
  const own = grantFor(p, table)?.own?.(p) ?? {};

  return and(...Object.entries(own).map(([column, value]) => (value ? eq(columns[column], value) : sql`false`)));
}

export function can(
  p: Principal,
  operation: Operation,
  table: PgTable,
  { row, columns }: { row?: Record<string, unknown>; columns?: string[] } = {}
) {
  const grant = grantFor(p, table);
  const allowed = grant?.[operation] as true | string[] | undefined;
  if (!allowed) return false;
  if (Array.isArray(allowed) && columns && !columns.every((column) => allowed.includes(column))) return false;

  return !row || Object.entries(grant?.own?.(p) ?? {}).every(([key, value]) => !(key in row) || row[key] === value);
}

export const seesInternal = (p: Principal) => p.role !== "merchant";

const override = new AsyncLocalStorage<Principal>();

export const runAs = <T>(principal: Principal, fn: () => Promise<T>) => override.run(principal, fn);

async function resolveApiKey(key: string): Promise<Principal | null> {
  const [, , prefix, ...secret] = key.split("_");
  if (!prefix || !secret.length) return null;

  const [found] = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.keyPrefix, prefix), isNull(apiKeys.revokedAt)));
  if (!found || found.keyHash !== sha256(secret.join("_"))) return null;

  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, found.id));

  return {
    kind: "api_key",
    role: found.role,
    accountId: null,
    merchantId: found.merchantId,
    branchId: found.branchId,
    label: `api: ${found.name}`,
  };
}

async function resolveSession(token: string): Promise<Principal | null> {
  const [found] = await db
    .select({ account: accounts })
    .from(sessions)
    .innerJoin(accounts, eq(sessions.accountId, accounts.id))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date()), eq(accounts.isActive, true)));
  if (!found) return null;

  const { id, role, name, merchantId, branchId } = found.account;

  return { kind: "session", role, accountId: id, merchantId, branchId, label: `${name} (${role})` };
}

export async function resolvePrincipal(): Promise<Principal | null> {
  const forced = override.getStore();
  if (forced) return forced;

  const bearer = (await headers()).get("authorization")?.match(/^Bearer (9jd_\S+)$/)?.[1];
  if (bearer) return resolveApiKey(bearer);

  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  return token ? resolveSession(token) : null;
}
