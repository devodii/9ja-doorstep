"use client";

import * as React from "react";

import { XIcon, type Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";

export const TONES = ["neutral", "info", "violet", "success", "warning", "danger"] as const;

export type Tone = (typeof TONES)[number];

type ChipProps = React.ComponentProps<"span"> &
  MixinProps<"icon", React.ComponentProps<Icon>> & {
    tone?: Tone;
    icon?: Icon;
    onRemove?: () => void;
  };

export function Chip({ tone = "neutral", icon: IconComponent, onRemove, children, className, ...mixProps }: ChipProps) {
  const { icon, rest } = splitProps(mixProps, "icon");

  return (
    <span
      data-tone={tone}
      {...rest}
      className={cn(
        "inline-flex h-6 w-fit max-w-full items-center gap-1 rounded-full border tone-surface px-2 text-xs font-medium whitespace-nowrap",
        className
      )}
    >
      {IconComponent && <IconComponent weight="fill" {...icon} className={cn("size-3.5 shrink-0", icon.className)} />}
      <span className="truncate">{children}</span>
      {onRemove && (
        <button
          type="button"
          aria-label="Remove"
          onClick={onRemove}
          className="-mr-1 cursor-pointer rounded-full p-0.5 hover:bg-foreground/10"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </span>
  );
}
