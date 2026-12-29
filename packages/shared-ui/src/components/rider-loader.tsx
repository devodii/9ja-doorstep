import * as React from "react";

import { MopedIcon, PackageIcon } from "@phosphor-icons/react/ssr";
import { cn } from "cn";

const STREAKS = [
  { className: "top-[30%] w-7", delay: "0s" },
  { className: "top-[50%] w-10", delay: "0.3s" },
  { className: "top-[70%] w-5", delay: "0.6s" },
];

export function RiderLoader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div role="status" aria-label="Loading" {...props} className={cn("relative h-24 w-44 text-success", className)}>
      {STREAKS.map((streak) => (
        <span
          key={streak.delay}
          style={{ animationDelay: streak.delay }}
          className={cn(
            "absolute left-2 h-0.5 rounded-full bg-current/50 opacity-0 motion-safe:animate-streak",
            streak.className
          )}
        />
      ))}
      <span className="absolute top-0 left-1/2 -ml-10 motion-safe:animate-drive-in">
        <span className="relative block motion-safe:animate-ride">
          <PackageIcon weight="fill" className="absolute top-2.5 left-1.5 size-7" />
          <MopedIcon weight="duotone" className="size-20" />
        </span>
      </span>
      <span className="absolute inset-x-0 bottom-5 h-0.5 bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] mask-x-from-60% bg-size-[24px_2px] opacity-50 motion-safe:animate-road" />
    </div>
  );
}
