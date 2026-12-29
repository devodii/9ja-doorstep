import * as React from "react";

import { RiderScene, Timeline, TimelineDay, TimelineItem, formatMoney } from "@9ja-doorstep/shared-ui";
import {
  ArrowsLeftRightIcon,
  ChatCircleIcon,
  PackageIcon,
  PencilSimpleIcon,
  PhoneIcon,
  UserMinusIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { format, isSameDay } from "date-fns";

import type { retrieveEvents } from "@/actions/order";
import { phoneLabel } from "@/lib/phone-label";
import { type OrderStatus, STATUS_LABEL, reasonLabel } from "@/lib/status";
import { lagos } from "@/lib/time";

import { STATUS_LOOK } from "./status-chip";

type Event = Awaited<ReturnType<typeof retrieveEvents>>["data"][number];

export function OrderTimeline({ events, status }: { events: Event[]; status: OrderStatus }) {
  const today = lagos();
  const latest = events.findLast((event) => event.kind === "status" || event.kind === "created");

  return (
    <Timeline>
      {events.map((event, i) => {
        const { detail, ...item } = describe(event);
        const at = lagos(event.createdAt);
        const newDay = i === 0 || !isSameDay(at, lagos(events[i - 1].createdAt));
        const current = event === latest;

        return (
          <React.Fragment key={event.id}>
            {newDay && <TimelineDay data-day>{isSameDay(at, today) ? "Today" : format(at, "EEE, d MMM")}</TimelineDay>}
            <TimelineItem
              {...item}
              current={current && status !== "delivered" && status !== "cancelled"}
              time={format(at, "h:mm a")}
              actor={event.actorLabel.replace(/ \(\w+\)$/, "") || undefined}
            >
              {detail && event.kind === "comment" ? (
                <p className="w-fit rounded-xl rounded-tl-sm bg-muted px-3 py-1.5 text-[0.8125rem] text-foreground">
                  {detail}
                </p>
              ) : (
                detail
              )}
              {current && status === "in_transit" && <RiderScene aria-label="On the way" className="max-w-56" />}
            </TimelineItem>
          </React.Fragment>
        );
      })}
    </Timeline>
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
    if (!data?.to) return { icon: UserMinusIcon, title: `Unassigned from ${data?.from}` };
    if (data.from) return { icon: ArrowsLeftRightIcon, title: `Reassigned from ${data.from} to ${data.to}` };
    return { icon: UserPlusIcon, title: `Assigned to ${data.to}` };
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
