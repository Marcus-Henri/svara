// Visitor and install counts, through Vercel Web Analytics.
// It sets no cookies and stores nothing on the device; it only counts page views, same-origin.
// The numbers show in the Vercel dashboard: project "svara", Analytics tab (switch it on there once).
//
// Installs are counted as views of made-up pages, which the free plan includes:
//   /event/installed       someone installed Svara as an app
//   /event/opened-as-app   someone opened the installed app
//   /event/install-click   someone pressed Install
//   /event/pro-dialog      someone opened the Pro / upgrade dialog

const live = /\.vercel\.app$/.test(location.hostname);

window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };

if (live) {
  const s = document.createElement('script');
  s.defer = true; s.src = '/_vercel/insights/script.js';
  document.head.appendChild(s);
}

export function countEvent(name) {
  if (!live) return;
  const path = '/event/' + name;
  try { window.va('pageview', { route: path, path }); } catch (e) { /* counting must never break the app */ }
}

addEventListener('appinstalled', () => countEvent('installed'));
try {
  if (matchMedia('(display-mode: standalone)').matches && !sessionStorage.getItem('svara-opened')) {
    sessionStorage.setItem('svara-opened', '1');
    countEvent('opened-as-app');
  }
} catch (e) { /* private mode */ }
