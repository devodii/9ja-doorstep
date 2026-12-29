import { getTableColumns } from "drizzle-orm";
import { toE164 } from "@9ja-doorstep/shared-ui/lib/phone";
import type { PgTable } from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { z } from "zod";

import { accounts, branches, merchants, orderEvents, orders, zones } from "../db/schema";

const { createInsertSchema } = createSchemaFactory({ coerce: { date: true } });

const phone = z.string().transform((value, ctx) => {
  const number = toE164(value);
  if (number) return number as string;
  ctx.addIssue({ code: "custom", message: "Enter a valid phone number" });
  return z.NEVER;
});

const SERVER_COLUMNS = [
  "id",
  "createdAt",
  "updatedAt",
  "deliveredAt",
  "ref",
  "source",
  "trackingToken",
  "status",
  "statusReason",
  "statusNote",
  "riderId",
  "attempts",
  "collectedAmount",
  "paymentMethod",
  "settlementId",
  "hasUnreadMerchantComment",
  "passwordHash",
  "telegramChatId",
  "telegramLinkToken",
] as const;

function rules(table: PgTable) {
  return Object.fromEntries(
    Object.entries(getTableColumns(table)).flatMap(([name, column]) => {
      const refine = /phone/i.test(name)
        ? () => phone
        : /email/i.test(name)
          ? () => z.email("Enter a valid email").toLowerCase()
          : column.dataType === "number"
            ? (s: z.ZodNumber) => s.min(0)
            : column.columnType === "PgText" && !column.enumValues
              ? (s: z.ZodString) => (column.notNull ? s.trim().min(1, "Required") : s.trim())
              : null;
      if (!refine) return [];

      const blankable = (s: never) => (refine as (s: never) => z.ZodType)(s).or(z.literal("").transform(() => null));

      return [[name, column.notNull ? refine : blankable]];
    })
  ) as Record<never, never>;
}

function formSchema<S extends z.ZodRawShape>({ shape }: z.ZodObject<S>) {
  const editable = Object.entries(shape).filter(([name]) => !(SERVER_COLUMNS as readonly string[]).includes(name));

  return z.object(Object.fromEntries(editable)) as unknown as z.ZodObject<Omit<S, (typeof SERVER_COLUMNS)[number]>>;
}

export const itemSchema = z.object({
  name: z.string().trim().min(1, "Required"),
  qty: z.coerce.number().int().min(1),
  note: z.string().optional(),
  productId: z.uuid().optional(),
});

export const orderSchema = formSchema(createInsertSchema(orders, rules(orders))).extend({
  items: z.array(itemSchema).min(1, "Add at least one item"),
  merchantId: z.uuid().optional(),
  branchId: z.uuid().optional(),
  internalNote: z.string().trim().optional(),
});

export const statusSchema = createInsertSchema(orders)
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

export const accountSchema = formSchema(createInsertSchema(accounts, rules(accounts))).extend({
  password: z.string().min(8, "At least 8 characters").optional(),
});

export const merchantSchema = formSchema(createInsertSchema(merchants, rules(merchants)));
export const zoneSchema = formSchema(createInsertSchema(zones, rules(zones)));
export const branchSchema = formSchema(createInsertSchema(branches, rules(branches)));
