const SW_VERSION = "nfc-card-shell-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Network pass-through: registration enables PWA installation checks without
// caching dynamic profiles, admin pages, API responses, or customer information.
self.addEventListener("fetch", (event) => {
  return;
});
