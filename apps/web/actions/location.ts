"use server";

import { and, eq, gt, inArray } from "drizzle-orm";
import { z } from "zod";

import { ownOrders } from "@/actions/auth";
import { tripFor } from "@/actions/geo";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, orders, riderPositions, zones } from "@/db/schema";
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

export const retrieveRiderPositions = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([z.strictObject({ riderId: z.uuid() }).partial().optional()]),
  handler: async ({ auth }, lookup = {}) => {
    const rows = await db
      .select({
        id: accounts.id,
        name: accounts.name,
        image: accounts.image,
        lat: riderPositions.lat,
        lng: riderPositions.lng,
        recordedAt: riderPositions.recordedAt,
      })
      .from(riderPositions)
      .innerJoin(accounts, eq(riderPositions.riderId, accounts.id))
      .where(
        and(
          gt(riderPositions.recordedAt, new Date(Date.now() - 30 * 60_000)),
          lookup.riderId ? eq(accounts.id, lookup.riderId) : undefined,
          auth.branchId ? eq(accounts.branchId, auth.branchId) : undefined
        )
      );
    if (!rows.length) return [];
    const open = await db
      .select({ riderId: orders.riderId, ref: orders.ref, status: orders.status, address: orders.address })
      .from(orders)
      .where(
        and(
          inArray(
            orders.riderId,
            rows.map((row) => row.id)
          ),
          inArray(orders.status, ["pending", "booked", "in_transit"])
        )
      );

    return rows.map((rider) => {
      const mine = open.filter((order) => order.riderId === rider.id);

      return { ...rider, openOrders: mine.length, inTransit: mine.filter((order) => order.status === "in_transit") };
    });
  },
});
