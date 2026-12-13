// Service Worker for Poultry PWA - Network First & Auto-Update
const CACHE_NAME = "poultry-cache-v3";

self.addEventListener("install", (event) => {
  // Activate new worker immediately
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  // Purge ALL old caches to prevent stale UI
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("[ServiceWorker] Purging old cache:", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  // Always use Network-First strategy so users ALWAYS see latest code
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Only cache valid GET responses for offline fallback
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone).catch(() => {});
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Fallback to cache ONLY if offline
        return caches.match(event.request);
      })
  );
});

