// WorldCup service worker: offline app shell + last-known API data when offline.
// API responses are network-first; a cached copy is only used when the network fails,
// and the page flags it as delayed using the response's own fetchedAt time.
const VERSION = 'wc-v1.0.3';
const SHELL = ['/', '/index.html', '/brand-splash.js?v=1', '/offline.js?v=1', '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/api/')) {
    const net = fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION + '-api').then((c) => c.put(e.request, copy)); }
      return res;
    });
    const saved = () => caches.open(VERSION + '-api').then((c) => c.match(e.request));
    // slow network: after 4 s a saved copy is shown (the page marks it as delayed); the live answer still refreshes the cache
    const slow = new Promise((ok) => setTimeout(ok, 4000)).then(saved).then((r) => r || net);
    e.respondWith(Promise.race([net.catch(() => saved().then((r) => r || Response.error())), slow]));
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
