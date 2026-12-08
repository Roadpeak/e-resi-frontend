/*
 * e-resi service worker. Deliberately small: it caches nothing but a single
 * offline page, so a new deploy is never hidden behind stale files. Page loads
 * go to the network as usual; only when there is no connection at all does the
 * offline page show instead of the browser's error.
 */
const OFFLINE = '/offline.html';
const CACHE = 'eresi-offline-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add(new Request(OFFLINE, { cache: 'reload' }))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(fetch(event.request).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
});
