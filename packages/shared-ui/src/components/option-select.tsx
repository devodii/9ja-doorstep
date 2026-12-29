"use client";

import * as React from "react";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

export type Option = { value: string; label: string };

export type OptionSelectProps = React.ComponentProps<typeof Select> &
  MixinProps<"trigger", React.ComponentProps<typeof SelectTrigger>> & {
    options: Option[];
    placeholder?: string;
  };

export function OptionSelect({ options, placeholder = "Select…", ...mixProps }: OptionSelectProps) {
  const { trigger, rest } = splitProps(mixProps, "trigger");

  return (
    <Select {...rest}>
      <SelectTrigger {...trigger}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
