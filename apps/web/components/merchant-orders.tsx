"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Button,
  type ColumnDef,
  DataTable,
  EmptyState,
  Input,
  PageHeader,
  ViewTabs,
  formatMoney,
} from "@9ja-doorstep/shared-ui";
import { PlusIcon } from "@phosphor-icons/react";

import { retrieveOrderCounts, retrieveOrders } from "@/actions/order";
import { useActionQuery } from "@/hooks/use-action-query";
import { useCursorQuery } from "@/hooks/use-cursor-query";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { useUrlState } from "@/hooks/use-url-state";
import { phoneLabel } from "@/lib/phone-label";
import { VIEWS, type View } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { StatusChip } from "./status-chip";

type Row = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

const TABS: View[] = ["all", "action_needed", "out_now"];

const items = (order: Row) => order.items.map((item) => `${item.qty}× ${item.name}`).join(", ");

const parcel = (order: Row) => (
  <div className="flex min-w-0 items-center gap-2.5 leading-tight">
    {order.image && <Image src={order.image} alt="" width={40} height={40} className="size-10 rounded-lg border" />}
    <div className="min-w-0">
      <p className="font-medium tabular-nums">{order.ref}</p>
      <p className="truncate text-xs text-muted-foreground">{items(order)}</p>
    </div>
  </div>
);

const COLUMNS: ColumnDef<Row>[] = [
  { id: "order", header: "Order", cell: ({ row }) => parcel(row.original) },
  {
    id: "recipient",
    header: "Recipient",
    cell: ({ row: { original } }) => (
      <div className="leading-tight">
        <p className="font-medium">{original.recipientName ?? "No name"}</p>
        <p className="text-xs text-muted-foreground tabular-nums">{phoneLabel(original.recipientPhone)}</p>
      </div>
    ),
  },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) => <span className="font-medium tabular-nums">{formatMoney(row.original.codAmount)}</span>,
  },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <StatusChip status={row.original.status} reason={row.original.statusReason} />,
  },
  { id: "created", header: "Booked", cell: ({ row }) => formatMoment(row.original.createdAt) },
];

export function MerchantOrders() {
  const url = useUrlState();
  const router = useRouter();
  const view = (url.get("view") || "all") as View;
  const search = url.get("q");
  const [draft, setDraft] = React.useState(search);
  useOrderFeed();

  React.useEffect(() => {
    if (draft === search) return;
    const timer = setTimeout(() => url.set({ q: draft }), 300);

    return () => clearTimeout(timer);
  }, [draft, search, url]);

  const counts = useActionQuery(["orders", "counts", "merchant"], () => retrieveOrderCounts(TABS));
  const orders = useCursorQuery(["orders", "merchant", view, search], (page) =>
    retrieveOrders({ view, q: search || undefined, ...page })
  );

  return (
    <>
      <PageHeader title="Your orders" description="Where every delivery stands.">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Search name, phone or ref"
          aria-label="Search orders"
          className="sm:w-64"
        />
        <Button asChild>
          <Link href="/merchant/orders/new">
            <PlusIcon />
            New order
          </Link>
        </Button>
      </PageHeader>
      <ViewTabs
        value={view}
        onValueChange={(value) => url.set({ view: value })}
        tabs={TABS.map((value) => ({ value, label: VIEWS[value].label, count: counts.data?.[value] }))}
      />
      <DataTable
        columns={COLUMNS}
        data={orders.data}
        getRowId={(row) => row.id}
        isLoading={orders.isLoading}
        pagination={orders.pagination}
        onRowClick={(row) => router.push(`/merchant/orders/${row.ref}`)}
        empty={<EmptyState title="No orders here" description={orders.error?.message ?? "Book one to get started."} />}
        renderCard={(row) => (
          <div className="space-y-2">
            {parcel(row)}
            <div className="flex items-end justify-between gap-3">
              <StatusChip status={row.status} reason={row.statusReason} />
              <p className="font-semibold tabular-nums">{formatMoney(row.codAmount)}</p>
            </div>
          </div>
        )}
      />
    </>
  );
}
