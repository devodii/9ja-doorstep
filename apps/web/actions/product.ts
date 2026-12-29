"use server";

import { and, eq, getTableColumns, sql, sum } from "drizzle-orm";
import { z } from "zod";

import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { branches, products, stockMovements } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { zNewProduct, zProductLookup, zStockMovement } from "@/lib/api/zod.gen";
import { match } from "@/lib/query";

export const retrieveProducts = actionHandler({
  roles: ["admin", "staff", "merchant"],
  schema: z.tuple([zProductLookup.optional()]),
  handler: async ({ auth }, lookup = {}) =>
    db
      .select({
        ...getTableColumns(products),
        onHand: sql<number>`coalesce(${sum(stockMovements.qty)}, 0)`.mapWith(Number),
      })
      .from(products)
      .leftJoin(stockMovements, eq(stockMovements.productId, products.id))
      .where(and(...match(products, { merchantId: auth.merchantId ?? lookup.merchantId })))
      .groupBy(products.id)
      .orderBy(products.name),
});

export const postProduct = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([zNewProduct]),
  handler: async (_, values) => {
    await db.insert(products).values(values);
  },
});

export const postStockMovement = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([zStockMovement]),
  handler: async ({ auth }, { qty, ...movement }) => {
    const [branch] = await db
      .select()
      .from(branches)
      .where(and(eq(branches.isActive, true), ...match(branches, { id: auth.branchId ?? undefined })))
      .limit(1);
    if (!branch) throw new AppError("validation_failed", "No active branch");

    await db.insert(stockMovements).values({
      ...movement,
      qty: movement.kind === "removed" ? -qty : qty,
      branchId: branch.id,
      createdBy: auth.accountId,
    });
  },
});
