import "server-only";

import type { NextRequest } from "next/server";
import { z } from "zod";

import * as account from "@/actions/account";
import { resolvePrincipal, runAs } from "@/actions/auth";
import * as branch from "@/actions/branch";
import { type Api, throttle, toAppError } from "@/actions/handler";
import * as merchant from "@/actions/merchant";
import * as order from "@/actions/order";
import * as settlement from "@/actions/settlement";
import * as tracking from "@/actions/tracking";
import * as webhook from "@/actions/webhook";
import { AppError } from "@/lib/action-handler";
import { readQuery } from "@/lib/query";
import type { Role } from "@/lib/status";

type Action = ((...args: unknown[]) => Promise<unknown>) & {
  api?: Api;
  roles?: Role[] | null;
  schema?: z.ZodType;
  idempotent?: boolean;
};

const SECRET_KEYS = /cipher/i;

export function endpoints() {
  const actions = [account, branch, merchant, order, settlement, tracking, webhook].flatMap((module) =>
    Object.values(module)
  );

  return (actions as unknown as Action[]).flatMap((action) => {
    if (!action.api) return [];

    const names = [...action.api.path.matchAll(/\{(\w+)\}/g)].map(([, name]) => name);
    const item = (action.schema as z.ZodTuple | undefined)?.def.items[names.length];
    const input = item instanceof z.ZodOptional ? (item.unwrap() as z.ZodType) : (item as z.ZodType | undefined);

    return [{ ...action.api, action, names, input }];
  });
}

const jsonSchema = (schema: z.ZodType) =>
  z.toJSONSchema(schema, {
    io: "input",
    unrepresentable: "any",
    override: ({ zodSchema, jsonSchema }) => {
      if (zodSchema._zod.def.type === "date") Object.assign(jsonSchema, { type: "string", format: "date-time" });
    },
  }) as { properties?: Record<string, object> };

function openapi() {
  const paths: Record<string, Record<string, object>> = {};

  for (const { method, path, summary, action, names, input } of endpoints()) {
    const query = method === "GET" && input ? Object.entries(jsonSchema(input).properties ?? {}) : [];
    const body =
      (method === "POST" || method === "PATCH") && input ? { "application/json": { schema: jsonSchema(input) } } : null;

    paths[path] ??= {};
    paths[path][method.toLowerCase()] = {
      summary,
      security: action.roles === null ? [] : [{ apiKey: [] }],
      parameters: [
        ...names.map((name) => ({ name, in: "path", required: true, schema: { type: "string" } })),
        ...query.map(([name, schema]) => ({ name, in: "query", schema })),
        ...(action.idempotent ? [{ name: "Idempotency-Key", in: "header", schema: { type: "string" } }] : []),
      ],
      ...(body && { requestBody: { required: true, content: body } }),
      responses: { "200": { description: "OK" }, "4XX": { description: "{ error: { code, message, details } }" } },
    };
  }

  return {
    openapi: "3.1.0",
    info: { title: "9ja Doorstep", version: "1.0.0" },
    servers: [{ url: "/api/v1" }],
    paths,
    components: { securitySchemes: { apiKey: { type: "http", scheme: "bearer" } } },
  };
}

function reply(result: unknown, status = 200) {
  const { nextCursor, ...body } = Array.isArray(result)
    ? { data: result, nextCursor: null }
    : ((result ?? { ok: true }) as Record<string, unknown>);

  return new Response(
    JSON.stringify({ ...body, next_cursor: nextCursor }, (key, value) => (SECRET_KEYS.test(key) ? undefined : value)),
    { status, headers: { "content-type": "application/json" } }
  );
}

function match(method: string, segments: string[]) {
  for (const endpoint of endpoints()) {
    const parts = endpoint.path.slice(1).split("/");
    if (endpoint.method !== method || parts.length !== segments.length) continue;
    if (!parts.every((part, i) => part.startsWith("{") || part === segments[i])) continue;

    return { ...endpoint, args: segments.filter((_, i) => parts[i].startsWith("{")) };
  }
}

export async function handleApi(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    if (req.method === "GET" && path.join("/") === "openapi.json") return Response.json(openapi());

    const found = match(req.method, path);
    if (!found) throw new AppError("not_found", "No such endpoint");

    const { method, action, input, args } = found;
    const bearer = req.headers.get("authorization")?.startsWith("Bearer 9jd_");
    const auth = action.roles === null || !bearer ? null : await resolvePrincipal();
    if (action.roles !== null) {
      if (!auth) throw new AppError("unauthorized", "Send a valid API key");
      throttle(`api:${auth.keyId}`, { max: 600, minutes: 1 });
    }

    const call: unknown[] = [...args];
    if (input && method === "GET") call.push(readQuery(input as z.ZodObject, req.nextUrl.searchParams));
    if (input && (method === "POST" || method === "PATCH")) {
      call.push(
        await req.json().catch(() => {
          throw new AppError("validation_failed", "Send a JSON body");
        })
      );
    }
    const key = req.headers.get("idempotency-key");
    if (action.idempotent && key) call.push(`${found.path}:${key}`);

    const result = await runAs(auth, () => action(...call));
    const created = (result as { duplicate?: boolean } | undefined)?.duplicate === false;

    return reply(result, created ? 201 : 200);
  } catch (e) {
    const error = toAppError(e);
    if (!(error instanceof AppError)) {
      console.error(error);
      return reply({ error: { code: "internal", message: "Something went wrong" } }, 500);
    }

    const { code, message, details, status } = error;

    return reply({ error: { code, message, details } }, status);
  }
}
