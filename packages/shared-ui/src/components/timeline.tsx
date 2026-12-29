import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";

export function Timeline({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol {...props} className={cn("flex flex-col", className)} />;
}

export function TimelineDay({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      {...props}
      className={cn(
        "flex items-center gap-3 pb-3 text-[0.6875rem] font-semibold tracking-wider text-muted-foreground uppercase after:h-px after:flex-1 after:bg-border",
        className
      )}
    />
  );
}

type TimelineItemProps = Omit<React.ComponentProps<"li">, "title"> & {
  icon: Icon;
  tone?: Tone;
  title: React.ReactNode;
  time?: React.ReactNode;
  actor?: React.ReactNode;
  current?: boolean;
};

export function TimelineItem({
  icon: IconComponent,
  tone = "neutral",
  title,
  time,
  actor,
  current,
  children,
  className,
  ...props
}: TimelineItemProps) {
  return (
    <li
      {...props}
      data-tone={tone}
      aria-current={current ? "step" : undefined}
      className={cn("group relative flex gap-3 pb-4 last:pb-0 [&:has(+[data-day])]:pb-3", className)}
    >
      <span className="absolute top-6 bottom-1 left-[9.5px] w-px bg-linear-to-b from-(--tone)/40 to-border group-last:hidden [li:has(+[data-day])>&]:hidden" />
      <span className="relative flex size-5 shrink-0 items-center justify-center">
        {current && <span className="absolute inset-0 animate-ping rounded-full bg-(--tone)/25 motion-reduce:hidden" />}
        <IconComponent weight={current ? "fill" : "regular"} className="relative size-4 text-(--tone)" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn("text-[0.8125rem] leading-5", current ? "font-semibold" : "font-medium")}>{title}</p>
          {time && <time className="shrink-0 text-[0.6875rem] text-muted-foreground tabular-nums">{time}</time>}
        </div>
        {actor && <p className="text-xs text-muted-foreground">{actor}</p>}
        {children && <div className="text-xs text-muted-foreground">{children}</div>}
      </div>
    </li>
  );
}
