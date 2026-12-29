import { type Column, getTableColumns } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { createSchemaFactory } from "drizzle-zod";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

const { createInsertSchema } = createSchemaFactory({ coerce: { date: true } });

export const phone = z.string().transform((value, ctx) => {
  const parsed = parsePhoneNumberFromString(value, "NG");
  if (parsed?.isValid()) return parsed.number as string;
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
  "passwordCipher",
  "telegramChatId",
  "telegramLinkToken",
  "meta",
] as const;

function rule(name: string, column: Column) {
  if (/phone/i.test(name)) return () => phone;
  if (/email/i.test(name)) return () => z.email("Enter a valid email").toLowerCase();
  if (column.dataType === "number") return (schema: z.ZodNumber) => schema.min(0);
  if (column.columnType === "PgText" && column.notNull && !column.enumValues) {
    return (schema: z.ZodString) => schema.trim().min(1, "Required");
  }
}

export function fromTable<T extends PgTable>(table: T) {
  const rules = Object.entries(getTableColumns(table)).flatMap(([name, column]) => {
    const refine = rule(name, column);
    return refine ? [[name, refine]] : [];
  });
  const { shape } = createInsertSchema(table, Object.fromEntries(rules) as Record<never, never>);
  const editable = Object.entries(shape).filter(([name]) => !(SERVER_COLUMNS as readonly string[]).includes(name));

  return z.object(Object.fromEntries(editable)) as unknown as z.ZodObject<
    Omit<ReturnType<typeof createInsertSchema<T>>["shape"], (typeof SERVER_COLUMNS)[number]>
  >;
}
