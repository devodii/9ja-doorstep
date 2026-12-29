import * as React from "react";

import type { Meta, StoryObj } from "@storybook/react-vite";

import { EyeIcon, MopedIcon, ProhibitIcon } from "@phosphor-icons/react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";

import { formatMoney } from "../../lib/money";
import { Button } from "../../ui/button";
import { Chip } from "../chip";
import { DataTable, FilterBar, type FilterDef, type FilterValues, RowActions } from "./index";

export default { title: "Components/DataTable" } satisfies Meta;

type Row = { ref: string; recipient: string; zone: string; amount: number; rider: string | null };

const ROWS: Row[] = [
  { ref: "PH-000123", recipient: "Ada Okafor", zone: "Rumuokoro", amount: 12500, rider: "Emeka" },
  { ref: "PH-000124", recipient: "Tunde Bello", zone: "GRA", amount: 48000, rider: null },
  { ref: "PH-000125", recipient: "Blessing Wike", zone: "Choba", amount: 0, rider: "Daniel" },
];

const columns: ColumnDef<Row>[] = [
  {
    accessorKey: "ref",
    header: "Ref",
    cell: ({ row }) => <span className="font-mono text-xs">{row.original.ref}</span>,
  },
  { accessorKey: "recipient", header: "Recipient" },
  { accessorKey: "zone", header: "Zone" },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => <span className="font-semibold tabular-nums">{formatMoney(row.original.amount)}</span>,
  },
  {
    accessorKey: "rider",
    header: "Rider",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.rider ? (
        <Chip tone="violet" icon={MopedIcon}>
          {row.original.rider}
        </Chip>
      ) : (
        <Chip tone="warning">Unassigned</Chip>
      ),
  },
  {
    id: "actions",
    enableSorting: false,
    cell: () => (
      <RowActions
        actions={[
          { label: "View", icon: EyeIcon, onSelect: () => {} },
          { label: "Cancel", icon: ProhibitIcon, destructive: true, onSelect: () => {} },
        ]}
      />
    ),
  },
];

const filters: FilterDef[] = [
  { id: "q", label: "Recipient", type: "text" },
  {
    id: "zone",
    label: "Zone",
    type: "options",
    multiple: true,
    options: ["Rumuokoro", "GRA", "Choba"].map((z) => ({ value: z, label: z })),
  },
  {
    id: "urgent",
    label: "Urgent",
    type: "options",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
    ],
  },
  { id: "created", label: "Created", type: "date" },
];

function Demo({ data = ROWS, isLoading }: { data?: Row[]; isLoading?: boolean }) {
  const [value, setValue] = React.useState<FilterValues>({ zone: ["GRA"] });
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [selected, setSelected] = React.useState<string[]>([]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterBar filters={filters} value={value} onChange={setValue} />
        {selected.length > 0 && (
          <Button size="sm">
            <MopedIcon />
            Assign {selected.length}
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        data={data}
        isLoading={isLoading}
        getRowId={(row) => row.ref}
        sorting={sorting}
        onSortingChange={setSorting}
        selected={selected}
        onSelectedChange={setSelected}
        onRowClick={() => {}}
        renderCard={(row) => (
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium">{row.recipient}</p>
              <p className="text-sm text-muted-foreground">
                {row.ref} · {row.zone}
              </p>
            </div>
            <p className="font-semibold">{formatMoney(row.amount)}</p>
          </div>
        )}
        pagination={{ hasPrevious: false, hasNext: true, onPrevious: () => {}, onNext: () => {}, label: "Page 1" }}
      />
    </div>
  );
}

export const Default: StoryObj = { render: () => <Demo /> };
export const Loading: StoryObj = { render: () => <Demo isLoading /> };
export const Empty: StoryObj = { render: () => <Demo data={[]} /> };
