"use client";

import * as React from "react";

import { cn } from "cn";
import * as RHF from "react-hook-form";

import { type MixinProps, splitProps } from "../../lib/mixin";
import { Label } from "../../ui/label";

export type FieldProps<TValues extends RHF.FieldValues> = MixinProps<"label", React.ComponentProps<typeof Label>> &
  MixinProps<"wrapper", React.ComponentProps<"div">> & {
    control: RHF.Control<TValues>;
    name: RHF.Path<TValues>;
    label?: React.ReactNode;
    description?: React.ReactNode;
    action?: React.ReactNode;
  };

export type FieldControl = RHF.ControllerRenderProps & { id: string; "aria-invalid": boolean };

export function Field<TValues extends RHF.FieldValues>({
  control,
  name,
  label,
  description,
  action,
  children,
  ...mixProps
}: FieldProps<TValues> & { children: (field: FieldControl) => React.ReactNode }) {
  const { label: labelProps, wrapper } = splitProps(mixProps, "label", "wrapper");
  const id = React.useId();

  return (
    <RHF.Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div {...wrapper} className={cn("space-y-1.5", wrapper.className)}>
          {label && (
            <Label htmlFor={id} {...labelProps}>
              {label}
            </Label>
          )}
          <div className={cn(!!action && "flex items-center gap-2 *:first:min-w-0 *:first:flex-1")}>
            {children({ ...(field as unknown as RHF.ControllerRenderProps), id, "aria-invalid": fieldState.invalid })}
            {action}
          </div>
          {(!!action || !!description || fieldState.error) && (
            <p className={cn("min-h-5 text-sm", fieldState.error ? "text-danger" : "text-muted-foreground")}>
              {fieldState.error ? (fieldState.error.message ?? fieldState.error.root?.message) : description}
            </p>
          )}
        </div>
      )}
    />
  );
}
