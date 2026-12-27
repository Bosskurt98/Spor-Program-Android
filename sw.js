const CACHE_NAME = "defter-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

let restTimeout = null;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "CANCEL_REST") {
    if (restTimeout) { clearTimeout(restTimeout); restTimeout = null; }
    return;
  }
  if (data.type === "SCHEDULE_REST" && data.endTime) {
    if (restTimeout) { clearTimeout(restTimeout); restTimeout = null; }
    const delay = Math.max(0, Number(data.endTime) - Date.now());
    const who = data.profileName ? data.profileName + ", " : "";
    if (delay <= 310000) {
      const p = new Promise((resolve) => {
        restTimeout = setTimeout(() => {
          restTimeout = null;
          self.registration.showNotification("Dinlenme Bitti!", {
            body: who + "sıradaki sete hazırsın. Haydi devam!",
            icon: "./icon-192.png",
            badge: "./icon-192.png",
            tag: "defter-rest-timer",
            renotify: true,
            requireInteraction: true,
            silent: false,
            vibrate: [300, 120, 300, 120, 450]
          }).catch(() => {}).finally(resolve);
        }, delay);
      });
      if (event.waitUntil) event.waitUntil(p);
    }
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0 && "focus" in clients[0]) return clients[0].focus();
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req))
  );
});
