"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";

import {
  Button,
  EmptyState,
  Form,
  MoneyField,
  OptionSelect,
  PageHeader,
  RadioCardsField,
  RiderScene,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
  TextField,
  TextareaField,
  Timeline,
  TimelineItem,
  formatMoney,
  useZodForm,
} from "@9ja-doorstep/shared-ui";
import {
  ArrowLeftIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  MopedIcon,
  PackageIcon,
  PencilSimpleIcon,
  PhoneIcon,
  SwapIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { retrieveAccounts } from "@/actions/account";
import { assignRider, markOrderRead, postComment, retrieveEvents, retrieveOrders, setStatus } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { execute } from "@/lib/action-handler";
import { phoneLabel } from "@/lib/phone-label";
import { commentSchema, statusSchema } from "@/lib/schemas";
import { type OrderStatus, PAYMENT_METHOD, REASONS, STATUS_LABEL, TRANSITIONS, reasonLabel } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { OrderForm } from "./order-form";
import { StatusChip } from "./status-chip";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];
type Event = Awaited<ReturnType<typeof retrieveEvents>>["data"][number];

const REFRESH = [["orders"], ["events"]];

const changeSchema = statusSchema.omit({ collectedAmount: true, paymentMethod: true }).extend({
  money: z.object({ amount: z.number().nullable(), currency: z.string(), method: z.enum(PAYMENT_METHOD) }).optional(),
});

function StatusForm({ order, status, onDone }: { order: Order; status: OrderStatus; onDone: () => void }) {
  const delivering = status === "delivered";
  const { codes } = REASONS[status];
  const form = useZodForm(changeSchema, {
    defaultValues: {
      status,
      statusReason: null,
      statusNote: null,
      money: delivering ? { amount: order.codAmount, currency: "NGN", method: "cash" } : undefined,
    },
  });
  const change = useAction(
    ({ money, ...values }: z.output<typeof changeSchema>) =>
      setStatus(
        order.ref,
        { ...values, collectedAmount: money?.amount ?? undefined, paymentMethod: money?.method },
        crypto.randomUUID()
      ),
    { invalidate: REFRESH, successMsg: `Marked ${STATUS_LABEL[status].toLowerCase()}`, onSuccess: onDone }
  );

  return (
    <Form form={form} onSubmit={(values) => change.mutate(values)}>
      {delivering && (
        <MoneyField
          control={form.control}
          name="money"
          label="Amount collected"
          expected={order.codAmount}
          methods={PAYMENT_METHOD.map((value) => ({ value, label: value === "pos" ? "POS" : reasonLabel(value) }))}
        />
      )}
      {codes.length > 0 && (
        <RadioCardsField
          control={form.control}
          name="statusReason"
          label="Reason"
          options={codes.map((value) => ({ value, label: reasonLabel(value) }))}
        />
      )}
      {status === "booked" && (
        <TextField control={form.control} name="scheduledAt" label="Scheduled for" type="datetime-local" />
      )}
      <TextareaField control={form.control} name="statusNote" label="Note" />
      <Button type="submit" size="lg" className="w-full" disabled={change.isPending}>
        Mark {STATUS_LABEL[status].toLowerCase()}
      </Button>
    </Form>
  );
}

function CommentForm({ orderRef }: { orderRef: string }) {
  const form = useZodForm(commentSchema, { defaultValues: { body: "", visibility: "internal" } });
  const post = useAction(
    (values: z.output<typeof commentSchema>) => postComment(orderRef, values, crypto.randomUUID()),
    { invalidate: REFRESH, onSuccess: () => form.reset() }
  );

  return (
    <Form form={form} onSubmit={(values) => post.mutate(values)} className="space-y-3">
      <TextareaField control={form.control} name="body" aria-label="Comment" placeholder="Add a comment" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RadioCardsField
          control={form.control}
          name="visibility"
          options={[
            { value: "internal", label: "Team only" },
            { value: "merchant", label: "Merchant sees it" },
          ]}
          wrapperClassName="min-w-72"
        />
        <Button type="submit" disabled={post.isPending}>
          Comment
        </Button>
      </div>
    </Form>
  );
}

