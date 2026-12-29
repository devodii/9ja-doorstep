"use client";

import { useRouter } from "next/navigation";

import { Button, FindScene, Form, IntroLayout, TextField, useZodForm } from "@9ja-doorstep/shared-ui";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { findOrder } from "@/actions/tracking";
import { useAction } from "@/hooks/use-action";

const findForm = z.object({ code: z.string().min(1) });
const TITLES = { idle: "Where's my parcel?", searching: "Looking for it…", found: "Found it!" };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function FindOrder() {
  const router = useRouter();
  const form = useZodForm(findForm, { defaultValues: { code: "" } });
  const find = useAction(
    async (values: z.output<typeof findForm>) => (await Promise.all([findOrder(values.code), wait(1400)]))[0],
    { onSuccess: ({ token }) => void wait(1600).then(() => router.push(`/t/${token}`)) }
  );
  const state = find.isSuccess ? "found" : find.isPending ? "searching" : "idle";

  return (
    <IntroLayout name="9ja Doorstep" scene={state === "idle" ? undefined : <FindScene state={state} />}>
      <div className="space-y-1">
        <h1 aria-live="polite" className="font-display text-4xl">
          {TITLES[state]}
        </h1>
        <p className="text-sm text-muted-foreground">Enter the tracking code from your message.</p>
      </div>
      <Form form={form} onSubmit={(values) => find.mutate(values)} className="space-y-3">
        <TextField
          control={form.control}
          name="code"
          label="Tracking code"
          placeholder="7F3A9C21"
          autoCapitalize="characters"
          autoComplete="off"
          className="uppercase"
        />
        <Button type="submit" size="lg" className="w-full" loading={find.isPending} disabled={find.isSuccess}>
          {find.isPending ? "Searching" : "Find my order"}
          {!find.isPending && <ArrowRightIcon />}
        </Button>
      </Form>
    </IntroLayout>
  );
}
