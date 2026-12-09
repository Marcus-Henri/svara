// Svara service worker, built on Workbox 7 (MIT, served locally from /workbox, never from a CDN).
// - The app shell is precached, so Svara opens offline after one visit.
// - Pages, code and data: network first, so updates arrive at once; after a few seconds on a slow line, the cached copy.
// - Fonts and images: cache first, kept for a month.
// Bump REV with each deploy so the precache refreshes.
importScripts('workbox/workbox-sw.js');
workbox.setConfig({ modulePathPrefix: 'workbox/', debug: false });

const REV = 'svara-v40';
const ASSETS = [
  'index.html', 'legal.html', 'changelog.html',
  'css/style.css',
  'fonts/cormorant-garamond-400.woff2', 'fonts/cormorant-garamond-400-italic.woff2', 'fonts/cormorant-garamond-500.woff2',
  'js/main.js', 'js/sand.js', 'js/gas.js', 'js/audio.js', 'js/features.js', 'js/voice.js', 'js/symbols.js', 'js/insights.js', 'js/icons.js',
  'js/vendor/meyda.min.js', 'js/vendor/dattorro-reverb.js', 'js/vendor/resonance-audio.min.js',
  'data/lore.json?v=5', 'data/quotes.json?v=2', 'data/affirmations.json?v=1',
  'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/og-card.png', 'manifest.webmanifest',
];

const { precaching, routing, strategies, expiration, core } = workbox;
core.setCacheNameDetails({ prefix: 'svara', precache: 'shell', runtime: 'live' });
self.skipWaiting();
core.clientsClaim();

precaching.precacheAndRoute(ASSETS.map((url) => ({ url, revision: REV })), { ignoreURLParametersMatching: [/.*/] });
precaching.cleanupOutdatedCaches();

// caches from before Workbox (svara-v35 and older) are cleared out
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => /^svara-v\d+$/.test(k)).map((k) => caches.delete(k)))));
});

const ours = (url) => url.origin === self.location.origin && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/_vercel/');

// pages: network first, then the cached page, then the app shell
const pages = new strategies.NetworkFirst({ cacheName: 'svara-pages', networkTimeoutSeconds: 4 });
routing.registerRoute(({ request, url }) => request.mode === 'navigate' && ours(url), async (opts) => {
  try { const r = await pages.handle(opts); if (r) return r; } catch (e) { /* offline */ }
  const page = opts.url.pathname.replace(/^\//, '').replace(/\/$/, '');
  return (page && await precaching.matchPrecache(page + '.html')) || await precaching.matchPrecache('index.html') || Response.error();
});

// code, styles and data
routing.registerRoute(({ request, url }) => ours(url) && ['script', 'style', 'worker', 'manifest'].includes(request.destination) || (ours(url) && url.pathname.endsWith('.json')),
  new strategies.NetworkFirst({ cacheName: 'svara-code', networkTimeoutSeconds: 4 }));

// fonts and images
routing.registerRoute(({ request, url }) => ours(url) && ['font', 'image'].includes(request.destination),
  new strategies.CacheFirst({ cacheName: 'svara-media', plugins: [new expiration.ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 30 * 24 * 3600 })] }));
