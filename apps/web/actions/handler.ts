import "server-only";

import { type SQL, and, eq, lt } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { headers } from "next/headers";
import { z } from "zod";

import { type Principal, can, resolvePrincipal, scope } from "@/actions/auth";
import { db } from "@/db";
import { idempotencyKeys } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import type { Column, Operation } from "@/lib/typescript";

type Access<T extends PgTable = PgTable> = [operation: Operation, table: T, ...columns: Column<T>[]];

type Context<TAccess> = { auth: TAccess extends null ? null : Principal; where: SQL | undefined };

type Config<TArgs extends unknown[], TInput extends unknown[], TResult, TAccess, TOnce> = {
  auth?: TAccess;
  schema?: z.ZodType<TArgs, TInput>;
  idempotent?: TOnce;
  rateLimit?: { max: number; minutes: number };
  handler: (context: Context<TAccess>, ...args: TArgs) => Promise<TResult>;
};

async function authorize(access: Access | null | undefined) {
  if (access === null) return { auth: null, where: undefined };

  const auth = await resolvePrincipal();
  if (!auth) throw new AppError("unauthorized", "Sign in to continue");
  if (!access) return { auth, where: undefined };

  const [operation, table, ...columns] = access;
  if (!can(auth, operation, table, { columns })) throw new AppError("forbidden", "You can't do that");

  return { auth, where: scope(auth, table) };
}

export async function once<T>(owner: string, key: string, run: () => Promise<T>): Promise<T> {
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

const hits = new Map<string, { count: number; resetAt: number }>();

export function throttle(key: string, { max, minutes }: { max: number; minutes: number }) {
  const hit = hits.get(key);
  const live = hit && hit.resetAt > Date.now() ? hit : null;
  if (live && live.count >= max) throw new AppError("rate_limited", "Too many attempts. Try again in a few minutes.");

  hits.set(key, { count: (live?.count ?? 0) + 1, resetAt: live?.resetAt ?? Date.now() + minutes * 60 * 1000 });
}

export function actionHandler<
  TResult,
  TArgs extends unknown[],
  TInput extends unknown[] = TArgs,
  TAccess extends Access | null | undefined = undefined,
  TOnce extends boolean = false,
>({ auth: access, schema, idempotent, rateLimit, handler }: Config<TArgs, TInput, TResult, TAccess, TOnce>) {
  const bucket = crypto.randomUUID();

  return async (...args: TOnce extends true ? [...TInput, idempotencyKey?: string] : TInput): Promise<TResult> => {
    try {
      if (rateLimit) throttle(`${bucket}:${(await headers()).get("x-forwarded-for") ?? "local"}`, rateLimit);

      const context = (await authorize(access)) as Context<TAccess>;
      const arity = idempotent ? (schema as unknown as z.ZodTuple).def.items.length : args.length;
      const input = schema ? schema.parse(args.slice(0, arity)) : (args as unknown as TArgs);
      const key = args[arity] as string | undefined;
      const run = () => handler(context, ...input);

      return key && context.auth ? await once(context.auth.accountId ?? context.auth.label, key, run) : await run();
    } catch (e) {
      const error = e instanceof z.ZodError ? new AppError("validation_failed", e.issues[0].message, e.issues) : e;
      if (!(error instanceof AppError)) throw error;

      return { __error: { code: error.code, message: error.message, details: error.details } } as TResult;
    }
  };
}
