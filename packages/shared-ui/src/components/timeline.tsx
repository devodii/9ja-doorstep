import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";
import { IconBadge } from "./icon-badge";

export function Timeline({ className, ...props }: React.ComponentProps<"ol">) {
  return <ol {...props} className={cn("flex flex-col", className)} />;
}

type TimelineItemProps = Omit<React.ComponentProps<"li">, "title"> & {
  icon: Icon;
  tone?: Tone;
  title: React.ReactNode;
  meta?: React.ReactNode;
};

export function TimelineItem({ icon, tone, title, meta, children, className, ...props }: TimelineItemProps) {
  return (
    <li {...props} className={cn("group relative flex gap-3 pb-6 last:pb-0", className)}>
      <span className="absolute top-8 bottom-1 left-3.5 w-px bg-border group-last:hidden" />
      <IconBadge icon={icon} tone={tone} size="sm" />
      <div className="min-w-0 flex-1 space-y-1.5 pt-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="text-sm font-medium">{title}</p>
          {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
        </div>
        {children && <div className="text-sm text-muted-foreground">{children}</div>}
      </div>
    </li>
  );
}
