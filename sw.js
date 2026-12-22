const scope = new URL(self.registration.scope);
const cachePrefix = 'kenbo-ir-offline:' + scope.href + ':';
const cacheName = cachePrefix + 'v10-14-demo';
const page = new URL('index.html', scope);
const icon = new URL('apple-touch-icon.png', scope);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll([new Request(page, {cache: 'reload'}), new Request(icon, {cache: 'reload'})]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(cachePrefix) && name !== cacheName)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function loadPage(request) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(request, {signal: controller.signal});
    if (!response.ok) throw new Error('Không tải được trang');
    return response;
  } catch {
    const cache = await caches.open(cacheName);
    return (await cache.match(page)) || Response.error();
  } finally {
    clearTimeout(timeout);
  }
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (request.mode === 'navigate' && (url.pathname === scope.pathname || url.pathname === page.pathname)) {
    event.respondWith(loadPage(request));
  } else if (url.href === icon.href) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(icon)) || fetch(request)));
  }
});
