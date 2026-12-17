// Svara Pro license.
//
// A buyer pays once on Polar (the seller of record) and Polar emails them a license key.
// They paste it into "Unlock Pro". The app asks Polar once whether the key is real, then keeps
// it on this device so Pro works offline. About every three days, when online, it asks again, so a
// refunded key stops working. No account, no server of ours, no personal data sent: only the key.
//
// Both values below are public by design (the checkout link is what customers click and the
// organization id only stops a key from another shop unlocking Svara). There is no secret in this file.

const ORG = '73ffb228-7336-49fa-b82b-cfff763a34fa';
const API = 'https://api.polar.sh/v1/customer-portal/license-keys';
export const CHECKOUT = 'https://buy.polar.sh/polar_cl_IF9BSkNsiH7V4dbH3oXYyJgQP5yaHjn98aevV0ZWhix';
export const PORTAL = 'https://polar.sh/svara/portal';

const KEY = 'svara.license';
const REF = 'svara.ref';
const RECHECK_MS = 3 * 24 * 3600 * 1000;

function read() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    return o && typeof o.key === 'string' && o.key.length > 8 ? o : null;
  } catch (e) { return null; }
}
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private mode: Pro lasts until the tab closes */ } }

export function hasLicense() { return !!read(); }
export function licenseHint() { const o = read(); return o ? o.key.slice(0, 6) + '…' + o.key.slice(-4) : ''; }
export function removeLicense() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
// The button "Remove the key from this device": free the activation at Polar first, so it does not stay
// counted among the buyer's five. false = Polar could not be reached and the key is still here.
export async function releaseLicense() {
  const o = read();
  if (o && o.activation) {
    const v = await call('/deactivate', { key: o.key, activation_id: o.activation });
    if (v.status === 0 || v.status >= 500 || v.status === 429) return false;
  }
  removeLicense();
  return true;
}

/* ---- where the visitor came from, so a sale can be traced to a post or a video ---- */
const TAG = /^[A-Za-z0-9._~\-]{1,40}$/;
export function rememberCampaign() {
  try {
    const p = new URLSearchParams(location.search), keep = {};
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'code']) { const v = p.get(k); if (v && TAG.test(v)) keep[k] = v; }
    if (Object.keys(keep).length) localStorage.setItem(REF, JSON.stringify(keep));
  } catch (e) { /* ignore */ }
}
export function campaignCode() { try { const r = JSON.parse(localStorage.getItem(REF) || '{}'); return typeof r.code === 'string' && TAG.test(r.code) ? r.code : ''; } catch (e) { return ''; } }
/* The launch offer. While it lasts the early code is added at checkout for everyone and the dialog shows $39.
   When the first hundred are sold, set on: false and the price goes back to $49 everywhere. */
export const LAUNCH = { on: true, code: 'EARLY39', price: '$39', list: '$49', seats: 100 };
export function buyUrl(placement) {
  let r = {}; try { r = JSON.parse(localStorage.getItem(REF) || '{}') || {}; } catch (e) { r = {}; }
  const ok = (v) => (typeof v === 'string' && TAG.test(v) ? v : '');
  const u = new URL(CHECKOUT);
  u.searchParams.set('utm_source', ok(r.utm_source) || 'svara-app');
  u.searchParams.set('utm_medium', ok(r.utm_medium) || 'app');
  u.searchParams.set('utm_campaign', ok(r.utm_campaign) || placement || 'pro-dialog');
  if (ok(r.utm_content)) u.searchParams.set('utm_content', ok(r.utm_content));
  const code = ok(r.code) || (LAUNCH.on ? LAUNCH.code : '');
  if (code) u.searchParams.set('discount_code', code);
  return u.toString();
}

/* ---- talking to Polar ---- */
async function call(path, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, organization_id: ORG }), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    let j = null; try { j = await r.json(); } catch (e) { /* no body */ }
    return { status: r.status, body: j };
  } catch (e) { return { status: 0, body: null }; }
  finally { clearTimeout(t); }
}
const detail = (r) => { const d = r && r.body && r.body.detail; return typeof d === 'string' ? d : ''; };
const dead = (v) => !v || (v.status && v.status !== 'granted') || (v.expires_at && Date.parse(v.expires_at) < Date.now());

function deviceLabel() {
  const ua = (navigator.userAgent || '');
  const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return ('Svara web · ' + br + ' on ' + os).slice(0, 60);
}

// result: { ok: true } or { ok: false, why: 'empty' | 'invalid' | 'revoked' | 'limit' | 'offline' }
export async function unlock(raw) {
  const key = String(raw || '').replace(/[\s​-‍﻿"'`]/g, '');
  if (key.length < 12 || key.length > 200) return { ok: false, why: key ? 'invalid' : 'empty' };
  const v = await call('/validate', { key });
  if (v.status === 0 || v.status >= 500 || v.status === 429) return { ok: false, why: 'offline' };
  if (v.status !== 200) return { ok: false, why: 'invalid' };
  if (dead(v.body)) return { ok: false, why: 'revoked' };
  let activation = '';
  if (v.body && v.body.limit_activations) {
    const a = await call('/activate', { key, label: deviceLabel() });
    if (a.status === 0 || a.status >= 500 || a.status === 429) return { ok: false, why: 'offline' };
    if (a.status === 200 && a.body && a.body.id) activation = a.body.id;
    else if (a.status === 403 || /limit/i.test(detail(a))) return { ok: false, why: 'limit' };
    else return { ok: false, why: 'invalid' };
  }
  write({ key, activation, since: Date.now(), checked: Date.now() });
  return { ok: true };
}

// Quietly confirm the stored key now and then. Returns 'ok' | 'revoked' | 'later' | 'offline' | 'none'.
export async function recheck(force) {
  const o = read(); if (!o) return 'none';
  if (!force && Date.now() - (o.checked || 0) < RECHECK_MS) return 'later';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'offline';
  const v = await call('/validate', o.activation ? { key: o.key, activation_id: o.activation } : { key: o.key });
  if (v.status === 200) {
    if (dead(v.body)) { removeLicense(); return 'revoked'; }
    write({ ...o, checked: Date.now() }); return 'ok';
  }
  if (v.status === 404 || v.status === 400 || v.status === 403 || v.status === 422) { removeLicense(); return 'revoked'; }
  return 'offline';           // network trouble or Polar is down: keep Pro, ask again next time
}
