"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";

import {
  Button,
  Chip,
  DateTimeField,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  Journey,
  Form,
  MoneyField,
  OptionSelect,
  PageHeader,
  RadioCardsField,
  Person,
  SectionCard,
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
  ArrowSquareOutIcon,
  CaretDownIcon,
  ChatCircleIcon,
  ClockCounterClockwiseIcon,
  MapPinIcon,
  MoneyWavyIcon,
  MopedIcon,
  PackageIcon,
  PencilSimpleIcon,
  PhoneIcon,
  PlusIcon,
  StackIcon,
  UserCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { z } from "zod";

import { postReason } from "@/actions/branch";
import { assignRider, markOrderRead, postComment, retrieveEvents, retrieveOrders, setStatus } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useReasons, useRiders } from "@/hooks/use-lookups";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { phoneLabel } from "@/lib/phone-label";
import { zComment, zReason, zStatusChange } from "@/lib/api/zod.gen";
import { type OrderStatus, PAYMENT_METHOD, REASONS, STATUS_LABEL, TRANSITIONS, reasonLabel } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { OrderForm } from "./order-form";
import { STATUS_LOOK, StatusChip } from "./status-chip";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];
type Event = Awaited<ReturnType<typeof retrieveEvents>>["data"][number];

const REFRESH = [["orders"], ["events"]];

const changeSchema = zStatusChange.omit({ collectedAmount: true, paymentMethod: true }).extend({
  money: z.object({ amount: z.number().nullable(), currency: z.string(), method: z.enum(PAYMENT_METHOD) }).optional(),
});

function AddReason({ status, onAdded }: { status: OrderStatus; onAdded: (code: string) => void }) {
  const form = useZodForm(zReason, { defaultValues: { status, code: "" } });
  const add = useAction((values: z.output<typeof zReason>) => postReason(values), {
    invalidate: [["reasons"]],
    onSuccess: (reason) => {
      onAdded(reason.code);
      form.reset();
    },
  });
  const submit = form.handleSubmit((values) => add.mutate(values));

  return (
    <div className="flex items-start gap-2">
      <TextField
        control={form.control}
        name="code"
        aria-label="New reason"
        placeholder="Add your own reason"
        wrapperClassName="flex-1"
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          void submit();
        }}
      />
      <Button type="button" variant="outline" disabled={add.isPending} onClick={() => void submit()}>
        <PlusIcon />
        Add
      </Button>
    </div>
  );
}

function StatusForm({ order, status, onDone }: { order: Order; status: OrderStatus; onDone: () => void }) {
  const delivering = status === "delivered";
  const reasons = useReasons();
  const builtIn = REASONS[status].codes;
  const custom = (reasons.data ?? []).filter((r) => r.status === status).map((r) => r.code);
  const codes = [...new Set([...builtIn, ...custom])];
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
      {builtIn.length > 0 && <AddReason status={status} onAdded={(code) => form.setValue("statusReason", code)} />}
      {status === "booked" && <DateTimeField control={form.control} name="scheduledAt" label="Scheduled for" />}
      <TextareaField control={form.control} name="statusNote" label="Note" />
      <Button type="submit" size="lg" className="w-full" disabled={change.isPending}>
        {STATUS_LOOK[status].action}
      </Button>
    </Form>
  );
}

function CommentForm({ orderRef }: { orderRef: string }) {
  const form = useZodForm(zComment, { defaultValues: { body: "", visibility: "internal" } });
  const post = useAction((values: z.output<typeof zComment>) => postComment(orderRef, values, crypto.randomUUID()), {
    invalidate: REFRESH,
    onSuccess: () => form.reset(),
  });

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

    const { tone, icon } = STATUS_LOOK[status];

    return { tone, icon, title: STATUS_LABEL[status], detail };
  }

  return {
    icon: ChatCircleIcon,
    tone: visibility === "internal" ? undefined : ("info" as const),
    title: visibility === "internal" ? "Team comment" : "Comment for merchant",
    detail: body,
  };
}

const JOURNEY: OrderStatus[] = ["pending", "booked", "in_transit", "delivered"];

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

