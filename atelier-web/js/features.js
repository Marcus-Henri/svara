// Feature flags for the freemium edition.
//
// Free is the taste, Pro (a one-time $49 license, sold through Polar) is everything.
// A buyer pastes the license key Polar emails them; the app checks it once with Polar and
// remembers it on that device (see js/license.js), so Pro keeps working offline.
//
// To look at either edition without changing anything, open the app with ?plan=free (anyone)
// or ?plan=pro (only on localhost or with ?debug=1, so the address cannot be used to unlock Pro).

import { hasLicense } from './license.js';

// The old free Vercel address no longer sells or serves Svara: anyone who still reaches it (an installed copy, an old link)
// is sent to the main address, keeping their link and scene.
try { if (location.hostname === 'svara-sound.vercel.app') location.replace('https://svara.svarasoundapp.workers.dev' + location.pathname + location.search + location.hash); } catch (e) { /* ignore */ }

export const PREVIEW_ALL = false;

const host = (() => { try { return location.hostname; } catch (e) { return ''; } })();
const dbg = (() => { try { return new URLSearchParams(location.search).get('debug') === '1' || host === 'localhost' || host === '127.0.0.1'; } catch (e) { return false; } })();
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

// What the edition is right now: 'free' or 'pro'.
export function planName() {
  if (OVERRIDE) return OVERRIDE;
  return PREVIEW_ALL || hasLicense() ? 'pro' : 'free';
}

export function can(feature) {
  if (!OVERRIDE && PREVIEW_ALL) return true;
  const tier = FEATURES[feature] || 'pro';
  return tier === 'free' || planName() === 'pro';
}
