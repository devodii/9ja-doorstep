import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";
import { IconBadge } from "./icon-badge";
import { RiderScene } from "./rider-scene";

type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  icon?: Icon;
  tone?: Tone;
  title: React.ReactNode;
  description?: React.ReactNode;
};

export function EmptyState({ icon, tone, title, description, children, className, ...props }: EmptyStateProps) {
  return (
    <div {...props} className={cn("flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      {icon ? <IconBadge icon={icon} tone={tone} size="lg" /> : <RiderScene aria-hidden className="max-w-56" />}
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        {description && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </div>
  );
}
