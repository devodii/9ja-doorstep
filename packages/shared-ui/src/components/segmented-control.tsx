"use client";

import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";
import { RadioGroup } from "radix-ui";

import { type MixinProps, splitProps } from "../lib/mixin";

export type SegmentedOption = { value: string; label: string; icon?: Icon };

type SegmentedControlProps = React.ComponentProps<typeof RadioGroup.Root> &
  MixinProps<"item", React.ComponentProps<typeof RadioGroup.Item>> & { options: SegmentedOption[] };

export function SegmentedControl({ options, className, ...mixProps }: SegmentedControlProps) {
  const { item, rest } = splitProps(mixProps, "item");

  return (
    <RadioGroup.Root
      {...rest}
      className={cn("grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1", className)}
    >
      {options.map(({ value, label, icon: IconComponent }) => (
        <RadioGroup.Item
          {...item}
          key={value}
          value={value}
          className={cn(
            "group flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground transition-all outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=checked]:bg-background data-[state=checked]:text-foreground data-[state=checked]:shadow-sm dark:data-[state=checked]:bg-accent",
            item.className
          )}
        >
          {IconComponent && (
            <IconComponent weight="duotone" className="size-4.5 group-data-[state=checked]:text-success" />
          )}
          {label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
