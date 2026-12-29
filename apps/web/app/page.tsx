"use client";

import Link from "next/link";

import { Button, SplashScreen, ThemeToggle } from "@9ja-doorstep/shared-ui";
import { ArrowRightIcon } from "@phosphor-icons/react";

export default function HomePage() {
  return (
    <main className="relative">
      <ThemeToggle className="absolute top-3 right-3" />
      <SplashScreen name="9ja Doorstep">
        <Button asChild size="lg">
          <Link href="/login">
            Sign in
            <ArrowRightIcon />
          </Link>
        </Button>
      </SplashScreen>
    </main>
  );
}
