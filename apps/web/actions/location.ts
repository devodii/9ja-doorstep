"use server";

import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { ownOrders } from "@/actions/auth";
import { tripFor } from "@/actions/geo";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { orders, riderPositions, zones } from "@/db/schema";
import { zPosition } from "@/lib/api/zod.gen";

export const postPosition = actionHandler({
  roles: ["rider"],
  schema: z.tuple([zPosition]),
  handler: async ({ auth }, position) => {
    const row = { ...position, recordedAt: new Date() };
    await db
      .insert(riderPositions)
      .values({ riderId: auth.accountId!, ...row })
      .onConflictDoUpdate({ target: riderPositions.riderId, set: row });
  },
});

export const estimateArrival = actionHandler({
  schema: z.tuple([z.string()]),
  handler: async ({ auth }, ref) => {
    const [found] = await db
      .select({ order: orders, zone: zones.name, position: riderPositions })
      .from(orders)
      .innerJoin(riderPositions, eq(orders.riderId, riderPositions.riderId))
      .leftJoin(zones, eq(orders.zoneId, zones.id))
      .where(and(eq(orders.ref, ref), ownOrders(auth)));
    if (!found || (auth.role === "merchant" && found.order.status !== "in_transit")) return null;

    return tripFor(found.order, found.zone, found.position);
  },
});
