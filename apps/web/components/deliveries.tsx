"use client";

import * as React from "react";

import {
  Button,
  Chip,
  CodeBlock,
  type ColumnDef,
  DataTable,
  EmptyState,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  type Tone,
  ViewTabs,
} from "@9ja-doorstep/shared-ui";
import { ArrowClockwiseIcon, PaperPlaneTiltIcon } from "@phosphor-icons/react";

import { resendDelivery, retrieveDeliveries } from "@/actions/webhook";
import { useAction } from "@/hooks/use-action";
import { useCursorQuery } from "@/hooks/use-cursor-query";
import type { OutboxFilters } from "@/lib/api";
import { formatMoment } from "@/lib/time";

type Delivery = Awaited<ReturnType<typeof retrieveDeliveries>>["data"][number];
type Status = Delivery["status"];

const TONE: Record<Status, Tone> = { queued: "warning", sent: "success", failed: "danger", dead: "danger" };
const TABS = [
  { value: "all", label: "All" },
  { value: "queued", label: "Waiting" },
  { value: "sent", label: "Sent" },
  { value: "dead", label: "Gave up" },
];

const kind = (delivery: Delivery) => String(delivery.payload.type ?? "text message");
const outcome = (delivery: Delivery) =>
  delivery.lastError ?? (delivery.response as { status?: number } | null)?.status?.toString() ?? "";

const COLUMNS: ColumnDef<Delivery>[] = [
  { id: "event", header: "Event", cell: ({ row }) => <code className="text-xs">{kind(row.original)}</code> },
  {
    id: "status",
    header: "Status",
    cell: ({ row }) => <Chip tone={TONE[row.original.status]}>{row.original.status}</Chip>,
  },
  { id: "attempts", header: "Attempts", cell: ({ row }) => row.original.attempts },
  { id: "response", header: "Response", cell: ({ row }) => outcome(row.original) },
  { id: "created", header: "Created", cell: ({ row }) => formatMoment(row.original.createdAt) },
];

export function Deliveries({ channel }: { channel?: OutboxFilters["channel"] }) {
  const [tab, setTab] = React.useState("all");
  const [open, setOpen] = React.useState<Delivery | null>(null);
  const filters: OutboxFilters = { channel, status: tab === "all" ? undefined : (tab as Status) };
  const deliveries = useCursorQuery(["deliveries", filters], (page) => retrieveDeliveries({ ...filters, ...page }));
  const resend = useAction(resendDelivery, {
    invalidate: [["deliveries"]],
    successMsg: "Queued to send again",
    onSuccess: () => setOpen(null),
  });

  return (
    <>
      <ViewTabs value={tab} onValueChange={setTab} tabs={TABS} />
      <DataTable
        columns={COLUMNS}
        data={deliveries.data}
        pagination={deliveries.pagination}
        getRowId={(row) => String(row.id)}
        isLoading={deliveries.isLoading}
        onRowClick={setOpen}
        empty={<EmptyState icon={PaperPlaneTiltIcon} title="Nothing here" description="Deliveries show up here." />}
        renderCard={(delivery) => (
          <div className="flex items-center justify-between gap-2">
            <div>
              <code className="text-xs">{kind(delivery)}</code>
              <p className="text-xs text-muted-foreground">{formatMoment(delivery.createdAt)}</p>
            </div>
            <Chip tone={TONE[delivery.status]}>{delivery.status}</Chip>
          </div>
        )}
      />
      <Sheet open={!!open} onOpenChange={(next) => !next && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {open && (
            <>
              <SheetHeader>
                <SheetTitle>{kind(open)}</SheetTitle>
                <SheetDescription>{outcome(open) || "Not sent yet"}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 pb-6">
                <CodeBlock language="json" filename="payload">
                  {JSON.stringify(open.payload, null, 2)}
                </CodeBlock>
                <Button className="w-full" loading={resend.isPending} onClick={() => resend.mutate(open.id)}>
                  <ArrowClockwiseIcon />
                  Send again
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
