const version = "getskillz-static-1";
self.addEventListener("install", (event) =>
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(["/offline.html", "/logo1.png"])),
  ),
);
self.addEventListener("fetch", (event) => {
  const r = event.request,
    url = new URL(r.url);
  if (
    r.method !== "GET" ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    r.headers.has("authorization")
  )
    return;
  if (r.mode === "navigate")
    event.respondWith(fetch(r).catch(() => caches.match("/offline.html")));
  else if (/^\/assets\/.+-[\w-]{8}\.(js|css)$/.test(url.pathname))
    event.respondWith(
      caches.open(version).then(async (cache) => {
        const hit = await cache.match(r);
        if (hit) return hit;
        const response = await fetch(r);
        if (response.ok) await cache.put(r, response.clone());
        return response;
      }),
    );
});
