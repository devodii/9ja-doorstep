import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { IntroLayout } from "@9ja-doorstep/shared-ui";

import { resolvePrincipal } from "@/actions/auth";
import { ROLE_HOME } from "@/lib/status";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const NO_ACCOUNT = "There's no staff or rider account for that Google email. Ask your admin to add you.";
const ERRORS: Record<string, string> = { signup_disabled: NO_ACCOUNT, unable_to_create_session: NO_ACCOUNT };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const auth = await resolvePrincipal();
  if (auth) redirect(ROLE_HOME[auth.role]);
  const { next, error } = await searchParams;

  return (
    <IntroLayout name="9ja Doorstep">
      <h1 className="font-display text-4xl">Welcome back</h1>
      <LoginForm
        next={next?.startsWith("/") && !next.startsWith("//") ? next : undefined}
        error={error ? (ERRORS[error] ?? "Google sign in didn't go through. Try again.") : undefined}
      />
    </IntroLayout>
  );
}
