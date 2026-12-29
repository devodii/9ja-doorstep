"use client";

import * as React from "react";

import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";

type AmountInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange" | "prefix"> &
  MixinProps<"container", React.ComponentProps<"div">> & {
    value: number | null;
    onChange: (value: number | null) => void;
    prefix?: React.ReactNode;
    suffix?: React.ReactNode;
  };

export function AmountInput({ value, onChange, prefix, suffix, className, ...mixProps }: AmountInputProps) {
  const { container, rest } = splitProps(mixProps, "container");

  return (
    <div
      {...container}
      className={cn(
        "flex h-14 items-center gap-2 rounded-lg border bg-background px-2 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 has-aria-invalid:border-destructive dark:bg-input/30",
        container.className
      )}
    >
      {prefix}
      <input
        inputMode="numeric"
        placeholder="0"
        {...rest}
        value={value?.toLocaleString("en-NG") ?? ""}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          onChange(digits ? Number(digits) : null);
        }}
        className={cn(
          "h-full min-w-0 flex-1 bg-transparent px-1 text-2xl font-semibold tabular-nums outline-none placeholder:text-muted-foreground/50",
          className
        )}
      />
      {suffix}
    </div>
  );
}
