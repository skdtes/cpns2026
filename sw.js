/* Service worker CAT SKD: selalu ambil dari jaringan; salinan hanya dipakai bila jaringan putus. */
const CACHE = 'cat-skd-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('cat-skd-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const s = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, s)); } return r; })
    .catch(() => caches.match(e.request).then((r) => r || Response.error())));
});
