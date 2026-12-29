import type { NextRequest } from "next/server";

import { retrieveAccounts } from "@/actions/account";
import { resolvePrincipal, runAs } from "@/actions/auth";
import { retrieveZones } from "@/actions/branch";
import { throttle, toAppError } from "@/actions/handler";
import { retrieveMerchants } from "@/actions/merchant";
import {
  assignRider,
  postComment,
  postOrder,
  putOrder,
  retrieveEvents,
  retrieveOrders,
  setStatus,
} from "@/actions/order";
import { trackOrder } from "@/actions/tracking";
import { AppError } from "@/lib/action-handler";
import { API_ROUTES, type ApiRoute, type Operation } from "@/lib/api-routes";
import * as schemas from "@/lib/api/zod.gen";
import { readQuery } from "@/lib/query";
import document from "@/openapi/openapi.json";

type Call = (...args: unknown[]) => Promise<unknown>;

async function getOrder(ref: string) {
  const [order] = (await retrieveOrders({ ref })).data;
  if (!order) throw new AppError("not_found", "Order not found");

  return order;
}

const CALLS = {
  createOrder: postOrder,
  listOrders: retrieveOrders,
  getOrder,
  updateOrder: putOrder,
  setStatus,
  assignRider: (ref: string, body: unknown) => assignRider(ref, schemas.zAssignment.parse(body).riderId),
  listOrderEvents: async (ref: string) => {
    await getOrder(ref);
    return retrieveEvents({ ref });
  },
  addComment: postComment,
  listEvents: (query: object) => retrieveEvents({ after: 0, ...query }),
  listRiders: () => retrieveAccounts({ role: "rider" }),
  listZones: retrieveZones,
  listMerchants: retrieveMerchants,
  trackOrder,
} as Record<Operation, Call>;

const SECRET_KEYS = /^telegram|cipher/i;

function reply(result: unknown, status = 200) {
  const list = Array.isArray(result) ? { data: result } : (result as Record<string, unknown> | undefined);
  const { nextCursor, cursor, ...rest } = list ?? { ok: true };
  const body = "data" in rest ? { ...rest, next_cursor: nextCursor ?? cursor ?? null } : rest;

  return new Response(
    JSON.stringify(body, (key, value) => (SECRET_KEYS.test(key) ? undefined : value)),
    {
      status,
      headers: { "content-type": "application/json" },
    }
  );
}

function findRoute(method: string, segments: string[]) {
  for (const [operation, route] of Object.entries<ApiRoute>(API_ROUTES)) {
    const parts = route.path.slice(1).split("/");
    if (route.method !== method || parts.length !== segments.length) continue;
    if (!parts.every((part, i) => part.startsWith("{") || part === segments[i])) continue;

    const params = Object.fromEntries(
      parts.flatMap((part, i) => (part.startsWith("{") ? [[part.slice(1, -1), segments[i]]] : []))
    );

    return { operation: operation as Operation, route, params };
  }
}

async function handle(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    const { path } = await params;
    if (req.method === "GET" && path.join("/") === "openapi.json") return Response.json(document);

    const found = findRoute(req.method, path);
    if (!found) throw new AppError("not_found", "No such endpoint");

    const { operation, route } = found;
    const bearer = req.headers.get("authorization")?.startsWith("Bearer 9jd_");
    const auth = route.public || !bearer ? null : await resolvePrincipal();
    if (!route.public) {
      if (!auth) throw new AppError("unauthorized", "Send a valid API key");
      if (route.adminOnly && auth.role !== "admin") throw new AppError("forbidden", "This key can't do that");
      throttle(`api:${auth.keyId}`, { max: 120, minutes: 1 });
    }

    const args: unknown[] = Object.values(found.params);
    if (route.query) {
      args.push(readQuery(schemas[`z${route.query}` as "zOrderFilters"], req.nextUrl.searchParams));
    }
    if (route.body) {
      args.push(
        await req.json().catch(() => {
          throw new AppError("validation_failed", "Send a JSON body");
        })
      );
    }
    const key = req.headers.get("idempotency-key");
    if (req.method === "POST" && key) args.push(`${operation}:${key}`);

    const result = await runAs(auth, () => CALLS[operation](...args));
    const created = operation === "createOrder" && !(result as { duplicate: boolean }).duplicate;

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

export { handle as GET, handle as POST, handle as PATCH };
