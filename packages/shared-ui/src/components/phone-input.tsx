"use client";

import * as React from "react";

import { cn } from "cn";
import * as Flags from "country-flag-icons/react/3x2";
import {
  AsYouType,
  type CountryCode,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
} from "libphonenumber-js";

import { type MixinProps, splitProps } from "../lib/mixin";
import { Input } from "../ui/input";
import { Combobox } from "./combobox";

const names = new Intl.DisplayNames(["en"], { type: "region" });

const COUNTRIES = getCountries().map((code) => {
  const Flag = Flags[code as keyof typeof Flags];
  const prefix = `+${getCountryCallingCode(code)}`;

  return {
    value: code,
    label: names.of(code) ?? code,
    hint: prefix,
    media: Flag && <Flag className="h-3.5 w-5 shrink-0 rounded-[2px]" />,
    keywords: [code, prefix],
  };
});

export type PhoneInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "type"> &
  MixinProps<"wrapper", React.ComponentProps<"div">> & {
    value?: string;
    onChange: (value: string) => void;
  };

export function PhoneInput({ value = "", onChange, className, ...mixProps }: PhoneInputProps) {
  const { wrapper, rest } = splitProps(mixProps, "wrapper");
  const [picked, setPicked] = React.useState<CountryCode>("NG");
  const country = parsePhoneNumberFromString(value)?.country ?? picked;
  const prefix = `+${getCountryCallingCode(country)}`;
  const national = value.startsWith(prefix) ? value.slice(prefix.length) : value.replace(/\D/g, "");
  const display = national ? new AsYouType().input(`${prefix}${national}`).slice(prefix.length).trim() : "";

  function compose(raw: string, target: CountryCode) {
    const digits = raw.replace(/\D/g, "");
    if (!digits) return "";
    if (raw.trim().startsWith("+")) return `+${digits}`;
    const parsed = parsePhoneNumberFromString(digits, target);

    return parsed?.isValid() ? parsed.number : `+${getCountryCallingCode(target)}${digits.replace(/^0/, "")}`;
  }

  return (
    <div {...wrapper} className={cn("flex", wrapper.className)}>
      <Combobox
        options={COUNTRIES}
        value={country}
        onValueChange={(next) => {
          setPicked(next as CountryCode);
          onChange(compose(national, next as CountryCode));
        }}
        searchPlaceholder="Search country or code"
        renderValue={(option) => (
          <span className="flex items-center gap-2 tabular-nums">
            {option.media}
            {option.hint}
          </span>
        )}
        triggerAria-label="Country code"
        triggerDisabled={rest.disabled}
        triggerClassName="rounded-r-none border-r-0"
      />
      <Input
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="803 123 4567"
        {...rest}
        type="tel"
        value={display}
        onChange={(e) => {
          const raw = e.target.value;
          const erasedSpace = raw.length < display.length && raw.replace(/\D/g, "") === display.replace(/\D/g, "");
          onChange(compose(erasedSpace ? raw.replace(/\D/g, "").slice(0, -1) : raw, country));
        }}
        className={cn("rounded-l-none tabular-nums", className)}
      />
    </div>
  );
}
