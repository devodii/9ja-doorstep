"use server";

import { APIError } from "better-auth";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";

import { auth } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { zLogin } from "@/lib/api/zod.gen";

export const login = actionHandler({
  roles: null,
  rateLimit: { max: 30, minutes: 5 },
  schema: z.tuple([zLogin]),
  handler: async (_, body) => {
    try {
      const { user } = await auth.api.signInEmail({ body, headers: await headers() });
      const [{ role }] = await db.select().from(accounts).where(eq(accounts.id, user.id));

      return { role };
    } catch (e) {
      if (e instanceof APIError) throw new AppError("unauthorized", "Wrong email or password");
      throw e;
    }
  },
});

export const logout = actionHandler({
  roles: null,
  handler: async () => {
    await auth.api.signOut({ headers: await headers() });
  },
});
