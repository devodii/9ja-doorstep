import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RiderScene, ThemeToggle } from "@9ja-doorstep/shared-ui";

import { resolvePrincipal } from "@/actions/auth";
import { ROLE_HOME } from "@/lib/status";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const auth = await resolvePrincipal();
  if (auth) redirect(ROLE_HOME[auth.role]);
  const { next } = await searchParams;

  return (
    <main className="relative grid min-h-dvh content-start lg:grid-cols-[1.1fr_1fr] lg:content-stretch">
      <ThemeToggle className="absolute top-3 right-3 z-10" />
      <section className="flex flex-col items-center justify-center gap-2 overflow-hidden border-b bg-muted/50 px-6 pt-12 pb-6 lg:gap-8 lg:border-r lg:border-b-0">
        <RiderScene className="max-w-xs lg:max-w-2xl" />
        <p className="font-display text-4xl lg:text-7xl">9ja Doorstep</p>
        <p className="hidden text-lg text-muted-foreground lg:block">Every parcel, every naira, accounted for.</p>
      </section>
      <section className="flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-4xl">Welcome back</h1>
            <p className="text-muted-foreground">Sign in with your phone number or email.</p>
          </div>
          <LoginForm next={next?.startsWith("/") && !next.startsWith("//") ? next : undefined} />
        </div>
      </section>
    </main>
  );
}
