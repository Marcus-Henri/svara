// Visitor counts, through Cloudflare Web Analytics (free, no cookies, nothing stored on the device).
// It counts page views, countries, devices and where visitors came from. The numbers show in the
// Cloudflare dashboard: Analytics & Logs, Web Analytics.
//
// To switch it on, paste the site token Cloudflare gives you (the "token" in its snippet) below.
// The token is public by design: it is visible in the page source of every site that uses it.
// With the token empty, or anywhere but the live address, nothing is loaded and nothing is sent.

const CF_TOKEN = '1ac425b2033049f7ae4dd3596cbeeddc';

const live = location.hostname === 'svara.svarasoundapp.workers.dev';

if (live && CF_TOKEN) {
  const s = document.createElement('script');
  s.type = 'module'; s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_TOKEN }));
  document.head.appendChild(s);
}

// Kept so the rest of the app can say what happened (an install, the Pro dialog). Page views are all
// Cloudflare's free analytics counts, so these are quiet no-ops; sales are counted by Polar.
export function countEvent() { /* no-op */ }
