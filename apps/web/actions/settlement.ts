"use server";

import { and, count, desc, eq, getTableColumns, inArray, isNull, sql, sum } from "drizzle-orm";
import { z } from "zod";

import type { Principal } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { queueWebhooks } from "@/actions/notify";
import { db } from "@/db";
import { merchants, orders, settlements } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { zNewSettlement, zPayment, zSettlementLookup } from "@/lib/api/zod.gen";
import { match } from "@/lib/query";

const owned = ({ merchantId, branchId }: Principal) =>
  and(
    merchantId ? eq(settlements.merchantId, merchantId) : undefined,
    branchId ? eq(settlements.branchId, branchId) : undefined
  );

export const retrieveUnsettled = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([z.strictObject({ merchantId: z.uuid() }).partial().optional()]),
  handler: async ({ auth }, lookup = {}) =>
    db
      .select({
        merchantId: merchants.id,
        merchantName: merchants.name,
        orders: count(),
        collected: sum(orders.collectedAmount).mapWith(Number),
        fees: sql<number>`coalesce(sum(${orders.deliveryFee}), 0)`.mapWith(Number),
        missingFees: sql<number>`count(*) filter (where ${orders.deliveryFee} is null)`.mapWith(Number),
      })
      .from(orders)
      .innerJoin(merchants, eq(orders.merchantId, merchants.id))
      .where(
        and(
          eq(orders.status, "delivered"),
          isNull(orders.settlementId),
          ...match(orders, lookup),
          auth.branchId ? eq(orders.branchId, auth.branchId) : undefined
        )
      )
      .groupBy(merchants.id)
      .orderBy(merchants.name),
});

export const retrieveSettlements = actionHandler({
  api: { method: "GET", path: "/settlements", summary: "List settlements" },
  roles: ["admin", "staff", "merchant"],
  schema: z.tuple([zSettlementLookup.optional()]),
  handler: async ({ auth }, lookup = {}) =>
    db
      .select({ ...getTableColumns(settlements), merchantName: merchants.name })
      .from(settlements)
      .innerJoin(merchants, eq(settlements.merchantId, merchants.id))
      .where(and(owned(auth), ...match(settlements, lookup)))
      .orderBy(desc(settlements.createdAt)),
});

export const retrieveSettlement = actionHandler({
  api: { method: "GET", path: "/settlements/{ref}", summary: "Get a settlement and its orders" },
  roles: ["admin", "staff", "merchant"],
  schema: z.tuple([z.string()]),
  handler: async (_, ref) => {
    const [settlement] = await retrieveSettlements({ ref });
    if (!settlement) throw new AppError("not_found", "Settlement not found");
    const rows = await db.select().from(orders).where(eq(orders.settlementId, settlement.id)).orderBy(orders.ref);

    return {
      ...settlement,
      orders: rows.map(({ ref, externalRef, recipientName, deliveredAt, collectedAmount, deliveryFee }) => ({
        ref,
        externalRef,
        recipientName,
        deliveredAt,
        collectedAmount: collectedAmount ?? 0,
        deliveryFee: deliveryFee ?? 0,
      })),
    };
  },
});

export const postSettlement = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([zNewSettlement]),
  handler: async ({ auth }, { merchantId, orderIds }) =>
    db.transaction(async (tx) => {
      const [merchant] = await tx.select().from(merchants).where(eq(merchants.id, merchantId)).for("update");
      if (!merchant) throw new AppError("not_found", "Merchant not found");

      const picked = await tx
        .select()
        .from(orders)
        .where(
          and(
            inArray(orders.id, orderIds),
            eq(orders.merchantId, merchantId),
            eq(orders.status, "delivered"),
            isNull(orders.settlementId),
            auth.branchId ? eq(orders.branchId, auth.branchId) : undefined
          )
        )
        .for("update");
      if (picked.length !== orderIds.length) {
        throw new AppError("conflict", "Some of these orders are already settled or not delivered");
      }
      if (picked.some((order) => order.deliveryFee === null)) {
        throw new AppError("validation_failed", "Set a delivery fee on every order first");
      }
      if (new Set(picked.map((order) => order.branchId)).size > 1) {
        throw new AppError("validation_failed", "Settle one branch at a time");
      }

      const collectedTotal = picked.reduce((total, order) => total + (order.collectedAmount ?? 0), 0);
      const feeTotal = picked.reduce((total, order) => total + order.deliveryFee!, 0);
      const [{ made }] = await tx
        .select({ made: count() })
        .from(settlements)
        .where(eq(settlements.merchantId, merchantId));
      const [settlement] = await tx
        .insert(settlements)
        .values({
          ref: `ST-${merchant.code}-${String(made + 1).padStart(4, "0")}`,
          merchantId,
          branchId: picked[0].branchId,
          collectedTotal,
          feeTotal,
          payoutAmount: collectedTotal - feeTotal,
          createdBy: auth.accountId,
        })
        .returning();
      await tx.update(orders).set({ settlementId: settlement.id }).where(inArray(orders.id, orderIds));

      return settlement;
    }),
});

export const paySettlement = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([z.string(), zPayment]),
  handler: async ({ auth }, ref, { proofNote }) =>
    db.transaction(async (tx) => {
      const [paid] = await tx
        .update(settlements)
        .set({ status: "paid", paidAt: new Date(), proofNote })
        .where(and(eq(settlements.ref, ref), eq(settlements.status, "open"), owned(auth)))
        .returning();
      if (!paid) throw new AppError("conflict", "This settlement is already paid or doesn't exist");

      await queueWebhooks(tx, paid.merchantId, "settlement.paid", `evt_${paid.ref}`, {
        ref: paid.ref,
        collectedTotal: paid.collectedTotal,
        feeTotal: paid.feeTotal,
        payoutAmount: paid.payoutAmount,
        paidAt: paid.paidAt,
        proofNote: paid.proofNote,
      });

      return paid;
    }),
});
