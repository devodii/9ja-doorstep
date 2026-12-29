"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Chip,
  type ColumnDef,
  DataTable,
  EmptyState,
  FilterBar,
  type FilterDef,
  type FilterValues,
  Input,
  OptionSelect,
  PageHeader,
  ViewTabs,
  formatMoney,
} from "@9ja-doorstep/shared-ui";
import { CloudArrowUpIcon, LightningIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { format, isAfter, subDays } from "date-fns";

import { retrieveOrders } from "@/actions/order";
import { execute } from "@/lib/action-handler";
import { cached, queued } from "@/lib/offline";
import { STATUS_LABEL } from "@/lib/status";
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

const isLater = (order: Order) => !!order.scheduledAt && order.scheduledAt >= lagosDayRange().end;

const TODAY_TABS: { value: string; label: string; matches: (order: Order) => boolean }[] = [
  { value: "all", label: "All", matches: () => true },
  { value: "moving", label: "On the way", matches: (o) => o.status === "in_transit" },
  { value: "due", label: "To deliver", matches: (o) => o.status === "booked" && !isLater(o) },
  { value: "later", label: "Later", matches: (o) => o.status === "booked" && isLater(o) },
  { value: "pending", label: "Waiting on the office", matches: (o) => o.status === "pending" },
  { value: "failed", label: "Failed", matches: (o) => o.status === "failed" },
  { value: "delivered", label: "Delivered", matches: (o) => o.status === "delivered" },
];

const due = (order: Order) => {
  const at = order.deadlineAt ?? order.scheduledAt;

  return at ? formatMoment(at) : "Any time";
};

function OrderLink({ order }: { order: Order }) {
  return (
    <Link href={`/rider/orders/${order.ref}`} className="flex items-center gap-1.5 font-medium tabular-nums">
      {order.ref}
      {order.isUrgent && <LightningIcon weight="fill" aria-label="Urgent" className="size-3.5 text-warning" />}
    </Link>
  );
}

function Recipient({ order }: { order: Order }) {
  return (
    <Link href={`/rider/orders/${order.ref}`} className="flex gap-3">
      {order.image && (
        <Image src={order.image} alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg border" />
      )}
      <span className="min-w-0">
        <span className="block font-medium">{order.recipientName ?? "No name"}</span>
        <span className="line-clamp-2 text-sm whitespace-normal text-muted-foreground">
          {[order.address, order.zoneName].filter(Boolean).join(", ")}
        </span>
      </span>
    </Link>
  );
}

const Actions = ({ order, layout }: { order: Order; layout: "card" | "menu" }) =>
  order.status !== "delivered" &&
  order.status !== "cancelled" && (
    <div onClick={(e) => e.stopPropagation()}>
      <RiderActions order={order} layout={layout} />
    </div>
  );

function OrderTable({
  orders,
  isLoading,
  error,
  children,
}: {
  orders: Order[];
  isLoading: boolean;
  error?: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<FilterValues>({});
  const queue = useQuery({ queryKey: ["queue"], queryFn: queued, networkMode: "always" });
  const waiting = new Set(queue.data?.map((item) => item.ref));

  const statuses = [...new Set(orders.map((order) => order.status))];
  const zones = [...new Set(orders.flatMap((order) => order.zoneName ?? []))].sort();
  const definitions: FilterDef[] = [
    {
      id: "status",
      label: "Status",
      type: "options",
      multiple: true,
      options: statuses.map((value) => ({ value, label: STATUS_LABEL[value] })),
    },
    {
      id: "zone",
      label: "Zone",
      type: "options",
      multiple: true,
      options: zones.map((value) => ({ value, label: value })),
    },
    { id: "urgent", label: "Urgent", type: "options", options: [{ value: "yes", label: "Urgent only" }] },
  ];
  const picked = (id: string) => (filters[id] ? ([filters[id]].flat() as string[]) : null);
  const term = search.trim().toLowerCase();
  const rows = orders.filter(
    (order) =>
      (picked("status")?.includes(order.status) ?? true) &&
      (picked("zone")?.includes(order.zoneName ?? "") ?? true) &&
      (!picked("urgent") || order.isUrgent) &&
      `${order.ref} ${order.recipientName ?? ""} ${order.recipientPhone} ${order.address}`.toLowerCase().includes(term)
  );

  const chip = (order: Order) =>
    waiting.has(order.ref) ? (
      <Chip tone="warning" icon={CloudArrowUpIcon}>
        Waiting to send
      </Chip>
    ) : (
      <StatusChip status={order.status} />
    );

  const columns: ColumnDef<Order>[] = [
    { id: "ref", header: "Order", cell: ({ row }) => <OrderLink order={row.original} /> },
    { id: "recipient", header: "Recipient", cell: ({ row }) => <Recipient order={row.original} /> },
    {
      id: "amount",
      header: "Amount",
      cell: ({ row }) => <span className="font-semibold tabular-nums">{formatMoney(row.original.codAmount)}</span>,
    },
    { id: "status", header: "Status", cell: ({ row }) => chip(row.original) },
    { id: "due", header: "Due", cell: ({ row }) => due(row.original) },
    { id: "actions", header: "", cell: ({ row }) => <Actions order={row.original} layout="menu" /> },
  ];

  return (
    <>
      {children}
      <Input
        type="search"
        aria-label="Search orders"
        placeholder="Search name, phone, address or ref"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="h-11 md:h-9 md:max-w-sm"
      />
      <FilterBar filters={definitions} value={filters} onChange={setFilters} />
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(order) => order.ref}
        isLoading={isLoading}
        onRowClick={(order) =>
          window.matchMedia("(min-width: 768px)").matches && router.push(`/rider/orders/${order.ref}`)
        }
        empty={
          <EmptyState
            title={orders.length ? "Nothing matches" : "No orders here"}
            description={error ?? (orders.length ? "Clear the search or filters." : "New orders show up here.")}
          />
        }
        renderCard={(order) => (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <OrderLink order={order} />
              {chip(order)}
            </div>
            <Recipient order={order} />
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-lg font-semibold tabular-nums">{formatMoney(order.codAmount)}</p>
              <p className="text-xs text-muted-foreground">{due(order)}</p>
            </div>
            <Actions order={order} layout="card" />
          </div>
        )}
      />
    </>
  );
}

export function RiderToday() {
  const [by, setBy] = React.useState<keyof typeof SORTS>("deadline");
  const [tab, setTab] = React.useState("all");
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

  const delivered = today.data?.delivered ?? [];
  const all = [...(today.data?.open ?? []), ...delivered];
  const cash = delivered.reduce((sum, order) => sum + (order.collectedAmount ?? 0), 0);
  const { matches } = TODAY_TABS.find((t) => t.value === tab)!;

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
      <OrderTable orders={all.filter(matches)} isLoading={today.isLoading} error={today.error?.message}>
        <ViewTabs
          value={tab}
          onValueChange={setTab}
          tabs={TODAY_TABS.map((t) => ({ value: t.value, label: t.label, count: all.filter(t.matches).length }))}
        />
      </OrderTable>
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
  const rows = (history.data ?? [])
    .filter((order) => isAfter(order.updatedAt, since))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return (
    <>
      <PageHeader title="History" description="The last 7 days" />
      <OrderTable orders={rows} isLoading={history.isLoading} error={history.error?.message} />
    </>
  );
}
