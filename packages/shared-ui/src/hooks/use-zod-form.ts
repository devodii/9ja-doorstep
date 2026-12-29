"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldValues, type UseFormProps, useForm } from "react-hook-form";
import { z } from "zod";

z.config({
  customError: (issue) => {
    if (issue.input === undefined || issue.input === null || issue.input === "") return "Required";
    if (issue.code === "too_small" && issue.origin === "string") return `At least ${issue.minimum} characters`;
  },
});

export function useZodForm<TInput extends FieldValues, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
  options?: Omit<UseFormProps<TInput, unknown, TOutput>, "resolver">
) {
  return useForm<TInput, unknown, TOutput>({ ...options, resolver: zodResolver(schema) });
}
