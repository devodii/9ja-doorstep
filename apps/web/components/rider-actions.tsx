"use client";

import * as React from "react";

import {
  Button,
  type RowAction,
  RowActions,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  cn,
  toast,
} from "@9ja-doorstep/shared-ui";
import { PhoneIcon } from "@phosphor-icons/react";

import type { retrieveOrders } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { sendStatus } from "@/lib/offline";
import { type OrderStatus, STATUS_TARGETS, TRANSITIONS } from "@/lib/status";

import { STATUS_LOOK } from "./status-chip";
import { StatusForm } from "./status-form";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

export function RiderActions({ order, layout = "full" }: { order: Order; layout?: "full" | "card" | "menu" }) {
  const [next, setNext] = React.useState<OrderStatus | null>(null);
  const start = useAction(() => sendStatus(order.ref, { status: "in_transit" }), {
    invalidate: [["orders"], ["events"], ["queue"]],
    onSuccess: (result) => {
      if (result === "queued") toast.success("Saved. It sends when you're back online");
    },
  });
  const targets = TRANSITIONS[order.status].filter((status) => STATUS_TARGETS.rider?.includes(status));

  const primary = targets.find((status) => status !== "failed");
  const Primary = primary && STATUS_LOOK[primary];
  const canFail = targets.includes("failed");
  const Failed = STATUS_LOOK.failed.icon;

  const run = (status: OrderStatus) => (status === "in_transit" ? start.mutate(undefined) : setNext(status));
  const sheet = (
    <Sheet open={!!next} onOpenChange={(open) => !open && setNext(null)}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{next && STATUS_LOOK[next].action}</SheetTitle>
        </SheetHeader>
        <div className="mx-auto w-full max-w-md px-4 pb-6">
          {next && <StatusForm order={order} status={next} onDone={() => setNext(null)} />}
        </div>
      </SheetContent>
    </Sheet>
  );

  const others: RowAction[] = [
    { label: "Call customer", icon: PhoneIcon, href: `/go/call/${order.ref}` },
    ...(canFail
      ? [{ label: "Couldn't deliver", icon: Failed, destructive: true, onSelect: () => setNext("failed") }]
      : []),
  ];

  if (layout === "menu" || (layout === "card" && primary && Primary)) {
    const inMenu = layout === "menu" && primary && Primary;

    return (
      <div className="flex items-center justify-end gap-2">
        {layout === "card" && primary && Primary && (
          <Button size="lg" className="flex-1" loading={start.isPending} onClick={() => run(primary)}>
            <Primary.icon weight="fill" />
            {Primary.action}
          </Button>
        )}
        <RowActions
          label={`Actions for ${order.ref}`}
          actions={[
            ...(inMenu ? [{ label: Primary.action, icon: Primary.icon, onSelect: () => run(primary) }] : []),
            ...others,
          ]}
        />
        {sheet}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {primary && Primary && (
        <Button
          size="lg"
          className="col-span-2 h-14 rounded-xl text-base"
          loading={start.isPending}
          onClick={() => run(primary)}
        >
          <Primary.icon weight="fill" className="size-5" />
          {Primary.action}
        </Button>
      )}
      <Button asChild size="lg" variant="secondary" className={cn("h-12 rounded-xl", !canFail && "col-span-2")}>
        <a href={`/go/call/${order.ref}`}>
          <PhoneIcon weight="fill" />
          Call customer
        </a>
      </Button>
      {canFail && (
        <Button
          size="lg"
          variant="ghost"
          className="h-12 rounded-xl bg-danger/10 text-danger hover:bg-danger/20 hover:text-danger"
          onClick={() => setNext("failed")}
        >
          <Failed weight="fill" />
          Couldn&apos;t deliver
        </Button>
      )}
      {sheet}
    </div>
  );
}
