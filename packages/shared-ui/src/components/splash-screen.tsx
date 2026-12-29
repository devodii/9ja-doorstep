import * as React from "react";

import { cn } from "cn";

import { RiderLoader } from "./rider-loader";

type SplashScreenProps = React.ComponentProps<"div"> & { name: string };

export function SplashScreen({ name, className, children, ...props }: SplashScreenProps) {
  return (
    <div {...props} className={cn("flex min-h-dvh flex-col items-center justify-center gap-4 p-6", className)}>
      <RiderLoader className="scale-125" />
      <h1 className="text-center font-display text-5xl motion-safe:animate-rise motion-safe:[animation-delay:0.35s] md:text-6xl">
        {name}
      </h1>
      {children}
    </div>
  );
}
