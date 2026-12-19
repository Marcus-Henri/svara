// Svara service worker, built on Workbox 7 (MIT, served locally from /workbox, never from a CDN).
// - Pages, code, styles and data: NetworkFirst (4s timeout) so updates arrive immediately on deploy,
//   pre-warmed on install so Svara still opens 100% offline after one visit.
// - Fonts and icons: precached + CacheFirst, kept for 30 days.
// Bump REV with each deploy so caches refresh cleanly.
importScripts('workbox/workbox-sw.js');
workbox.setConfig({ modulePathPrefix: 'workbox/', debug: false });

const REV = 'svara-v156';
const PAGE_CACHE = 'svara-pages-' + REV;
const CODE_CACHE = 'svara-code-' + REV;
const PAGES = ['index.html', 'legal.html', 'changelog.html'];
const CODE_ASSETS = [
  'css/style.css',
  'js/main.js', 'js/art-notes.js', 'js/sand.js', 'js/gas.js', 'js/audio.js', 'js/features.js', 'js/license.js', 'js/voice.js', 'js/symbols.js', 'js/insights.js', 'js/icons.js', 'js/sound-info.js', 'js/sky-data.js', 'js/ages-data.js', 'js/paintings-more.js', 'js/quotes-more.js', 'js/kaleido.js', 'js/tunes.js', 'js/words.js', 'js/fog.js', 'js/paintings-data.js', 'js/art-quotes.js',
  'js/vendor/meyda.min.js', 'js/vendor/dattorro-reverb.js', 'js/vendor/physical-models.js', 'js/vendor/LICENSES.txt',
  'data/lore.json?v=7', 'data/quotes.json?v=9', 'data/affirmations.json?v=2',
  'manifest.webmanifest',
];
const STATIC_MEDIA = [
  'fonts/cormorant-garamond-400.woff2', 'fonts/cormorant-garamond-400-italic.woff2', 'fonts/cormorant-garamond-500.woff2',
  'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/og-card.png',
  'img/geisha-svara.jpg', 'img/geisha-svara-smile.jpg', 'img/svara-mark.png',
  'img/g800-frame.webp', 'img/cloud-vistas-day-2.jpg', 'img/kyoto-atelier.jpg', 'img/library-rain-frame.webp',
  'img/collector-frame-gold.jpg', 'img/sandglass-filigree.jpg',
  'img/chakra-0.jpg', 'img/chakra-1.jpg', 'img/chakra-2.jpg', 'img/chakra-3.jpg', 'img/chakra-4.jpg', 'img/chakra-5.jpg', 'img/chakra-6.jpg',
];

const { precaching, routing, strategies, expiration, core } = workbox;
core.setCacheNameDetails({ prefix: 'svara', precache: 'shell', runtime: 'live' });
self.skipWaiting();
core.clientsClaim();

// Pre-warm NetworkFirst caches on install so offline works immediately after first visit
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(PAGE_CACHE).then((c) => Promise.all(PAGES.map(async (u) => {
      const r = await fetch(u, { cache: 'reload' });
      if (!r.ok) throw new Error('precache ' + u + ' ' + r.status);
      // a redirected response cannot answer a navigation, so keep a plain copy of it
      await c.put(u, r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r);
    }))),
    caches.open(CODE_CACHE).then((c) => c.addAll(CODE_ASSETS)),
  ]));
});

// Clear previous revision caches and legacy svara-vNN caches on activate
self.addEventListener('activate', (e) => {
  const keep = new Set([PAGE_CACHE, CODE_CACHE, 'svara-media']);
  e.waitUntil(caches.keys().then((ks) => Promise.all(
    ks.filter((k) => (/^svara-(pages|code)-/.test(k) && !keep.has(k)) || /^svara-v\d+$/.test(k) || k === 'svara-pages' || k === 'svara-code')
      .map((k) => caches.delete(k)),
  )));
});

const ours = (url) => url.origin === self.location.origin && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/_vercel/');

// 1. Pages: NetworkFirst, then offline cache fallback
const pagesStrategy = new strategies.NetworkFirst({ cacheName: PAGE_CACHE, networkTimeoutSeconds: 4 });
routing.registerRoute(({ request, url }) => request.mode === 'navigate' && ours(url), async (opts) => {
  try { const r = await pagesStrategy.handle(opts); if (r) return r; } catch (e) { /* offline */ }
  const cache = await caches.open(PAGE_CACHE);
  const page = opts.url.pathname.replace(/^\//, '').replace(/\/$/, '');
  return (page && await cache.match(page.endsWith('.html') ? page : page + '.html', { ignoreSearch: true }))
    || await cache.match('index.html', { ignoreSearch: true })
    || Response.error();
});

// 2. Code, styles, manifest and JSON data: NetworkFirst (never shadowed by precache)
const codeStrategy = new strategies.NetworkFirst({ cacheName: CODE_CACHE, networkTimeoutSeconds: 4 });
routing.registerRoute(
  ({ request, url }) => ours(url) && (['script', 'style', 'worker', 'manifest'].includes(request.destination) || url.pathname.endsWith('.json') || url.pathname.endsWith('LICENSES.txt')),
  async (opts) => {
    try { const r = await codeStrategy.handle(opts); if (r) return r; } catch (e) { /* offline */ }
    const cache = await caches.open(CODE_CACHE);
    return await cache.match(opts.request, { ignoreSearch: true }) || Response.error();
  },
);

// 3. Static media (fonts & icons): precached + CacheFirst
precaching.precacheAndRoute(STATIC_MEDIA.map((url) => ({ url, revision: REV })), { ignoreURLParametersMatching: [/.*/] });
precaching.cleanupOutdatedCaches();
routing.registerRoute(({ request, url }) => ours(url) && ['font', 'image'].includes(request.destination),
  new strategies.CacheFirst({ cacheName: 'svara-media', plugins: [new expiration.ExpirationPlugin({ maxEntries: 240, maxAgeSeconds: 30 * 24 * 3600 })] }));
