import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";
import { RiderScene } from "./rider-scene";

type JourneyProps = React.ComponentProps<"div"> & {
  steps: { label: string; icon: Icon }[];
  current: number;
  tone?: Tone;
  moving?: boolean;
};

export function Journey({ steps, current, tone = "success", moving, className, ...props }: JourneyProps) {
  const edge = 50 / steps.length;
  const at = edge + (current * 100) / steps.length;

  return (
    <div data-tone={tone} {...props} className={cn("relative pt-16", className)}>
      <RiderScene
        mark
        still={!moving}
        aria-hidden
        className="absolute top-0 w-20 -translate-x-1/2 transition-[left] duration-700"
        style={{ left: `${at}%` }}
      />
      <div
        className="absolute top-20 h-1 rounded-full bg-foreground/10"
        style={{ left: `${edge}%`, right: `${edge}%` }}
      />
      <div
        className="absolute top-20 h-1 rounded-full bg-(--tone) transition-[width] duration-700"
        style={{ left: `${edge}%`, width: `${at - edge}%` }}
      />
      <ol className="relative flex">
        {steps.map(({ label, icon: IconComponent }, i) => (
          <li
            key={label}
            aria-current={i === current ? "step" : undefined}
            className="group flex flex-1 flex-col items-center gap-1.5"
          >
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full border-2 bg-card text-muted-foreground",
                i <= current && "border-(--tone) text-(--tone)"
              )}
            >
              <IconComponent weight={i <= current ? "fill" : "regular"} className="size-4.5" />
            </span>
            <span className="text-center text-xs text-muted-foreground group-aria-[current=step]:font-medium group-aria-[current=step]:text-foreground">
              {label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
