// Cache do app para funcionar sem internet. Aumente a versão a cada atualização.
const CACHE = "laudo-cistoscopia-v15";
const FILES = ["./", "index.html", "i18n.js", "jspdf.umd.min.js", "manifest.webmanifest", "icons/icon.svg", "icons/favicon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // Rede primeiro (pega atualizações), cache se estiver offline.
  // cache: "no-cache" revalida com o servidor, para não ficar com a versão antiga do cache HTTP do navegador.
  const same = new URL(e.request.url).origin === location.origin;
  const req = !same ? e.request : e.request.mode === "navigate" ? new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }) : new Request(e.request, { cache: "no-cache" });
  e.respondWith(fetch(req).then(r => { const c = r.clone(); if (r.ok && new URL(e.request.url).origin === location.origin) caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
