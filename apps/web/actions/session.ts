"use server";

import { verify } from "@node-rs/argon2";
import { and, eq, or } from "drizzle-orm";
import { cookies } from "next/headers";
import { z } from "zod";

import { randomToken, sha256 } from "@/actions/auth";
import { actionHandler } from "@/actions/handler";
import { db } from "@/db";
import { accounts, sessions } from "@/db/schema";
import { AppError } from "@/lib/action-handler";
import { phone } from "@/lib/from-table";
import { loginSchema } from "@/lib/schemas";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const DAYS_30 = 30 * 24 * 60 * 60 * 1000;

export const login = actionHandler({
  roles: null,
  rateLimit: { max: 10, minutes: 5 },
  schema: z.tuple([loginSchema]),
  handler: async (_, { identifier, password }) => {
    const value = identifier.trim().toLowerCase();
    const { data: number } = phone.safeParse(value);

    const [account] = await db
      .select()
      .from(accounts)
      .where(
        and(or(eq(accounts.email, value), number ? eq(accounts.phone, number) : undefined), eq(accounts.isActive, true))
      );

    if (!account || !(await verify(account.passwordHash, password))) {
      throw new AppError("unauthorized", "Wrong phone, email or password");
    }

    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + DAYS_30);
    await db.insert(sessions).values({ accountId: account.id, tokenHash: sha256(token), expiresAt });
    (await cookies()).set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });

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
