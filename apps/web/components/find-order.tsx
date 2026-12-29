"use client";

import { useRouter } from "next/navigation";

import { Button, FindScene, Form, PhoneField, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { findOrder } from "@/actions/tracking";
import { useAction } from "@/hooks/use-action";

const findForm = z.object({ ref: z.string().min(1), phone: z.string().min(1) });
const TITLES = { idle: "Where's my parcel?", searching: "Looking for it…", found: "Found it!" };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function FindOrder() {
  const router = useRouter();
  const form = useZodForm(findForm, { defaultValues: { ref: "", phone: "" } });
  const find = useAction(
    async (values: z.output<typeof findForm>) => (await Promise.all([findOrder(values), wait(1400)]))[0],
    { onSuccess: ({ token }) => void wait(1600).then(() => router.push(`/t/${token}`)) }
  );
  const state = find.isSuccess ? "found" : find.isPending ? "searching" : "idle";

  return (
    <div className="mx-auto w-full max-w-sm space-y-4 pt-4 text-center motion-safe:animate-rise">
      <FindScene state={state} />
      <div className="space-y-1">
        <h1 aria-live="polite" className="font-display text-4xl">
          {TITLES[state]}
        </h1>
        <p className="text-sm text-muted-foreground">Enter the reference from your message and your phone number.</p>
      </div>
      <Form
        form={form}
        onSubmit={(values) => find.mutate(values)}
        className="space-y-3 rounded-2xl border bg-card p-4 text-left shadow-sm"
      >
        <TextField
          control={form.control}
          name="ref"
          label="Order reference"
          placeholder="PH-000123"
          autoCapitalize="characters"
          className="uppercase"
        />
        <PhoneField control={form.control} name="phone" label="Phone number" />
        <Button type="submit" size="lg" className="w-full" loading={find.isPending} disabled={find.isSuccess}>
          {find.isPending ? "Searching" : "Find my order"}
          <ArrowRightIcon />
        </Button>
      </Form>
    </div>
  );
}
