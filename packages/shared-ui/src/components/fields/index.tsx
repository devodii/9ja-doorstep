"use client";

import * as React from "react";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import type * as RHF from "react-hook-form";

import { Button } from "../../ui/button";
import { Checkbox } from "../../ui/checkbox";
import { Input } from "../../ui/input";
import { Switch } from "../../ui/switch";
import { Textarea } from "../../ui/textarea";
import { AmountInput } from "../amount-input";
import { Combobox, type ComboboxProps } from "../combobox";
import { DateTimeInput } from "../date-time-input";
import { ImageUpload } from "../image-upload";
import { MoneyInput } from "../money-input";
import { OptionSelect, type OptionSelectProps } from "../option-select";
import { PhoneInput, type PhoneInputProps } from "../phone-input";
import { RadioCards, type RadioCardsProps } from "../radio-cards";
import { TimeSelect, type TimeSelectProps } from "../time-select";
import { Field, type FieldProps } from "./field";

export { Field, type FieldProps } from "./field";
export { Form } from "./form";

type With<TValues extends RHF.FieldValues, TProps> = FieldProps<TValues> &
  Omit<TProps, keyof FieldProps<TValues> | "value" | "onChange" | "defaultValue">;

const FIELD_PROP = /^(control$|name$|description|action$|label|wrapper)/;

function splitField<TValues extends RHF.FieldValues, TProps extends object>(props: With<TValues, TProps>) {
  const field: Record<string, unknown> = {};
  const input: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(props)) (FIELD_PROP.test(key) ? field : input)[key] = value;

  return { field: field as unknown as FieldProps<TValues>, input: input as unknown as TProps };
}

type TextFieldProps<TValues extends RHF.FieldValues> = With<TValues, React.ComponentProps<typeof Input>> & {
  trailing?: React.ReactNode;
};

export function TextField<TValues extends RHF.FieldValues>({ trailing, ...props }: TextFieldProps<TValues>) {
  const { field, input } = splitField<TValues, React.ComponentProps<typeof Input>>(props);

  return (
    <Field {...field}>
      {({ value, ...control }) => (
        <div className="relative">
          <Input
            {...input}
            {...control}
            value={value ?? ""}
            onChange={(e) => control.onChange(e.target.value || null)}
            className={cn(trailing && "pr-11", input.className)}
          />
          {trailing && <div className="absolute top-1/2 right-1 -translate-y-1/2">{trailing}</div>}
        </div>
      )}
    </Field>
  );
}

export function PasswordField<TValues extends RHF.FieldValues>(props: TextFieldProps<TValues>) {
  const [visible, setVisible] = React.useState(false);
  const Toggle = visible ? EyeSlashIcon : EyeIcon;

  return (
    <TextField
      autoComplete="current-password"
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible(!visible)}
        >
          <Toggle className="size-4.5 text-muted-foreground" />
        </Button>
      }
    />
  );
}

export function PhoneField<TValues extends RHF.FieldValues>(props: With<TValues, PhoneInputProps>) {
  const { field, input } = splitField<TValues, PhoneInputProps>(props);

  return (
    <Field {...field}>
      {({ value, ...control }) => (
        <PhoneInput {...input} {...control} value={value ?? ""} onChange={(next) => control.onChange(next || null)} />
      )}
    </Field>
  );
}

export function TextareaField<TValues extends RHF.FieldValues>(
  props: With<TValues, React.ComponentProps<typeof Textarea>>
) {
  const { field, input } = splitField<TValues, React.ComponentProps<typeof Textarea>>(props);

  return (
    <Field {...field}>
      {({ value, ...control }) => (
        <Textarea
          {...input}
          {...control}
          value={value ?? ""}
          onChange={(e) => control.onChange(e.target.value || null)}
        />
      )}
    </Field>
  );
}

export function SelectField<TValues extends RHF.FieldValues>(props: With<TValues, OptionSelectProps>) {
  const { field, input } = splitField<TValues, OptionSelectProps>(props);

  return (
    <Field {...field}>
      {({ value, onChange, onBlur, ref, id, ...aria }) => (
        <OptionSelect
          {...input}
          value={value ?? ""}
          onValueChange={onChange}
          triggerId={id}
          triggerRef={ref}
          triggerOnBlur={onBlur}
          triggerAria-invalid={aria["aria-invalid"]}
          triggerClassName={cn("w-full", input.triggerClassName)}
        />
      )}
    </Field>
  );
}

