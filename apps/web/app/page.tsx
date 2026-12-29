"use client";

import { EmptyState, ThemeToggle } from "@9ja-doorstep/shared-ui";
import { MopedIcon } from "@phosphor-icons/react";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col">
      <header className="flex justify-end p-3">
        <ThemeToggle />
      </header>
      <EmptyState
        className="flex-1 justify-center"
        icon={MopedIcon}
        tone="success"
        title="9ja Doorstep"
        description="Cash on delivery, last mile, Port Harcourt."
      />
    </main>
  );
}
