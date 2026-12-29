"use client";

import Link from "next/link";

import { Button, PageHeader, SectionCard, Skeleton, formatMoney } from "@9ja-doorstep/shared-ui";
import { ArrowLeftIcon, ClockCounterClockwiseIcon, MapPinIcon, PackageIcon } from "@phosphor-icons/react";

import { retrieveEvents, retrieveOrders } from "@/actions/order";
import { useActionQuery } from "@/hooks/use-action-query";
import { phoneLabel } from "@/lib/phone-label";

import { CommentForm } from "./comment-form";
import { DeliveryMap } from "./delivery-map";
import { OrderTimeline } from "./order-timeline";
import { RiderActions } from "./rider-actions";
import { StatusChip, StatusNote } from "./status-chip";

export function RiderOrder({ orderRef }: { orderRef: string }) {
  const found = useActionQuery(["orders", "one", orderRef], () => retrieveOrders({ ref: orderRef }), {
    refetchInterval: 15_000,
  });
  const order = found.data?.data[0];
  const events = useActionQuery(["events", orderRef, order?.updatedAt], () => retrieveEvents({ ref: orderRef }));

  if (!order) return <Skeleton className="h-96 rounded-2xl" />;

  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/rider">
          <ArrowLeftIcon />
          Today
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
        description={order.merchantName}
      />
      <StatusNote status={order.status} reason={order.statusReason} note={order.statusNote} />
      <RiderActions order={order} />
      <SectionCard icon={MapPinIcon} tone="danger" title={order.recipientName ?? "No name"}>
        <DeliveryMap order={order} />
        {order.recipientPhone2 && (
          <Button asChild variant="outline" className="w-full">
            <a href={`/go/call/${order.ref}?n=2`}>Second number {phoneLabel(order.recipientPhone2)}</a>
          </Button>
        )}
      </SectionCard>
      <SectionCard icon={PackageIcon} tone="warning" title="Collect">
        <p className="font-display text-5xl tabular-nums">{formatMoney(order.codAmount)}</p>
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
    </div>
  );
}
