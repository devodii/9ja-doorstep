"use client";

import { useRouter } from "next/navigation";

import { Button, Form, PageHeader, PhoneField, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { z } from "zod";

import { findOrder } from "@/actions/tracking";
import { useAction } from "@/hooks/use-action";

const findForm = z.object({ ref: z.string().min(1), phone: z.string().min(1) });

export function FindOrder() {
  const router = useRouter();
  const form = useZodForm(findForm, { defaultValues: { ref: "", phone: "" } });
  const find = useAction((values: z.output<typeof findForm>) => findOrder(values), {
    onSuccess: ({ token }) => router.push(`/t/${token}`),
  });

  return (
    <>
      <PageHeader title="Find my order" description="Use the reference from your message and your phone number." />
      <Form form={form} onSubmit={(values) => find.mutate(values)}>
        <TextField control={form.control} name="ref" label="Order reference" placeholder="PH-000123" />
        <PhoneField control={form.control} name="phone" label="Your phone number" />
        <Button type="submit" size="lg" className="w-full" disabled={find.isPending}>
          Find order
        </Button>
      </Form>
    </>
  );
}
