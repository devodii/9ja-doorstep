"use client";

import * as React from "react";

import { cn } from "cn";

import { RiderScene } from "./rider-scene";
import { ThemeToggle } from "./theme-toggle";

type IntroLayoutProps = React.ComponentProps<"main"> & { name: string; scene?: React.ReactNode };

export function IntroLayout({ name, scene, className, children, ...props }: IntroLayoutProps) {
  return (
    <main
      {...props}
      className={cn(
        "relative grid min-h-dvh grid-cols-1 content-start overflow-x-clip lg:grid-cols-[1.1fr_1fr] lg:content-stretch motion-safe:lg:animate-intro-split",
        className
      )}
    >
      <ThemeToggle className="absolute top-3 right-3 z-10" />
      <section className="flex min-w-0 flex-col items-center justify-center gap-2 overflow-hidden border-b bg-muted/50 px-6 pt-12 pb-6 motion-safe:animate-intro-stack lg:sticky lg:top-0 lg:h-dvh lg:gap-8 lg:border-r lg:border-b-0 motion-safe:lg:animate-none">
        <div className="flex aspect-400/190 w-full max-w-xs flex-col justify-end lg:max-w-2xl">
          {scene ?? <RiderScene />}
        </div>
        <p className="font-display text-4xl whitespace-nowrap lg:text-7xl">{name}</p>
      </section>
      <section className="flex min-w-0 items-center justify-center overflow-hidden motion-safe:animate-intro-form">
        <div className="w-full max-w-md min-w-80 space-y-6 px-6 py-8">{children}</div>
      </section>
    </main>
  );
}
