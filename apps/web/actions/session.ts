"use server";

import { verify } from "@node-rs/argon2";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";

import { sha256, startSession } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, sessions } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { loginSchema } from "@/lib/schemas";
import { SESSION_COOKIE } from "@/lib/session-cookie";

export const login = actionHandler({
  roles: null,
  rateLimit: { max: 10, minutes: 5 },
  schema: z.tuple([loginSchema]),
  handler: async (_, { email, password }) => {
    const [account] = await db
      .select()
      .from(accounts)
      .where(and(eq(accounts.email, email), eq(accounts.isActive, true)));

    if (!account || !(await verify(account.passwordHash, password))) {
      throw new AppError("unauthorized", "Wrong email or password");
    }

    await startSession(account.id);

    return { role: account.role };
  },
});

export const logout = actionHandler({
  roles: null,
  handler: async () => {
    const jar = await cookies();
    const token = jar.get(SESSION_COOKIE)?.value;
    if (token) await db.delete(sessions).where(eq(sessions.tokenHash, sha256(token)));
    jar.delete(SESSION_COOKIE);
  },
});
