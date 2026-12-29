"use server";

import { and, asc, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";

import { setPassword } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, orders } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";
import { zAccount, zNewAccount, zAccountLookup } from "@/lib/api/zod.gen";
import { lagosDayRange } from "@/lib/time";

const SELF_COLUMNS = ["name", "image"];

export const retrieveAccounts = actionHandler({
  schema: z.tuple([zAccountLookup.optional()]),
  handler: async ({ auth }, lookup = {}) => {
    const crew = auth.role === "admin" || auth.role === "staff";
    const scope = auth.role === "staff" ? { branchId: auth.branchId! } : {};
    const fields = crew ? { ...lookup, ...scope } : { id: auth.accountId! };
    const { start, end } = lagosDayRange();
    const today = sql`${orders.deliveredAt} >= ${start.toISOString()} and ${orders.deliveredAt} < ${end.toISOString()}`;
    const tally = (condition: ReturnType<typeof sql>) =>
      sql<number>`count(*) filter (where ${condition})`.mapWith(Number);
    const cash = sql`coalesce(sum(${orders.collectedAmount}) filter (where ${today} and ${orders.paymentMethod} = 'cash'), 0)`;

    return db
      .select({
        ...getTableColumns(accounts),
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
  schema: z.tuple([zNewAccount]),
  handler: async ({ auth }, { password, ...data }) => {
    const [account] = await db
      .insert(accounts)
      .values({ branchId: auth.branchId, ...data, emailVerified: true })
      .returning({ id: accounts.id });
    await setPassword(account.id, password);

    return account;
  },
});

export const putAccount = actionHandler({
  schema: z.tuple([z.uuid(), zAccount.partial()]),
  handler: async ({ auth }, id, { password, ...data }) => {
    const self = auth.accountId === id && Object.keys(data).every((key) => SELF_COLUMNS.includes(key));
    if (!self && auth.role !== "admin") throw new AppError("forbidden", "You can't do that");

    await db
      .update(accounts)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(accounts.id, id));
    if (password) await setPassword(id, password);
  },
});

export const retrieveRiders = actionHandler({
  api: { method: "GET", path: "/riders", summary: "List riders" },
  roles: ["admin", "staff"],
  handler: async () => retrieveAccounts({ role: "rider" }),
});
