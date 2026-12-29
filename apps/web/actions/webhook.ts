"use server";

import { type SQL, and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { type Principal, randomToken } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { outbox, webhookEndpoints } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { zOutboxFilters, zWebhook, zWebhookPatch } from "@/lib/api/zod.gen";
import type { OutboxFilters } from "@/lib/api";
import { match, pageWindow } from "@/lib/query";

const ROLES = ["admin", "merchant"] satisfies Principal["role"][];

const owned = ({ merchantId }: Principal) => (merchantId ? eq(webhookEndpoints.merchantId, merchantId) : undefined);

async function findEndpoint(auth: Principal, id: string) {
  const [endpoint] = await db
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.id, id), owned(auth)));
  if (!endpoint) throw new AppError("not_found", "Endpoint not found");

  return endpoint;
}

async function deliveries(auth: Principal, filters: OutboxFilters, extra?: SQL) {
  const page = pageWindow(filters);
  const mine = auth.merchantId
    ? inArray(
        outbox.target,
        (await db.select().from(webhookEndpoints).where(owned(auth))).map((endpoint) => endpoint.id)
      )
    : undefined;
  const rows = await db
    .select()
    .from(outbox)
    .where(and(mine, extra, ...match(outbox, { status: filters.status, channel: filters.channel })))
    .orderBy(desc(outbox.id))
    .limit(page.limit)
    .offset(page.offset);

  return page.toPage(rows);
}

export const retrieveWebhooks = actionHandler({
  api: { method: "GET", path: "/webhooks", summary: "List webhook endpoints" },
  roles: ROLES,
  schema: z.tuple([z.strictObject({ merchantId: z.uuid() }).partial().optional()]),
  handler: async ({ auth }, lookup = {}) => {
    const rows = await db
      .select()
      .from(webhookEndpoints)
      .where(and(owned(auth), ...match(webhookEndpoints, lookup)))
      .orderBy(desc(webhookEndpoints.createdAt));

    return rows.map(({ secret: _, ...endpoint }) => endpoint);
  },
});

export const retrieveWebhookSecret = actionHandler({
  roles: ROLES,
  schema: z.tuple([z.uuid()]),
  handler: async ({ auth }, id) => (await findEndpoint(auth, id)).secret,
});

export const postWebhook = actionHandler({
  api: { method: "POST", path: "/webhooks", summary: "Add a webhook endpoint" },
  roles: ROLES,
  schema: z.tuple([zWebhook]),
  handler: async ({ auth }, { url, events, merchantId }) => {
    const owner = auth.merchantId ?? merchantId;
    if (!owner) throw new AppError("validation_failed", "Pick a merchant");
    const secret = `whsec_${randomToken(24)}`;
    const [endpoint] = await db.insert(webhookEndpoints).values({ merchantId: owner, url, events, secret }).returning();

    return endpoint;
  },
});

export const putWebhook = actionHandler({
  api: { method: "PATCH", path: "/webhooks/{id}", summary: "Change a webhook endpoint" },
  roles: ROLES,
  schema: z.tuple([z.uuid(), zWebhookPatch]),
  handler: async ({ auth }, id, patch) => {
    await findEndpoint(auth, id);
    await db.update(webhookEndpoints).set(patch).where(eq(webhookEndpoints.id, id));
  },
});

export const deleteWebhook = actionHandler({
  api: { method: "DELETE", path: "/webhooks/{id}", summary: "Remove a webhook endpoint" },
  roles: ROLES,
  schema: z.tuple([z.uuid()]),
  handler: async ({ auth }, id) => {
    await findEndpoint(auth, id);
    await db.delete(webhookEndpoints).where(eq(webhookEndpoints.id, id));
  },
});

export const testWebhook = actionHandler({
  roles: ROLES,
  schema: z.tuple([z.uuid()]),
  handler: async ({ auth }, id) => {
    const endpoint = await findEndpoint(auth, id);
    await db.insert(outbox).values({
      channel: "webhook",
      target: endpoint.id,
      payload: { id: `evt_test_${randomToken(6)}`, type: "test.ping", createdAt: new Date().toISOString(), data: {} },
    });
  },
});

export const retrieveDeliveries = actionHandler({
  roles: ROLES,
  schema: z.tuple([zOutboxFilters.optional()]),
  handler: async ({ auth }, filters = {}) => deliveries(auth, filters),
});

export const retrieveWebhookDeliveries = actionHandler({
  api: { method: "GET", path: "/webhooks/{id}/deliveries", summary: "List deliveries of an endpoint" },
  roles: ROLES,
  schema: z.tuple([z.uuid()]),
  handler: async ({ auth }, id) => {
    await findEndpoint(auth, id);

    return deliveries(auth, { limit: 100 }, eq(outbox.target, id));
  },
});

export const resendDelivery = actionHandler({
  roles: ROLES,
  schema: z.tuple([z.number().int()]),
  handler: async ({ auth }, id) => {
    const [row] = await db.select().from(outbox).where(eq(outbox.id, id));
    if (!row) throw new AppError("not_found", "Delivery not found");
    if (auth.merchantId) await findEndpoint(auth, row.target);
    await db
      .update(outbox)
      .set({ status: "queued", attempts: 0, nextAttemptAt: new Date(), lastError: null })
      .where(eq(outbox.id, id));
  },
});