function describe({ kind, data, body, visibility }: Event) {
  if (kind === "created") return { icon: PackageIcon, title: "Order created" };
  if (kind === "call") return { icon: PhoneIcon, title: `Called ${phoneLabel(data?.phone ?? "")}` };
  if (kind === "edited") {
    const fields = data?.changes?.map((c) => c.field).join(", ");
    return { icon: PencilSimpleIcon, title: "Details edited", detail: fields };
  }
  if (kind === "assigned") {
    return { icon: MopedIcon, title: data?.to ? `Assigned to ${data.to}` : "Rider removed" };
  }
  if (kind === "status") {
    const status = data?.to as OrderStatus;
    const money = data?.collectedAmount != null && `${formatMoney(data.collectedAmount)} by ${data.paymentMethod}`;
    const detail = [data?.reason && reasonLabel(data.reason), money, body].filter(Boolean).join(" · ");
    return {
      icon: status === "delivered" ? CheckCircleIcon : SwapIcon,
      tone: status === "delivered" ? ("success" as const) : status === "failed" ? ("danger" as const) : undefined,
      title: STATUS_LABEL[status],
      detail,
    };
  }

  return {
    icon: ChatCircleIcon,
    tone: visibility === "internal" ? undefined : ("info" as const),
    title: visibility === "internal" ? "Team comment" : "Comment for merchant",
    detail: body,
  };
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function OrderDetail({ orderRef }: { orderRef: string }) {
  const [status, setNext] = React.useState<OrderStatus | null>(null);
  const [editing, setEditing] = React.useState(false);
  useOrderFeed();

  const found = useQuery({
    queryKey: ["orders", "one", orderRef],
    queryFn: () => execute(retrieveOrders({ ref: orderRef })),
  });
  const order = found.data?.data[0];
  const events = useQuery({
    queryKey: ["events", orderRef, order?.updatedAt],
    queryFn: () => execute(retrieveEvents({ ref: orderRef })),
  });
  const others = useQuery({
    queryKey: ["orders", "phone", order?.recipientPhone],
    enabled: !!order,
    queryFn: () => execute(retrieveOrders({ phone: order!.recipientPhone, limit: 6 })),
  });
  const riders = useQuery({ queryKey: ["riders"], queryFn: () => execute(retrieveAccounts({ role: "rider" })) });
  const assign = useAction((riderId: string | null) => assignRider(orderRef, riderId), {
    invalidate: REFRESH,
    successMsg: "Rider updated",
  });

  const unread = order?.hasUnreadMerchantComment;
  React.useEffect(() => {
    if (unread) void markOrderRead(orderRef);
  }, [unread, orderRef]);

  if (found.isLoading) return <Skeleton className="h-96 rounded-xl" />;
  if (!order)
    return <EmptyState title="Order not found" description={found.error?.message ?? "Check the reference."} />;

  const phones = [order.recipientPhone, order.recipientPhone2].filter((phone) => phone != null);
  const related = others.data?.data.filter((other) => other.ref !== orderRef) ?? [];

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/staff">
          <ArrowLeftIcon />
          Board
        </Link>
      </Button>
      <PageHeader title={order.ref} description={`${order.merchantName} · ${formatMoment(order.createdAt)}`}>
        <StatusChip status={order.status} reason={order.statusReason} />
      </PageHeader>
      <div className="flex flex-wrap gap-2">
        {TRANSITIONS[order.status].map((next) => (
          <Button
            key={next}
            variant={next === "cancelled" || next === "failed" ? "outline" : "default"}
            onClick={() => setNext(next)}
          >
            {STATUS_LABEL[next]}
          </Button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <Card title="Delivery">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-2xl">{order.recipientName ?? "No name"}</p>
                <p className="text-sm">{order.address}</p>
                <p className="text-sm text-muted-foreground">{order.zoneName ?? "No zone"}</p>
              </div>
              <p className="text-2xl font-semibold tabular-nums">{formatMoney(order.codAmount)}</p>
            </div>
            <ul className="text-sm">
              {order.items.map((item, i) => (
                <li key={i}>
                  {item.qty}× {item.name}
                </li>
              ))}
            </ul>
            {order.image && (
              <Image src={order.image} alt="Package" width={240} height={180} className="rounded-lg border" />
            )}
            <div className="flex flex-wrap gap-2">
              {phones.map((phone, i) => (
                <Button key={phone} asChild variant="outline">
                  <a href={`/go/call/${order.ref}?n=${i + 1}`}>
                    <PhoneIcon />
                    {phoneLabel(phone)}
                  </a>
                </Button>
              ))}
              <Button variant="ghost" onClick={() => setEditing(true)}>
                <PencilSimpleIcon />
                Edit
              </Button>
            </div>
          </Card>

          <Card title="Timeline">
            {order.status === "in_transit" && <RiderScene className="mx-auto max-w-60" />}
            <Timeline>
              {events.data?.data.map((event) => {
                const { detail, ...item } = describe(event);

                return (
                  <TimelineItem
                    key={event.id}
                    {...item}
                    meta={`${event.actorLabel} · ${formatMoment(event.createdAt)}`}
                  >
                    {detail}
                  </TimelineItem>
                );
              })}
            </Timeline>
            <CommentForm orderRef={orderRef} />
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Rider">
            <OptionSelect
              value={order.riderId ?? "none"}
              onValueChange={(value) => assign.mutate(value === "none" ? null : value)}
              options={[
                { value: "none", label: "Unassigned" },
                ...(riders.data ?? []).map((rider) => ({ value: rider.id, label: rider.name })),
              ]}
              disabled={assign.isPending}
              triggerClassName="w-full"
              triggerAria-label="Rider"
            />
          </Card>
          <Card title="Same number">
            {related.length === 0 && <p className="text-sm text-muted-foreground">No other orders.</p>}
            {related.map((other) => (
              <Link
                key={other.ref}
                href={`/staff/orders/${other.ref}`}
                className="flex items-center justify-between gap-2 text-sm hover:underline"
              >
                <span className="tabular-nums">{other.ref}</span>
                <StatusChip status={other.status} />
              </Link>
            ))}
          </Card>
        </div>
      </div>

      <Sheet open={!!status} onOpenChange={(open) => !open && setNext(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{status && STATUS_LABEL[status]}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            {status && <StatusForm order={order} status={status} onDone={() => setNext(null)} />}
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={editing} onOpenChange={setEditing}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>Edit {order.ref}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-6">
            <OrderForm order={order} onSaved={() => setEditing(false)} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
