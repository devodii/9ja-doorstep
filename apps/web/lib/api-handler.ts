import "server-only";

import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { type Principal, resolvePrincipal } from "@/actions/auth";
import { once, throttle } from "@/actions/handler";

import { AppError } from "./action-handler";

const RATE_LIMIT = { max: 120, minutes: 1 };

type Config<TBody, TParams, TQuery, TAuth> = {
  schema?: { body?: z.ZodType<TBody>; params?: z.ZodType<TParams>; query?: z.ZodType<TQuery> };
  auth?: TAuth;
  handler: (args: {
    body: TBody;
    params: TParams;
    query: TQuery;
    auth: TAuth extends null ? null : Principal;
    req: NextRequest;
  }) => Promise<unknown>;
};

function mapKeys(value: unknown, rename: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((item) => mapKeys(item, rename));
  if (value === null || typeof value !== "object" || value instanceof Date) return value;

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [rename(key), mapKeys(item, rename)]));
}

const camel = (key: string) => key.replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
const snake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

export function apiHandler<TBody, TParams, TQuery, TAuth extends null | undefined = undefined>({
  schema,
  auth: access,
  handler,
}: Config<TBody, TParams, TQuery, TAuth>) {
  return async (req: NextRequest, context: { params: Promise<unknown> }) => {
    try {
      const auth = access === null ? null : await resolvePrincipal();
      if (access !== null && !auth) throw new AppError("unauthorized", "Check your API key");
      throttle(auth?.accountId ?? auth?.label ?? req.headers.get("x-forwarded-for") ?? "local", RATE_LIMIT);

      const read = <T>(validator: z.ZodType<T> | undefined, raw: unknown) =>
        validator ? validator.parse(mapKeys(raw, camel)) : (raw as T);
      const json = schema?.body ? await req.json().catch(() => ({})) : undefined;
      const args = {
        body: read(schema?.body, json),
        params: read(schema?.params, await context.params),
        query: read(schema?.query, Object.fromEntries(req.nextUrl.searchParams)),
        auth: auth as TAuth extends null ? null : Principal,
        req,
      };

      const key = req.method === "POST" ? req.headers.get("Idempotency-Key") : null;
      const run = async () => mapKeys(JSON.parse(JSON.stringify((await handler(args)) ?? null)), snake);
      const result =
        key && auth ? await once(auth.accountId ?? auth.label, `${req.nextUrl.pathname}:${key}`, run) : await run();

      return NextResponse.json(result);
    } catch (e) {
      const error =
        e instanceof z.ZodError
          ? new AppError("validation_failed", `${snake(e.issues[0].path.join("."))}: ${e.issues[0].message}`, e.issues)
          : e;
      if (!(error instanceof AppError)) console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, error);

      const { code, message, details, status } =
        error instanceof AppError
          ? error
          : { code: "internal_error", message: "Something went wrong", details: undefined, status: 500 };

      return NextResponse.json({ error: { code, message, details } }, { status });
    }
  };
}
