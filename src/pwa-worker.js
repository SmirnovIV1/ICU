// Only the static application belongs in these stores. Cards live elsewhere.
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'icu-pwa:' + SCOPE.href + ':';
const BUILD = '__BUILD__';
const CACHE = PREFIX + BUILD;
const HASH = '__SHELL_SHA256__';
const LEGACY_CACHE = /^icu-[a-f0-9]{10}$/;
const SHELL = new URL('./index.html', SCOPE).href;
// The manifest and icons ship with this worker. Neither a missing icon nor
// Cache Storage eviction can break the shell or require a network request.
const ASSETS = new Map(Object.entries(__STATIC_ASSETS__).map(([file, data]) =>
  [new URL(file, SCOPE).href, data]));
const PATHS = new Set([SCOPE.href, SHELL, ...ASSETS.keys()].map(url => new URL(url).pathname));

// Other apps on the same origin can evict all Cache Storage entries. Keep a
// separate verified copy of the single-file app, never a request or patient data.
function shellStore(mode, action) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(PREFIX + 'shell', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('builds');
    req.onerror = req.onblocked = () => reject(new Error('offline store unavailable'));
    req.onsuccess = () => {
      const db = req.result;
      try {
        const tx = db.transaction('builds', mode);
        const result = action(tx.objectStore('builds'));
        tx.oncomplete = () => resolve(result && result.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}
async function verified(bytes) {
  if (!bytes) return null;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, n => n.toString(16).padStart(2, '0')).join('') === HASH ? bytes : null;
}
const html = bytes => new Response(bytes, {headers:{'Content-Type':'text/html; charset=utf-8'}});
const readCache = async () => {
  const hit = await (await caches.open(CACHE)).match(SHELL);
  return hit && verified(await hit.arrayBuffer());
};
const writeCache = async bytes => (await caches.open(CACHE)).put(SHELL, html(bytes));
const readStore = async () => verified(await shellStore('readonly', store => store.get(BUILD)));
const writeStore = bytes => shellStore('readwrite', store => store.put(bytes, BUILD));
async function installShell() {
  const response = await fetch(SHELL + '?v=' + BUILD, {cache:'reload', redirect:'error'});
  if (!response.ok) throw new Error('offline shell ' + response.status);
  const bytes = await verified(await response.arrayBuffer());
  if (!bytes) throw new Error('unexpected ICU build');
  const results = await Promise.allSettled([writeCache(bytes), writeStore(bytes)]);
  if (results.every(r => r.status === 'rejected')) throw new Error('offline storage unavailable');
  return bytes;
}
async function loadShell() {
  const primary = await readCache().catch(() => null);
  if (primary) return primary;
  const spare = await readStore().catch(() => null);
  if (spare) {
    await writeCache(spare).catch(() => {});
    return spare;
  }
  return installShell();
}
self.addEventListener('install', event => {
  event.waitUntil(installShell());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Cleanup is optional and is restricted to this app and scope.
    await shellStore('readwrite', store => {
      const keys = store.getAllKeys();
      keys.onsuccess = () => {
        for (const key of keys.result) if (key !== BUILD) store.delete(key);
      };
    }).catch(() => {});
    try {
      for (const key of await caches.keys()) {
        if (key === CACHE) continue;
        if (key.startsWith(PREFIX)) {
          await caches.delete(key);
        } else if (LEGACY_CACHE.test(key)) {
          const requests = await (await caches.open(key)).keys();
          if (requests.length && requests.every(request => {
            const url = new URL(request.url);
            return url.origin === SCOPE.origin && PATHS.has(url.pathname);
          })) await caches.delete(key);
        }
      }
    } catch (_) { /* IndexedDB can still serve the app without Cache Storage. */ }
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data === 'skip') event.waitUntil(self.skipWaiting());
  if (event.data === 'offline-check' && event.ports[0]) {
    event.waitUntil(loadShell().then(() => event.ports[0].postMessage(BUILD),
      () => event.ports[0].postMessage(null)));
  }
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !PATHS.has(url.pathname)) return;
  url.search = url.hash = '';
  if (url.href === SCOPE.href || url.href === SHELL) {
    event.respondWith(loadShell().then(html).catch(() => fetch(request)));
  } else {
    const bytes = Uint8Array.from(atob(ASSETS.get(url.href)), char => char.charCodeAt(0));
    const mime = url.href.endsWith('.png') ? 'image/png' : 'application/manifest+json';
    event.respondWith(new Response(bytes, {headers:{'Content-Type':mime}}));
  }
});
