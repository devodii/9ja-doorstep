"use client";

import { SplashScreen, ThemeToggle } from "@9ja-doorstep/shared-ui";

export default function HomePage() {
  return (
    <main className="relative">
      <ThemeToggle className="absolute top-3 right-3" />
      <SplashScreen name="9ja Doorstep" />
    </main>
  );
}
