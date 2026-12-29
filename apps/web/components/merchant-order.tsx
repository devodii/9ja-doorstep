"use client";

import * as React from "react";

import Link from "next/link";

import {
  Button,
  Journey,
  PageHeader,
  Person,
  SectionCard,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
  formatMoney,
} from "@9ja-doorstep/shared-ui";
import {
  ArrowLeftIcon,
  ClockCounterClockwiseIcon,
  MapPinIcon,
  PackageIcon,
  PencilSimpleIcon,
  ProhibitIcon,
} from "@phosphor-icons/react";

import { retrieveEvents, retrieveOrders, setStatus } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { phoneLabel } from "@/lib/phone-label";
import { EDITABLE_WHILE, type OrderStatus, STATUS_LABEL } from "@/lib/status";

import { CommentForm } from "./comment-form";
import { DeliveryMap } from "./delivery-map";
import { OrderForm } from "./order-form";
import { OrderTimeline } from "./order-timeline";
import { STATUS_LOOK, StatusChip, StatusNote } from "./status-chip";

const JOURNEY: OrderStatus[] = ["pending", "booked", "in_transit", "delivered"];

export function MerchantOrder({ orderRef }: { orderRef: string }) {
  const [editing, setEditing] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  useOrderFeed();

  const found = useActionQuery(["orders", "one", orderRef], () => retrieveOrders({ ref: orderRef }));
  const order = found.data?.data[0];
  const events = useActionQuery(["events", orderRef, order?.updatedAt], () => retrieveEvents({ ref: orderRef }));
  const cancel = useAction(
    () => setStatus(orderRef, { status: "cancelled", statusReason: "customer_cancelled" }, crypto.randomUUID()),
    { invalidate: [["orders"], ["events"]], successMsg: "Order cancelled", onSuccess: () => setConfirming(false) }
  );

  if (!order) return <Skeleton className="h-96 rounded-2xl" />;

  const open = EDITABLE_WHILE.merchant?.includes(order.status);
  const stopped = order.status === "failed" || order.status === "cancelled";
  const path = stopped ? [...JOURNEY.slice(0, 3), order.status] : JOURNEY;
  const { tone } = STATUS_LOOK[order.status];

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/merchant/orders">
          <ArrowLeftIcon />
          Orders
        </Link>
      </Button>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.ref}
            <span className="font-sans">
              <StatusChip status={order.status} />
            </span>
          </span>
        }
        description={[order.externalRef, `Code ${order.trackingCode}`].filter(Boolean).join(" · ")}
      >
        {open && (
          <>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <PencilSimpleIcon />
              Edit
            </Button>
            <Button
              variant={confirming ? "destructive" : "outline"}
              loading={cancel.isPending}
              onClick={() => (confirming ? cancel.mutate(undefined) : setConfirming(true))}
              onBlur={() => setConfirming(false)}
            >
              <ProhibitIcon />
              {confirming ? "Tap again to cancel" : "Cancel order"}
            </Button>
          </>
        )}
      </PageHeader>
      <StatusNote status={order.status} reason={order.statusReason} />
      <Journey
        tone={tone}
        current={stopped ? 3 : JOURNEY.indexOf(order.status)}
        moving={order.status === "in_transit"}
        steps={path.map((step) => ({ label: STATUS_LABEL[step], icon: STATUS_LOOK[step].icon }))}
      />
      <SectionCard icon={MapPinIcon} tone="danger" title={order.recipientName ?? "No name"}>
        <p className="text-sm text-muted-foreground tabular-nums">{phoneLabel(order.recipientPhone)}</p>
        <DeliveryMap order={order} />
        {order.rider && <Person name={order.rider.name} image={order.rider.image} description="Your rider" />}
      </SectionCard>
      <SectionCard icon={PackageIcon} tone="warning" title="Parcel">
        <p className="font-display text-4xl tabular-nums">{formatMoney(order.codAmount)}</p>
        <ul className="space-y-1 text-sm">
          {order.items.map((item, i) => (
            <li key={i}>
              {item.qty}× {item.name}
            </li>
          ))}
        </ul>
      </SectionCard>
      <SectionCard icon={ClockCounterClockwiseIcon} tone="violet" title="Timeline">
        <OrderTimeline events={events.data?.data ?? []} status={order.status} />
        <CommentForm orderRef={orderRef} teamOnly />
      </SectionCard>
      <Sheet open={editing} onOpenChange={setEditing}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Edit {order.ref}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            <OrderForm order={order} asMerchant onSaved={() => setEditing(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
