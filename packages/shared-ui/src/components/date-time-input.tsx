"use client";

import * as React from "react";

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
  const [open, setOpen] = React.useState(false);
  const [day, time] = value?.split("T") ?? [];

  return (
    <div className="flex gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            {...props}
            type="button"
            variant="outline"
            className={cn("min-w-0 flex-1 justify-start font-normal", !day && "text-muted-foreground", className)}
          >
            <CalendarBlankIcon />
            {day ? format(parseISO(day), "EEE, d MMM") : "Pick a day"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={day ? parseISO(day) : undefined}
            onSelect={(date) => {
              onChange(date ? `${format(date, "yyyy-MM-dd")}T${time ?? "12:00"}` : null);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {day && (
        <>
          <TimeSelect
            value={time}
            onChange={(next) => onChange(`${day}T${next}`)}
            triggerAria-label="Time"
            triggerClassName="w-32"
          />
          <Button type="button" variant="ghost" size="icon" aria-label="Clear date" onClick={() => onChange(null)}>
            <XIcon />
          </Button>
        </>
      )}
    </div>
  );
}
