import * as React from "react";

import { cn } from "cn";

import { RiderScene } from "./rider-scene";

type SplashScreenProps = React.ComponentProps<"div"> & { name: string };

export function SplashScreen({ name, className, children, ...props }: SplashScreenProps) {
  return (
    <div
      {...props}
      className={cn("flex min-h-dvh flex-col items-center justify-center gap-6 p-6 md:gap-10", className)}
    >
      <RiderScene className="max-w-3xl" />
      <h1 className="text-center font-display text-6xl motion-safe:animate-rise motion-safe:[animation-delay:0.35s] md:text-8xl">
        {name}
      </h1>
      {children}
    </div>
  );
}
