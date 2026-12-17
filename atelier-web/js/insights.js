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

// Five steps on the way to a sale are also counted, once per visit, by Svara's own small server: the step's
// name and the campaign tag of the link used, nothing about the visitor. Nothing is sent for anyone whose
// browser asks not to be tracked.
const STEPS = { 'enter': 'enter', 'gallery-open': 'gallery', 'pro-dialog': 'pro_box', 'pro-buy-click': 'buy_click', 'pro-unlocked': 'unlocked', 'trial-start': 'trial_start', 'trial-end': 'trial_end' };
const sent = new Set();
export function countEvent(name) {
  const step = STEPS[name];
  if (!live || !step || sent.has(step) || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  sent.add(step);
  let ref = {}; try { ref = JSON.parse(localStorage.getItem('svara.ref') || '{}') || {}; } catch (e) { ref = {}; }
  let v = ''; try { v = localStorage.getItem('svara.start') || ''; } catch (e) { /* none */ }
  try { navigator.sendBeacon('/api/ping', JSON.stringify({ e: step, s: ref.utm_source || '', c: ref.utm_campaign || '', v })); } catch (e) { /* never in the way */ }
}