export function OrderDetail({ orderRef }: { orderRef: string }) {
  const [status, setNext] = React.useState<OrderStatus | null>(null);
  const [editing, setEditing] = React.useState(false);
  useOrderFeed();

  const found = useActionQuery(["orders", "one", orderRef], () => retrieveOrders({ ref: orderRef }));
  const order = found.data?.data[0];
  const events = useActionQuery(["events", orderRef, order?.updatedAt], () => retrieveEvents({ ref: orderRef }));
  const others = useActionQuery(
    ["orders", "phone", order?.recipientPhone],
    () => retrieveOrders({ phone: order!.recipientPhone, limit: 6 }),
    { enabled: !!order }
  );
  const riders = useRiders();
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
  const rider = riders.data?.find((r) => r.id === order.riderId);
  const stopped = order.status === "failed" || order.status === "cancelled";
  const path = stopped ? [...JOURNEY.slice(0, 3), order.status] : JOURNEY;
  const short = order.collectedAmount == null ? 0 : order.codAmount - order.collectedAmount;
  const { tone } = STATUS_LOOK[order.status];
  const place = [order.address, order.zoneName, "Port Harcourt"].filter(Boolean).join(", ");

  return (
    <>
      <section
        data-tone={tone}
        className="space-y-5 rounded-3xl border bg-card bg-linear-to-br from-(--tone)/14 via-transparent to-transparent p-4 shadow-xs md:p-6"
      >
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/staff">
            <ArrowLeftIcon />
            Board
          </Link>
        </Button>
        <PageHeader title={order.ref} description={`${order.merchantName} · ${formatMoment(order.createdAt)}`}>
          <StatusChip status={order.status} reason={order.statusReason} />
          {TRANSITIONS[order.status].length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="lg">
                  Update status
                  <CaretDownIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                {TRANSITIONS[order.status].map((next) => {
                  const { icon: NextIcon, action } = STATUS_LOOK[next];

                  return (
                    <DropdownMenuItem
                      key={next}
                      variant={next === "cancelled" || next === "failed" ? "destructive" : "default"}
                      onSelect={() => setNext(next)}
                    >
                      <NextIcon />
                      {action}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </PageHeader>
        <Journey
          tone={tone}
          current={stopped ? 3 : JOURNEY.indexOf(order.status)}
          moving={order.status === "in_transit"}
          steps={path.map((step) => ({ label: STATUS_LABEL[step], icon: STATUS_LOOK[step].icon }))}
        />
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <SectionCard
            icon={UserCircleIcon}
            tone="info"
            title="Customer"
            action={
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                <PencilSimpleIcon />
                Edit
              </Button>
            }
          >
            <Person name={order.recipientName ?? "No name"} description={order.zoneName ?? "No zone"} />
            <div className="overflow-hidden rounded-xl border">
              <iframe
                title={`Map of ${place}`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(place)}&z=15&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="block h-56 w-full dark:hue-rotate-180 dark:invert-90"
              />
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 border-t bg-muted/60 p-3 text-sm hover:bg-muted"
              >
                <MapPinIcon weight="duotone" className="size-6 shrink-0 text-danger" />
                <span className="flex-1">{order.address}</span>
                <span className="font-medium">Directions</span>
                <ArrowSquareOutIcon className="text-muted-foreground" />
              </a>
            </div>
            <div className="flex flex-wrap gap-2">
              {phones.map((phone, i) => (
                <Button key={phone} asChild size="lg" variant={i ? "outline" : "default"}>
                  <a href={`/go/call/${order.ref}?n=${i + 1}`}>
                    <PhoneIcon weight="fill" />
                    {phoneLabel(phone)}
                  </a>
                </Button>
              ))}
            </div>
          </SectionCard>

          <SectionCard icon={ClockCounterClockwiseIcon} tone="violet" title="Timeline">
            <Timeline>
              {events.data?.data.map((event) => {
                const { detail, ...item } = describe(event);

                return (
                  <TimelineItem
                    key={event.id}
                    {...item}
                    meta={`${event.actorLabel} · ${formatMoment(event.createdAt)}`}
                  >
                    {detail && event.kind === "comment" ? (
                      <p className="w-fit rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-foreground">{detail}</p>
                    ) : (
                      detail
                    )}
                  </TimelineItem>
                );
              })}
            </Timeline>
            <CommentForm orderRef={orderRef} />
          </SectionCard>
        </div>

        <div className="space-y-4">
          <SectionCard icon={MoneyWavyIcon} tone="success" title="Money">
            <p className="font-display text-5xl tabular-nums">{formatMoney(order.codAmount)}</p>
            <dl className="space-y-1.5 border-t pt-3">
              <Fact label="Delivery fee">{order.deliveryFee == null ? "Not set" : formatMoney(order.deliveryFee)}</Fact>
              {order.collectedAmount != null && (
                <Fact label={`Collected by ${order.paymentMethod}`}>{formatMoney(order.collectedAmount)}</Fact>
              )}
            </dl>
            {short !== 0 && (
              <Chip tone="warning" icon={WarningIcon}>
                {formatMoney(Math.abs(short))} {short > 0 ? "short" : "over"}
              </Chip>
            )}
          </SectionCard>

          <SectionCard icon={PackageIcon} tone="warning" title="Parcel">
            <ul className="space-y-2">
              {order.items.map((item, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="rounded-lg bg-muted px-2 py-1 font-semibold tabular-nums">{item.qty}×</span>
                  {item.name}
                </li>
              ))}
            </ul>
            {order.image && (
              <Image
                src={order.image}
                alt="Package"
                width={320}
                height={240}
                loading="eager"
                className="w-full rounded-xl border"
              />
            )}
          </SectionCard>

          <SectionCard icon={MopedIcon} tone="violet" title="Rider">
            {rider && (
              <div className="flex items-center justify-between gap-2">
                <Person name={rider.name} image={rider.image} description={phoneLabel(rider.phone)} />
                <Button asChild variant="outline" size="icon" aria-label={`Call ${rider.name}`}>
                  <a href={`tel:${rider.phone}`}>
                    <PhoneIcon />
                  </a>
                </Button>
              </div>
            )}
            <OptionSelect
              value={order.riderId ?? "none"}
              onValueChange={(value) => assign.mutate(value === "none" ? null : value)}
              options={[
                { value: "none", label: "Unassigned" },
                ...(riders.data ?? []).map((r) => ({ value: r.id, label: r.name })),
              ]}
              disabled={assign.isPending}
              triggerClassName="w-full"
              triggerAria-label="Rider"
            />
          </SectionCard>

          {related.length > 0 && (
            <SectionCard icon={StackIcon} title="Same number">
              {related.map((other) => (
                <Link
                  key={other.ref}
                  href={`/staff/orders/${other.ref}`}
                  className="flex items-center justify-between gap-2 rounded-lg text-sm hover:underline"
                >
                  <span className="tabular-nums">
                    {other.ref} · {formatMoney(other.codAmount)}
                  </span>
                  <StatusChip status={other.status} />
                </Link>
              ))}
            </SectionCard>
          )}
        </div>
      </div>

      <Sheet open={!!status} onOpenChange={(open) => !open && setNext(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{status && STATUS_LOOK[status].action}</SheetTitle>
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
