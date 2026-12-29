"use client";

import * as React from "react";

import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { useTheme } from "next-themes";

import { Button } from "../ui/button";

export function ThemeToggle(props: React.ComponentProps<typeof Button>) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Toggle theme"
      {...props}
      onClick={(e) => {
        const next = resolvedTheme === "dark" ? "light" : "dark";
        if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          return setTheme(next);
        }

        const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
        const x = left + width / 2;
        const y = top + height / 2;
        const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        const { style } = document.documentElement;
        style.setProperty("--theme-toggle-x", `${x}px`);
        style.setProperty("--theme-toggle-y", `${y}px`);
        style.setProperty("--theme-toggle-r", `${radius}px`);
        document.startViewTransition(() => setTheme(next));
      }}
    >
      <MoonIcon className="size-4.5 dark:hidden" />
      <SunIcon className="hidden size-4.5 dark:block" />
    </Button>
  );
}
