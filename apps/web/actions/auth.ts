import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { createHash, randomBytes } from "node:crypto";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";

import { db } from "@/db";
import { accounts, apiKeys, credentials, orders, sessions, verifications } from "@/db/schema";
import type { Role } from "@/lib/status";

const { GOOGLE_CLIENT_ID: clientId = "", GOOGLE_CLIENT_SECRET: clientSecret = "" } = process.env;

export const auth = betterAuth({
  baseURL: process.env.APP_URL,
  database: drizzleAdapter(db, { provider: "pg", schema: { accounts, sessions, credentials, verifications } }),
  user: {
    modelName: "accounts",
    additionalFields: { role: { type: "string", input: false }, phone: { type: "string", input: false } },
  },
  session: { modelName: "sessions", expiresIn: 60 * 60 * 24 * 30 },
  account: { modelName: "credentials" },
  verification: { modelName: "verifications" },
  advanced: { database: { generateId: "uuid" } },
  emailAndPassword: { enabled: true, disableSignUp: true },
  socialProviders: clientId ? { google: { clientId, clientSecret, disableSignUp: true } } : {},
  databaseHooks: {
    session: {
      create: {
        before: async ({ userId }, context) => {
          const [account] = await db.select().from(accounts).where(eq(accounts.id, userId));
          const google = context?.path?.startsWith("/callback");

          return !!account?.isActive && !(google && account.role === "merchant");
        },
      },
    },
  },
  plugins: [nextCookies()],
});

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

export const seesInternal = ({ role }: Principal) => role !== "merchant";

export function ownOrders({ role, branchId, accountId, merchantId }: Principal) {
  if (role === "staff") return eq(orders.branchId, branchId!);
  if (role === "rider") return eq(orders.riderId, accountId!);
  if (role === "merchant") return eq(orders.merchantId, merchantId!);
}

const override = new AsyncLocalStorage<Principal | null>();

export const runAs = <T>(principal: Principal | null, fn: () => Promise<T>) => override.run(principal, fn);
export const runningAs = () => override.getStore() !== undefined;

async function resolveApiKey(key: string): Promise<Principal | null> {
  const [, prefix, ...secret] = key.split("_");
  if (!prefix || !secret.length) return null;

  const [found] = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.keyPrefix, prefix), isNull(apiKeys.revokedAt)));
  if (!found || found.keyHash !== sha256(secret.join("_"))) return null;

  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, found.id));
  const { id, role, merchantId, branchId, name } = found;

  return { kind: "api_key", role, accountId: null, merchantId, branchId, label: `api: ${name}`, keyId: id };
}

async function resolveSession(): Promise<Principal | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const [account] = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, session.user.id), eq(accounts.isActive, true)));
  if (!account) return null;
  const { id, role, name, merchantId, branchId } = account;

  return { kind: "session", role, accountId: id, merchantId, branchId, label: `${name} (${role})` };
}

export async function resolvePrincipal(): Promise<Principal | null> {
  const forced = override.getStore();
  if (forced !== undefined) return forced;

  const bearer = (await headers()).get("authorization")?.match(/^Bearer (9jd_\S+)$/)?.[1];

  return bearer ? resolveApiKey(bearer) : resolveSession();
}

export async function setPassword(userId: string, password: string) {
  const { password: hasher } = await auth.$context;
  const hash = await hasher.hash(password);
  await db
    .insert(credentials)
    .values({ userId, accountId: userId, providerId: "credential", password: hash })
    .onConflictDoUpdate({
      target: [credentials.providerId, credentials.accountId],
      set: { password: hash, updatedAt: new Date() },
    });
}
