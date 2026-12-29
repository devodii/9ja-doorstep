"use client";

import {
  Button,
  type ColumnDef,
  DataTable,
  Form,
  PageHeader,
  TextField,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { CheckIcon, DownloadSimpleIcon } from "@phosphor-icons/react";

import { paySettlement, retrieveSettlement } from "@/actions/settlement";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { zPayment } from "@/lib/api/zod.gen";
import { formatMoment } from "@/lib/time";

import { SettlementStatus } from "./settlements";

type Settlement = Awaited<ReturnType<typeof retrieveSettlement>>;
type Line = Settlement["orders"][number];

const COLUMNS: ColumnDef<Line>[] = [
  { id: "ref", header: "Order", cell: ({ row }) => <span className="font-medium">{row.original.ref}</span> },
  { id: "recipient", header: "Recipient", cell: ({ row }) => row.original.recipientName ?? "No name" },
  { id: "collected", header: "Collected", cell: ({ row }) => formatMoney(row.original.collectedAmount) },
  { id: "fee", header: "Fee", cell: ({ row }) => formatMoney(row.original.deliveryFee) },
  {
    id: "balance",
    header: "Balance",
    cell: ({ row }) => formatMoney(row.original.collectedAmount - row.original.deliveryFee),
  },
];

function exportCsv({ ref, orders }: Settlement) {
  const cell = (value: unknown) => {
    const text = String(value ?? "");
    return `"${(/^[=+\-@]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
  };
  const rows = [
    ["Order", "Your reference", "Recipient", "Delivered", "Collected", "Fee", "Balance"],
    ...orders.map((o) => [
      o.ref,
      o.externalRef,
      o.recipientName,
      o.deliveredAt && formatMoment(o.deliveredAt),
      o.collectedAmount,
      o.deliveryFee,
      o.collectedAmount - o.deliveryFee,
    ]),
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([rows.map((row) => row.map(cell).join(",")).join("\n")], { type: "text/csv" })
  );
  link.download = `${ref}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function MarkPaid({ settlementRef }: { settlementRef: string }) {
  const form = useZodForm(zPayment, { defaultValues: { proofNote: "" } });
  const pay = useAction((values: { proofNote: string }) => paySettlement(settlementRef, values), {
    invalidate: [["settlement", settlementRef], ["settlements"]],
    successMsg: "Marked as paid",
  });

  return (
    <Form form={form} onSubmit={(values) => pay.mutate(values)} className="max-w-md">
      <TextField
        control={form.control}
        name="proofNote"
        label="Proof of payment"
        placeholder="Transfer reference or who got the cash"
        action={
          <Button type="submit" loading={pay.isPending}>
            <CheckIcon />
            Mark paid
          </Button>
        }
      />
    </Form>
  );
}

export function SettlementDetail({ settlementRef, canPay }: { settlementRef: string; canPay?: boolean }) {
  const query = useActionQuery(["settlement", settlementRef], () => retrieveSettlement(settlementRef));
  const settlement = query.data;

  return (
    <>
      <PageHeader
        title={settlementRef}
        description={settlement ? `${settlement.merchantName} · ${formatMoment(settlement.createdAt)}` : undefined}
      >
        {settlement && (
          <Button variant="outline" onClick={() => exportCsv(settlement)}>
            <DownloadSimpleIcon />
            Export CSV
          </Button>
        )}
      </PageHeader>
      {settlement && (
        <div className="space-y-4 rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-display text-4xl tabular-nums">{formatMoney(settlement.payoutAmount)}</p>
            <SettlementStatus status={settlement.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {formatMoney(settlement.collectedTotal)} collected, less {formatMoney(settlement.feeTotal)} in fees
          </p>
          {settlement.paidAt && (
            <p className="text-sm">
              Paid {formatMoment(settlement.paidAt)} · {settlement.proofNote}
            </p>
          )}
          {canPay && settlement.status === "open" && <MarkPaid settlementRef={settlementRef} />}
        </div>
      )}
      <DataTable
        columns={COLUMNS}
        data={settlement?.orders ?? []}
        getRowId={(row) => row.ref}
        isLoading={query.isLoading}
        renderCard={(row) => (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{row.ref}</p>
              <p className="text-xs text-muted-foreground">
                {formatMoney(row.collectedAmount)} less {formatMoney(row.deliveryFee)}
              </p>
            </div>
            <p className="font-semibold tabular-nums">{formatMoney(row.collectedAmount - row.deliveryFee)}</p>
          </div>
        )}
      />
    </>
  );
}
