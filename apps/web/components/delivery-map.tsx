"use client";

import { ArrowSquareOutIcon, ClockIcon, MapPinIcon } from "@phosphor-icons/react";
import { addMinutes, differenceInMinutes, format, formatDistanceToNowStrict } from "date-fns";

import { estimateArrival } from "@/actions/location";
import type { retrieveOrders } from "@/actions/order";
import { useActionQuery } from "@/hooks/use-action-query";
import { POSITION_FRESH_MINUTES } from "@/lib/status";
import { lagos } from "@/lib/time";

type Order = Awaited<ReturnType<typeof retrieveOrders>>["data"][number];

type RouteMapProps = {
  address: string;
  place: string;
  position?: { lat: number; lng: number; recordedAt: Date } | null;
  trip?: { km: number; minutes: number; rough: boolean } | null;
};

export function RouteMap({ address, place, position, trip }: RouteMapProps) {
  const query = position
    ? `saddr=${position.lat},${position.lng}&daddr=${encodeURIComponent(place)}`
    : `q=${encodeURIComponent(place)}&z=15`;

  return (
    <div className="overflow-hidden rounded-xl border">
      <iframe
        title={`Map of ${place}`}
        src={`https://www.google.com/maps?${query}&output=embed`}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="block h-56 w-full dark:hue-rotate-180 dark:invert-90"
      />
      {position && trip && (
        <p data-tone="violet" className="flex items-center gap-3 border-t tone-surface p-3 text-sm">
          <ClockIcon weight="duotone" className="size-6 shrink-0" />
          <span className="flex-1">
            <span className="font-semibold">
              {trip.rough ? "Roughly " : "Arrives about "}
              {format(addMinutes(lagos(), trip.minutes), "h:mm a")}
            </span>
            <span className="block text-xs">
              {trip.km.toFixed(1)} km away · rider seen {formatDistanceToNowStrict(position.recordedAt)} ago
            </span>
          </span>
        </p>
      )}
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(place)}`}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-3 border-t bg-muted/60 p-3 text-sm hover:bg-muted"
      >
        <MapPinIcon weight="duotone" className="size-6 shrink-0 text-danger" />
        <span className="flex-1">{address}</span>
        <span className="font-medium">Directions</span>
        <ArrowSquareOutIcon className="text-muted-foreground" />
      </a>
    </div>
  );
}

export function DeliveryMap({ order }: { order: Order }) {
  const { position } = order;
  const live = position && differenceInMinutes(new Date(), position.recordedAt) < POSITION_FRESH_MINUTES;
  const arrival = useActionQuery(["arrival", order.ref, order.address], () => estimateArrival(order.ref), {
    enabled: !!live,
    refetchInterval: 60_000,
    placeholderData: undefined,
  });

  return (
    <RouteMap
      address={order.address}
      place={[order.address, order.zoneName, "Port Harcourt"].filter(Boolean).join(", ")}
      position={live ? position : null}
      trip={live ? arrival.data : null}
    />
  );
}
