"use client";

import * as React from "react";

import { Button, Sheet, SheetContent, SheetHeader, SheetTitle, toast } from "@9ja-doorstep/shared-ui";
import { PhoneIcon } from "@phosphor-icons/react";

import type { retrieveOrders } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { sendStatus } from "@/lib/offline";
import { type OrderStatus, STATUS_TARGETS, TRANSITIONS } from "@/lib/status";

import { STATUS_LOOK } from "./status-chip";
import { StatusForm } from "./status-form";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

export function RiderActions({ order }: { order: Order }) {
  const [next, setNext] = React.useState<OrderStatus | null>(null);
  const start = useAction(() => sendStatus(order.ref, { status: "in_transit" }), {
    invalidate: [["orders"], ["events"], ["queue"]],
    onSuccess: (result) => {
      if (result === "queued") toast.success("Saved. It sends when you're back online");
    },
  });
  const targets = TRANSITIONS[order.status].filter((status) => STATUS_TARGETS.rider?.includes(status));

  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="lg" variant="outline" className="flex-1">
        <a href={`/go/call/${order.ref}`}>
          <PhoneIcon weight="fill" />
          Call
        </a>
      </Button>
      {targets.map((status) => {
        const { icon: StatusIcon, action } = STATUS_LOOK[status];

        return (
          <Button
            key={status}
            size="lg"
            variant={status === "failed" ? "outline" : "default"}
            className="flex-1"
            disabled={start.isPending}
            onClick={() => (status === "in_transit" ? start.mutate(undefined) : setNext(status))}
          >
            <StatusIcon weight="fill" />
            {action}
          </Button>
        );
      })}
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
    </div>
  );
}
