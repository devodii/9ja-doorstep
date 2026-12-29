import { writeFileSync } from "node:fs";

import type { Table } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

import { accounts, branches, merchants, orders, reasons, zones } from "@/db/schema";
import { type ApiRoute, API_ROUTES } from "@/lib/api-routes";
import { ORDER_SOURCE, ORDER_STATUS, VIEWS } from "@/lib/status";

type Schema = { [key: string]: unknown; type?: unknown; properties?: Record<string, Schema>; required?: string[] };

const SERVER_FIELDS = [
  "id",
  "ref",
  "source",
  "trackingToken",
  "status",
  "statusReason",
  "statusNote",
  "riderId",
  "lat",
  "lng",
  "attempts",
  "collectedAmount",
  "paymentMethod",
  "settlementId",
  "hasUnreadMerchantComment",
  "passwordCipher",
  "telegramChatId",
  "telegramLinkToken",
  "meta",
  "createdAt",
  "updatedAt",
  "deliveredAt",
];

const SERVER_SECRETS = /token|cipher|chatId/i;

const text = { type: "string" } as const;
const flag = { type: "boolean" } as const;
const uuid = { type: "string", format: "uuid" } as const;
const day = { type: "string", format: "date" } as const;
const secret = { type: "string", format: "secret", minLength: 1 } as const;
const password = { type: "string", format: "secret", minLength: 8 } as const;
const oneOf = (values: readonly string[]) => ({ type: "string", enum: [...values] });
const list = (items: object) => ({ type: "array", items });
const nullable = (schema: object) => ({ anyOf: [schema, { type: "null" }] });
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const object = (properties: Record<string, object>, required: string[] = []) =>
  ({ type: "object", properties, required, additionalProperties: false }) as Schema;

const fromDrizzle = (schema: z.ZodType) =>
  z.toJSONSchema(schema, {
    io: "input",
    unrepresentable: "any",
    override: ({ zodSchema, jsonSchema }) => {
      if (zodSchema._zod.def.type === "date") Object.assign(jsonSchema, { type: "string", format: "date-time" });
      if (jsonSchema.format === "uuid") delete jsonSchema.pattern;
    },
  }) as Schema;

function refine(name: string, schema: Schema, required: boolean): Schema {
  const [inner] = (schema.anyOf as Schema[] | undefined) ?? [schema];
  if (/phone/i.test(name)) inner.format = "phone";
  else if (/email/i.test(name)) inner.format = "email";
  else if (inner.type === "integer" || inner.type === "number") Object.assign(inner, { minimum: 0 });
  else if (inner.type === "string" && required && !inner.enum && !inner.format) inner.minLength = 1;

  return schema;
}

function input(table: Table, extra: Record<string, object> = {}, required: string[] = []) {
  const schema = fromDrizzle(createInsertSchema(table as typeof orders));
  const needed = schema.required ?? [];
  const properties = Object.fromEntries(
    Object.entries(schema.properties!)
      .filter(([name]) => !SERVER_FIELDS.includes(name))
      .map(([name, property]) => [name, refine(name, property, needed.includes(name))])
  );
  const names = needed.filter((name) => name in properties && !(name in extra));

  return object({ ...properties, ...extra } as Record<string, object>, [...names, ...required]);
}

function pick(table: Table, names: string[], required: string[] = []) {
  const { properties } = fromDrizzle(createInsertSchema(table as typeof orders));
  const picked = names.map((name) => [name, refine(name, properties![name], required.includes(name))]);

  return object(Object.fromEntries(picked), required);
}

function lookup(table: Table) {
  const { properties } = fromDrizzle(createSelectSchema(table as typeof orders));

  return object(Object.fromEntries(Object.entries(properties!).filter(([name]) => !SERVER_SECRETS.test(name))));
}

const items = { ...list(ref("Item")), minItems: 1 };
const orderExtras = { items, merchantId: uuid, branchId: uuid, internalNote: text };
const uuids = { anyOf: [uuid, list(uuid)] };

