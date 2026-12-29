"use client";

import Image from "next/image";

import {
  Button,
  EmptyState,
  Journey,
  PageHeader,
  Person,
  SectionCard,
  Skeleton,
  formatMoney,
} from "@9ja-doorstep/shared-ui";
import { ClockCounterClockwiseIcon, MapPinIcon, PackageIcon, PhoneIcon } from "@phosphor-icons/react";

import { trackOrder } from "@/actions/tracking";
import { useActionQuery } from "@/hooks/use-action-query";
import { type OrderStatus, STATUS_LABEL } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { RouteMap } from "./delivery-map";
import { OrderTimeline } from "./order-timeline";
import { STATUS_LOOK, StatusChip } from "./status-chip";

const JOURNEY: OrderStatus[] = ["pending", "booked", "in_transit", "delivered"];

export function Tracking({ token }: { token: string }) {
  const found = useActionQuery(["track", token], () => trackOrder(token), { refetchInterval: 15_000 });
  const order = found.data;

  if (found.isLoading) return <Skeleton className="h-96 rounded-2xl" />;
  if (!order) return <EmptyState title="Order not found" description={found.error?.message ?? "Check your link."} />;

  const stopped = order.status === "failed" || order.status === "cancelled";
  const path = stopped ? [...JOURNEY.slice(0, 3), order.status] : JOURNEY;
  const { tone } = STATUS_LOOK[order.status];

  return (
    <>
      <PageHeader title={order.ref} description={`From ${order.merchantName}`}>
        <StatusChip status={order.status} />
      </PageHeader>
      <Journey
        tone={tone}
        current={stopped ? 3 : JOURNEY.indexOf(order.status)}
        moving={order.status === "in_transit"}
        steps={path.map((step) => ({ label: STATUS_LABEL[step], icon: STATUS_LOOK[step].icon }))}
      />
      <SectionCard icon={MapPinIcon} tone="danger" title="Delivery">
        <RouteMap
          address={order.address}
          place={[order.address, order.zoneName, "Port Harcourt"].filter(Boolean).join(", ")}
          position={order.position}
          trip={order.trip}
        />
        {!order.position && order.scheduledAt && order.status !== "delivered" && !stopped && (
          <p className="text-sm text-muted-foreground">Planned for {formatMoment(order.scheduledAt)}</p>
        )}
        {order.rider && (
          <div className="flex items-center justify-between gap-2">
            <Person name={order.rider.name} image={order.rider.image} description="Your rider" />
            <Button asChild>
              <a href={`tel:${order.rider.phone}`}>
                <PhoneIcon weight="fill" />
                Call
              </a>
            </Button>
          </div>
        )}
      </SectionCard>
      <SectionCard icon={PackageIcon} tone="warning" title={order.status === "delivered" ? "Paid" : "To pay"}>
        <p className="font-display text-5xl tabular-nums">{formatMoney(order.codAmount)}</p>
        <div className="flex items-center gap-3">
          {order.image && (
            <Image src={order.image} alt="" width={56} height={56} className="size-14 rounded-xl border" />
          )}
          <ul className="text-sm">
            {order.items.map((item, i) => (
              <li key={i}>
                {item.qty}× {item.name}
              </li>
            ))}
          </ul>
        </div>
      </SectionCard>
      <SectionCard icon={ClockCounterClockwiseIcon} tone="violet" title="Progress">
        <OrderTimeline
          events={order.events.map((event) => ({ ...event, orderRef: order.ref }) as never)}
          status={order.status}
        />
      </SectionCard>
    </>
  );
}
