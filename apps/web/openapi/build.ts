import { writeFileSync } from "node:fs";

import type { Table } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

import { accounts, branches, merchants, orders, reasons, zones } from "@/db/schema";
import { ORDER_SOURCE, ORDER_STATUS, OUTBOX_STATUS, STOCK_KIND, VIEWS, WEBHOOK_EVENTS } from "@/lib/status";

type Schema = { [key: string]: unknown; type?: unknown; properties?: Record<string, Schema>; required?: string[] };

const SERVER_FIELDS = [
  "id",
  "ref",
  "source",
  "trackingToken",
  "trackingCode",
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
  Webhook: object(
    {
      url: { type: "string", format: "url" },
      events: { ...list(oneOf(WEBHOOK_EVENTS)), minItems: 1 },
      merchantId: uuid,
    },
    ["url", "events"]
  ),
  WebhookPatch: object({
    url: { type: "string", format: "url" },
    events: { ...list(oneOf(WEBHOOK_EVENTS)), minItems: 1 },
    isActive: flag,
  }),
  DeliveryFilters: object({
    status: oneOf(OUTBOX_STATUS),
    limit: { type: "integer" },
    cursor: nullable(text),
  }),
  NewSettlement: object({ merchantId: uuid, orderIds: { ...list(uuid), minItems: 1 } }, ["merchantId", "orderIds"]),
  Payment: object({ proofNote: { type: "string", minLength: 1 } }, ["proofNote"]),
  SettlementLookup: object({ ref: text, merchantId: uuid }),
  NewProduct: object({ merchantId: uuid, name: { type: "string", minLength: 1 } }, ["merchantId", "name"]),
  StockMovement: object(
    {
      productId: uuid,
      kind: oneOf(STOCK_KIND.filter((kind) => kind !== "delivered")),
      qty: { type: "integer", minimum: 1 },
      note: nullable(text),
    },
    ["productId", "kind", "qty"]
  ),
  ProductLookup: object({ merchantId: uuid }),
  Assignment: object({ riderId: nullable(uuid) }, ["riderId"]),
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

const patchable = Object.entries(schemas.Order.properties!).filter(
  ([name]) => !["merchantId", "branchId", "internalNote"].includes(name)
);
Object.assign(schemas, { OrderPatch: object(Object.fromEntries(patchable)) });

const document = {
  openapi: "3.1.0",
  info: { title: "9ja Doorstep", version: "1.0.0" },
  paths: {},
  components: { schemas },
};

writeFileSync(new URL("./openapi.json", import.meta.url), `${JSON.stringify(document, null, 2)}\n`);
