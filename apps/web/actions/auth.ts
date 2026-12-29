import "server-only";

import { hash } from "@node-rs/argon2";
import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies, headers } from "next/headers";

import { db } from "@/db";
import { accounts, apiKeys, orders, sessions } from "@/db/schema";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import type { Role } from "@/lib/status";

export type Principal = {
  kind: "session" | "api_key" | "system";
  role: Role;
  accountId: string | null;
  merchantId: string | null;
  branchId: string | null;
  label: string;
};

export const hashPassword = (password: string) => hash(password);
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");

export function ownOrders({ role, branchId, accountId, merchantId }: Principal) {
  if (role === "staff") return eq(orders.branchId, branchId!);
  if (role === "rider") return eq(orders.riderId, accountId!);
  if (role === "merchant") return eq(orders.merchantId, merchantId!);
}

export async function startSession(accountId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({ accountId, tokenHash: sha256(token), expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function startSessionForEmail(email: string) {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.email, email.toLowerCase()), eq(accounts.isActive, true)));
  if (account) await startSession(account.id);

  return account;
}

export const seesInternal = ({ role }: Principal) => role !== "merchant";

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
