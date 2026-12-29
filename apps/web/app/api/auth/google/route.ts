import { OAuth2Client } from "google-auth-library";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { activeAccount, randomToken, startSession } from "@/actions/auth";
import { ROLE_HOME } from "@/lib/status";

const STATE_COOKIE = "9jd_oauth_state";

export async function GET(req: NextRequest) {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url));
  if (!clientId || !clientSecret) return to("/login?error=google_unconfigured");

  const client = new OAuth2Client(clientId, clientSecret, new URL("/api/auth/google", req.url).toString());
  const jar = await cookies();
  const code = req.nextUrl.searchParams.get("code");

  if (!code) {
    if (req.nextUrl.searchParams.has("error")) return to("/login?error=google_failed");
    const state = randomToken();
    jar.set(STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600,
    });

    return NextResponse.redirect(client.generateAuthUrl({ scope: ["openid", "email", "profile"], state }));
  }

  const state = jar.get(STATE_COOKIE)?.value;
  jar.delete(STATE_COOKIE);
  if (!state || state !== req.nextUrl.searchParams.get("state")) return to("/login?error=google_failed");

  try {
    const { tokens } = await client.getToken(code);
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token!, audience: clientId });
    const profile = ticket.getPayload();
    if (!profile?.email || !profile.email_verified) return to("/login?error=google_failed");

    const account = await activeAccount(profile.email);
    if (!account || account.role === "merchant") return to("/login?error=no_account");
    await startSession(account.id);

    return to(ROLE_HOME[account.role]);
  } catch (e) {
    console.error("[google sign-in]", e);
    return to("/login?error=google_failed");
  }
}
