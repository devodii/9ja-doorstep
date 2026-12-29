"use client";

import * as React from "react";

import { CheckCircleIcon, WarningIcon } from "@phosphor-icons/react";
import { cn } from "cn";

import { type MixinProps, splitProps } from "../lib/mixin";
import { formatMoney } from "../lib/money";
import { Button } from "../ui/button";
import { AmountInput } from "./amount-input";
import { Chip } from "./chip";
import { OptionSelect } from "./option-select";
import { SegmentedControl, type SegmentedOption } from "./segmented-control";

export type MoneyValue = { amount: number | null; currency: string; method: string };

type MoneyInputProps = MixinProps<"amount", Partial<React.ComponentProps<typeof AmountInput>>> &
  MixinProps<"container", React.ComponentProps<"div">> & {
    value: MoneyValue;
    onChange: (value: MoneyValue) => void;
    currencies?: string[];
    methods?: SegmentedOption[];
    expected?: number;
  };

export function MoneyInput({ value, onChange, currencies = ["NGN"], methods, expected, ...mixProps }: MoneyInputProps) {
  const { amount, container } = splitProps(mixProps, "amount", "container");
  const difference = expected === undefined || value.amount == null ? null : value.amount - expected;

  return (
    <div {...container} className={cn("space-y-2", container.className)}>
      <AmountInput
        {...amount}
        value={value.amount}
        onChange={(next) => onChange({ ...value, amount: next })}
        prefix={
          <OptionSelect
            value={value.currency}
            onValueChange={(currency) => onChange({ ...value, currency })}
            options={currencies.map((code) => ({ value: code, label: code }))}
            triggerClassName="border-0 bg-muted font-semibold shadow-none dark:bg-accent"
            triggerAria-label="Currency"
          />
        }
      />
      {expected !== undefined && (
        <div className="flex items-center justify-between gap-2">
          {difference === 0 ? (
            <Chip tone="success" icon={CheckCircleIcon}>
              Exact amount
            </Chip>
          ) : difference === null ? (
            <Chip>Expected {formatMoney(expected, value.currency)}</Chip>
          ) : (
            <Chip tone="warning" icon={WarningIcon}>
              {formatMoney(Math.abs(difference), value.currency)} {difference < 0 ? "short" : "over"}
            </Chip>
          )}
          {difference !== 0 && (
            <Button type="button" variant="ghost" size="xs" onClick={() => onChange({ ...value, amount: expected })}>
              Use {formatMoney(expected, value.currency)}
            </Button>
          )}
        </div>
      )}
      {methods && (
        <SegmentedControl
          aria-label="Payment method"
          options={methods}
          value={value.method}
          onValueChange={(method) => onChange({ ...value, method })}
        />
      )}
    </div>
  );
}
