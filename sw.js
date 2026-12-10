// MindTools Next preview: scope cache names to this copy, never delete other apps' caches.
const PREFIX = 'mindtools-next-preview-';
const VERSION = PREFIX + 'ocean-blue-v18.1-editorial-cards';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'fonts/atkinson-hyperlegible-latin-400-normal.woff2', 'fonts/atkinson-hyperlegible-latin-400-italic.woff2', 'fonts/atkinson-hyperlegible-latin-700-normal.woff2', 'fonts/lexend-latin-400-normal.woff2', 'fonts/lexend-latin-500-normal.woff2', 'fonts/lexend-latin-600-normal.woff2', 'licenses/lucide-ISC.txt'];
const scope = new URL(self.registration.scope);
const index = new URL('index.html', scope).href;
const shellUrls = new Set(SHELL.map(path => new URL(path, scope).href));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(path => new Request(new URL(path, scope), {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  if (e.request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === new URL(index).pathname)) {
    e.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const response = await fetch(e.request, {cache: 'no-store'});
        if (response.ok) { try { await cache.put(index, response.clone()); } catch (_) {} }
        if (response.status >= 500) return (await cache.match(index)) || response;
        return response;
      } catch (error) {
        return (await cache.match(index)) || Response.error();
      }
    })());
    return;
  }
  if (!shellUrls.has(url.href)) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(e.request);
    if (hit) return hit;
    const response = await fetch(e.request);
    if (response.ok) { try { await cache.put(e.request, response.clone()); } catch (_) {} }
    return response;
  })());
});
