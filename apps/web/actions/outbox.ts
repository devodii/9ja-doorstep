import "server-only";

import { lookup } from "node:dns/promises";

import { and, asc, eq, inArray, isNull, lt, lte, sql } from "drizzle-orm";

import { db } from "@/db";
import { type EventData, accounts, branches, orderEvents, orders, outbox, webhookEndpoints } from "@/db/schema";
import { ALERTS, type Alert, type EventKind, type Visibility, WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/status";
import { lagos } from "@/lib/time";
import { signature } from "@/lib/webhook-signature";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Row = typeof outbox.$inferSelect;
type OrderEvent = { id: number; orderId: string; kind: EventKind; visibility: Visibility; data?: EventData };

const RETRY_MINUTES = [1, 5, 30, 120, 720];
const PRIVATE_ADDRESS = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|::1|f[cd]|fe80)/i;

function webhookType({ kind, visibility, data }: OrderEvent) {
  if (visibility === "internal" && kind === "comment") return;
  const type = {
    created: "order.created",
    assigned: "order.assigned",
    edited: "order.updated",
    comment: "order.comment",
    status: `order.${data?.to}`,
    call: "",
    attachment: "",
  }[kind];
  if (!type) return;

  return WEBHOOK_EVENTS.includes(type as WebhookEvent) ? (type as WebhookEvent) : "order.updated";
}

export async function fanOut(tx: Tx, event: OrderEvent) {
  const [found] = await tx
    .select({ order: orders, riderName: accounts.name })
    .from(orders)
    .leftJoin(accounts, eq(orders.riderId, accounts.id))
    .where(eq(orders.id, event.orderId));
  const { order, riderName } = found;
  const trackingUrl = `${process.env.APP_URL}/t/${order.trackingToken}`;

  if (event.kind === "status" && event.data?.to === "in_transit") {
    await tx.insert(outbox).values({
      eventId: event.id,
      channel: "sms",
      target: order.recipientPhone,
      payload: {
        text: `Your order ${order.ref} is on the way. Follow it: ${trackingUrl} or use code ${order.trackingCode}`,
      },
    });
  }

  const type = webhookType(event);
  if (!type) return;
  const endpoints = await tx
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.merchantId, order.merchantId), eq(webhookEndpoints.isActive, true)));
  const payload = {
    id: `evt_${event.id}`,
    type,
    createdAt: new Date().toISOString(),
    data: {
      ref: order.ref,
      externalRef: order.externalRef,
      status: order.status,
      reason: order.statusReason,
      note: order.statusNote,
      rider: riderName ? { name: riderName } : null,
      codAmount: order.codAmount,
      collectedAmount: order.collectedAmount,
      attempts: order.attempts,
      scheduledAt: order.scheduledAt,
      trackingUrl,
    },
  };
  const rows = endpoints
    .filter((endpoint) => endpoint.events.includes(type))
    .map((endpoint) => ({ eventId: event.id, channel: "webhook" as const, target: endpoint.id, payload }));
  if (rows.length) await tx.insert(outbox).values(rows);
}

export async function webhookSecret(id: string) {
  const [endpoint] = await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, id));

  return endpoint?.secret;
}

async function send(row: Row) {
  if (row.channel === "sms") {
    if (process.env.SMS_MODE === "live") throw new Error("No SMS provider is set up");
    return { mock: true };
  }

  const [endpoint] = await db.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, row.target));
  if (!endpoint) throw new Error("The endpoint was removed");

  const live = process.env.WEBHOOK_MODE === "live";
  if (live && process.env.NODE_ENV === "production") {
    const { protocol, hostname } = new URL(endpoint.url);
    const { address } = await lookup(hostname);
    if (protocol !== "https:" || PRIVATE_ADDRESS.test(address)) throw new Error("Use a public https address");
  }

  const body = JSON.stringify(row.payload);
  const url = live
    ? endpoint.url
    : `${process.env.APP_URL}/api/mock/webhook-sink?target=${encodeURIComponent(endpoint.url)}`;
  const response = await fetch(url, {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
    headers: {
      "Content-Type": "application/json",
      "X-9JD-Signature": signature(endpoint.secret, body),
      "X-9JD-Event": String(row.payload.type),
      "X-9JD-Delivery": String(row.id),
      "X-9JD-Endpoint": endpoint.id,
    },
    body,
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return { status: response.status };
}

export async function processOutbox() {
  const due = await db.transaction(async (tx) => {
    const rows = await tx
      .select()
      .from(outbox)
      .where(and(eq(outbox.status, "queued"), lte(outbox.nextAttemptAt, new Date())))
      .orderBy(asc(outbox.id))
      .limit(50)
      .for("update", { skipLocked: true });
    if (rows.length) {
      await tx
        .update(outbox)
        .set({ nextAttemptAt: new Date(Date.now() + 5 * 60_000) })
        .where(
          inArray(
            outbox.id,
            rows.map((row) => row.id)
          )
        );
    }

    return rows;
  });

  await Promise.all(
    due.map(async (row) => {
      const attempts = row.attempts + 1;
      const where = eq(outbox.id, row.id);
      try {
        const response = await send(row);
        await db
          .update(outbox)
          .set({ status: "sent", attempts, response, sentAt: new Date(), lastError: null })
          .where(where);
      } catch (e) {
        const wait = RETRY_MINUTES[row.attempts];
        await db
          .update(outbox)
          .set({
            status: wait ? "queued" : "dead",
            attempts,
            lastError: e instanceof Error ? e.message : String(e),
            nextAttemptAt: new Date(Date.now() + (wait ?? 0) * 60_000),
          })
          .where(where);
      }
    })
  );

  return due.length;
}

export async function raiseAlerts() {
  const now = new Date();
  const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000);
  const clock = lagos(now).toTimeString().slice(0, 8);
  const open = await db
    .select({ id: branches.id })
    .from(branches)
    .where(and(lte(branches.opensAt, clock), sql`${branches.closesAt} > ${clock}`));
  const never = (kind: EventKind) =>
    sql`not exists (select 1 from ${orderEvents} where ${orderEvents.orderId} = ${orders.id} and ${orderEvents.kind} = ${kind})`;

  const conditions: Record<Alert, ReturnType<typeof and>> = {
    no_rider: and(
      isNull(orders.riderId),
      sql`${orders.deadlineAt} between ${now.toISOString()} and ${ago(-30).toISOString()}`
    ),
    not_called: open.length
      ? and(
          lt(orders.createdAt, ago(30)),
          never("call"),
          inArray(
            orders.branchId,
            open.map((branch) => branch.id)
          )
        )
      : sql`false`,
    long_trip: sql`(select max(${orderEvents.createdAt}) from ${orderEvents} where ${orderEvents.orderId} = ${orders.id} and ${orderEvents.data}->>'to' = 'in_transit') < ${ago(180).toISOString()}`,
  };

  let raised = 0;
  for (const [alert, condition] of Object.entries(conditions) as [Alert, ReturnType<typeof and>][]) {
    const rows = await db
      .update(orders)
      .set({
        meta: sql`jsonb_set(${orders.meta}, '{alerts}', coalesce(${orders.meta}->'alerts', '{}'::jsonb) || jsonb_build_object(${alert}::text, ${now.toISOString()}::text))`,
      })
      .where(
        and(inArray(orders.status, ALERTS[alert].statuses), sql`${orders.meta}->'alerts'->>${alert} is null`, condition)
      )
      .returning({ id: orders.id });
    raised += rows.length;
  }

  return raised;
}
