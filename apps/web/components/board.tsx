"use client";

import * as React from "react";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import {
  Button,
  Chip,
  type ColumnDef,
  DataTable,
  EmptyState,
  FilterBar,
  type FilterDef,
  type FilterValues,
  Input,
  PageHeader,
  Person,
  type SortingState,
  ViewTabs,
  cn,
  formatMoney,
} from "@9ja-doorstep/shared-ui";
import { LightningIcon, PlusIcon } from "@phosphor-icons/react";
import { formatDistanceToNowStrict } from "date-fns";

import { retrieveOrderCounts, retrieveOrders } from "@/actions/order";
import { useActionQuery } from "@/hooks/use-action-query";
import { useCursorQuery } from "@/hooks/use-cursor-query";
import { useMerchants, useReasons, useRiders, useZones } from "@/hooks/use-lookups";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { useUrlState } from "@/hooks/use-url-state";
import { phoneLabel } from "@/lib/phone-label";
import type { OrderFilters } from "@/lib/api";
import { ORDER_SOURCE, ORDER_STATUS, REASONS, STATUS_LABEL, VIEWS, type View, reasonLabel } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { BulkBar } from "./bulk-bar";
import { AlertChips, StatusChip } from "./status-chip";

type Row = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];
type Range = { from?: string; to?: string };

const TABS = (Object.keys(VIEWS) as View[]).filter((view) => view !== "action_needed");
const REASON_CODES = [...new Set(Object.values(REASONS).flatMap(({ codes }) => codes))];
const UNASSIGNED = "unassigned";
const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const toOptions = (values: readonly string[], label: (value: string) => string) =>
  values.map((value) => ({ value, label: label(value) }));

function Due({ order }: { order: Row }) {
  const at = order.deadlineAt ?? order.scheduledAt;
  if (!at) return <span className="text-muted-foreground">Any time</span>;
  const open = order.status !== "delivered" && order.status !== "cancelled";

  return (
    <span data-tone="danger" className={cn("whitespace-nowrap", open && at < new Date() && "font-medium text-danger")}>
      {formatMoment(at)}
    </span>
  );
}

function Reference({ order }: { order: Row }) {
  return (
    <div className="leading-tight">
      <p className="flex items-center gap-1.5 font-medium whitespace-nowrap tabular-nums">
        {order.ref}
        {order.isUrgent && <LightningIcon weight="fill" aria-label="Urgent" className="size-3.5 text-warning" />}
        {order.hasUnreadMerchantComment && <span aria-label="Unread comment" className="size-2 rounded-full bg-info" />}
      </p>
      <p className="text-xs whitespace-nowrap text-muted-foreground">
        {order.merchantName} · {formatDistanceToNowStrict(order.createdAt, { addSuffix: true })}
      </p>
      <div className="mt-1 flex flex-wrap gap-1 empty:hidden">
        <AlertChips status={order.status} meta={order.meta} />
      </div>
    </div>
  );
}

const rider = (order: Row) =>
  order.rider ? <Person name={order.rider.name} image={order.rider.image} /> : <Chip>Unassigned</Chip>;

const items = (order: Row) => order.items.map((item) => `${item.qty}× ${item.name}`).join(", ");

const Photo = ({ src }: { src: string | null }) =>
  src && <Image src={src} alt="" width={40} height={40} className="size-10 shrink-0 rounded-lg border bg-card" />;

const COLUMNS: ColumnDef<Row>[] = [
  { id: "created", accessorKey: "createdAt", header: "Order", cell: ({ row }) => <Reference order={row.original} /> },
  {
    id: "recipient",
    header: "Recipient",
    enableSorting: false,
    cell: ({ row: { original } }) => (
      <div className="leading-tight">
        <p className="font-medium">{original.recipientName ?? "No name"}</p>
        <p className="text-xs text-muted-foreground tabular-nums">{phoneLabel(original.recipientPhone)}</p>
      </div>
    ),
  },
  {
    id: "zone",
    accessorKey: "zoneName",
    header: "Zone",
    cell: ({ row: { original } }) => (
      <div className="flex items-center gap-2.5 leading-tight">
        <Photo src={original.image} />
        <div className="min-w-0">
          <p className="truncate">{original.zoneName ?? "No zone"}</p>
          <p className="truncate text-xs text-muted-foreground">{items(original)}</p>
        </div>
      </div>
    ),
  },
  {
    id: "amount",
    header: "Amount",
    enableSorting: false,
    cell: ({ row }) => <span className="font-medium tabular-nums">{formatMoney(row.original.codAmount)}</span>,
  },
  {
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => <StatusChip status={row.original.status} reason={row.original.statusReason} />,
  },
  { id: "rider", header: "Rider", enableSorting: false, cell: ({ row }) => rider(row.original) },
  { id: "deadline", accessorKey: "deadlineAt", header: "Due", cell: ({ row }) => <Due order={row.original} /> },
];

