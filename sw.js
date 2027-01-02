// Abre al instante desde la copia del teléfono y busca la versión nueva en segundo plano.
const CACHE = 'task-am-v2';
const FILES = ['./', 'manifest.webmanifest', 'icon.svg'];
const HOME = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('task-am-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

async function refresh() {
  const res = await fetch(HOME, { cache: 'no-cache' });
  if (!res.ok) return;
  const cache = await caches.open(CACHE), old = await cache.match(HOME);
  const text = await res.clone().text();
  if (old && await old.text() === text) return;
  await cache.put(HOME, res);
  if (old) for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage('version-nueva');
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(c => c.match(HOME)).then(r => r || fetch(e.request)));
    e.waitUntil(new Promise(r => setTimeout(r, 1500)).then(refresh).catch(() => {}));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
