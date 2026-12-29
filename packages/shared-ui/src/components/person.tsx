import * as React from "react";

import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

const COLORS = [
  "bg-success/20 text-success",
  "bg-chart-2/20 text-chart-2",
  "bg-chart-3/20 text-chart-3",
  "bg-warning/25 text-amber-700 dark:text-warning",
  "bg-red-500/15 text-red-600 dark:text-red-400",
];

type PersonProps = React.ComponentProps<"div"> &
  MixinProps<"avatar", React.ComponentProps<typeof Avatar>> & {
    name: string;
    image?: string | null;
    description?: React.ReactNode;
  };

export function Person({ name, image, description, className, ...mixProps }: PersonProps) {
  const { avatar, rest } = splitProps(mixProps, "avatar");
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const color = COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

  return (
    <div {...rest} className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <Avatar {...avatar}>
        {image && <AvatarImage src={image} alt="" className="object-cover" />}
        <AvatarFallback className={cn("text-xs font-semibold", color)}>{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-medium">{name}</p>
        {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}