function OrderCard({ order }: { order: Row }) {
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <Reference order={order} />
        <StatusChip status={order.status} />
      </div>
      <div className="flex items-center gap-3">
        <Photo src={order.image} />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{order.recipientName ?? phoneLabel(order.recipientPhone)}</p>
          <p className="truncate text-sm text-muted-foreground">
            {order.zoneName} · {items(order)}
          </p>
        </div>
        <p className="font-semibold tabular-nums">{formatMoney(order.codAmount)}</p>
      </div>
      <div className="flex items-center justify-between gap-3 text-sm">
        {rider(order)}
        <Due order={order} />
      </div>
    </div>
  );
}

export function Board() {
  const url = useUrlState();
  const router = useRouter();
  const view = (url.get("view") || "all") as View;
  const search = url.get("q");
  const filters = url.json<FilterValues>("filter", {});
  const sorting = url.json<SortingState>("sort", []);
  const [draft, setDraft] = React.useState(search);
  const [selected, setSelected] = React.useState<string[]>([]);
  const fresh = useOrderFeed();

  React.useEffect(() => {
    if (draft === search) return;
    const timer = setTimeout(() => url.set({ q: draft }), 300);

    return () => clearTimeout(timer);
  }, [draft, search, url]);

  const merchants = useMerchants();
  const zones = useZones();
  const reasons = useReasons();
  const riders = useRiders();
  const counts = useActionQuery(["orders", "counts"], () => retrieveOrderCounts(TABS));

  const named = (rows: { id: string; name: string }[] = []) => rows.map(({ id, name }) => ({ value: id, label: name }));
  const definitions: FilterDef[] = [
    {
      id: "status",
      label: "Status",
      type: "options",
      multiple: true,
      options: toOptions(ORDER_STATUS, (s) => STATUS_LABEL[s as Row["status"]]),
    },
    {
      id: "reason",
      label: "Reason",
      type: "options",
      multiple: true,
      options: toOptions([...new Set([...REASON_CODES, ...(reasons.data ?? []).map((r) => r.code)])], reasonLabel),
    },
    {
      id: "riderId",
      label: "Rider",
      type: "options",
      options: [{ value: UNASSIGNED, label: "Unassigned" }, ...named(riders.data)],
    },
    { id: "merchantId", label: "Merchant", type: "options", multiple: true, options: named(merchants.data) },
    { id: "zoneId", label: "Zone", type: "options", multiple: true, options: named(zones.data) },
    { id: "source", label: "Source", type: "options", multiple: true, options: toOptions(ORDER_SOURCE, reasonLabel) },
    { id: "urgent", label: "Urgent", type: "options", options: YES_NO },
    { id: "settled", label: "Settled", type: "options", options: YES_NO },
    { id: "created", label: "Created", type: "date" },
    { id: "scheduled", label: "Scheduled", type: "date" },
  ];

  const { riderId, urgent, settled, created, scheduled, ...lists } = filters;
  const one = (value: unknown) => (value ? ([value].flat()[0] as string) : undefined);
  const flag = (value: unknown) => one(value) && one(value) === "yes";
  const createdRange = (created ?? {}) as Range;
  const scheduledRange = (scheduled ?? {}) as Range;
  const query = {
    ...lists,
    view,
    q: search || undefined,
    riderId: one(riderId) === UNASSIGNED ? null : one(riderId),
    urgent: flag(urgent),
    settled: flag(settled),
    createdFrom: createdRange.from || undefined,
    createdTo: createdRange.to || undefined,
    scheduledFrom: scheduledRange.from || undefined,
    scheduledTo: scheduledRange.to || undefined,
    sort: sorting[0] && { by: sorting[0].id as NonNullable<OrderFilters["sort"]>["by"], desc: sorting[0].desc },
  } as OrderFilters;

  const orders = useCursorQuery(["orders", "list", query], (page) => retrieveOrders({ ...query, ...page }));

  return (
    <>
      <PageHeader title="Board" description="Every order, as it moves.">
        <Input
          type="search"
          aria-label="Search orders"
          placeholder="Search name, phone or ref"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-64 max-w-full"
        />
        <Button asChild>
          <Link href="/staff/orders/new">
            <PlusIcon />
            New order
          </Link>
        </Button>
      </PageHeader>
      <ViewTabs
        value={view}
        onValueChange={(next) => url.set({ view: next })}
        tabs={TABS.map((value) => ({ value, label: VIEWS[value].label, count: counts.data?.[value] }))}
      />
      <FilterBar filters={definitions} value={filters} onChange={(filter) => url.set({ filter })} />
      {selected.length > 0 && <BulkBar refs={selected} onDone={() => setSelected([])} />}
      <DataTable
        selected={selected}
        onSelectedChange={setSelected}
        columns={COLUMNS}
        data={orders.data}
        getRowId={(order) => order.ref}
        isLoading={orders.isLoading}
        sorting={sorting}
        onSortingChange={(sort) => url.set({ sort })}
        pagination={orders.pagination}
        onRowClick={(order) => router.push(`/staff/orders/${order.ref}`)}
        renderCard={(order) => <OrderCard order={order} />}
        getRowClassName={(order) => (fresh.includes(order.ref) ? "bg-success/10 transition-colors" : undefined)}
        empty={
          <EmptyState
            title={orders.error ? "Couldn't load orders" : "No orders here"}
            description={orders.error?.message ?? "Try another view or clear the filters."}
          />
        }
      />
    </>
  );
}
