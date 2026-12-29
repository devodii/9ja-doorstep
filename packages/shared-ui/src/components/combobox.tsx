"use client";

import * as React from "react";

import { CaretUpDownIcon, CheckIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Button } from "../ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "../ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

export type ComboboxOption = {
  value: string;
  label: string;
  hint?: string;
  media?: React.ReactNode;
  keywords?: string[];
};

export type ComboboxProps = MixinProps<"trigger", React.ComponentProps<typeof Button>> &
  MixinProps<"content", React.ComponentProps<typeof PopoverContent>> & {
    options: ComboboxOption[];
    value?: string;
    onValueChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyLabel?: string;
    renderValue?: (option: ComboboxOption) => React.ReactNode;
  };

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyLabel = "No matches",
  renderValue,
  ...mixProps
}: ComboboxProps) {
  const { trigger, content } = splitProps(mixProps, "trigger", "content");
  const [open, setOpen] = React.useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          {...trigger}
          className={cn("justify-between gap-2 font-normal", trigger.className)}
        >
          {selected ? (
            (renderValue?.(selected) ?? <span className="truncate">{selected.label}</span>)
          ) : (
            <span className="truncate text-muted-foreground">{placeholder}</span>
          )}
          <CaretUpDownIcon className="size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" {...content} className={cn("w-72 p-0", content.className)}>
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty>{emptyLabel}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.value}
                  keywords={[option.label, ...(option.keywords ?? [])]}
                  onSelect={() => {
                    onValueChange(option.value);
                    setOpen(false);
                  }}
                >
                  {option.media}
                  <span className="flex-1 truncate">{option.label}</span>
                  {option.hint && <span className="text-muted-foreground tabular-nums">{option.hint}</span>}
                  <CheckIcon className={cn("size-4", option.value !== value && "invisible")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
