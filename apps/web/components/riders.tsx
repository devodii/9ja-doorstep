"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Button,
  type ColumnDef,
  DataTable,
  EmptyState,
  PageHeader,
  Person,
  formatMoney,
} from "@9ja-doorstep/shared-ui";

import { useRiders } from "@/hooks/use-lookups";
import { phoneLabel } from "@/lib/phone-label";

type Rider = NonNullable<ReturnType<typeof useRiders>["data"]>[number];

const STATS = [
  ["assigned", "Assigned"],
  ["inTransit", "On the way"],
  ["deliveredToday", "Delivered today"],
  ["failed", "Failed"],
] as const;

const CashLink = ({ id }: { id: string }) => (
  <Button asChild variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
    <Link href={`/staff/riders/${id}/cash`}>Cash sheet</Link>
  </Button>
);

const rider = (row: Rider) => <Person name={row.name} image={row.image} description={phoneLabel(row.phone)} />;

const COLUMNS: ColumnDef<Rider>[] = [
  { id: "name", header: "Rider", cell: ({ row }) => rider(row.original) },
  ...STATS.map(([accessorKey, header]) => ({ accessorKey, header })),
  {
    id: "cash",
    header: "Cash today",
    cell: ({ row }) => <span className="font-medium tabular-nums">{formatMoney(row.original.cashToday)}</span>,
  },
  { id: "sheet", header: "", cell: ({ row }) => <CashLink id={row.original.id} /> },
];

export function Riders() {
  const router = useRouter();
  const riders = useRiders();

  return (
    <>
      <PageHeader title="Riders" description="Today, rider by rider. Pick one to see their orders." />
      <DataTable
        columns={COLUMNS}
        data={riders.data ?? []}
        getRowId={(row) => row.id}
        isLoading={riders.isLoading}
        onRowClick={(row) => router.push(`/staff?filter=${encodeURIComponent(JSON.stringify({ riderId: [row.id] }))}`)}
        empty={<EmptyState title="No riders yet" description={riders.error?.message ?? "An admin adds riders."} />}
        renderCard={(row) => (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              {rider(row)}
              <p className="font-semibold tabular-nums">{formatMoney(row.cashToday)}</p>
            </div>
            <dl className="grid grid-cols-4 gap-2 text-center">
              {STATS.map(([key, label]) => (
                <div key={key}>
                  <dd className="font-display text-2xl tabular-nums">{row[key]}</dd>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                </div>
              ))}
            </dl>
            <CashLink id={row.id} />
          </div>
        )}
      />
    </>
  );
}
