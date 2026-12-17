// Svara on Cloudflare: the only server code. Everything else is static files served from atelier-web/.
//
// POST /api/subscribe  mailing-list signup. It checks the address and passes it to Buttondown.
// Nothing is stored here. Set the secret once in Cloudflare (Settings > Variables and Secrets):
//   BUTTONDOWN_API_KEY   your Buttondown API key (https://buttondown.com, free up to 100 subscribers)
// Until a key is set the endpoint answers 503 and the app says signups are not open yet.
// This is the same behaviour as the old Vercel function (atelier-web/api/subscribe.js).

const EMAIL = /^[^\s@<>()"',;:\\]{1,64}@[^\s@<>()"',;:\\]{1,190}\.[^\s@<>()"',;:\\]{2,}$/;

// Best-effort abuse limits. A Worker instance is short-lived, so this only slows one noisy client;
// real protection is double opt-in at the provider (turn it on in Buttondown).
const HITS = new Map();
const WINDOW_MS = 10 * 60 * 1000, MAX_HITS = 6;
function limited(ip) {
  const now = Date.now();
  const list = (HITS.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now); HITS.set(ip, list);
  if (HITS.size > 500) for (const [k, v] of HITS) if (!v.some((t) => now - t < WINDOW_MS)) HITS.delete(k);
  return list.length > MAX_HITS;
}

function reply(status, body, extra) {
  return new Response(JSON.stringify(body), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, extra || {}),
  });
}

function sameSite(request, url) {
  const o = request.headers.get('origin') || request.headers.get('referer') || '';
  if (!o) return false;
  try { return new URL(o).host === url.host; } catch (e) { return false; }
}

async function subscribe(request, env, url) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' }, { Allow: 'POST' });
  if (!sameSite(request, url)) return reply(403, { ok: false, error: 'origin' });
  if (!(request.headers.get('content-type') || '').toLowerCase().includes('application/json')) return reply(415, { ok: false, error: 'type' });
  if (Number(request.headers.get('content-length') || 0) > 2048) return reply(413, { ok: false, error: 'size' });
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  if (limited(ip)) return reply(429, { ok: false, error: 'rate' }, { 'Retry-After': '600' });

  let text = '';
  try { text = await request.text(); } catch (e) { text = ''; }
  if (text.length > 2048) return reply(413, { ok: false, error: 'size' });
  let body = {};
  try { body = JSON.parse(text) || {}; } catch (e) { body = {}; }

  if (body.website) return reply(200, { ok: true });                    // honeypot: bots fill this in
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return reply(400, { ok: false, error: 'email' });
  if (body.consent !== true) return reply(400, { ok: false, error: 'consent' });

  const key = env.BUTTONDOWN_API_KEY;
  if (!key) return reply(503, { ok: false, error: 'not-configured' });
  try {
    const r = await fetch('https://api.buttondown.email/v1/subscribers', {
      method: 'POST',
      headers: { 'Authorization': 'Token ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email_address: email,
        tags: ['web-app'],
        metadata: { source: String(body.source || 'app').replace(/[^a-z-]/gi, '').slice(0, 20) || 'app', consent: new Date().toISOString() },
      }),
    });
    if (r.status === 201 || r.status === 200) return reply(200, { ok: true });
    if (r.status === 400 || r.status === 409) return reply(200, { ok: true, existing: true });   // already on the list
    return reply(502, { ok: false, error: 'provider' });
  } catch (e) {
    return reply(502, { ok: false, error: 'provider' });
  }
}

// POST /api/ping  one line in the Worker's log for a step towards a sale. No address, cookie or device
// detail is written: only the step and the campaign tag. Read them in Cloudflare: the svara Worker, Logs.
const STEPS = new Set(['enter', 'gallery', 'pro_box', 'buy_click', 'unlocked', 'trial_start', 'trial_end']);
const tag = (v) => String(v || '').replace(/[^A-Za-z0-9._~-]/g, '').slice(0, 40);
async function ping(request, url, env) {
  if (request.method !== 'POST') return reply(405, { ok: false, error: 'method' }, { Allow: 'POST' });
  if (!sameSite(request, url)) return reply(403, { ok: false, error: 'origin' });
  let body = {};
  try { const text = await request.text(); if (text.length <= 512) body = JSON.parse(text) || {}; } catch (e) { body = {}; }
  if (!STEPS.has(body.e)) return reply(400, { ok: false, error: 'step' });
  console.log(JSON.stringify({ svara_step: body.e, source: tag(body.s), campaign: tag(body.c) }));
  // also kept as a count, so the owner's dashboard can read it back (Workers Analytics Engine: the step and the campaign tag, nothing else)
  try { if (env && env.STEPS) env.STEPS.writeDataPoint({ blobs: [body.e, tag(body.s), tag(body.c), tag(body.v)], doubles: [1], indexes: [body.e] }); } catch (e) { /* counting never gets in the way */ }
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/subscribe') return subscribe(request, env, url);
    if (url.pathname === '/api/ping') return ping(request, url, env);
    if (url.pathname.startsWith('/api/')) return reply(404, { ok: false, error: 'not-found' });
    return env.ASSETS.fetch(request);                       // anything else: the static site
  },
};
