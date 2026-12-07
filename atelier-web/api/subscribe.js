// Mailing-list signup. A Vercel serverless function: it validates the address and passes it
// to your email provider. Nothing is stored here. Configure it in the Vercel project settings:
//   MAIL_PROVIDER      "buttondown" (default)
//   BUTTONDOWN_API_KEY your Buttondown API key  (https://buttondown.com, free up to 100 subscribers)
// Swap the provider block below for Mailchimp, MailerLite, ConvertKit, etc. if you prefer.
// Until a key is set the endpoint answers 503 and the app says signups are not open yet.

const EMAIL = /^[^\s@<>()"',;:\\]{1,64}@[^\s@<>()"',;:\\]{1,190}\.[^\s@<>()"',;:\\]{2,}$/;

// Best-effort abuse limits. Serverless instances are short-lived, so this only slows a single
// noisy client; real protection is double opt-in at the provider (turn it on in Buttondown).
const HITS = new Map();
const WINDOW_MS = 10 * 60 * 1000, MAX_HITS = 6;
function limited(ip) {
  const now = Date.now(); const list = (HITS.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now); HITS.set(ip, list);
  if (HITS.size > 500) for (const [k, v] of HITS) if (!v.some((t) => now - t < WINDOW_MS)) HITS.delete(k);
  return list.length > MAX_HITS;
}
function sameSite(req) {
  const o = req.headers.origin || req.headers.referer || '';
  if (!o) return false;
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false, error: 'method' }); }
  if (!sameSite(req)) return res.status(403).json({ ok: false, error: 'origin' });
  if (!String(req.headers['content-type'] || '').toLowerCase().includes('application/json')) return res.status(415).json({ ok: false, error: 'type' });
  if (Number(req.headers['content-length'] || 0) > 2048) return res.status(413).json({ ok: false, error: 'size' });
  const ip = String(req.headers['x-forwarded-for'] || req.socket && req.socket.remoteAddress || 'x').split(',')[0].trim();
  if (limited(ip)) { res.setHeader('Retry-After', '600'); return res.status(429).json({ ok: false, error: 'rate' }); }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  if (body.website) return res.status(200).json({ ok: true });             // honeypot: bots fill this in
  const email = String(body.email || '').trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return res.status(400).json({ ok: false, error: 'email' });
  if (body.consent !== true) return res.status(400).json({ ok: false, error: 'consent' });

  const key = process.env.BUTTONDOWN_API_KEY;
  if (!key) return res.status(503).json({ ok: false, error: 'not-configured' });
  try {
    const r = await fetch('https://api.buttondown.email/v1/subscribers', {
      method: 'POST',
      headers: { 'Authorization': 'Token ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email_address: email, tags: ['web-app'], metadata: { source: String(body.source || 'app').replace(/[^a-z-]/gi, '').slice(0, 20) || 'app', consent: new Date().toISOString() } }),
    });
    if (r.status === 201 || r.status === 200) return res.status(200).json({ ok: true });
    if (r.status === 400 || r.status === 409) return res.status(200).json({ ok: true, existing: true });   // already on the list
    return res.status(502).json({ ok: false, error: 'provider' });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'provider' });
  }
};
