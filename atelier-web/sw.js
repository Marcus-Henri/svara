// Svara service worker: lets the app open offline once it has loaded once.
// Strategy: network first (so updates arrive), falling back to the cache. Navigations fall back to the app shell.
const CACHE = 'svara-v32';
const ASSETS = [
  'index.html', 'legal.html', 'changelog.html',
  'css/style.css',
  'fonts/cormorant-garamond-400.woff2', 'fonts/cormorant-garamond-400-italic.woff2', 'fonts/cormorant-garamond-500.woff2',
  'js/main.js', 'js/sand.js', 'js/audio.js', 'js/features.js', 'js/voice.js', 'js/symbols.js', 'js/insights.js', 'js/icons.js',
  'data/lore.json?v=5', 'data/quotes.json?v=1', 'data/affirmations.json?v=1',
  'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/og-card.png', 'manifest.webmanifest',
];
self.addEventListener('install', (e) => {
  // cache what we can: one missing file must not stop the app from installing
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/_vercel/')) return;
  e.respondWith(
    fetch(req).then((r) => {
      if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return r;
    }).catch(async () => {
      const hit = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const page = url.pathname.replace(/^\//, '').replace(/\/$/, '');
        return (page && await caches.match(page + '.html')) || await caches.match('index.html');
      }
      return Response.error();
    })
  );
});
