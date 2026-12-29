"use server";

import { and, asc, eq, or } from "drizzle-orm";
import { z } from "zod";

import { tripFor } from "@/actions/geo";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, merchants, orderEvents, orders, riderPositions, zones } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { phone } from "@/lib/formats";

const LIMIT = { max: 200, minutes: 10 };

export const trackOrder = actionHandler({
  api: { method: "GET", path: "/track/{token}", summary: "Public tracking" },
  roles: null,
  rateLimit: LIMIT,
  schema: z.tuple([z.string().max(64)]),
  handler: async (_, token) => {
    const [found] = await db
      .select({
        order: orders,
        merchantName: merchants.name,
        zoneName: zones.name,
        rider: accounts,
        position: riderPositions,
      })
      .from(orders)
      .innerJoin(merchants, eq(orders.merchantId, merchants.id))
      .leftJoin(zones, eq(orders.zoneId, zones.id))
      .leftJoin(accounts, eq(orders.riderId, accounts.id))
      .leftJoin(riderPositions, eq(orders.riderId, riderPositions.riderId))
      .where(eq(orders.trackingToken, token));
    if (!found) throw new AppError("not_found", "We can't find that order");

    const { order, rider, merchantName, zoneName } = found;
    const moving = order.status === "in_transit";
    const position = moving ? found.position : null;
    const events = await db
      .select()
      .from(orderEvents)
      .where(and(eq(orderEvents.orderId, order.id), eq(orderEvents.visibility, "public")))
      .orderBy(asc(orderEvents.id));

    return {
      ref: order.ref,
      status: order.status,
      merchantName,
      address: order.address,
      zoneName,
      items: order.items,
      image: order.image,
      codAmount: order.codAmount,
      scheduledAt: order.scheduledAt,
      rider: moving && rider ? { name: rider.name.split(" ")[0], image: rider.image, phone: rider.phone } : null,
      position: position && { lat: position.lat, lng: position.lng, recordedAt: position.recordedAt },
      trip: position ? await tripFor(order, zoneName, position) : null,
      events: events.map(({ id, kind, data, createdAt }) => ({
        id,
        kind,
        data: { to: data.to },
        body: null,
        visibility: "public" as const,
        actorLabel: "",
        createdAt,
      })),
    };
  },
});

export const findOrder = actionHandler({
  roles: null,
  rateLimit: { max: 10, minutes: 10 },
  schema: z.tuple([z.object({ ref: z.string().trim().toUpperCase().max(20), phone })]),
  handler: async (_, lookup) => {
    const [order] = await db
      .select({ token: orders.trackingToken })
      .from(orders)
      .where(
        and(
          eq(orders.ref, lookup.ref),
          or(eq(orders.recipientPhone, lookup.phone), eq(orders.recipientPhone2, lookup.phone))
        )
      );
    if (!order) throw new AppError("not_found", "No order matches that number and reference");

    return order;
  },
});
