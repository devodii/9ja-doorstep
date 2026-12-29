"use client";

import * as React from "react";

import { WarningCircleIcon } from "@phosphor-icons/react";
import { cn } from "cn";
import * as RHF from "react-hook-form";

type FormProps<TValues extends RHF.FieldValues, TOutput> = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  form: RHF.UseFormReturn<TValues, unknown, TOutput>;
  onSubmit: (values: TOutput) => unknown;
};

export function Form<TValues extends RHF.FieldValues, TOutput = TValues>({
  form,
  onSubmit,
  children,
  className,
  ...props
}: FormProps<TValues, TOutput>) {
  const error = form.formState.errors.root?.message;

  return (
    <form
      noValidate
      {...props}
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await onSubmit(values as TOutput);
        } catch (e) {
          form.setError("root", { message: e instanceof Error ? e.message : "Something went wrong" });
        }
      })}
    >
      <fieldset disabled={form.formState.isSubmitting} className={cn("min-w-0 space-y-4", className)}>
        {error && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400"
          >
            <WarningCircleIcon weight="fill" className="size-4 shrink-0" />
            {error}
          </p>
        )}
        {children}
      </fieldset>
    </form>
  );
}
