const CACHE = "doorstep-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  const asset = url.pathname.startsWith("/_next/static/");
  const page = request.mode === "navigate" && url.pathname.startsWith("/rider");
  if (!asset && !page) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const saved = await cache.match(request);
      if (asset && saved) return saved;

      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected) await cache.put(request, response.clone());
        return response;
      } catch (error) {
        if (saved) return saved;
        throw error;
      }
    })()
  );
});
