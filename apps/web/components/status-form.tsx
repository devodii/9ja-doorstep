"use client";

import {
  Button,
  DateTimeField,
  Form,
  MoneyField,
  RadioCardsField,
  TextField,
  TextareaField,
  toast,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { PlusIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { postReason } from "@/actions/branch";
import type { retrieveOrders } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useReasons } from "@/hooks/use-lookups";
import { zReason, zStatusChange } from "@/lib/api/zod.gen";
import { sendStatus } from "@/lib/offline";
import { type OrderStatus, PAYMENT_METHOD, REASONS, STATUS_LABEL, reasonLabel } from "@/lib/status";

import { STATUS_LOOK } from "./status-chip";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

const REFRESH = [["orders"], ["events"], ["queue"]];

const changeSchema = zStatusChange.omit({ collectedAmount: true, paymentMethod: true }).extend({
  money: z.object({ amount: z.number().nullable(), currency: z.string(), method: z.enum(PAYMENT_METHOD) }).optional(),
});

function AddReason({ status, onAdded }: { status: OrderStatus; onAdded: (code: string) => void }) {
  const form = useZodForm(zReason, { defaultValues: { status, code: "" } });
  const add = useAction((values: z.output<typeof zReason>) => postReason(values), {
    invalidate: [["reasons"]],
    onSuccess: (reason) => {
      onAdded(reason.code);
      form.reset();
    },
  });
  const submit = form.handleSubmit((values) => add.mutate(values));

  return (
    <div className="flex items-start gap-2">
      <TextField
        control={form.control}
        name="code"
        aria-label="New reason"
        placeholder="Add your own reason"
        wrapperClassName="flex-1"
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          void submit();
        }}
      />
      <Button type="button" variant="outline" disabled={add.isPending} onClick={() => void submit()}>
        <PlusIcon />
        Add
      </Button>
    </div>
  );
}

export function StatusForm({
  order,
  status,
  canAddReason,
  onDone,
}: {
  order: Order;
  status: OrderStatus;
  canAddReason?: boolean;
  onDone: () => void;
}) {
  const delivering = status === "delivered";
  const reasons = useReasons();
  const builtIn = REASONS[status].codes;
  const custom = (reasons.data ?? []).filter((r) => r.status === status).map((r) => r.code);
  const codes = [...new Set([...builtIn, ...custom])];
  const form = useZodForm(changeSchema, {
    defaultValues: {
      status,
      statusReason: null,
      statusNote: null,
      money: delivering ? { amount: order.codAmount, currency: "NGN", method: "cash" } : undefined,
    },
  });
  const change = useAction(
    ({ money, ...values }: z.output<typeof changeSchema>) =>
      sendStatus(order.ref, { ...values, collectedAmount: money?.amount ?? undefined, paymentMethod: money?.method }),
    {
      invalidate: REFRESH,
      onSuccess: (result) => {
        toast.success(result === "queued" ? "Saved. It sends when you're back online" : STATUS_LABEL[status]);
        onDone();
      },
    }
  );

  return (
    <Form form={form} onSubmit={(values) => change.mutate(values)}>
      {delivering && (
        <MoneyField
          control={form.control}
          name="money"
          label="Amount collected"
          expected={order.codAmount}
          methods={PAYMENT_METHOD.map((value) => ({ value, label: value === "pos" ? "POS" : reasonLabel(value) }))}
        />
      )}
      {codes.length > 0 && (
        <RadioCardsField
          control={form.control}
          name="statusReason"
          label="Reason"
          options={codes.map((value) => ({ value, label: reasonLabel(value) }))}
        />
      )}
      {canAddReason && builtIn.length > 0 && (
        <AddReason status={status} onAdded={(code) => form.setValue("statusReason", code)} />
      )}
      {status === "booked" && <DateTimeField control={form.control} name="scheduledAt" label="Scheduled for" />}
      <TextareaField control={form.control} name="statusNote" label="Note" />
      <Button type="submit" size="lg" className="w-full" disabled={change.isPending}>
        {STATUS_LOOK[status].action}
      </Button>
    </Form>
  );
}
