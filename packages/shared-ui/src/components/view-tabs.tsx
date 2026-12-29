"use client";

import * as React from "react";

import { cn } from "cn";

export type ViewTab = { value: string; label: string; count?: number };

export function ViewTabs({
  tabs,
  value,
  onValueChange,
  className,
  ...props
}: React.ComponentProps<"div"> & { tabs: ViewTab[]; value: string; onValueChange: (value: string) => void }) {
  return (
    <div {...props} className={cn("flex [scrollbar-width:none] gap-1 overflow-x-auto border-b", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-current={tab.value === value ? "page" : undefined}
          onClick={() => onValueChange(tab.value)}
          className="flex shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-3 pt-2 pb-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:border-success aria-[current=page]:text-foreground md:pt-0"
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
