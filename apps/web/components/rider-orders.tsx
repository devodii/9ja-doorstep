"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";

import { Chip, EmptyState, OptionSelect, PageHeader, Skeleton, formatMoney } from "@9ja-doorstep/shared-ui";
import { CloudArrowUpIcon, LightningIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { format, isAfter, subDays } from "date-fns";

import { retrieveOrders } from "@/actions/order";
import { execute } from "@/lib/action-handler";
import { cached, queued } from "@/lib/offline";
import { formatMoment, lagos, lagosDayRange } from "@/lib/time";

import { RiderActions } from "./rider-actions";
import { StatusChip } from "./status-chip";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

const SORTS = {
  deadline: "Deadline first",
  scheduled: "Scheduled time",
  zone: "By zone",
};

const ordersFor = async (filters: Parameters<typeof retrieveOrders>[0]) =>
  (await execute(retrieveOrders({ ...filters, limit: 100 }))).data;

function RiderCard({ order, waiting }: { order: Order; waiting: boolean }) {
  const due = order.deadlineAt ?? order.scheduledAt;

  return (
    <li className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs">
      <Link href={`/rider/orders/${order.ref}`} className="block space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground tabular-nums">
            {order.ref}
            {order.isUrgent && <LightningIcon weight="fill" aria-label="Urgent" className="size-3.5 text-warning" />}
          </p>
          {waiting ? (
            <Chip tone="warning" icon={CloudArrowUpIcon}>
              Waiting to send
            </Chip>
          ) : (
            <StatusChip status={order.status} />
          )}
        </div>
        <div className="flex gap-3">
          {order.image && (
            <Image src={order.image} alt="" width={56} height={56} className="size-14 shrink-0 rounded-xl border" />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{order.recipientName ?? "No name"}</p>
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {[order.address, order.zoneName].filter(Boolean).join(", ")}
            </p>
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-display text-3xl tabular-nums">{formatMoney(order.codAmount)}</p>
          <p className="text-xs text-muted-foreground">{due ? formatMoment(due) : "Any time"}</p>
        </div>
      </Link>
      {order.status !== "delivered" && order.status !== "cancelled" && <RiderActions order={order} />}
    </li>
  );
}

function Sections({ sections }: { sections: [string, Order[]][] }) {
  const queue = useQuery({ queryKey: ["queue"], queryFn: queued, networkMode: "always" });
  const waiting = new Set(queue.data?.map((item) => item.ref));

  return sections
    .filter(([, rows]) => rows.length)
    .map(([title, rows]) => (
      <section key={title} className="space-y-3">
        <h2 className="flex items-baseline gap-2 font-display text-xl">
          {title}
          <span className="font-sans text-xs text-muted-foreground">{rows.length}</span>
        </h2>
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((order) => (
            <RiderCard key={order.ref} order={order} waiting={waiting.has(order.ref)} />
          ))}
        </ul>
      </section>
    ));
}

export function RiderToday() {
  const [by, setBy] = React.useState<keyof typeof SORTS>("deadline");
  const today = useQuery({
    queryKey: ["orders", "rider", by],
    networkMode: "always",
    refetchInterval: 15_000,
    queryFn: () =>
      cached(`today:${by}`, async () => {
        const [open, delivered] = await Promise.all([
          ordersFor({ status: ["pending", "booked", "in_transit", "failed"], sort: { by } }),
          ordersFor({ deliveredOn: format(lagos(), "yyyy-MM-dd") }),
        ]);

        return { open, delivered };
      }),
  });

  const open = today.data?.open ?? [];
  const delivered = today.data?.delivered ?? [];
  const tomorrow = lagosDayRange().end;
  const later = (order: Order) => !!order.scheduledAt && order.scheduledAt >= tomorrow;
  const cash = delivered.reduce((sum, order) => sum + (order.collectedAmount ?? 0), 0);
  const sections: [string, Order[]][] = [
    ["On the way", open.filter((order) => order.status === "in_transit")],
    ["To deliver", open.filter((order) => order.status === "booked" && !later(order))],
    ["Later", open.filter((order) => order.status === "booked" && later(order))],
    ["Waiting on the office", open.filter((order) => order.status === "pending")],
    ["Failed", open.filter((order) => order.status === "failed")],
    ["Delivered today", delivered],
  ];

  return (
    <>
      <PageHeader title="Today" description={`${delivered.length} delivered · ${formatMoney(cash)} collected`}>
        <OptionSelect
          value={by}
          onValueChange={(value) => setBy(value as keyof typeof SORTS)}
          options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))}
          triggerAria-label="Sort"
        />
      </PageHeader>
      {today.isLoading ? (
        <Skeleton className="h-60 rounded-2xl" />
      ) : open.length + delivered.length ? (
        <Sections sections={sections} />
      ) : (
        <EmptyState title="Nothing to deliver yet" description={today.error?.message ?? "New orders show up here."} />
      )}
    </>
  );
}

export function RiderHistory() {
  const history = useQuery({
    queryKey: ["orders", "rider", "history"],
    networkMode: "always",
    queryFn: () =>
      cached("history", () =>
        ordersFor({
          status: ["delivered", "failed", "cancelled"],
          updatedFrom: format(subDays(lagos(), 6), "yyyy-MM-dd"),
        })
      ),
  });
  const since = subDays(lagosDayRange().start, 6);
  const rows = (history.data ?? []).filter((order) => isAfter(order.updatedAt, since));
  const days = [...new Set(rows.map((order) => format(lagos(order.updatedAt), "EEEE, d MMM")))];

  return (
    <>
      <PageHeader title="History" description="The last 7 days" />
      {history.isLoading ? (
        <Skeleton className="h-60 rounded-2xl" />
      ) : rows.length ? (
        <Sections
          sections={days.map((day) => [day, rows.filter((o) => format(lagos(o.updatedAt), "EEEE, d MMM") === day)])}
        />
      ) : (
        <EmptyState title="No history yet" description={history.error?.message ?? "Finished orders show up here."} />
      )}
    </>
  );
}
