"use client";

import * as React from "react";

import type { Icon } from "@phosphor-icons/react";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Label } from "../ui/label";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";

export type RadioOption = { value: string; label: string; description?: string; icon?: Icon };

export type RadioCardsProps = React.ComponentProps<typeof RadioGroup> &
  MixinProps<"card", React.ComponentProps<typeof Label>> & { options: RadioOption[] };

export function RadioCards({ options, className, ...mixProps }: RadioCardsProps) {
  const { card, rest } = splitProps(mixProps, "card");

  return (
    <RadioGroup {...rest} className={cn("grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-2", className)}>
      {options.map(({ value, label, description, icon: IconComponent }) => (
        <Label
          key={value}
          {...card}
          className={cn(
            "group min-h-12 cursor-pointer gap-3 rounded-lg border px-3 py-2.5 transition-colors hover:bg-muted/60 has-data-[state=checked]:border-success has-data-[state=checked]:bg-success/5",
            card.className
          )}
        >
          <RadioGroupItem value={value} className="group-has-data-[state=checked]:border-success" />
          <span className="flex-1">
            {label}
            {description && <span className="block text-xs font-normal text-muted-foreground">{description}</span>}
          </span>
          {IconComponent && (
            <IconComponent
              weight="duotone"
              className="size-5 text-muted-foreground group-has-data-[state=checked]:text-success"
            />
          )}
        </Label>
      ))}
    </RadioGroup>
  );
}
