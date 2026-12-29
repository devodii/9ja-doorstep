import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RiderScene, ThemeToggle } from "@9ja-doorstep/shared-ui";

import { resolvePrincipal } from "@/actions/auth";
import { ROLE_HOME } from "@/lib/status";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  no_account: "There's no staff or rider account for that Google email. Ask your admin to add you.",
  google_failed: "Google sign in didn't go through. Try again.",
  google_unconfigured: "Google sign in isn't set up on this server yet.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const auth = await resolvePrincipal();
  if (auth) redirect(ROLE_HOME[auth.role]);
  const { next, error } = await searchParams;

  return (
    <main className="relative grid min-h-dvh grid-cols-1 content-start overflow-hidden lg:grid-cols-[1.1fr_1fr] lg:content-stretch motion-safe:lg:animate-intro-split">
      <ThemeToggle className="absolute top-3 right-3 z-10" />
      <section className="flex min-w-0 flex-col items-center justify-center gap-2 overflow-hidden border-b bg-muted/50 px-6 pt-12 pb-6 motion-safe:animate-intro-stack lg:gap-8 lg:border-r lg:border-b-0 motion-safe:lg:animate-none">
        <RiderScene className="max-w-xs lg:max-w-2xl" />
        <p className="font-display text-4xl whitespace-nowrap lg:text-7xl">9ja Doorstep</p>
      </section>
      <section className="flex min-w-0 items-center justify-center overflow-hidden motion-safe:animate-intro-form">
        <div className="w-full max-w-md min-w-80 space-y-6 px-6 py-8">
          <h1 className="font-display text-4xl">Welcome back</h1>
          <LoginForm
            next={next?.startsWith("/") && !next.startsWith("//") ? next : undefined}
            error={error ? ERRORS[error] : undefined}
          />
        </div>
      </section>
    </main>
  );
}
