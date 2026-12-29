"use client";

import { format, parse } from "date-fns";

import { type OptionSelectProps, OptionSelect } from "./option-select";

const SLOTS = Array.from(
  { length: 48 },
  (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`
);

export type TimeSelectProps = Omit<OptionSelectProps, "options" | "value" | "onValueChange"> & {
  value?: string | null;
  onChange: (time: string) => void;
};

export function TimeSelect({ value, onChange, ...props }: TimeSelectProps) {
  const slots = value && !SLOTS.includes(value) ? [...SLOTS, value].sort() : SLOTS;

  return (
    <OptionSelect
      {...props}
      value={value ?? ""}
      onValueChange={onChange}
      options={slots.map((slot) => ({ value: slot, label: format(parse(slot, "HH:mm", new Date()), "h:mm a") }))}
    />
  );
}
