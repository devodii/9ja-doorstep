import Link from "next/link";

import { RiderScene, ThemeToggle } from "@9ja-doorstep/shared-ui";

export function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-4 p-4">
      <header className="flex items-center justify-between">
        <Link href="/find" className="flex items-center gap-2">
          <RiderScene mark still aria-hidden className="size-8" />
          <span className="font-display text-2xl">9ja Doorstep</span>
        </Link>
        <ThemeToggle />
      </header>
      <main className="space-y-4">{children}</main>
    </div>
  );
}
