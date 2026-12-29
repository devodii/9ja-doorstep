import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import type { Tone } from "../lib/typescript";

const SIZES = {
  sm: "size-7 rounded-full [&_svg]:size-3.5",
  md: "size-10 rounded-xl [&_svg]:size-5",
  lg: "size-16 rounded-2xl [&_svg]:size-8",
};

type IconBadgeProps = React.ComponentProps<"span"> & {
  icon: Icon;
  tone?: Tone;
  size?: keyof typeof SIZES;
};

export function IconBadge({ icon: IconComponent, tone = "neutral", size = "md", className, ...props }: IconBadgeProps) {
  return (
    <span
      data-tone={tone}
      {...props}
      className={cn("inline-flex shrink-0 items-center justify-center border tone-surface", SIZES[size], className)}
    >
      <IconComponent weight="duotone" />
    </span>
  );
}
