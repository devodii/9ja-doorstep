"use server";

import { and, asc, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";

import { hashPassword } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, orders } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";
import { accountSchema } from "@/lib/schemas";
import { ROLES } from "@/lib/status";
import { lagosDayRange } from "@/lib/time";

const SELF_COLUMNS = ["name", "image", "password"];

const lookupSchema = z
  .strictObject({ id: z.uuid(), role: z.enum(ROLES), isActive: z.boolean(), current: z.boolean() })
  .partial();

export const retrieveAccounts = actionHandler({
  schema: z.tuple([lookupSchema.optional()]),
  handler: async ({ auth }, { current, ...lookup } = {}) => {
    const crew = auth.role === "admin" || auth.role === "staff";
    const fields =
      !crew || current
        ? { id: auth.accountId! }
        : { ...lookup, ...(auth.role === "staff" && { branchId: auth.branchId! }) };
    const { passwordHash: _, telegramLinkToken: __, ...columns } = getTableColumns(accounts);
    const { start, end } = lagosDayRange();
    const today = sql`${orders.deliveredAt} >= ${start.toISOString()} and ${orders.deliveredAt} < ${end.toISOString()}`;
    const tally = (condition: ReturnType<typeof sql>) =>
      sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
    const cash = sql`coalesce(sum(${orders.collectedAmount}) filter (where ${today} and ${orders.paymentMethod} = 'cash'), 0)`;

    return db
      .select({
        ...columns,
        assigned: tally(sql`${orders.status} in ('pending', 'booked')`),
        inTransit: tally(sql`${orders.status} = 'in_transit'`),
        deliveredToday: tally(today),
        failed: tally(sql`${orders.status} = 'failed'`),
        cashToday: cash.mapWith(Number),
      })
      .from(accounts)
      .leftJoin(orders, eq(orders.riderId, accounts.id))
      .where(and(...match(accounts, fields)))
      .groupBy(accounts.id)
      .orderBy(asc(accounts.name));
  },
});

export const postAccount = actionHandler({
  roles: ["admin"],
  schema: z.tuple([accountSchema.required({ password: true })]),
  handler: async (_, { password, ...data }) => {
    const [account] = await db
      .insert(accounts)
      .values({ ...data, passwordHash: await hashPassword(password) })
      .returning({ id: accounts.id });

    return account;
  },
});

export const putAccount = actionHandler({
  schema: z.tuple([z.uuid(), accountSchema.partial()]),
  handler: async ({ auth }, id, { password, ...data }) => {
    const self = auth.accountId === id && Object.keys(data).every((key) => SELF_COLUMNS.includes(key));
    if (!self && auth.role !== "admin") throw new AppError("forbidden", "You can't do that");

    await db
      .update(accounts)
      .set({ ...data, ...(password && { passwordHash: await hashPassword(password) }) })
      .where(eq(accounts.id, id));
  },
});
