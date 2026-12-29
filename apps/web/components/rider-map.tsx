"use client";

import * as React from "react";
import Link from "next/link";

import "leaflet/dist/leaflet.css";

import { EmptyState, PageHeader, Person } from "@9ja-doorstep/shared-ui";
import { MapTrifoldIcon } from "@phosphor-icons/react";
import { formatDistanceToNowStrict } from "date-fns";
import type { LayerGroup, Map } from "leaflet";

import { retrieveRiderPositions } from "@/actions/location";
import { useActionQuery } from "@/hooks/use-action-query";

const PORT_HARCOURT: [number, number] = [4.8156, 7.0498];

export function RiderMap() {
  const container = React.useRef<HTMLDivElement>(null);
  const [leaflet, setLeaflet] = React.useState<{ L: typeof import("leaflet"); map: Map; pins: LayerGroup }>();
  const [selected, setSelected] = React.useState<string | null>(null);
  const fitted = React.useRef(false);
  const riders = useActionQuery(["rider-positions"], () => retrieveRiderPositions(), { refetchInterval: 15_000 });

  React.useEffect(() => {
    let map: Map | undefined;
    let gone = false;
    void import("leaflet").then((L) => {
      if (gone) return;
      map = L.map(container.current!, { attributionControl: false }).setView(PORT_HARCOURT, 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
      setLeaflet({ L, map, pins: L.layerGroup().addTo(map) });
    });

    return () => {
      gone = true;
      map?.remove();
    };
  }, []);

  React.useEffect(() => {
    if (!leaflet || !riders.data) return;
    const { L, map, pins } = leaflet;
    pins.clearLayers();
    for (const rider of riders.data) {
      const label = document.createElement("span");
      label.textContent = `${rider.name.split(" ")[0]} · ${rider.openOrders}`;
      label.className =
        "inline-block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-primary-foreground shadow-md";
      L.marker([rider.lat, rider.lng], { icon: L.divIcon({ html: label, className: "", iconSize: [0, 0] }) })
        .on("click", () => setSelected(rider.id))
        .addTo(pins);
    }
    if (!fitted.current && riders.data.length) {
      fitted.current = true;
      map.fitBounds(L.latLngBounds(riders.data.map((rider) => [rider.lat, rider.lng])), {
        maxZoom: 14,
        padding: [60, 60],
      });
    }
  }, [leaflet, riders.data]);

  return (
    <>
      <PageHeader title="Live map" description="Riders seen in the last 30 minutes." />
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div>
          <div
            ref={container}
            className="isolate h-[60vh] rounded-xl border dark:[&_.leaflet-tile-pane]:hue-rotate-180 dark:[&_.leaflet-tile-pane]:invert-90"
          />
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="mt-1 block text-right text-[10px] text-muted-foreground/70"
          >
            © OpenStreetMap
          </a>
        </div>
        {riders.data && !riders.data.length ? (
          <EmptyState
            icon={MapTrifoldIcon}
            title="No riders on the map"
            description="They show up once they share location."
          />
        ) : (
          <ul className="space-y-2">
            {riders.data?.map((rider) => (
              <li key={rider.id} className="rounded-xl border bg-card">
                <button
                  type="button"
                  aria-expanded={selected === rider.id}
                  className="w-full p-3 text-left"
                  onClick={() => {
                    setSelected(rider.id);
                    leaflet?.map.flyTo([rider.lat, rider.lng], 15);
                  }}
                >
                  <Person
                    name={rider.name}
                    image={rider.image}
                    description={`${rider.openOrders} open · seen ${formatDistanceToNowStrict(rider.recordedAt)} ago`}
                  />
                </button>
                {selected === rider.id && (
                  <ul className="divide-y border-t">
                    {rider.inTransit.map((order) => (
                      <li key={order.ref}>
                        <Link href={`/staff/orders/${order.ref}`} className="block p-3 text-sm hover:bg-muted">
                          <span className="font-medium">{order.ref}</span>
                          <span className="block truncate text-xs text-muted-foreground">{order.address}</span>
                        </Link>
                      </li>
                    ))}
                    {!rider.inTransit.length && (
                      <li className="p-3 text-xs text-muted-foreground">Nothing on the way.</li>
                    )}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
