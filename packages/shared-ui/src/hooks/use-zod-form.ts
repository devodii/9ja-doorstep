"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type FieldValues, type UseFormProps, useForm } from "react-hook-form";
import { z } from "zod";

z.config({ customError: (issue) => (issue.input === null || issue.input === undefined ? "Required" : undefined) });

export function useZodForm<TInput extends FieldValues, TOutput>(
  schema: z.ZodType<TOutput, TInput>,
  options?: Omit<UseFormProps<TInput, unknown, TOutput>, "resolver">
) {
  return useForm<TInput, unknown, TOutput>({ ...options, resolver: zodResolver(schema) });
}
