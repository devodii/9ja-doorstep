"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";

import { activeAccount, passwordMatches, sha256, startSession } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { sessions } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { loginSchema } from "@/lib/schemas";
import { SESSION_COOKIE } from "@/lib/session-cookie";

export const login = actionHandler({
  roles: null,
  rateLimit: { max: 10, minutes: 5 },
  schema: z.tuple([loginSchema]),
  handler: async (_, { email, password }) => {
    const account = await activeAccount(email);

    if (!account || !passwordMatches(password, account.passwordCipher)) {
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
