"use client";

import { Button, Form, RadioCardsField, TextareaField, useZodForm } from "@9ja-doorstep/shared-ui";
import { z } from "zod";

import { postComment } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { zComment } from "@/lib/api/zod.gen";

export function CommentForm({ orderRef, teamOnly }: { orderRef: string; teamOnly?: boolean }) {
  const form = useZodForm(zComment, { defaultValues: { body: "", visibility: "internal" } });
  const post = useAction((values: z.output<typeof zComment>) => postComment(orderRef, values, crypto.randomUUID()), {
    invalidate: [["orders"], ["events"]],
    onSuccess: () => form.reset(),
  });

  return (
    <Form form={form} onSubmit={(values) => post.mutate(values)} className="space-y-3">
      <TextareaField control={form.control} name="body" aria-label="Comment" placeholder="Add a comment" />
      <div className="flex flex-wrap items-center justify-end gap-2 [&>*:first-child:not(button)]:mr-auto">
        {!teamOnly && (
          <RadioCardsField
            control={form.control}
            name="visibility"
            options={[
              { value: "internal", label: "Team only" },
              { value: "merchant", label: "Merchant sees it" },
            ]}
            className="flex flex-wrap"
            cardClassName="min-h-8 gap-2 px-2.5 py-1.5 text-xs"
          />
        )}
        <Button type="submit" size="sm" disabled={post.isPending}>
          Comment
        </Button>
      </div>
    </Form>
  );
}
