import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";
import { IconBadge } from "./icon-badge";

type SectionCardProps = Omit<React.ComponentProps<"section">, "title"> & {
  icon: Icon;
  tone?: Tone;
  title: React.ReactNode;
  action?: React.ReactNode;
};

export function SectionCard({ icon, tone, title, action, children, className, ...props }: SectionCardProps) {
  return (
    <section {...props} className={cn("space-y-4 rounded-2xl border bg-card p-4 shadow-xs md:p-5", className)}>
      <header className="flex items-center gap-3">
        <IconBadge icon={icon} tone={tone} />
        <h2 className="flex-1 font-display text-2xl leading-none">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
