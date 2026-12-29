import "server-only";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { orders } from "@/db/schema";

async function geocode(query: string) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: query, format: "json", limit: "1", countrycodes: "ng" }).toString();

  try {
    const res = await fetch(url, { headers: { "User-Agent": "delivery-app" }, signal: AbortSignal.timeout(4000) });
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}

type Point = { lat: number; lng: number };

async function googleRoute(origin: Point, address: string) {
  try {
    const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY!,
        "X-Goog-FieldMask": "routes.duration,routes.distanceMeters",
      },
      body: JSON.stringify({
        origin: { location: { latLng: { latitude: origin.lat, longitude: origin.lng } } },
        destination: { address },
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE",
        regionCode: "ng",
      }),
      signal: AbortSignal.timeout(4000),
    });
    const route = ((await res.json()) as { routes?: { duration: string; distanceMeters: number }[] }).routes?.[0];
    if (!route) return null;

    return { km: route.distanceMeters / 1000, minutes: Math.ceil(parseInt(route.duration) / 60), rough: false };
  } catch {
    return null;
  }
}

function roughRoute(from: Point, to: Point) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((to.lat - from.lat) * rad) / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(((to.lng - from.lng) * rad) / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(a)) * 1.4;

  return { km, minutes: Math.max(1, Math.round((km / 20) * 60)), rough: true };
}

const trips = new Map<string, { until: number; trip: ReturnType<typeof roughRoute> | null }>();

export async function tripFor(order: typeof orders.$inferSelect, zone: string | null, position: Point) {
  const hit = trips.get(order.id);
  if (hit && hit.until > Date.now()) return hit.trip;

  const address = [order.address, zone, "Port Harcourt, Nigeria"].filter(Boolean).join(", ");
  let trip = process.env.GOOGLE_MAPS_API_KEY ? await googleRoute(position, address) : null;

  if (!trip && process.env.GEOCODE_MODE !== "off") {
    const saved = order.lat != null && order.lng != null ? { lat: order.lat, lng: order.lng } : null;
    const place = saved ?? (await geocode(address)) ?? (zone ? await geocode(`${zone}, Port Harcourt`) : null);
    if (place && !saved) await db.update(orders).set(place).where(eq(orders.id, order.id));
    trip = place ? roughRoute(position, place) : null;
  }

  trips.set(order.id, { until: Date.now() + 60_000, trip });

  return trip;
}
