"use client";

import * as React from "react";

import Image from "next/image";
import Link from "next/link";

import {
  Button,
  Chip,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  Journey,
  OptionSelect,
  PageHeader,
  Person,
  SectionCard,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Skeleton,
  formatMoney,
  toast,
} from "@9ja-doorstep/shared-ui";
import {
  ArrowLeftIcon,
  CaretDownIcon,
  ClockCounterClockwiseIcon,
  LinkIcon,
  MoneyWavyIcon,
  MopedIcon,
  PackageIcon,
  PencilSimpleIcon,
  PhoneIcon,
  StackIcon,
  UserCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { assignRider, markOrderRead, retrieveEvents, retrieveOrders } from "@/actions/order";
import { useAction } from "@/hooks/use-action";
import { useActionQuery } from "@/hooks/use-action-query";
import { useRiders } from "@/hooks/use-lookups";
import { useOrderFeed } from "@/hooks/use-order-feed";
import { phoneLabel } from "@/lib/phone-label";
import { type OrderStatus, STATUS_LABEL, TRANSITIONS } from "@/lib/status";
import { formatMoment } from "@/lib/time";

import { CommentForm } from "./comment-form";
import { DeliveryMap } from "./delivery-map";
import { OrderForm } from "./order-form";
import { OrderTimeline } from "./order-timeline";
import { STATUS_LOOK, StatusChip, StatusNote, AlertChips } from "./status-chip";
import { StatusForm } from "./status-form";

const REFRESH = [["orders"], ["events"]];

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
  const assign = useAction((riderId: string | null) => assignRider(orderRef, { riderId }), {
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
        <PageHeader
          title={
            <span className="flex flex-wrap items-center gap-3">
              {order.ref}
              <span className="font-sans">
                <StatusChip status={order.status} />
              </span>
            </span>
          }
          description={`${order.merchantName} · ${formatMoment(order.createdAt)} · Code ${order.trackingCode}`}
        >
          <Button
            variant="ghost"
            size="lg"
            onClick={async () => {
              await navigator.clipboard.writeText(`${window.location.origin}/t/${order.trackingToken}`);
              toast.success("Tracking link copied");
            }}
          >
            <LinkIcon />
            Copy link
          </Button>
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
        <div className="flex flex-wrap gap-2 empty:hidden">
          <AlertChips status={order.status} meta={order.meta} />
        </div>
        <StatusNote status={order.status} reason={order.statusReason} note={order.statusNote} />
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
            <DeliveryMap order={order} />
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
            <OrderTimeline events={events.data?.data ?? []} status={order.status} />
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
            {status && <StatusForm order={order} status={status} canAddReason onDone={() => setNext(null)} />}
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
