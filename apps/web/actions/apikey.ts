"use server";

import { and, desc, getTableColumns, isNull } from "drizzle-orm";
import { z } from "zod";

import { randomToken, sha256 } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { apiKeys } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { match } from "@/lib/query";

export const postApiKey = actionHandler({
  roles: ["admin", "merchant"],
  schema: z.tuple([z.object({ name: z.string().trim().min(1, "Name the key"), merchantId: z.uuid().optional() })]),
  handler: async ({ auth }, params) => {
    const merchantId = auth.merchantId ?? params.merchantId ?? null;
    const prefix = randomToken(6).replace(/[-_]/g, "a");
    const secret = randomToken(24);
    const mode = process.env.NODE_ENV === "production" ? "live" : "test";

    await db.insert(apiKeys).values({
      ...params,
      merchantId,
      role: merchantId ? "merchant" : "admin",
      keyPrefix: prefix,
      keyHash: sha256(secret),
      createdBy: auth.accountId,
    });

    return { key: `9jd_${mode}_${prefix}_${secret}` };
  },
});

export const retrieveApiKeys = actionHandler({
  roles: ["admin", "merchant"],
  schema: z.tuple([z.strictObject({ merchantId: z.uuid() }).partial().optional()]),
  handler: async ({ auth }, lookup = {}) => {
    const { keyHash: _, ...columns } = getTableColumns(apiKeys);

    return db
      .select(columns)
      .from(apiKeys)
      .where(and(...match(apiKeys, { ...lookup, ...(auth.merchantId && { merchantId: auth.merchantId }) })))
      .orderBy(desc(apiKeys.createdAt));
  },
});

export const putApiKey = actionHandler({
  roles: ["admin", "merchant"],
  schema: z.tuple([z.uuid(), z.object({ revokedAt: z.coerce.date() })]),
  handler: async ({ auth }, id, params) => {
    const [updated] = await db
      .update(apiKeys)
      .set(params)
      .where(
        and(
          ...match(apiKeys, { id, ...(auth.merchantId && { merchantId: auth.merchantId }) }),
          isNull(apiKeys.revokedAt)
        )
      )
      .returning({ id: apiKeys.id });
    if (!updated) throw new AppError("not_found", "Key not found");
  },
});
