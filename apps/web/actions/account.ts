"use server";

import { and, asc, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";

import { can, hashPassword } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, orders } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";
import { accountSchema } from "@/lib/schemas";
import { lagosDayRange } from "@/lib/time";
import type { Lookup } from "@/lib/typescript";

const SELF_COLUMNS = ["name", "image", "password"];

export type AccountLookup = Lookup<typeof accounts> | { current: true };

export const retrieveAccounts = actionHandler({
  auth: ["select", accounts],
  handler: async ({ auth, where }, lookup: AccountLookup = {}) => {
    const fields = "current" in lookup ? { id: auth.accountId ?? undefined } : lookup;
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
      .where(and(where, ...match(accounts, fields)))
      .groupBy(accounts.id)
      .orderBy(asc(accounts.name));
  },
});

export const postAccount = actionHandler({
  auth: ["insert", accounts],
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
    if (!self && !can(auth, "update", accounts)) throw new AppError("forbidden", "You can't do that");

    await db
      .update(accounts)
      .set({ ...data, ...(password && { passwordHash: await hashPassword(password) }) })
      .where(eq(accounts.id, id));
  },
});
