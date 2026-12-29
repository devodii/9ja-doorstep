import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

import { accounts, branches, merchants, orderEvents, orders, zones } from "../db/schema";
import { fromTable } from "./from-table";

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

export const commentSchema = createInsertSchema(orderEvents)
  .pick({ visibility: true })
  .extend({ body: z.string().trim().min(1, "Required") });

export const accountSchema = fromTable(accounts).extend({
  password: z.string().min(8, "At least 8 characters").optional(),
});
export const merchantSchema = fromTable(merchants);
export const zoneSchema = fromTable(zones);
export const branchSchema = fromTable(branches);
