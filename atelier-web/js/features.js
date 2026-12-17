// Feature flags for the freemium edition.
//
// Free is the taste, Pro (a one-time $49 license, sold through Polar) is everything.
// A buyer pastes the license key Polar emails them; the app checks it once with Polar and
// remembers it on that device (see js/license.js), so Pro keeps working offline.
//
// To look at either edition without changing anything, open the app with ?plan=free (anyone)
// or ?plan=pro (only when the app runs on this computer, so no web address can unlock Pro).

import { hasLicense } from './license.js';

// The old free Vercel address no longer sells or serves Svara: anyone who still reaches it (an installed copy, an old link)
// is sent to the main address, keeping their link and scene.
try { if (location.hostname === 'svara-sound.vercel.app') location.replace('https://svara.svarasoundapp.workers.dev' + location.pathname + location.search + location.hash); } catch (e) { /* ignore */ }

export const PREVIEW_ALL = false;

const host = (() => { try { return location.hostname; } catch (e) { return ''; } })();
const dbg = (() => { try { return host === 'localhost' || host === '127.0.0.1'; } catch (e) { return false; } })();
const q = (() => { try { return new URLSearchParams(location.search).get('plan'); } catch (e) { return null; } })();
export const OVERRIDE = q === 'free' || (q === 'pro' && dbg) ? q : null;

// 'free' features are always available; 'pro' features need the full plan.
export const FEATURES = {
  tones: 'free',            // chakra tones and free sweep
  sand: 'free',             // the sand plate, square or round, and the brush
  lore: 'free',             // the reading room
  breath: 'free',           // breath guide
  stillness5: 'free',       // stillness timer up to 10 minutes
  stillnessLong: 'pro',     // 15 to 60 minute sessions
  musicBasic: 'free',       // Arpeggio Garden with the crystal bowl
  music: 'pro',             // every composer style and instrument
  asmr: 'pro',              // rain, wind, sand beds, drops and scenes
  pour: 'pro',              // pour all the sand
  circle: 'free',           // round mandala plate (the default plate since v3.2)
  journey: 'pro',           // guided chakra journey
  sessions: 'pro',          // guided sessions beyond the free Grounding session
  hypnoticBackdrop: 'free', // reactive backdrop is part of the brand
  export: 'pro',            // high-resolution PNG and audio recording
  presets: 'pro',           // saving scenes
  shareLink: 'free',        // share links and share cards (the growth loop; free cards carry a small mark)
  shareCardClean: 'pro',    // share cards without the mark, at 4K
  wander: 'pro',            // music that wanders through styles and chakra keys
  drift: 'pro',             // ASMR textures that drift in and out
  soundscapesBasic: 'free', // rain and thunderstorm, soft rain, and rainstick
  soundscapesAll: 'pro',    // ocean waves, quiet forest, gentle stream, deep night hum, brown noise
  sleep: 'pro',             // sleep mode: a 20 or 30 minute taste is free, longer nights are Pro
  daily: 'free',            // chakra of the day and the streak
  packs: 'pro',             // Night and Nature scene pack
  loops: 'pro',             // layered loops: one layer is free, four are Pro
  voice: 'free',            // sing to the sand (the share-worthy hook, so it stays free)
  chakraSessions: 'pro',    // the seven guided chakra sessions
  focus: 'pro',              // every Focus goal and 50/90-minute sessions (Calm Mind and Earth Resonance, 25 min, are free)
  figures: 'pro',           // Metatron's Cube, Infinity, Golden tunnel, Gold filigree (the Flower of Life is free)
};

// The welcome week: the first seven days from a visitor's first visit, everything is open except 4K stills and recording.
// It lives only on this device (one date in local storage). A bought license ends the story: Pro is simply Pro.
const TRIAL_KEY = 'svara.trial', TRIAL_DAYS = 7, DAY_MS = 86400000;
const TRIAL_OFF = ['export', 'shareCardClean'];
const trialStart = (() => {
  if (OVERRIDE) return 0;
  try { let t = +localStorage.getItem(TRIAL_KEY); if (!t) { t = Date.now(); localStorage.setItem(TRIAL_KEY, String(t)); } return t; } catch (e) { return 0; }
})();
let _tri = null, _triAt = 0;
export function trialInfo() {
  const now = Date.now();
  if (_tri && now - _triAt < 20000) return _tri;
  let r = { state: 'none', left: 0 };
  if (trialStart && !hasLicense()) {
    const ms = TRIAL_DAYS * DAY_MS - (now - trialStart);
    r = ms > 0 ? { state: 'on', left: Math.ceil(ms / DAY_MS) } : { state: 'ended', left: 0 };
  }
  _tri = r; _triAt = now; return r;
}

// What the edition is right now: 'free' or 'pro'.
export function planName() {
  if (OVERRIDE) return OVERRIDE;
  return PREVIEW_ALL || hasLicense() ? 'pro' : 'free';
}

export function can(feature) {
  if (!OVERRIDE && PREVIEW_ALL) return true;
  const tier = FEATURES[feature] || 'pro';
  if (tier === 'free' || planName() === 'pro') return true;
  return trialInfo().state === 'on' && !TRIAL_OFF.includes(feature);
}
