"use server";

import { type SQL, and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { type Principal, ownOrders, randomToken, seesInternal } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { fanOut } from "@/actions/notify";
import { db } from "@/db";
import {
  type EventData,
  type Order,
  branches,
  merchants,
  orderEvents,
  orders,
  riderPositions,
  accounts,
  reasons,
  products,
  stockMovements,
  zones,
} from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { phone } from "@/lib/formats";
import { match, pageWindow } from "@/lib/query";
import {
  zComment,
  zEventFilters,
  zOrderFilters,
  zOrder,
  zOrderPatch,
  zStatusChange,
  zAssignment,
} from "@/lib/api/zod.gen";
import type { OrderFilters } from "@/lib/api";
import {
  type EventKind,
  type View,
  VIEWS,
  type Visibility,
  EDITABLE_WHILE,
  STATUS_TARGETS,
  canTransition,
  validateReason,
} from "@/lib/status";
import { lagosDayRange } from "@/lib/time";
import { z } from "zod";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const searchText = sql`(${orders.ref} || ' ' || coalesce(${orders.externalRef}, '') || ' ' || coalesce(${orders.recipientName}, '') || ' ' || ${orders.recipientPhone})`;

function conditions(owned: SQL | undefined, { view, ...rest }: OrderFilters) {
  const f: OrderFilters = { ...(view ? VIEWS[view].filter : {}), ...rest };
  const today = lagosDayRange();
  const phoneDigits = f.q?.replace(/[\s\-+]/g, "");
  const term = phoneDigits && /^\d{6,}$/.test(phoneDigits) ? phoneDigits.replace(/^(234|0)/, "") : f.q?.trim();

  return and(
    owned,
    ...match(orders, {
      ref: f.ref,
      id: f.ids,
      status: f.status,
      riderId: f.riderId,
      merchantId: f.merchantId,
      zoneId: f.zoneId,
      source: f.source,
      isUrgent: f.urgent,
      externalRef: f.externalRef,
      settlementId: f.settlementId,
      recipientPhone: f.phone ? (phone.safeParse(f.phone).data ?? f.phone) : undefined,
    }),
    f.reason === "any" ? isNotNull(orders.statusReason) : undefined,
    f.reason === "none" ? isNull(orders.statusReason) : undefined,
    Array.isArray(f.reason) && f.reason.length ? inArray(orders.statusReason, f.reason) : undefined,
    f.settled === undefined ? undefined : f.settled ? isNotNull(orders.settlementId) : isNull(orders.settlementId),
    f.due === "today"
      ? or(
          and(gte(orders.scheduledAt, today.start), lt(orders.scheduledAt, today.end)),
          and(gte(orders.deadlineAt, today.start), lt(orders.deadlineAt, today.end))
        )
      : undefined,
    f.due === "overdue" ? lt(orders.deadlineAt, new Date()) : undefined,
    f.createdFrom ? gte(orders.createdAt, lagosDayRange(f.createdFrom).start) : undefined,
    f.createdTo ? lt(orders.createdAt, lagosDayRange(f.createdTo).end) : undefined,
    f.scheduledFrom ? gte(orders.scheduledAt, lagosDayRange(f.scheduledFrom).start) : undefined,
    f.scheduledTo ? lt(orders.scheduledAt, lagosDayRange(f.scheduledTo).end) : undefined,
    f.updatedFrom ? gte(orders.updatedAt, lagosDayRange(f.updatedFrom).start) : undefined,
    f.deliveredOn ? gte(orders.deliveredAt, lagosDayRange(f.deliveredOn).start) : undefined,
    f.deliveredOn ? lt(orders.deliveredAt, lagosDayRange(f.deliveredOn).end) : undefined,
    term ? ilike(searchText, `%${term}%`) : undefined
  );
}

export const retrieveOrders = actionHandler({
  api: { method: "GET", path: "/orders", summary: "List orders" },
  schema: z.tuple([zOrderFilters.optional()]),
  handler: async ({ auth }, filters = {}) => {
    const page = pageWindow(filters);
    const column = {
      deadline: orders.deadlineAt,
      scheduled: orders.scheduledAt,
      created: orders.createdAt,
      zone: zones.name,
    }[filters.sort?.by ?? "created"];
    const direction = (filters.sort ? filters.sort.desc : true) ? desc : asc;

    const rows = await db
      .select({
        order: orders,
        merchantName: merchants.name,
        zoneName: zones.name,
        rider: { id: accounts.id, name: accounts.name, image: accounts.image, phone: accounts.phone },
        position: { lat: riderPositions.lat, lng: riderPositions.lng, recordedAt: riderPositions.recordedAt },
      })
      .from(orders)
      .innerJoin(merchants, eq(orders.merchantId, merchants.id))
      .leftJoin(zones, eq(orders.zoneId, zones.id))
      .leftJoin(accounts, eq(orders.riderId, accounts.id))
      .leftJoin(riderPositions, eq(orders.riderId, riderPositions.riderId))
      .where(conditions(ownOrders(auth), filters))
      .orderBy(sql`${direction(column)} nulls last`, desc(orders.createdAt))
      .limit(page.limit)
      .offset(page.offset);

    return page.toPage(
      rows.map(({ order, rider, position, ...names }) => ({
        ...order,
        ...names,
        position:
          order.status === "in_transit" || (auth.role !== "merchant" && order.status !== "delivered") ? position : null,
        rider: rider?.id ? { ...rider, phone: auth.role === "merchant" ? null : rider.phone } : null,
      }))
    );
  },
});

export const retrieveOrderCounts = actionHandler({
  schema: z.tuple([z.array(zOrderFilters.shape.view.unwrap())]),
  handler: async ({ auth }, views) => {
    const selection = Object.fromEntries(
      views.map((view) => [
        view,
        sql<number>`count(*) filter (where ${conditions(ownOrders(auth), { view }) ?? sql`true`})`.mapWith(Number),
      ])
    );
    const [counts] = await db.select(selection).from(orders);

    return counts as Partial<Record<View, number>>;
  },
});

async function record(
  tx: Tx,
  auth: Principal,
  orderId: string,
  kind: EventKind,
  event: { visibility?: Visibility; body?: string | null; data?: EventData } = {}
) {
  const [inserted] = await tx
    .insert(orderEvents)
    .values({ orderId, kind, actorId: auth.accountId, actorLabel: auth.label, ...event })
    .returning();
  await fanOut(tx, { ...inserted, data: event.data });
}

async function lockOrder(tx: Tx, auth: Principal, ref: string) {
  const [order] = await tx
    .select()
    .from(orders)
    .where(and(eq(orders.ref, ref), ownOrders(auth)))
    .for("update");
  if (!order) throw new AppError("not_found", "Order not found");

  return order;
}

export const postOrder = actionHandler({
  api: { method: "POST", path: "/orders", summary: "Create an order" },
  roles: ["admin", "staff", "merchant"],
  schema: z.tuple([zOrder]),
  idempotent: true,
  handler: async ({ auth }, { internalNote, ...data }) => {
    const merchantId = auth.role === "merchant" ? auth.merchantId! : data.merchantId;
    if (!merchantId) throw new AppError("validation_failed", "Pick a merchant");

    return db.transaction(async (tx) => {
      if (data.externalRef) {
        const [existing] = await tx
          .select()
          .from(orders)
          .where(and(eq(orders.merchantId, merchantId), eq(orders.externalRef, data.externalRef)));
        if (existing) return { ...existing, duplicate: true };
      }

      const [zone] = data.zoneId ? await tx.select().from(zones).where(eq(zones.id, data.zoneId)) : [];
      const branchId = auth.branchId ?? zone?.branchId ?? data.branchId;
      const [branch] = await tx
        .select()
        .from(branches)
        .where(and(eq(branches.isActive, true), ...match(branches, { id: branchId })))
        .limit(1);
      if (!branch) throw new AppError("validation_failed", "No active branch for this order");

      const [{ next }] = (await tx.execute(sql`select nextval('order_ref_seq') as next`)).rows as { next: string }[];
      const staffFee = auth.role === "merchant" ? undefined : data.deliveryFee;

      const [order] = await tx
        .insert(orders)
        .values({
          ...data,
          merchantId,
          branchId: branch.id,
          ref: `${branch.code}-${next.padStart(6, "0")}`,
          source: auth.kind === "api_key" ? "api" : "web",
          deliveryFee: staffFee ?? zone?.deliveryFee ?? null,
          trackingToken: randomToken(18),
        })
        .returning();

      await record(tx, auth, order.id, "created", { visibility: "public" });
      if (internalNote && seesInternal(auth)) {
        await record(tx, auth, order.id, "comment", { visibility: "internal", body: internalNote });
      }

      return { ...order, duplicate: false };
    });
  },
});

export const putOrder = actionHandler({
  api: { method: "PATCH", path: "/orders/{ref}", summary: "Edit an order" },
  roles: ["admin", "staff", "merchant"],
  schema: z.tuple([z.string(), zOrderPatch]),
  handler: async ({ auth }, ref, data) =>
    db.transaction(async (tx) => {
      if (auth.role === "merchant") delete data.deliveryFee;
      const order = await lockOrder(tx, auth, ref);
      if (EDITABLE_WHILE[auth.role]?.includes(order.status) === false) {
        throw new AppError("forbidden", "This order can no longer be edited");
      }

      const changes = (Object.keys(data) as (keyof typeof data)[])
        .map((field) => ({ field, old: order[field as keyof Order] ?? null, new: data[field] ?? null }))
        .filter((change) => JSON.stringify(change.old) !== JSON.stringify(change.new));
      if (!changes.length) return order;
      if (order.settlementId && changes.some((c) => c.field === "codAmount" || c.field === "deliveryFee")) {
        throw new AppError("conflict", "Amounts on a settled order can't change");
      }

      const [updated] = await tx
        .update(orders)
        .set({
          ...Object.fromEntries(changes.map((c) => [c.field, c.new])),
          ...(changes.some((c) => c.field === "address" || c.field === "zoneId") && { lat: null, lng: null }),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();
      await record(tx, auth, order.id, "edited", { data: { changes } });

      return updated;
    }),
});

export const setStatus = actionHandler({
  api: { method: "POST", path: "/orders/{ref}/status", summary: "Change the status" },
  schema: z.tuple([z.string(), zStatusChange]),
  idempotent: true,
  handler: async ({ auth }, ref, next) =>
    db.transaction(async (tx) => {
      const order = await lockOrder(tx, auth, ref);
      const reason = next.statusReason ?? null;
      const note = next.statusNote || null;
      const sameStatus = next.status === order.status;
      const blocked =
        STATUS_TARGETS[auth.role]?.includes(next.status) === false ||
        EDITABLE_WHILE[auth.role]?.includes(order.status) === false;
      if (blocked) throw new AppError("forbidden", "You can't do that");

      const unchanged = sameStatus && reason === order.statusReason && note === order.statusNote;
      const closed = order.status === "delivered" || order.status === "cancelled";
      if (sameStatus ? unchanged || closed : !canTransition(order.status, next.status)) {
        throw new AppError("invalid_transition", `Can't move from ${order.status} to ${next.status}`);
      }

      const custom = await tx.select().from(reasons).where(eq(reasons.status, next.status));
      const problem = validateReason(
        next.status,
        reason,
        custom.map((row) => row.code)
      );
      if (problem) throw new AppError(problem, problem === "reason_required" ? "Pick a reason" : "Unknown reason");

      const starting = !sameStatus && next.status === "in_transit";
      if (starting && !order.riderId) throw new AppError("validation_failed", "Assign a rider first");

      const delivering = next.status === "delivered";
      const collectedAmount = delivering ? (next.collectedAmount ?? order.codAmount) : null;
      const paymentMethod = delivering ? (next.paymentMethod ?? "cash") : null;

      const [updated] = await tx
        .update(orders)
        .set({
          status: next.status,
          statusReason: reason,
          statusNote: note,
          attempts: starting ? order.attempts + 1 : order.attempts,
          scheduledAt: next.scheduledAt ?? order.scheduledAt,
          collectedAmount,
          paymentMethod,
          deliveredAt: delivering ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();

      if (delivering) await takeFromStock(tx, auth, order);

      await record(tx, auth, order.id, "status", {
        visibility: "public",
        body: note,
        data: { from: order.status, to: next.status, reason, collectedAmount, paymentMethod },
      });

      return updated;
    }),
});

async function takeFromStock(tx: Tx, auth: Principal, order: Order) {
  const stocked = await tx.select().from(products).where(eq(products.merchantId, order.merchantId));
  const movements = order.items.flatMap(({ name, qty }) => {
    const product = stocked.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());

    return product
      ? [
          {
            productId: product.id,
            branchId: order.branchId,
            qty: -qty,
            kind: "delivered" as const,
            orderId: order.id,
            createdBy: auth.accountId,
          },
        ]
      : [];
  });
  if (movements.length) await tx.insert(stockMovements).values(movements);
}

export const assignRider = actionHandler({
  api: { method: "POST", path: "/orders/{ref}/assign", summary: "Assign or unassign a rider" },
  roles: ["admin", "staff"],
  schema: z.tuple([z.string(), zAssignment]),
  handler: async ({ auth }, ref, { riderId }) =>
    db.transaction(async (tx) => {
      const order = await lockOrder(tx, auth, ref);
      if (order.riderId === riderId) return order;

      const [rider] = riderId
        ? await tx
            .select()
            .from(accounts)
            .where(and(...match(accounts, { id: riderId, role: "rider", isActive: true, branchId: order.branchId })))
        : [];
      if (riderId && !rider) throw new AppError("validation_failed", "Pick an active rider from this branch");

      const [previous] = order.riderId ? await tx.select().from(accounts).where(eq(accounts.id, order.riderId)) : [];
      const [updated] = await tx
        .update(orders)
        .set({ riderId, updatedAt: new Date() })
        .where(eq(orders.id, order.id))
        .returning();
      await record(tx, auth, order.id, "assigned", {
        data: { from: previous?.name ?? null, to: rider?.name ?? null, fromId: order.riderId, toId: riderId },
      });

      return updated;
    }),
});

export const postComment = actionHandler({
  api: { method: "POST", path: "/orders/{ref}/comments", summary: "Comment on an order" },
  schema: z.tuple([z.string(), zComment]),
  idempotent: true,
  handler: async ({ auth }, ref, { body, visibility = "merchant" }) =>
    db.transaction(async (tx) => {
      const order = await lockOrder(tx, auth, ref);
      const allowed = seesInternal(auth) ? visibility : "merchant";
      await record(tx, auth, order.id, "comment", { visibility: allowed, body });
      if (auth.role === "merchant") {
        await tx.update(orders).set({ hasUnreadMerchantComment: true }).where(eq(orders.id, order.id));
      }
    }),
});

export const postCall = actionHandler({
  schema: z.tuple([z.string(), z.string().max(20)]),
  handler: async ({ auth }, ref, phone) =>
    db.transaction(async (tx) => {
      const order = await lockOrder(tx, auth, ref);
      await record(tx, auth, order.id, "call", { data: { phone } });
    }),
});

export const markOrderRead = actionHandler({
  roles: ["admin", "staff"],
  schema: z.tuple([z.string()]),
  handler: async ({ auth }, ref) => {
    await db
      .update(orders)
      .set({ hasUnreadMerchantComment: false })
      .where(and(eq(orders.ref, ref), ownOrders(auth)));
  },
});

export const retrieveEvents = actionHandler({
  api: { method: "GET", path: "/events", summary: "List events after a cursor" },
  schema: z.tuple([zEventFilters.optional()]),
  handler: async ({ auth }, filters = {}) => {
    if (!filters.ref && filters.after === undefined) {
      const [{ latest }] = await db
        .select({ latest: sql<number>`coalesce(max(${orderEvents.id}), 0)`.mapWith(Number) })
        .from(orderEvents);
      return { data: [], nextCursor: latest };
    }

    const data = await db
      .select({ event: orderEvents, orderRef: orders.ref })
      .from(orderEvents)
      .innerJoin(orders, eq(orderEvents.orderId, orders.id))
      .where(
        and(
          ownOrders(auth),
          seesInternal(auth) ? undefined : inArray(orderEvents.visibility, ["merchant", "public"]),
          filters.ref ? eq(orders.ref, filters.ref) : undefined,
          filters.after === undefined ? undefined : sql`${orderEvents.id} > ${filters.after}`
        )
      )
      .orderBy(asc(orderEvents.id))
      .limit(200);

    return {
      data: data.map(({ event, orderRef }) => ({ ...event, orderRef })),
      nextCursor: data.at(-1)?.event.id ?? filters.after ?? 0,
    };
  },
});

export const retrieveOrder = actionHandler({
  api: { method: "GET", path: "/orders/{ref}", summary: "Get an order" },
  schema: z.tuple([z.string()]),
  handler: async (_, ref) => {
    const [order] = (await retrieveOrders({ ref })).data;
    if (!order) throw new AppError("not_found", "Order not found");

    return order;
  },
});

export const retrieveOrderEvents = actionHandler({
  api: { method: "GET", path: "/orders/{ref}/events", summary: "List the events of an order" },
  schema: z.tuple([z.string()]),
  handler: async (_, ref) => {
    await retrieveOrder(ref);
    return retrieveEvents({ ref });
  },
});
