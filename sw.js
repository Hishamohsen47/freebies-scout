// Freebies Scout service worker: keeps the app working offline.
const V = 'freebies-scout-2026-12-03';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('freebies-scout-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const fresh = async req => { // network first, cache as fallback
  const c = await caches.open(V);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { const m = await c.match(req, { ignoreSearch: true }); if (m) return m; throw e; }
};
const swr = async req => { // serve cached copy now, refresh it in the background
  const c = await caches.open(V);
  const m = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => m);
  return m || net;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('/leads.json') || u.pathname.endsWith('/scout.json')) { e.respondWith(fresh(req)); return; }
    if (req.mode === 'navigate') { e.respondWith(fresh(req).catch(() => caches.match('index.html'))); return; }
    e.respondWith(swr(req));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') e.respondWith(swr(req));
  // everything else (game giveaways, links) goes straight to the network
});
