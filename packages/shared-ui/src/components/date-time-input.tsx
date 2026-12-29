"use client";

import type * as React from "react";

import { CalendarBlankIcon, XIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import { format, parseISO } from "date-fns";

import { Button } from "../ui/button";
import { Calendar } from "../ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { TimeSelect } from "./time-select";

export type DateTimeInputProps = Omit<React.ComponentProps<typeof Button>, "value" | "onChange"> & {
  value?: string | null;
  onChange: (value: string | null) => void;
};

export function DateTimeInput({ value, onChange, className, ...props }: DateTimeInputProps) {
  const [day, time = "12:00"] = value?.split("T") ?? [];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          {...props}
          type="button"
          variant="outline"
          className={cn("w-full justify-start font-normal", !day && "text-muted-foreground", className)}
        >
          <CalendarBlankIcon />
          <span className="truncate">
            {value ? format(parseISO(value), "EEE, d MMM · h:mm a") : "Pick day and time"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          showOutsideDays={false}
          selected={day ? parseISO(day) : undefined}
          onSelect={(date) => onChange(date ? `${format(date, "yyyy-MM-dd")}T${time}` : null)}
        />
        {day && (
          <div className="flex items-center gap-2 border-t p-3">
            <TimeSelect
              value={time}
              onChange={(next) => onChange(`${day}T${next}`)}
              triggerAria-label="Time"
              triggerClassName="flex-1"
            />
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
              <XIcon />
              Clear
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
