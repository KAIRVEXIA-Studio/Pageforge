const CACHE_NAME = "kairvexia-shell-v9";
const APP_SHELL = [
  "./",
  "./index.html",
  "./painel.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./pwa.js",
  "./ai.js",
  "./images.js",
  "./campaigns.js",
  "./reports.js",
  "./catalog-tools.js",
  "./qr.js",
  "./sales.js",
  "./icons/kairvexia.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("kairvexia-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || caches.match("./offline.html");
      })
    );
    return;
  }

  if (
    url.pathname.includes("/icons/") ||
    url.pathname.endsWith("/manifest.webmanifest") ||
    url.pathname.endsWith("/pwa.js") ||
    url.pathname.endsWith("/ai.js") ||
    url.pathname.endsWith("/images.js") ||
    url.pathname.endsWith("/campaigns.js") ||
    url.pathname.endsWith("/reports.js") ||
    url.pathname.endsWith("/catalog-tools.js") ||
    url.pathname.endsWith("/qr.js") ||
    url.pathname.endsWith("/sales.js")
  ) {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request))
    );
  }
});
