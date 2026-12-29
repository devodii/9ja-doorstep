import * as React from "react";

import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { TONES } from "./chip";

const COLORS = TONES.filter((tone) => tone !== "neutral");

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
        <AvatarFallback data-tone={color} className="tone-surface text-xs font-semibold">
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-medium">{name}</p>
        {description && <p className="truncate text-xs text-muted-foreground">{description}</p>}
      </div>
    </div>
  );
}
