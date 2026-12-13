// Cache do app para funcionar sem internet. Aumente a versão a cada atualização.
const PREFIX = "laudo-cistoscopia-v";
const CACHE = PREFIX + "24";
const FILES = ["./", "index.html", "i18n.js", "jspdf.umd.min.js", "manifest.webmanifest", "icons/icon.svg", "icons/favicon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
const ASSETS = new Set(FILES.map(file => new URL(file, self.registration.scope).href));

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll([...ASSETS].map(url => new Request(url, { cache: "reload" })))
  ));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(PREFIX) && key !== CACHE)
    .map(key => caches.delete(key)))));
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  if (!ASSETS.has(url.href)) return;
  event.respondWith(caches.open(CACHE).then(cache => cache.match(url.href))
    .catch(() => undefined)
    .then(response => response || fetch(event.request)));
});