export function ComboboxField<TValues extends RHF.FieldValues>(
  props: With<TValues, Omit<ComboboxProps, "onValueChange">>
) {
  const { field, input } = splitField<TValues, ComboboxProps>(props as With<TValues, ComboboxProps>);

  return (
    <Field {...field}>
      {({ value, onChange, onBlur, ref, id, ...aria }) => (
        <Combobox
          {...input}
          value={value ?? ""}
          onValueChange={onChange}
          triggerId={id}
          triggerRef={ref}
          triggerOnBlur={onBlur}
          triggerAria-invalid={aria["aria-invalid"]}
          triggerClassName={cn("w-full", input.triggerClassName)}
        />
      )}
    </Field>
  );
}

type AmountProps = Partial<React.ComponentProps<typeof AmountInput>>;

export function AmountField<TValues extends RHF.FieldValues>(props: With<TValues, AmountProps>) {
  const { field, input } = splitField<TValues, AmountProps>(props);

  return (
    <Field {...field}>{({ value, ...control }) => <AmountInput {...input} {...control} value={value ?? null} />}</Field>
  );
}

type MoneyProps = Partial<React.ComponentProps<typeof MoneyInput>>;

export function MoneyField<TValues extends RHF.FieldValues>(props: With<TValues, MoneyProps>) {
  const { field, input } = splitField<TValues, MoneyProps>(props);

  return (
    <Field {...field}>
      {({ value, onChange, id, ref, onBlur, ...aria }) => (
        <MoneyInput
          {...input}
          value={value}
          onChange={onChange}
          amountId={id}
          amountRef={ref}
          amountOnBlur={onBlur}
          amountAria-invalid={aria["aria-invalid"]}
        />
      )}
    </Field>
  );
}

export function RadioCardsField<TValues extends RHF.FieldValues>(props: With<TValues, RadioCardsProps>) {
  const { field, input } = splitField<TValues, RadioCardsProps>(props);

  return (
    <Field {...field}>
      {({ value, onChange, ...control }) => (
        <RadioCards {...input} {...control} value={value ?? ""} onValueChange={onChange} />
      )}
    </Field>
  );
}

export function SwitchField<TValues extends RHF.FieldValues>({
  label,
  ...props
}: With<TValues, React.ComponentProps<typeof Switch>>) {
  const { field, input } = splitField<TValues, React.ComponentProps<typeof Switch>>(props);

  return (
    <Field {...field}>
      {({ value, onChange, ...control }) => (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium">
          {label}
          <Switch {...input} {...control} checked={!!value} onCheckedChange={onChange} />
        </label>
      )}
    </Field>
  );
}

export function CheckboxesField<TValues extends RHF.FieldValues>({
  options,
  ...props
}: With<TValues, { options: { value: string; label: React.ReactNode }[] }>) {
  const { field } = splitField<TValues, object>(props);

  return (
    <Field {...field}>
      {({ value, onChange, id }) => {
        const picked: string[] = value ?? [];

        return (
          <div id={id} role="group" className="grid gap-2 sm:grid-cols-2">
            {options.map((option) => (
              <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={picked.includes(option.value)}
                  onCheckedChange={(on) =>
                    onChange(on ? [...picked, option.value] : picked.filter((v) => v !== option.value))
                  }
                />
                {option.label}
              </label>
            ))}
          </div>
        );
      }}
    </Field>
  );
}

type UploadProps = Partial<React.ComponentProps<typeof ImageUpload>> &
  Pick<React.ComponentProps<typeof ImageUpload>, "upload">;

export function ImageField<TValues extends RHF.FieldValues>(props: With<TValues, UploadProps>) {
  const { field, input } = splitField<TValues, UploadProps>(props);

  return (
    <Field {...field}>
      {({ value, onChange, id }) => <ImageUpload {...input} value={value} onChange={onChange} inputId={id} />}
    </Field>
  );
}

export function TimeField<TValues extends RHF.FieldValues>(props: With<TValues, TimeSelectProps>) {
  const { field, input } = splitField<TValues, TimeSelectProps>(props);

  return (
    <Field {...field}>
      {({ value, onChange, id }) => (
        <TimeSelect {...input} value={value} onChange={onChange} triggerId={id} triggerClassName="w-full" />
      )}
    </Field>
  );
}

export function DateTimeField<TValues extends RHF.FieldValues>(
  props: With<TValues, React.ComponentProps<typeof DateTimeInput>>
) {
  const { field, input } = splitField<TValues, React.ComponentProps<typeof DateTimeInput>>(props);

  return (
    <Field {...field}>
      {({ value, onChange, id }) => <DateTimeInput {...input} id={id} value={value} onChange={onChange} />}
    </Field>
  );
}
