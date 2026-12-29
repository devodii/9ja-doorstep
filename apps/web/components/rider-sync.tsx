"use client";

import * as React from "react";

import { toast } from "@9ja-doorstep/shared-ui";
import { BroadcastIcon, CloudSlashIcon, WarningIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";

import { postPosition } from "@/actions/location";
import { flushQueue } from "@/lib/offline";

const EVERY = 20_000;

const subscribe = (change: () => void) => {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);

  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
};

export function RiderSync() {
  const queryClient = useQueryClient();
  const [problem, setProblem] = React.useState<"denied" | "unknown" | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const online = React.useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true
  );

  React.useEffect(() => {
    if (process.env.NODE_ENV === "production") void navigator.serviceWorker?.register("/sw.js");
    if (!navigator.geolocation) return;
    let last = 0;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        setProblem(null);
        if (Date.now() - last < EVERY || !navigator.onLine) return;
        last = Date.now();
        void postPosition({ lat: coords.latitude, lng: coords.longitude });
      },
      (error) => setProblem(error.code === error.PERMISSION_DENIED ? "denied" : "unknown"),
      { enableHighAccuracy: attempt === 0, maximumAge: 60_000, timeout: 30_000 }
    );

    return () => navigator.geolocation.clearWatch(watch);
  }, [attempt]);

  React.useEffect(() => {
    if (!online) return;
    void flushQueue().then(({ sent, refused }) => {
      if (sent) toast.success(`Sent ${sent} saved ${sent === 1 ? "update" : "updates"}`);
      refused.forEach((message) => toast.error(message));
      if (sent || refused.length) void queryClient.invalidateQueries();
    });
  }, [online, queryClient]);

  const [tone, IconComponent, text] = !online
    ? ["warning", CloudSlashIcon, "Offline. Your updates are saved and will send later."]
    : problem === "denied"
      ? ["danger", WarningIcon, "Location is blocked. Allow it for this browser in your device settings."]
      : problem
        ? ["warning", WarningIcon, "Your device can't find where you are yet."]
        : ["success", BroadcastIcon, "Sharing your location while this app is open."];

  return (
    <p data-tone={tone} className="flex items-center gap-2 rounded-lg tone-surface px-3 py-2 text-xs font-medium">
      <IconComponent weight="duotone" className="size-4 shrink-0" />
      <span className="flex-1">{text}</span>
      {online && problem && (
        <button type="button" className="cursor-pointer py-1 underline" onClick={() => setAttempt(attempt + 1)}>
          Try again
        </button>
      )}
    </p>
  );
}
