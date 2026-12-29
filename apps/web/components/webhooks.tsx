"use client";

import Link from "next/link";
import * as React from "react";

import {
  AppModal,
  Button,
  CheckboxesField,
  Chip,
  CodeBlock,
  type ColumnDef,
  DataTable,
  EmptyState,
  Form,
  PageHeader,
  SecretValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Switch,
  TextField,
  type Tone,
  ViewTabs,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import { ArrowClockwiseIcon, BookOpenIcon, PaperPlaneTiltIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";

import {
  deleteWebhook,
  resendDelivery,
  retrieveDeliveries,
  postWebhook,
  putWebhook,
  retrieveWebhookSecret,
  retrieveWebhooks,
  testWebhook,
} from "@/actions/webhook";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useCursorQuery } from "@/hooks/use-cursor-query";
import { execute } from "@/lib/action-handler";
import type { DeliveryFilters } from "@/lib/api";
import { zWebhook } from "@/lib/api/zod.gen";
import { WEBHOOK_EVENTS } from "@/lib/status";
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

const kind = (delivery: Delivery) => String(delivery.payload.type);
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

function Deliveries() {
  const [tab, setTab] = React.useState("all");
  const [open, setOpen] = React.useState<Delivery | null>(null);
  const filters: DeliveryFilters = { status: tab === "all" ? undefined : (tab as Status) };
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

type Endpoint = Awaited<ReturnType<typeof retrieveWebhooks>>[number];

const EVENT_OPTIONS = WEBHOOK_EVENTS.map((value) => ({ value, label: <code className="text-xs">{value}</code> }));

function EndpointRow({ endpoint }: { endpoint: Endpoint }) {
  const options = { invalidate: [["webhooks"], ["deliveries"]] };
  const toggle = useAction((isActive: boolean) => putWebhook(endpoint.id, { isActive }), options);
  const test = useAction(() => testWebhook(endpoint.id), { ...options, successMsg: "Test event queued" });
  const remove = useAction(() => deleteWebhook(endpoint.id), { ...options, successMsg: "Endpoint removed" });

  return (
    <li className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <code className="min-w-0 truncate text-sm">{endpoint.url}</code>
        <Switch
          aria-label={`Send to ${endpoint.url}`}
          checked={endpoint.isActive}
          onCheckedChange={(on) => toggle.mutate(on)}
        />
      </div>
      <p className="text-xs text-muted-foreground">{endpoint.events.join(", ")}</p>
      <div className="flex flex-wrap items-center gap-2">
        <SecretValue
          label="signing secret"
          reveal={() => execute(retrieveWebhookSecret(endpoint.id))}
          className="min-w-52 flex-1"
        />
        <Button variant="outline" size="sm" loading={test.isPending} onClick={() => test.mutate(undefined)}>
          <PaperPlaneTiltIcon />
          Send test
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Remove ${endpoint.url}`}
          onClick={() =>
            AppModal.open({
              title: "Remove this endpoint?",
              description: endpoint.url,
              content: null,
              size: "small",
              secondaryButton: { children: "Keep it" },
              primaryButton: { children: "Remove", variant: "destructive", onClick: () => remove.mutate(undefined) },
            })
          }
        >
          <TrashIcon />
        </Button>
      </div>
    </li>
  );
}

export function Webhooks() {
  const endpoints = useActionQuery(["webhooks"], () => retrieveWebhooks());
  const form = useZodForm(zWebhook, { defaultValues: { url: "", events: [...WEBHOOK_EVENTS] } });
  const add = useAction(postWebhook, {
    invalidate: [["webhooks"]],
    successMsg: "Endpoint added",
    onSuccess: () => form.reset(),
  });

  return (
    <>
      <PageHeader title="Webhooks" description="We call your server when something happens to your orders.">
        <Button asChild variant="outline">
          <Link href="/docs/webhooks" target="_blank">
            <BookOpenIcon />
            Webhook docs
          </Link>
        </Button>
      </PageHeader>
      <Form form={form} onSubmit={(values) => add.mutate(values)} className="max-w-xl">
        <TextField control={form.control} name="url" label="Endpoint URL" placeholder="https://shop.ng/hooks" />
        <CheckboxesField control={form.control} name="events" label="Events" options={EVENT_OPTIONS} />
        <Button type="submit" loading={add.isPending}>
          <PlusIcon />
          Add endpoint
        </Button>
      </Form>
      {!!endpoints.data?.length && (
        <ul className="divide-y rounded-xl border bg-card">
          {endpoints.data.map((endpoint) => (
            <EndpointRow key={endpoint.id} endpoint={endpoint} />
          ))}
        </ul>
      )}
      <h2 className="font-display text-2xl">Deliveries</h2>
      <Deliveries />
    </>
  );
}
