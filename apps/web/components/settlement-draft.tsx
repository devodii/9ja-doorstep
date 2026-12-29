"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import {
  AmountField,
  Button,
  Checkbox,
  EmptyState,
  Form,
  PageHeader,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { HandCoinsIcon } from "@phosphor-icons/react";
import { z } from "zod";

import { putOrder, retrieveOrders } from "@/actions/order";
import { postSettlement } from "@/actions/settlement";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

const feeForm = z.object({ deliveryFee: z.number("Enter a fee").int().min(0) });

function Fee({ order }: { order: Order }) {
  const form = useZodForm(feeForm, { defaultValues: { deliveryFee: order.deliveryFee ?? undefined } });
  const save = useAction((deliveryFee: number) => putOrder(order.ref, { deliveryFee }), {
    invalidate: [["draft"], ["unsettled"]],
    successMsg: `Fee saved for ${order.ref}`,
  });
  const submit = ({ deliveryFee }: z.output<typeof feeForm>) => {
    if (deliveryFee !== order.deliveryFee) save.mutate(deliveryFee);
  };

  return (
    <Form form={form} onSubmit={submit} className="w-32">
      <div onBlur={() => void form.handleSubmit(submit)()}>
        <AmountField
          control={form.control}
          name="deliveryFee"
          aria-label={`Delivery fee for ${order.ref}`}
          placeholder="Fee"
          prefix="₦"
          className="text-sm"
          containerClassName="h-9"
          wrapperClassName="-mb-5 space-y-0"
        />
      </div>
    </Form>
  );
}

export function SettlementDraft({ merchantId }: { merchantId: string }) {
  const router = useRouter();
  const [held, setHeld] = React.useState<string[]>([]);
  const draft = useActionQuery(["draft", merchantId], () =>
    retrieveOrders({ merchantId: [merchantId], status: ["delivered"], settled: false, limit: 100 })
  );
  const orders = draft.data?.data ?? [];
  const picked = orders.filter((order) => !held.includes(order.id));
  const collected = picked.reduce((total, order) => total + (order.collectedAmount ?? 0), 0);
  const fees = picked.reduce((total, order) => total + (order.deliveryFee ?? 0), 0);
  const missing = picked.filter((order) => order.deliveryFee === null).length;
  const create = useAction(postSettlement, {
    invalidate: [["settlements"], ["unsettled"], ["draft"]],
    successMsg: "Settlement created",
    onSuccess: ({ ref }) => router.push(`/staff/settlements/${ref}`),
  });

  if (!draft.isLoading && !orders.length) {
    return (
      <EmptyState icon={HandCoinsIcon} title="Nothing to settle" description="Every delivered order is paid up." />
    );
  }

  return (
    <>
      <PageHeader
        title={orders[0] ? `Settle ${orders[0].merchantName}` : "Settle"}
        description="Untick an order to hold it over."
      />
      <ul className="divide-y rounded-xl border bg-card">
        {orders.map((order) => (
          <li key={order.id} className="flex flex-wrap items-center gap-3 px-3 py-5">
            <Checkbox
              aria-label={`Include ${order.ref}`}
              checked={!held.includes(order.id)}
              onCheckedChange={(on) => setHeld(on ? held.filter((id) => id !== order.id) : [...held, order.id])}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{order.ref}</p>
              <p className="truncate text-xs text-muted-foreground">{order.recipientName ?? order.recipientPhone}</p>
            </div>
            <p className="text-sm font-semibold tabular-nums">{formatMoney(order.collectedAmount ?? 0)}</p>
            <Fee order={order} />
          </li>
        ))}
      </ul>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <dl className="flex gap-6 text-sm">
          {[
            ["Collected", collected],
            ["Fees", fees],
            ["Payout", collected - fees],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-semibold tabular-nums">{formatMoney(value as number)}</dd>
            </div>
          ))}
        </dl>
        <Button
          loading={create.isPending}
          disabled={!picked.length || !!missing}
          onClick={() => create.mutate({ merchantId, orderIds: picked.map((order) => order.id) })}
        >
          {missing ? `Set ${missing} missing ${missing === 1 ? "fee" : "fees"}` : `Settle ${picked.length} orders`}
        </Button>
      </div>
    </>
  );
}
