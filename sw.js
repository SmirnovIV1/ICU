const SCOPE = new URL(self.registration.scope);
const PREFIX = 'icu-pwa:' + SCOPE.href + ':';
const CACHE = PREFIX + '58a15b23f3';
const LEGACY_CACHE = /^icu-[a-f0-9]{10}$/;
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const PATHS = new Set(FILES.map(file => new URL(file, SCOPE).pathname));

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(file =>
    new Request(new URL(file + '?v=58a15b23f3', SCOPE), {cache:'reload'})
  ))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key === CACHE) continue;
      if (key.startsWith(PREFIX)) {
        await caches.delete(key);
      } else if (LEGACY_CACHE.test(key)) {
        const cache = await caches.open(key);
        const requests = await cache.keys();
        if (requests.length && requests.every(request => {
          const url = new URL(request.url);
          return url.origin === SCOPE.origin && PATHS.has(url.pathname);
        })) await caches.delete(key);
      }
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'skip') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === SCOPE.origin && PATHS.has(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache =>
      await cache.match(request,{ignoreSearch:true}) || fetch(request)
    ));
  }
});