const schemas = {
  Item: object(
    {
      name: { type: "string", minLength: 1 },
      qty: { type: "integer", format: "count", minimum: 1 },
      note: text,
      productId: uuid,
    },
    ["name", "qty"]
  ),
  Position: object({ lat: { type: "number" }, lng: { type: "number" } }, ["lat", "lng"]),
  Login: object({ email: { type: "string", format: "email" }, password: secret }, ["email", "password"]),
  Account: input(accounts, { password: nullable(password) }),
  NewAccount: input(accounts, { password }, ["password"]),
  Merchant: input(merchants),
  Zone: input(zones),
  Branch: input(branches),
  Reason: object({ status: oneOf(ORDER_STATUS), code: { type: "string", format: "slug" } }, ["status", "code"]),
  Order: input(orders, orderExtras, ["items"]),
  StatusChange: pick(
    orders,
    ["status", "statusReason", "statusNote", "collectedAmount", "paymentMethod", "scheduledAt"],
    ["status"]
  ),
  Comment: object({ body: { type: "string", minLength: 1 }, visibility: oneOf(["internal", "merchant"]) }, ["body"]),
  ApiKey: object({ name: { type: "string", minLength: 1 }, merchantId: uuid }, ["name"]),
  ApiKeyPatch: object({ revokedAt: { type: "string", format: "date-time" } }, ["revokedAt"]),
  AccountLookup: pick(accounts, ["id", "role", "isActive"]),
  MerchantLookup: lookup(merchants),
  ZoneLookup: lookup(zones),
  BranchLookup: lookup(branches),
  ReasonLookup: lookup(reasons),
  EventFilters: object({ ref: text, after: { type: "integer" } }),
  EventCursor: object({ after: { type: "integer" } }),
  Assignment: object({ riderId: nullable(uuid) }, ["riderId"]),
  Error: object({ error: object({ code: text, message: text, details: {} }, ["code", "message"]) }, ["error"]),
  OrderFilters: object({
    view: oneOf(Object.keys(VIEWS)),
    ref: text,
    ids: list(uuid),
    status: list(oneOf(ORDER_STATUS)),
    reason: { anyOf: [list(text), oneOf(["any", "none"])] },
    riderId: nullable(uuid),
    merchantId: uuids,
    zoneId: uuids,
    source: list(oneOf(ORDER_SOURCE)),
    urgent: flag,
    settled: flag,
    due: oneOf(["today", "overdue"]),
    q: { type: "string", maxLength: 100 },
    phone: text,
    externalRef: text,
    settlementId: uuid,
    createdFrom: day,
    createdTo: day,
    scheduledFrom: day,
    scheduledTo: day,
    deliveredOn: day,
    updatedFrom: day,
    sort: object({ by: oneOf(["deadline", "scheduled", "created", "zone"]), desc: flag }, ["by"]),
    limit: { type: "integer" },
    cursor: nullable(text),
  }),
};

const merchantInput = input(orders, orderExtras, ["items"]);
const patchable = Object.entries(merchantInput.properties!).filter(
  ([name]) => !["merchantId", "branchId", "internalNote"].includes(name)
);
Object.assign(schemas, { OrderPatch: object(Object.fromEntries(patchable)) });

const json = (schema: object) => ({ content: { "application/json": { schema } } });

function operation(operationId: string, route: ApiRoute) {
  const inPath = [...route.path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
    name,
    in: "path",
    required: true,
    schema: text,
  }));
  const inQuery = Object.entries((schemas as Record<string, Schema>)[route.query ?? ""]?.properties ?? {}).map(
    ([name, schema]) => ({ name, in: "query", schema })
  );
  const header = route.method === "POST" ? [{ name: "Idempotency-Key", in: "header", schema: text }] : [];

  return {
    operationId,
    summary: route.summary,
    security: route.public ? [] : [{ apiKey: [] }],
    parameters: [...inPath, ...inQuery, ...header],
    ...(route.body && { requestBody: { required: true, ...json(ref(route.body)) } }),
    responses: {
      "200": { description: "OK" },
      "4XX": { description: "Error", ...json(ref("Error")) },
    },
  };
}

const paths: Record<string, Record<string, object>> = {};
for (const [id, route] of Object.entries<ApiRoute>(API_ROUTES)) {
  paths[route.path] ??= {};
  paths[route.path][route.method.toLowerCase()] = operation(id, route);
}

const document = {
  openapi: "3.1.0",
  info: { title: "9ja Doorstep", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  paths,
  components: { schemas, securitySchemes: { apiKey: { type: "http", scheme: "bearer" } } },
};

writeFileSync(new URL("./openapi.json", import.meta.url), `${JSON.stringify(document, null, 2)}\n`);
