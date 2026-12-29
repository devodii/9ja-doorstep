"use client";

import * as React from "react";

import { CheckIcon, PlusCircleIcon, XCircleIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { format } from "date-fns";
import * as RHF from "react-hook-form";

import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import type { Option } from "../option-select";

export type DateRange = { from?: string; to?: string };
export type FilterValue = string | string[] | DateRange;
export type FilterValues = Record<string, FilterValue | undefined>;

export type FilterDef = { id: string; label: string } & (
  { type: "text" } | { type: "date" } | { type: "options"; options: Option[]; multiple?: boolean }
);

const summarize = (filter: FilterDef, value: FilterValue) => {
  if (filter.type === "options") {
    const selected = [value].flat() as string[];
    if (selected.length > 2) return `${selected.length} selected`;
    return selected.map((v) => filter.options.find((o) => o.value === v)?.label ?? v).join(", ");
  }
  if (filter.type === "date") {
    const { from, to } = value as DateRange;
    return [from, to].map((date) => (date ? format(new Date(date), "d MMM") : "…")).join(" – ");
  }
  return value as string;
};

function FilterPill({
  filter,
  value,
  onChange,
}: {
  filter: FilterDef;
  value?: FilterValue;
  onChange: (value?: FilterValue) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const form = RHF.useForm<{ value: FilterValue }>();

  const apply = (next?: FilterValue) => {
    const empty = !next || (typeof next === "object" && !Object.values(next).some(Boolean));
    onChange(empty ? undefined : next);
    setOpen(false);
  };

  const onOpenChange = (next: boolean) => {
    const fallback = filter.type === "text" ? "" : filter.type === "date" ? { from: "", to: "" } : [];
    if (next) form.reset({ value: value ?? fallback });
    setOpen(next);
  };

  return (
    <div
      className={cn(
        "flex h-9 items-center rounded-full border text-xs font-medium transition-colors md:h-7",
        value ? "border-ring/40 bg-success/8" : "border-dashed text-muted-foreground hover:bg-muted"
      )}
    >
      {value && (
        <button
          type="button"
          aria-label={`Clear ${filter.label}`}
          onClick={() => onChange(undefined)}
          className="flex h-full cursor-pointer items-center pl-2"
        >
          <XCircleIcon weight="fill" className="size-4 text-muted-foreground hover:text-foreground" />
        </button>
      )}
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger
          className={cn(
            "flex h-full cursor-pointer items-center gap-1.5 rounded-full pr-2.5",
            value ? "pl-1.5" : "pl-2"
          )}
        >
          {!value && <PlusCircleIcon className="size-4" />}
          {filter.label}
          {value && <span className="max-w-40 truncate border-l pl-1.5 text-success">{summarize(filter, value)}</span>}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-60 p-2">
          <form className="space-y-2" onSubmit={form.handleSubmit((values) => apply(values.value))}>
            <RHF.Controller
              control={form.control}
              name="value"
              render={({ field }) => {
                if (filter.type === "text")
                  return (
                    <Input
                      autoFocus
                      {...field}
                      value={(field.value as string) ?? ""}
                      placeholder={`Search ${filter.label.toLowerCase()}…`}
                    />
                  );

                if (filter.type === "date") {
                  const range = (field.value ?? {}) as DateRange;
                  return (
                    <div className="grid gap-2">
                      {(["from", "to"] as const).map((key) => (
                        <label key={key} className="grid gap-1 text-xs font-medium capitalize">
                          {key}
                          <Input
                            type="date"
                            value={range[key] ?? ""}
                            onChange={(e) => field.onChange({ ...range, [key]: e.target.value })}
                          />
                        </label>
                      ))}
                    </div>
                  );
                }

                const selected = [field.value ?? []].flat() as string[];
                return (
                  <div className="max-h-64 overflow-y-auto">
                    {filter.options.map((option) => {
                      const checked = selected.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={checked}
                          onClick={() => {
                            if (!filter.multiple) return apply([option.value]);
                            field.onChange(
                              checked ? selected.filter((v) => v !== option.value) : [...selected, option.value]
                            );
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                        >
                          {option.label}
                          {checked && <CheckIcon weight="bold" className="size-3.5 text-success" />}
                        </button>
                      );
                    })}
                  </div>
                );
              }}
            />
            {(filter.type !== "options" || filter.multiple) && (
              <Button type="submit" size="sm" className="w-full">
                Apply
              </Button>
            )}
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function FilterBar({
  filters,
  value,
  onChange,
  className,
}: {
  filters: FilterDef[];
  value: FilterValues;
  onChange: (value: FilterValues) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {filters.map((filter) => (
        <FilterPill
          key={filter.id}
          filter={filter}
          value={value[filter.id]}
          onChange={(next) => {
            const { [filter.id]: _, ...rest } = value;
            onChange(next ? { ...rest, [filter.id]: next } : rest);
          }}
        />
      ))}
      {Object.keys(value).length > 0 && (
        <Button type="button" variant="ghost" size="xs" onClick={() => onChange({})}>
          Clear all
        </Button>
      )}
    </div>
  );
}
