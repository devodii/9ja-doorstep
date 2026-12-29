import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import type { Item } from "../lib/api";

import {
  EVENT_KIND,
  ORDER_SOURCE,
  ORDER_STATUS,
  OUTBOX_STATUS,
  PAYMENT_METHOD,
  ROLES,
  VISIBILITY,
} from "../lib/status";

const id = () => uuid("id").primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at("created_at").notNull().defaultNow();
const updatedAt = () => at("updated_at").notNull().defaultNow();
const accountId = () =>
  uuid("user_id")
    .notNull()
    .references(() => accounts.id, { onDelete: "cascade" });

export type OrderItem = Item;
export type EventData = {
  changes?: { field: string; old: unknown; new: unknown }[];
  from?: string | null;
  to?: string | null;
  fromId?: string | null;
  toId?: string | null;
  reason?: string | null;
  collectedAmount?: number | null;
  paymentMethod?: string | null;
  phone?: string;
};

export const branches = pgTable("branches", {
  id: id(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  state: text("state").notNull(),
  opensAt: time("opens_at").notNull(),
  closesAt: time("closes_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const reasons = pgTable(
  "reasons",
  {
    id: id(),
    status: text("status", { enum: ORDER_STATUS }).notNull(),
    code: text("code").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("reasons_status_code").on(t.status, t.code)]
);

export const zones = pgTable("zones", {
  id: id(),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id),
  name: text("name").notNull(),
  aliases: text("aliases").array().notNull().default([]),
  deliveryFee: integer("delivery_fee"),
  isServiceable: boolean("is_serviceable").notNull().default(true),
  createdAt: createdAt(),
});

export const merchants = pgTable("merchants", {
  id: id(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  contactPhone: text("contact_phone"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: id(),
    role: text("role", { enum: ROLES }).notNull(),
    name: text("name").notNull(),
    phone: text("phone").notNull().unique(),
    email: text("email").notNull().unique(),
    image: text("image"),
    branchId: uuid("branch_id").references(() => branches.id),
    merchantId: uuid("merchant_id").references(() => merchants.id),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: createdAt(),
    emailVerified: boolean("email_verified").notNull().default(false),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("merchant_has_merchant", sql`${t.role} <> 'merchant' or ${t.merchantId} is not null`),
    check("crew_has_branch", sql`${t.role} not in ('staff', 'rider') or ${t.branchId} is not null`),
  ]
);

export const sessions = pgTable("sessions", {
  id: id(),
  userId: accountId(),
  token: text("token").notNull().unique(),
  expiresAt: at("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const credentials = pgTable(
  "credentials",
  {
    id: id(),
    userId: accountId(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    password: text("password"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: at("access_token_expires_at"),
    refreshTokenExpiresAt: at("refresh_token_expires_at"),
    scope: text("scope"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("credentials_provider").on(t.providerId, t.accountId)]
);

export const verifications = pgTable("verifications", {
  id: id(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: at("expires_at").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const apiKeys = pgTable("api_keys", {
  id: id(),
  name: text("name").notNull(),
  role: text("role", { enum: ROLES }).notNull(),
  merchantId: uuid("merchant_id").references(() => merchants.id),
  branchId: uuid("branch_id").references(() => branches.id),
  keyPrefix: text("key_prefix").notNull().unique(),
  keyHash: text("key_hash").notNull(),
  lastUsedAt: at("last_used_at"),
  revokedAt: at("revoked_at"),
  createdBy: uuid("created_by").references(() => accounts.id),
  createdAt: createdAt(),
});

export const settlements = pgTable("settlements", {
  id: id(),
  ref: text("ref").notNull().unique(),
  merchantId: uuid("merchant_id")
    .notNull()
    .references(() => merchants.id),
  branchId: uuid("branch_id")
    .notNull()
    .references(() => branches.id),
  collectedTotal: integer("collected_total").notNull(),
  feeTotal: integer("fee_total").notNull(),
  payoutAmount: integer("payout_amount").notNull(),
  status: text("status", { enum: ["open", "paid"] })
    .notNull()
    .default("open"),
  paidAt: at("paid_at"),
  proofNote: text("proof_note"),
  createdBy: uuid("created_by").references(() => accounts.id),
  createdAt: createdAt(),
});

export const orders = pgTable(
  "orders",
  {
    id: id(),
    ref: text("ref").notNull().unique(),
    branchId: uuid("branch_id")
      .notNull()
      .references(() => branches.id),
    merchantId: uuid("merchant_id")
      .notNull()
      .references(() => merchants.id),
    externalRef: text("external_ref"),
    source: text("source", { enum: ORDER_SOURCE }).notNull(),
    recipientName: text("recipient_name"),
    recipientPhone: text("recipient_phone").notNull(),
    recipientPhone2: text("recipient_phone_2"),
    recipientEmail: text("recipient_email"),
    address: text("address").notNull(),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    zoneId: uuid("zone_id").references(() => zones.id),
    items: jsonb("items").$type<OrderItem[]>().notNull(),
    image: text("image"),
    codAmount: integer("cod_amount").notNull(),
    collectedAmount: integer("collected_amount"),
    paymentMethod: text("payment_method", { enum: PAYMENT_METHOD }),
    deliveryFee: integer("delivery_fee"),
    status: text("status", { enum: ORDER_STATUS }).notNull().default("pending"),
    statusReason: text("status_reason"),
    statusNote: text("status_note"),
    riderId: uuid("rider_id").references(() => accounts.id),
    scheduledAt: at("scheduled_at"),
    deadlineAt: at("deadline_at"),
    isUrgent: boolean("is_urgent").notNull().default(false),
    attempts: integer("attempts").notNull().default(0),
    trackingToken: text("tracking_token").notNull().unique(),
    trackingCode: text("tracking_code")
      .notNull()
      .unique()
      .default(sql`upper(substr(md5(gen_random_uuid()::text), 1, 8))`),
    settlementId: uuid("settlement_id").references(() => settlements.id),
    hasUnreadMerchantComment: boolean("has_unread_merchant_comment").notNull().default(false),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
    updatedAt: at("updated_at").notNull().defaultNow(),
    deliveredAt: at("delivered_at"),
  },
  (t) => [
    index("orders_board").on(t.branchId, t.status, t.scheduledAt),
    index("orders_rider").on(t.riderId, t.status),
    index("orders_merchant").on(t.merchantId, t.createdAt.desc()),
    index("orders_phone").on(t.recipientPhone),
    uniqueIndex("orders_external_ref")
      .on(t.merchantId, t.externalRef)
      .where(sql`${t.externalRef} is not null`),
    index("orders_search").using(
      "gin",
      sql`(ref || ' ' || coalesce(external_ref, '') || ' ' || coalesce(recipient_name, '') || ' ' || recipient_phone) gin_trgm_ops`
    ),
  ]
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id),
    kind: text("kind", { enum: EVENT_KIND }).notNull(),
    actorId: uuid("actor_id").references(() => accounts.id),
    actorLabel: text("actor_label").notNull(),
    body: text("body"),
    data: jsonb("data").$type<EventData>().notNull().default({}),
    visibility: text("visibility", { enum: VISIBILITY }).notNull().default("merchant"),
    createdAt: createdAt(),
  },
  (t) => [index("order_events_order").on(t.orderId, t.id)]
);

export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: id(),
  merchantId: uuid("merchant_id")
    .notNull()
    .references(() => merchants.id),
  url: text("url").notNull(),
  secret: text("secret").notNull(),
  events: text("events").array().notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: createdAt(),
});

export const outbox = pgTable(
  "outbox",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    eventId: bigint("event_id", { mode: "number" }).references(() => orderEvents.id),
    target: text("target").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: text("status", { enum: OUTBOX_STATUS }).notNull().default("queued"),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: at("next_attempt_at").notNull().defaultNow(),
    lastError: text("last_error"),
    externalId: text("external_id"),
    response: jsonb("response"),
    createdAt: createdAt(),
    sentAt: at("sent_at"),
  },
  (t) => [index("outbox_due").on(t.status, t.nextAttemptAt)]
);

export const riderPositions = pgTable("rider_positions", {
  riderId: uuid("rider_id")
    .primaryKey()
    .references(() => accounts.id),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  recordedAt: at("recorded_at").notNull(),
});

export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    owner: text("owner").notNull(),
    key: text("key").notNull(),
    response: jsonb("response"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.owner, t.key] })]
);

export type Zone = typeof zones.$inferSelect;
export type Merchant = typeof merchants.$inferSelect;
export type Account = typeof accounts.$inferSelect;
export type Order = typeof orders.$inferSelect;
