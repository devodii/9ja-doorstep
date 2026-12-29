"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, Chip, type ColumnDef, DataTable, EmptyState, PageHeader, formatMoney } from "@9ja-doorstep/shared-ui";
import { HandCoinsIcon } from "@phosphor-icons/react";

import { retrieveSettlements, retrieveUnsettled } from "@/actions/settlement";
import { useActionQuery } from "@/hooks/use-action-query";
import { usePages } from "@/hooks/use-pages";
import { formatMoment } from "@/lib/time";

type Settlement = Awaited<ReturnType<typeof retrieveSettlements>>[number];

export const SettlementStatus = ({ status }: { status: Settlement["status"] }) => (
  <Chip tone={status === "paid" ? "success" : "warning"}>{status === "paid" ? "Paid" : "To pay"}</Chip>
);

const COLUMNS: ColumnDef<Settlement>[] = [
  { id: "ref", header: "Settlement", cell: ({ row }) => <span className="font-medium">{row.original.ref}</span> },
  { id: "merchant", header: "Merchant", cell: ({ row }) => row.original.merchantName },
  { id: "payout", header: "Payout", cell: ({ row }) => formatMoney(row.original.payoutAmount) },
  { id: "status", header: "Status", cell: ({ row }) => <SettlementStatus status={row.original.status} /> },
  { id: "created", header: "Created", cell: ({ row }) => formatMoment(row.original.createdAt) },
];

function Unsettled() {
  const unsettled = useActionQuery(["unsettled"], () => retrieveUnsettled());
  if (!unsettled.data?.length) return null;

  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {unsettled.data.map((row) => (
        <div key={row.merchantId} className="space-y-3 rounded-xl border bg-card p-4">
          <div>
            <p className="font-medium">{row.merchantName}</p>
            <p className="text-xs text-muted-foreground">
              {row.orders} delivered · {formatMoney(row.collected)} collected
              {!!row.missingFees && ` · ${row.missingFees} without a fee`}
            </p>
          </div>
          <p className="font-display text-3xl tabular-nums">{formatMoney(row.collected - row.fees)}</p>
          <Button asChild variant="outline" className="w-full">
            <Link href={`/staff/settlements/new?merchant=${row.merchantId}`}>Settle</Link>
          </Button>
        </div>
      ))}
    </section>
  );
}

export function Settlements({ base }: { base: "/staff" | "/merchant" }) {
  const router = useRouter();
  const settlements = useActionQuery(["settlements"], () => retrieveSettlements());
  const page = usePages(settlements.data ?? []);

  return (
    <>
      <PageHeader title="Settlements" description="Cash collected, less delivery fees, paid out to merchants." />
      {base === "/staff" && <Unsettled />}
      <DataTable
        columns={COLUMNS}
        data={page.data}
        pagination={page.pagination}
        getRowId={(row) => row.id}
        isLoading={settlements.isLoading}
        onRowClick={(row) => router.push(`${base}/settlements/${row.ref}`)}
        empty={<EmptyState icon={HandCoinsIcon} title="No settlements yet" description="Payouts show up here." />}
        renderCard={(row) => (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-medium">{row.ref}</p>
              <p className="text-xs text-muted-foreground">{row.merchantName}</p>
            </div>
            <div className="text-right">
              <p className="font-semibold tabular-nums">{formatMoney(row.payoutAmount)}</p>
              <SettlementStatus status={row.status} />
            </div>
          </div>
        )}
      />
    </>
  );
}
