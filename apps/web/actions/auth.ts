import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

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
  keyId?: string;
};

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = (bytes = 24) => randomBytes(bytes).toString("base64url");

function passwordKey() {
  if (!process.env.PASSWORD_KEY) throw new Error("PASSWORD_KEY is not set");

  return createHash("sha256").update(process.env.PASSWORD_KEY).digest();
}

export function sealPassword(password: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", passwordKey(), iv);
  const body = Buffer.concat([cipher.update(password, "utf8"), cipher.final()]);

  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function openPassword(sealed: string) {
  const bytes = Buffer.from(sealed, "base64");
  const decipher = createDecipheriv("aes-256-gcm", passwordKey(), bytes.subarray(0, 12));
  decipher.setAuthTag(bytes.subarray(12, 28));

  return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8");
}

export const passwordMatches = (password: string, sealed: string) =>
  timingSafeEqual(Buffer.from(sha256(password)), Buffer.from(sha256(openPassword(sealed))));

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

export async function activeAccount(email: string) {
  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.email, email.toLowerCase()), eq(accounts.isActive, true)));

  return account;
}

export const seesInternal = ({ role }: Principal) => role !== "merchant";

const override = new AsyncLocalStorage<Principal | null>();

export const runAs = <T>(principal: Principal | null, fn: () => Promise<T>) => override.run(principal, fn);
export const runningAs = () => override.getStore() !== undefined;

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
    keyId: found.id,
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
  if (forced !== undefined) return forced;

  const bearer = (await headers()).get("authorization")?.match(/^Bearer (9jd_\S+)$/)?.[1];
  if (bearer) return resolveApiKey(bearer);

  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  return token ? resolveSession(token) : null;
}
