// Service worker: keeps the app's own files so the window opens fast and offline. Server data (supabase.co) is never
// cached here: it always comes fresh from the network. Bump VERSION with every release so updates reach Jay.

const VERSION = 'cgh-web-1.0.20';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/api.js', 'js/config.js', 'js/util.js', 'js/state.js', 'js/looks.js', 'js/art.js', 'js/holidays.js', 'js/customer.js',
  'js/owner.js', 'js/ownerlook.js', 'js/store.js', 'js/invoice.js', 'js/live.js', 'js/icons.js', 'js/push.js',
  'icons/logo.png', 'icons/icon-48.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  // Only this app's own older copies: other caches on the same origin aren't ours to delete.
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('cgh-web-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Own files: network first (so a new version shows on the next open), the cached copy when offline. Only a page
// load falls back to index.html; a missing script or image fails as a network error (not HTML in its place).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // cache: 'no-cache' asks the server whether a file changed, so the browser's own cache can't hand out an old one.
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true }))
    || (e.request.mode === 'navigate' ? await caches.match('index.html') : null)
    || Response.error()));
});

// Web Push (notify-owner / web-push-key): { title, body, url, tag }. A newer message with the same tag replaces the old.
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'CGH Landscape & Services', {
    body: m.body || '', tag: m.tag || undefined, renotify: !!m.tag,
    icon: 'icons/icon-192.png', badge: 'icons/icon-48.png', data: { url: m.url || '#/home' },
  }));
});

// Clicking one brings an open CGH window forward and tells it which page to show (it changes only the #route, no
// reload, so a half-typed form elsewhere isn't lost to a page load); with none open, it opens the app on that page.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const route = e.notification.data?.url || '#/home';
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const win = wins.find((w) => w.url.startsWith(self.registration.scope));
    if (win) {
      win.postMessage({ cghRoute: route });
      try { await win.focus(); } catch { /* the browser may refuse focus; the route still changes */ }
      return;
    }
    return self.clients.openWindow(self.registration.scope + route);
  })());
});
