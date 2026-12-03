// Offline support for the answer sheet. The PDF converter (/pdf-to-json/) is left out on purpose and always uses the network.
// Strategy: answer from the stored copy at once, then refresh that copy from the network in the background,
// so a new deployment shows up from the next load. Bump CACHE only when FILES changes.
const CACHE = 'answer-practice-v1';
const FILES = ['/', '/assets/save-json.js', '/assets/fonts/NotoSansKR-Regular.woff2', '/assets/fonts/NotoSansKR-Bold.woff2'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('answer-practice-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;
  const file = url.pathname === '/index.html' ? '/' : url.pathname;
  if (!FILES.includes(file)) return;
  event.respondWith(caches.open(CACHE).then(async cache => {
    const stored = await cache.match(file);
    const fresh = fetch(file, { cache: 'no-cache' }).then(response => {
      if (response.ok && !response.redirected) return cache.put(file, response.clone()).then(() => response);
      return response;
    });
    if (!stored) return fresh;
    event.waitUntil(fresh.catch(() => {}));
    return stored;
  }));
});
