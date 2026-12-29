import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

import { accounts, branches, merchants, orders, zones } from "../db/schema";
import { fromTable } from "./from-table";
import { ORDER_SOURCE, ORDER_STATUS, VIEWS, type View } from "./status";

export const loginSchema = z.object({
  email: z.email("Enter a valid email").toLowerCase(),
  password: z.string("Required").min(1, "Required"),
});

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Required"),
  qty: z.coerce.number().int().min(1),
  note: z.string().optional(),
  productId: z.uuid().optional(),
});

export const orderSchema = fromTable(orders).extend({
  items: z.array(itemSchema).min(1, "Add at least one item"),
  merchantId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  internalNote: z.string().optional(),
});

export const statusSchema = createInsertSchema(orders, { scheduledAt: z.coerce.date().optional() })
  .pick({
    status: true,
    statusReason: true,
    statusNote: true,
    collectedAmount: true,
    paymentMethod: true,
    scheduledAt: true,
  })
  .required({ status: true });

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Required"),
  visibility: z.enum(["internal", "merchant"]).optional(),
});

const password = z.string("Required").min(8, "At least 8 characters");

export const accountSchema = fromTable(accounts).extend({ password: password.nullish() });
export const newAccountSchema = accountSchema.extend({ password });
export const merchantSchema = fromTable(merchants);
export const zoneSchema = fromTable(zones);
export const branchSchema = fromTable(branches);

const uuids = z.union([z.uuid(), z.array(z.uuid())]);
const day = z.iso.date();

export const orderFiltersSchema = z
  .strictObject({
    view: z.enum(Object.keys(VIEWS) as [View, ...View[]]),
    ref: z.string(),
    ids: z.array(z.uuid()),
    status: z.array(z.enum(ORDER_STATUS)),
    reason: z.union([z.array(z.string()), z.enum(["any", "none"])]),
    riderId: z.uuid().nullable(),
    merchantId: uuids,
    zoneId: uuids,
    source: z.array(z.enum(ORDER_SOURCE)),
    urgent: z.boolean(),
    settled: z.boolean(),
    due: z.enum(["today", "overdue"]),
    q: z.string().max(100),
    phone: z.string(),
    externalRef: z.string(),
    settlementId: z.uuid(),
    createdFrom: day,
    createdTo: day,
    scheduledFrom: day,
    scheduledTo: day,
    deliveredOn: day,
    sort: z.object({ by: z.enum(["deadline", "scheduled", "created", "zone"]), desc: z.boolean().optional() }),
    limit: z.number().int(),
    cursor: z.string().nullable(),
  })
  .partial();

export type OrderFilters = z.output<typeof orderFiltersSchema>;

export const reasonSchema = z.object({
  status: z.enum(ORDER_STATUS),
  code: z
    .string("Required")
    .trim()
    .min(3, "Too short")
    .max(60, "Too long")
    .transform((text) => text.toLowerCase().replace(/[\s_]+/g, "_")),
});
