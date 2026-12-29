import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import { and, eq, lt } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { type Principal, resolvePrincipal, runningAs } from "@/actions/auth";
import { db } from "@/db";
import { idempotencyKeys } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import type { Role } from "@/lib/status";

type Context<TRoles> = { auth: TRoles extends null ? null : Principal };

export type Api = { method: "GET" | "POST" | "PATCH" | "DELETE"; path: string; summary: string };

const nested = new AsyncLocalStorage<boolean>();

type Config<TArgs extends unknown[], TInput extends unknown[], TResult, TRoles, TOnce> = {
  api?: Api;
  roles?: TRoles;
  schema?: z.ZodType<TArgs, TInput>;
  idempotent?: TOnce;
  rateLimit?: { max: number; minutes: number };
  handler: (context: Context<TRoles>, ...args: NoInfer<TArgs>) => Promise<TResult>;
};

async function authorize(roles: Role[] | null | undefined) {
  if (roles === null) return { auth: null };

  const auth = await resolvePrincipal();
  if (!auth) throw new AppError("unauthorized", "Sign in to continue");
  if (roles && !roles.includes(auth.role)) throw new AppError("forbidden", "You can't do that");

  return { auth };
}

async function once<T>(owner: string, key: string, run: () => Promise<T>): Promise<T> {
  const where = and(eq(idempotencyKeys.owner, owner), eq(idempotencyKeys.key, key));
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await db.delete(idempotencyKeys).where(and(where, lt(idempotencyKeys.createdAt, dayAgo)));

  const [claimed] = await db.insert(idempotencyKeys).values({ owner, key }).onConflictDoNothing().returning();
  if (!claimed) {
    const [stored] = await db.select().from(idempotencyKeys).where(where);
    if (stored?.response == null) throw new AppError("conflict", "This request is already being processed");
    return (stored.response as { value: T }).value;
  }

  try {
    const value = await run();
    await db.update(idempotencyKeys).set({ response: { value } }).where(where);
    return value;
  } catch (e) {
    await db.delete(idempotencyKeys).where(where);
    throw e;
  }
}

export function toAppError(e: unknown) {
  if (e instanceof z.ZodError) return new AppError("validation_failed", e.issues[0].message, e.issues);
  if ((e as { cause?: { code?: string } }).cause?.code === "23505") {
    return new AppError("conflict", "That name, email, phone or code is already in use");
  }

  if ((e as { cause?: { code?: string } }).cause?.code === "23503") {
    return new AppError("validation_failed", "Something this refers to doesn't exist");
  }

  return e;
}

const hits = new Map<string, { count: number; resetAt: number }>();

export function throttle(key: string, { max, minutes }: { max: number; minutes: number }) {
  const hit = hits.get(key);
  const live = hit && hit.resetAt > Date.now() ? hit : null;
  if (live && live.count >= max) throw new AppError("rate_limited", "Too many attempts. Try again in a few minutes.");

  hits.set(key, { count: (live?.count ?? 0) + 1, resetAt: live?.resetAt ?? Date.now() + minutes * 60 * 1000 });
}

export function actionHandler<
  TResult,
  TArgs extends unknown[] = [],
  TInput extends unknown[] = TArgs,
  TRoles extends Role[] | null | undefined = undefined,
  TOnce extends boolean = false,
>({ api, roles, schema, idempotent, rateLimit, handler }: Config<TArgs, TInput, TResult, TRoles, TOnce>) {
  const bucket = crypto.randomUUID();

  const action = async (
    ...args: TOnce extends true ? [...TInput, idempotencyKey?: string] : TInput
  ): Promise<TResult> => {
    try {
      if (rateLimit) throttle(`${bucket}:${(await headers()).get("x-forwarded-for") ?? "local"}`, rateLimit);

      const context = (await authorize(roles)) as Context<TRoles>;
      const arity = idempotent ? (schema as unknown as z.ZodTuple).def.items.length : args.length;
      const input = schema ? schema.parse(args.slice(0, arity)) : ([] as unknown as TArgs);
      const key = args[arity] as string | undefined;
      const run = () => nested.run(true, () => handler(context, ...input));

      return key && context.auth ? await once(context.auth.accountId ?? context.auth.keyId!, key, run) : await run();
    } catch (e) {
      const error = toAppError(e);
      if (!(error instanceof AppError) || runningAs() || nested.getStore()) throw error;

      return { __error: { code: error.code, message: error.message, details: error.details } } as TResult;
    }
  };

  return Object.assign(action, { api, roles, schema, idempotent });
}
