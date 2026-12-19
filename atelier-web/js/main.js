import { SandPlate, FallbackPlate, modeForHz, computeAstroInfo } from './sand.js';
import { AudioEngine, SCALES, KEYS, STYLES, INSTRUMENTS, TIMBRES, INTONATIONS } from './audio.js';
import { can, planName, OVERRIDE, trialInfo } from './features.js';
import { hasLicense, licenseHint, removeLicense, releaseLicense, unlock, recheck, buyUrl, campaignCode, rememberCampaign, PORTAL, LAUNCH } from './license.js';
import { chakraSVG, brandLotusSVG, ORB_FACTS } from './symbols.js';
import { detectPitch, noteName } from './voice.js';
import { countEvent } from './insights.js';
import { ICONS } from './icons.js';
import { Kaleido, KALEIDOS, RAINS, PHOTO_WINDOW, JOURNEY, CHAPTER_SECONDS, ASCENT_SECONDS, todayMandala, horizonOf } from './kaleido.js';
import { PAINTINGS } from './paintings-data.js';
import { AGES, ERAS } from './ages-data.js';
import { SKY } from './sky-data.js';
import { quoteFor } from './art-quotes.js';
import { noteFor } from './art-notes.js';
import { KalWords } from './words.js';
import { STYLE_INFO, STYLE_GROUPS, SCENE_INFO, SCENE_GROUPS } from './sound-info.js';

/* ================================================================== data */
const PETALS = [4, 6, 10, 12, 16, 2, 24];
const SCAPES = ['Off', 'Rain and thunderstorm', 'Ocean waves', 'Quiet forest', 'Summer night crickets', 'Warm fireplace', 'Gentle stream', 'Deep night hum',
  'Rainstick, slowly turning', 'Soft rain', 'Brown noise', 'Lake at dusk', 'Garden wind chimes', 'Crystal cave drips'];
// Retired sounds: they keep their numbers so old share links and saved scenes still read, but they are never offered or played.
// The fireplace and the crickets crackled; the Tanpura Drone and Winter Hearth styles and the tanpura voice were not loved;
// Solace (41) did not fit the calm of the rest.
const PASSABLE = ['style', 'inst', 'scape', 'fig'];     // a shared link may show a friend these, for this visit only
const GONE = { style: [8, 19, 41], inst: [9, 11, 12, 13, 14, 15, 16], scape: [4, 5] };
const SWAP = { style: { 8: 15, 19: 15, 41: 15 }, inst: { 9: 0 }, scape: { 4: 7, 5: 9 } };     // what a retired value becomes when an old link asks for it
const shown = (kind, list) => list.map((name, i) => (GONE[kind].includes(i) ? null : name));
const CHAKRA_CSS = ['#d64545', '#e8893a', '#e6c84a', '#4caf78', '#3f88dd', '#6a58c9', '#a97ee0'];
const CHAKRA_TEXT = ['#e36464', '#f09b52', '#ebd059', '#5cc48a', '#5da0ed', '#9a8af5', '#bc96f0'];
const CHAKRA_HUE = [0.0, 0.072, 0.15, 0.36, 0.585, 0.69, 0.775];
const SEMI_AT = [0, 2, 4, 5, 7, 9, 11, 12];
const TUNINGS = {
  'Solfeggio': { hz: [396, 417, 528, 639, 741, 852, 963], themes: ['Grounding tone', 'Change tone', 'Clarity tone', 'Connection tone', 'Expression tone', 'Stillness tone', 'Open-sky tone'] },
  'Scientific pitch (C = 256 Hz)': { hz: [256, 288, 320, 341.3, 384, 426.7, 480], themes: ['The tonic: 1 to 1', 'The major second: 9 to 8', 'The major third: 5 to 4', 'The perfect fourth: 4 to 3', 'The perfect fifth: 3 to 2', 'The major sixth: 5 to 3', 'The major seventh: 15 to 8'] },
  'Concert pitch (A = 440 Hz)': { hz: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88], themes: ['C: the home note', 'D', 'E', 'F', 'G', 'A: the orchestra tunes here', 'B'] },
};
const TUNING_NAMES = Object.keys(TUNINGS);
const BREATHS = [
  { label: 'Breath guide: off', ph: null },
  { label: 'Box 4-4-4-4', ph: [['Inhale', 4, 1], ['Hold', 4, 1], ['Exhale', 4, 0], ['Hold', 4, 0]] },
  { label: 'Calm 4-7-8', ph: [['Inhale', 4, 1], ['Hold', 7, 1], ['Exhale', 8, 0]] },
  { label: 'Coherent 5.5-5.5', ph: [['Inhale', 5.5, 1], ['Exhale', 5.5, 0]] },
];
const SCENES = [
  { name: 'Sand & Rain', style: 2, inst: 2, scale: 0, key: 0, bpm: 48, den: 0.35, rain: 0.5, wind: 0, sand: 0.1, drops: 0, hush: true },
  { name: 'Midnight Chimes', style: 2, inst: 3, scale: 2, key: 2, bpm: 44, den: 0.3, rain: 0, wind: 0.4, sand: 0, drops: 0, hush: true },
  { name: 'Crystal Lull', style: 3, inst: 4, scale: 4, key: 0, bpm: 42, den: 0.4, rain: 0, wind: 0.2, sand: 0, drops: 0, hush: true },
  { name: 'Water Garden', style: 1, inst: 1, scale: 0, key: 7, bpm: 56, den: 0.5, rain: 0.3, wind: 0, sand: 0, drops: 0.6, hush: false },
  { name: 'Temple Dawn', style: 4, inst: 0, scale: 3, key: 9, bpm: 46, den: 0.4, rain: 0, wind: 0.35, sand: 0, drops: 0, hush: false },
  { name: 'Handpan Fireside', off: true, style: 5, inst: 1, scale: 1, key: 9, bpm: 62, den: 0.5, rain: 0, wind: 0, sand: 0.1, drops: 0, hush: false },
  // the Night & Nature pack: each pairs a composed mood with one of the soundscapes
  { name: 'Moonlit Garden', off: true, pack: true, style: 2, inst: 4, scale: 2, key: 2, bpm: 40, den: 0.25, rain: 0, wind: 0.15, sand: 0, drops: 0.2, hush: true, scape: 8, scapevol: 0.5 },
  { name: 'Rain on Glass', pack: true, style: 3, inst: 4, scale: 0, key: 9, bpm: 40, den: 0.25, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 1, scapevol: 0.55 },
  { name: 'Ocean Lullaby', pack: true, style: 3, inst: 0, scale: 4, key: 0, bpm: 38, den: 0.25, rain: 0, wind: 0.2, sand: 0, drops: 0, hush: true, scape: 2, scapevol: 0.65 },
  { name: 'Forest Morning', pack: true, style: 4, inst: 2, scale: 3, key: 7, bpm: 50, den: 0.35, rain: 0, wind: 0.2, sand: 0, drops: 0, hush: false, scape: 3, scapevol: 0.6 },
  { name: 'Winter Hearth', off: true, pack: true, style: 5, inst: 1, scale: 1, key: 9, bpm: 54, den: 0.4, rain: 0, wind: 0, sand: 0, drops: 0, hush: false, scape: 5, scapevol: 0.55 },
  { name: 'Thunder Lullaby', pack: true, style: 3, inst: 4, scale: 2, key: 2, bpm: 38, den: 0.2, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 1, scapevol: 0.8 },
  // v3.7: six more soundscapes, all slow and soft, each a composed mood over one ambience
  { name: 'Mountain Stream', style: 4, inst: 6, scale: 0, key: 7, bpm: 46, den: 0.3, rain: 0, wind: 0.1, sand: 0, drops: 0, hush: false, scape: 6, scapevol: 0.6 },
  { name: 'Rainy Night Piano', style: 15, inst: 7, scale: 4, key: 5, bpm: 40, den: 0.25, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.55 },
  { name: 'Starlit Bowls', style: 7, inst: 0, scale: 7, key: 0, bpm: 36, den: 0.2, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.45 },
  { name: 'Desert Dusk', style: 13, inst: 6, scale: 2, key: 2, bpm: 44, den: 0.3, rain: 0, wind: 0.15, sand: 0.1, drops: 0, hush: true, scape: 8, scapevol: 0.45 },
  { name: 'Quiet Cloister', style: 11, inst: 8, scale: 5, key: 2, bpm: 40, den: 0.3, rain: 0, wind: 0.1, sand: 0, drops: 0, hush: true, scape: 10, scapevol: 0.3 },
  { name: 'Morning Tide', style: 12, inst: 4, scale: 0, key: 0, bpm: 44, den: 0.3, rain: 0, wind: 0.1, sand: 0, drops: 0, hush: false, scape: 2, scapevol: 0.55 },
  { name: 'Airports Lounge', style: 16, inst: 7, scale: 4, key: 5, bpm: 56, den: 0.3, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.28 },
  { name: 'Midnight Harbour', style: 17, inst: 7, scale: 4, key: 2, bpm: 46, den: 0.32, rain: 0, wind: 0.08, sand: 0, drops: 0, hush: true, scape: 2, scapevol: 0.32 },
  { name: 'Tears in Rain', style: 18, inst: 4, scale: 5, key: 0, bpm: 40, den: 0.28, rain: 0.22, wind: 0.10, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.52 },
  { name: 'Midnight Lighthouse', style: 7, inst: 0, scale: 4, key: 7, bpm: 38, den: 0.24, rain: 0, wind: 0.14, sand: 0, drops: 0, hush: true, scape: 2, scapevol: 0.58 },
  { name: 'Alpine Cabin', style: 15, inst: 7, scale: 0, key: 2, bpm: 44, den: 0.30, rain: 0, wind: 0.12, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.22 },
  { name: 'Penthouse Rain', style: 16, inst: 7, scale: 4, key: 5, bpm: 50, den: 0.28, rain: 0.16, wind: 0.04, sand: 0, drops: 0.18, hush: true, scape: 9, scapevol: 0.62 },
  { name: 'Night Train', style: 20, inst: 1, scale: 5, key: 9, bpm: 54, den: 0.36, rain: 0, wind: 0.08, sand: 0, drops: 0, hush: true, scape: 10, scapevol: 0.26 },
  { name: 'Cloud Sea 35,000 ft', style: 16, inst: 4, scale: 4, key: 0, bpm: 46, den: 0.26, rain: 0, wind: 0.05, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.38 },
  { name: 'Kyoto Rain', style: 21, inst: 7, scale: 2, key: 2, bpm: 42, den: 0.28, rain: 0.14, wind: 0.05, sand: 0, drops: 0.24, hush: true, scape: 9, scapevol: 0.56 },
  { name: 'Orbital Cupola', style: 22, inst: 4, scale: 4, key: 0, bpm: 38, den: 0.24, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.44 },
  { name: 'Lucid Stillness', style: 25, inst: 4, scale: 5, key: 2, bpm: 36, den: 0.22, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.36 },
  { name: 'Chamber of Dusk', style: 26, inst: 4, scale: 4, key: 5, bpm: 36, den: 0.24, rain: 0.12, wind: 0, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.34 },
  { name: 'Nine Quiet Rooms', style: 27, inst: 2, scale: 0, key: 0, bpm: 44, den: 0.28, rain: 0.10, wind: 0, sand: 0, drops: 0.22, hush: true, scape: 9, scapevol: 0.40 },
  { name: 'Black Forest Mist', style: 28, inst: 4, scale: 1, key: 9, bpm: 58, den: 0.30, rain: 0, wind: 0.14, sand: 0, drops: 0, hush: true, scape: 3, scapevol: 0.52 },
  { name: 'Midnight Highway', style: 29, inst: 4, scale: 0, key: 7, bpm: 46, den: 0.28, rain: 0, wind: 0.16, sand: 0, drops: 0, hush: true, scape: 10, scapevol: 0.30 },
  { name: 'Danny Boy · Emerald Glen', style: 30, inst: 7, scale: 0, key: 5, bpm: 52, den: 0.30, rain: 0, wind: 0.10, sand: 0, drops: 0, hush: true, scape: 6, scapevol: 0.38 },
  { name: 'Winter Carillon · Silent Night', style: 31, inst: 5, scale: 0, key: 0, bpm: 42, den: 0.28, rain: 0, wind: 0.12, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.24 },
  { name: 'Gymnopédie · Soft Rain', style: 32, inst: 7, scale: 0, key: 2, bpm: 46, den: 0.28, rain: 0.18, wind: 0.04, sand: 0, drops: 0.12, hush: true, scape: 9, scapevol: 0.48 },
  { name: 'Raindrop Prelude · Rain', style: 40, inst: 7, scale: 0, key: 1, bpm: 52, den: 0.28, rain: 0.22, wind: 0.04, sand: 0, drops: 0.1, hush: true, scape: 9, scapevol: 0.5 },
  { name: 'Auld Lang Syne · Winter Night', style: 37, inst: 7, scale: 0, key: 0, bpm: 56, den: 0.28, rain: 0, wind: 0.18, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.22 },
  { name: 'Brahms Lullaby · Night', style: 36, inst: 5, scale: 0, key: 0, bpm: 54, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.3 },
  { name: 'Ave Maria · Cloister', style: 38, inst: 12, scale: 0, key: 10, bpm: 44, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0.08, hush: true, scape: 13, scapevol: 0.22 },
  { name: 'Träumerei · Evening Hush', style: 42, inst: 7, scale: 0, key: 5, bpm: 46, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.24 },
  { name: 'Moonlight Sonata · Quiet Night', style: 51, inst: 7, scale: 0, key: 1, bpm: 54, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.22 },
  { name: 'Pavane · Garden Chimes', style: 52, inst: 13, scale: 0, key: 6, bpm: 46, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 12, scapevol: 0.4 },
  { name: 'Morning Prayer · Quiet Forest', style: 56, inst: 12, scale: 0, key: 4, bpm: 54, den: 0.28, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 3, scapevol: 0.4 },
  { name: 'Brahms Waltz · Fireside', style: 55, inst: 7, scale: 0, key: 8, bpm: 62, den: 0.28, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 5, scapevol: 0.4 },
  { name: 'Gnossienne No. 3 · Night Hum', style: 54, inst: 7, scale: 0, key: 2, bpm: 44, den: 0.24, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 7, scapevol: 0.24 },
  { name: 'Dolly Berceuse · Soft Rain', style: 58, inst: 5, scale: 0, key: 4, bpm: 54, den: 0.26, rain: 0, wind: 0, sand: 0, drops: 0, hush: true, scape: 9, scapevol: 0.4 },
  { name: 'Prelude in C · Garden', style: 43, inst: 6, scale: 0, key: 0, bpm: 50, den: 0.28, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 3, scapevol: 0.4 },
  { name: 'Nocturne · Moonlit Sea', style: 46, inst: 7, scale: 0, key: 3, bpm: 56, den: 0.26, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 2, scapevol: 0.34 },
  { name: 'Après un rêve · Lake', style: 48, inst: 12, scale: 0, key: 0, bpm: 44, den: 0.26, rain: 0, wind: 0.04, sand: 0, drops: 0, hush: true, scape: 11, scapevol: 0.5 },
  { name: 'Canon in D · Morning Stream', style: 50, inst: 7, scale: 0, key: 2, bpm: 50, den: 0.28, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 6, scapevol: 0.36 },
  { name: 'Clair de Lune · Moonlight', style: 33, inst: 6, scale: 0, key: 1, bpm: 44, den: 0.26, rain: 0, wind: 0.08, sand: 0, drops: 0, hush: true, scape: 2, scapevol: 0.36 },
  { name: 'Shenandoah · Open Sky', style: 34, inst: 17, scale: 0, key: 7, bpm: 48, den: 0.28, rain: 0, wind: 0.14, sand: 0, drops: 0, hush: true, scape: 6, scapevol: 0.34 },
  { name: 'Sakura · Kyoto Courtyard', style: 35, inst: 6, scale: 2, key: 4, bpm: 46, den: 0.26, rain: 0.10, wind: 0.04, sand: 0, drops: 0.16, hush: true, scape: 9, scapevol: 0.36 },
  { name: 'Lake at Dusk', style: 7, inst: 0, scale: 0, key: 2, bpm: 36, den: 0.18, rain: 0, wind: 0.06, sand: 0, drops: 0, hush: true, scape: 11, scapevol: 0.6 },
];
const TINTS = { Gold: [0.95, 0.74, 0.30], Silver: [0.86, 0.88, 0.92], Quartz: [0.97, 0.9, 0.88], Lapis: [0.36, 0.52, 0.98], Ember: [0.98, 0.45, 0.25],
  Jade: [0.50, 0.86, 0.66], Amethyst: [0.72, 0.58, 0.96], 'Rose Quartz': [1.0, 0.70, 0.76], Moonstone: [0.80, 0.88, 1.0] };

/* ================================================================== day, night & Living Sky auto-arc */
const THEME_KEY = 'svara.theme';          // 'auto' (Living Sky continuous real clock), 'night', or 'day'
let themePref = 'night'; try { themePref = localStorage.getItem(THEME_KEY) || 'night'; } catch (e) { /* private mode */ }
function isDay() {
  if (themePref === 'day') return true;
  if (themePref === 'auto') return computeAstroInfo().livingDay > 0.55;
  return false;
}
function applyTheme() {
  const ai = computeAstroInfo();
  const dayVal = themePref === 'day' ? 1 : themePref === 'auto' ? ai.livingDay : 0;
  const d = dayVal > 0.55;
  document.body.classList.toggle('day', d);
  document.body.classList.toggle('theme-auto', themePref === 'auto');
  if (plate) plate.day = dayVal;
  const b = document.querySelector('#themebtn');
  if (b) {
    const modeName = themePref === 'auto' ? 'Live Sky (follows your clock)' : d ? 'Daylight' : 'Night';
    const nextName = themePref === 'night' ? 'Daylight' : themePref === 'day' ? 'Live Sky (Auto)' : 'Night';
    b.setAttribute('aria-label', `${modeName} — switch to ${nextName}`);
    b.title = `${modeName} · click or press T for ${nextName}`;
    b.setAttribute('aria-pressed', d || themePref === 'auto' ? 'true' : 'false');
  }
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', d ? '#f1e9d6' : '#07080b');
}
function setTheme(p) { themePref = p; try { localStorage.setItem(THEME_KEY, p); } catch (e) { /* ignore */ } if (ctl.themeauto) ctl.themeauto.set(p === 'auto', true); applyTheme(); }
setInterval(() => { if (themePref === 'auto') applyTheme(); }, 15000);

/* ================================================================== plans: what is free, what is pro */
const FREE_STYLES = [0, 1, 3, 6, 10, 12, 15, 16, 33];       // off, Arpeggio Garden, Chord Pads, Wind Chimes, Gamelan Dream, Raga Dawn, Piano Nocturne, Airports Drift, Clair de Lune
const FREE_WORLDS = [25, 27, 28, 30, 32, 33];               // Night Runway, 2049 Rain, Midnight Lighthouse, Rain on Glass, Cloud Sea, Kyoto Courtyard
const SHARE_PASS = {};          // what a friend's shared link lets them see on this one visit (nothing is saved)
const GATES = {                 // control id -> the feature it needs, and which values stay free
  style: { f: 'music', ok: (v) => FREE_STYLES.includes(v) },
  inst: { f: 'music', ok: (v) => v === 0 },
  scape: { f: 'soundscapesAll', ok: (v) => v === 0 || v === 1 || v === 2 || v === 3 || v === 8 || v === 9 },     // rain, soft rain and rainstick, plus the ocean and the forest
  fig: { f: 'figures', ok: (v) => v <= 1 || v === 7 || v === 11 || v === 13 || v === 15 || v === 19 || v === 21 || FREE_WORLDS.includes(v) },     // Lotus, Flower of Life, a taste of each wave (Seed of Life, Triple Moon, Cross, Dove) and six living worlds
  sand: { f: 'asmr', ok: (v) => v === 0 }, rain: { f: 'asmr', ok: (v) => v === 0 },
  wind: { f: 'asmr', ok: (v) => v === 0 }, drops: { f: 'asmr', ok: (v) => v === 0 },
  wander: { f: 'wander', ok: (v) => !v }, scenedrift: { f: 'asmr', ok: (v) => !v }, asmrauto: { f: 'drift', ok: (v) => !v },
  sitdur: { f: 'stillnessLong', ok: (v) => v <= 1 },
  sleepdur: { f: 'sleep', ok: (v) => v <= 1 },                  // a 20 or 30 minute sleep is free, longer nights are Pro
};
for (const [id, g] of Object.entries(GATES)) { const base = g.ok; g.ok = (v) => base(v) || SHARE_PASS[id] === v; }
const PRO_LIST = {
  free: ['Today\u2019s painting and 31 gallery works, among them fishes, birds and William Morris', 'Through the Ages: one work from each of its eight eras', 'Three Deep Space photographs', 'Words from artists, poets and astronomers beside the pictures', 'Eight music styles, including Piano Nocturne, Airports Drift and Clair de Lune', 'Six living worlds, including Rain on Glass and Kyoto Courtyard', 'Rain, thunderstorm, ocean and forest sounds', 'A 30 minute sleep session and 25 minute focus', 'Chakra tones, the sand plate, the breath guide and the lore', 'Share cards and links, with a small Svara mark'],
  pro: ['More than 4,700 paintings, prints and designs, from the Renaissance to the early moderns, as made or gently alive', `All of Through the Ages: ${AGES.length} works, from hand prints on rock to the Renaissance`, 'All 52 Deep Space photographs, from Hubble, Webb and other great telescopes', 'Gallery slideshow and your favourites', 'Rainy windows, one with your own photo, kaleidoscopes and Fractal Journey', 'Every music style, instrument and ambience', 'All 19 living worlds and every sacred symbol', 'Sleep for the whole night, up to 8 hours, and 50 or 90 minute focus', 'Wander and Drift: music and pictures change on their own', 'Guided journeys and sessions', '4K stills, audio and video capture, loops and saved settings'],
};
const FEATURE_NAME = { focus: 'Every Focus goal and longer sessions', music: 'Every music style and instrument', soundscapesAll: 'More ambience', asmr: 'Texture beds and soundscapes', wander: 'Wander', drift: 'Drift', circle: 'The mandala plate', stillnessLong: 'Longer stillness sessions', sleep: 'Sleep mode', packs: 'The Night and Nature soundscapes', pour: 'Pour all the sand', journey: 'The guided journey', sessions: 'Guided sessions', chakraSessions: 'The seven chakra sessions', export: '4K stills and recording', presets: 'Saved settings', loops: 'Layered loops', figures: 'Every sacred figure and living world', paint: 'The whole painting gallery', kalei: 'Every kaleidoscope, rainy window and journey' };
function gate(feature) {
  if (can(feature)) return true;
  openPro(feature); return false;
}

/* ================================================================== the footer of every drawer: Free versus Pro, and the TV */
const footHidden = new Set();
function footTxt(kind) {
  const styles = STYLES.map((_, i) => i).filter((i) => i > 0 && !GONE.style.includes(i)).length;
  switch (kind) {
    case 'music': return `Free: ${FREE_STYLES.length - 1} music styles. Pro: all ${styles}, every instrument, and Drift.`;
    case 'worlds': return 'Free: the Lotus, the Flower of Life and six living worlds. Pro: every world and symbol.';
    case 'amb': case 'scape': case 'textures': return 'Free: rain, ocean and forest. Pro: every ambience and the texture beds.';
    case 'sleep': return 'Free: a 20 or 30 minute sleep. Pro: longer nights.';
    case 'focus': return 'Free: Calm Mind and Earth Resonance, 25 minutes. Pro: every goal, up to 90 minutes.';
    case 'sit': return 'Free: stillness up to 10 minutes. Pro: 15 to 60 minute sessions.';
    case 'paint': return `Free: ${PAINT_FREE.length} gallery works. Pro: more than 4,700 paintings, prints and designs, and your favourites as a slideshow.`;
    case 'space': return `Free: ${SKY.filter((r) => r[10]).length} photographs. Pro: all ${SKY.length}, from Hubble, Webb and other great telescopes.`;
    case 'ages': return `Free: one work from each era. Pro: all ${AGES.length}, from hand prints on rock to the Renaissance.`;
    case 'kalei': return 'Free: a taste of kaleidoscopes. Pro: every kaleidoscope, rainy windows, Fractal Journey, and your own photo.';
    case 'look': return `Free: ${PAINT_FREE.length} gallery works and six living worlds. Pro: more than 4,700 works, all of Through the Ages and Deep Space, every world and kaleidoscope.`;
    default: return `Free: ${PAINT_FREE.length} gallery works, ${FREE_STYLES.length - 1} music styles, six living worlds. Pro: everything, once, for good.`;
  }
}
function footSig(kind) { const t = trialInfo(); return [kind, planName(), hasLicense(), t.state, t.left, footHidden.has(kind), LAUNCH.on].join('|'); }
function makeFoot(kind) {
  const d = el('div', 'dfoot');
  if (planName() !== 'pro' && !footHidden.has(kind)) {
    const t = trialInfo();
    const row = el('div', 'dfoot-pro');
    const msg = t.state === 'on' ? `Welcome week: everything is open, ${t.left} ${t.left === 1 ? 'day' : 'days'} left.` : footTxt(kind);
    row.appendChild(el('span', 'dfoot-t', escHtml(msg)));
    const b = el('button', 'dfoot-btn pro', (t.state === 'on' ? 'Keep it' : 'See Pro') + ' \u00B7 ' + (LAUNCH.on ? LAUNCH.price : LAUNCH.list)); b.type = 'button';
    b.addEventListener('click', () => openPro());
    const x = el('button', 'dfoot-x', '\u00D7'); x.type = 'button'; x.setAttribute('aria-label', 'Hide this note');
    x.addEventListener('click', () => { footHidden.add(kind); refreshFoots(); npFoot(); });
    row.appendChild(b); row.appendChild(x); d.appendChild(row);
  }
  const tv = el('button', 'dfoot-btn tv', 'Show on your TV'); tv.type = 'button'; tv.title = 'Cast, AirPlay or mirror Svara to a television';
  tv.addEventListener('click', () => openCast());
  d.appendChild(tv);
  return d;
}
function attachFoot(root, kind) {
  if (!root) return;
  const sig = footSig(kind);
  if (root._footSig === sig && root._foot && root.lastElementChild === root._foot) return;
  if (root._foot && root._foot.parentNode === root) root._foot.remove();
  root._foot = makeFoot(kind); root._footSig = sig; root.appendChild(root._foot);
}
function refreshFoots() {
  try {
    attachFoot(gal, 'worlds'); attachFoot(mrailEl, 'music'); attachFoot(scenesEl, 'amb'); attachFoot(adjEl, adjKey || 'default');
    attachFoot(kalEl, 'kalei'); attachFoot(paintEl, 'paint'); attachFoot(spaceEl, 'space'); attachFoot(agesEl, 'ages');
  } catch (e) { /* not built yet */ }
}
function npFoot() {
  const h = $('#np-foot'); if (!h) return;
  const sig = footSig('np'); if (h.dataset.sig === sig && h.firstChild) return;
  h.dataset.sig = sig; h.replaceChildren(makeFoot('np'));
}
// the welcome week's two quiet moments: a line when it begins, and one honest page when it ends
function trialNotes() {
  const tr = trialInfo();
  try {
    if (tr.state === 'on' && !localStorage.getItem('svara.trial.logged')) {
      localStorage.setItem('svara.trial.logged', '1'); countEvent('trial-start');
      toast('Welcome week: everything in Svara is open for seven days.', 6000);
    } else if (tr.state === 'ended' && !localStorage.getItem('svara.trial.endseen')) {
      localStorage.setItem('svara.trial.endseen', '1'); countEvent('trial-end');
      const n = paintHearts.length;
      const kept = n ? `You kept ${n} ${n === 1 ? 'painting' : 'paintings'} this week. ` : '';
      openPro(null, { lead: `Your welcome week has ended. ${kept}Your hearts, recent pictures and settings are all still here. Pro keeps every style, world and painting open, once, for good${LAUNCH.on ? `: ${LAUNCH.price} for the first ${LAUNCH.seats} buyers` : ''}.` });
    }
  } catch (e) { /* never in the way */ }
}
// the Zen / Controls button is a round button like its neighbours: the word Zen, or a small set of sliders when the controls are hidden
const PT_SLIDERS = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/></svg>';
function ptSet(controls) {
  const b = document.getElementById('panel-toggle'); if (!b) return;
  b.innerHTML = controls ? PT_SLIDERS : '<span class="zen-t">Zen</span>';
  b.setAttribute('aria-label', controls ? 'Show the controls' : 'Clear the screen'); b.title = controls ? 'Show the controls' : 'Clear the screen';
}
function openPro(feature, opts) {
  countEvent('pro-dialog');
  const tr = trialInfo();
  const lead = opts && opts.lead ? opts.lead : tr.state === 'on' ? `Your welcome week is on: everything is open for ${tr.left} more ${tr.left === 1 ? 'day' : 'days'}. Pro keeps it open for good.` : feature && FEATURE_NAME[feature] ? `${FEATURE_NAME[feature]} is part of Svara Pro.` : 'Svara is free to play. Pro opens every picture, style, world and sleep night, once, for good.';
  $('#pro-lead').textContent = lead;
  $('#pro-free').innerHTML = PRO_LIST.free.map((x) => `<li>${x}</li>`).join('');
  $('#pro-pro').innerHTML = PRO_LIST.pro.map((x) => `<li>${x}</li>`).join('');
  const sw = $('#pro-switch'); sw.hidden = !OVERRIDE;
  if (OVERRIDE) sw.textContent = OVERRIDE === 'free' ? 'Preview the Pro edition' : 'Preview the Free edition';
  paintPro(opts);
  openModal($('#pro'), $('#pro-close'));
}
// the buy / unlock part of the Pro dialog: three states (not yet bought, just paid, already Pro)
function paintPro(opts) {
  const own = hasLicense(), code = campaignCode();
  $('#pro-buy-box').hidden = own;
  $('#pro-own').hidden = !own;
  $('#pro-own-key').textContent = own ? 'Key ' + licenseHint() : '';
  const buy = $('#pro-buy'); buy.href = buyUrl('pro-dialog');
  $('#pro-code').textContent = code ? 'Your code ' + code + ' is added for you at checkout.' : LAUNCH.on ? 'The launch price is added for you at checkout.' : '';
  $('#pro-amt').textContent = LAUNCH.on ? LAUNCH.price : LAUNCH.list; $('#pro-was').hidden = !LAUNCH.on;
  $('#pro-once').textContent = LAUNCH.on ? `launch price for the first ${LAUNCH.seats} \u00B7 one payment, yours for good` : 'one payment \u00B7 yours for good';
  $('#pro-keybox').hidden = !(opts && opts.paid) && !S.proKeyOpen;
  $('#pro-join').hidden = own;
  const lead = $('#pro-lead');
  if (own) lead.textContent = 'Svara Pro is on this device. Thank you for supporting it.';
  else if (opts && opts.paid) lead.textContent = 'Thank you! Polar has emailed you a license key. Paste it below to open everything.';
  const st = $('#pro-keystat'); st.textContent = ''; st.className = 'small';
}
async function tryUnlock() {
  const inp = $('#pro-key'), btn = $('#pro-unlock'), st = $('#pro-keystat');
  if (!inp.value.trim()) { st.textContent = 'Paste the license key from your Polar email.'; return; }
  btn.disabled = true; st.className = 'small'; st.textContent = 'Checking your key\u2026';
  const r = await unlock(inp.value);
  btn.disabled = false;
  if (r.ok) {
    countEvent('pro-unlocked'); st.className = 'small ok'; st.textContent = 'Unlocked. Welcome to Svara Pro.';
    inp.value = ''; setTimeout(() => { const u = new URL(location.href); u.searchParams.delete('unlocked'); u.searchParams.delete('checkout_id'); u.searchParams.delete('customer_session_token'); location.href = u.toString(); }, 1100);
    return;
  }
  st.className = 'small bad';
  st.textContent = r.why === 'offline' ? 'Could not reach the license service. Check your connection and try again.'
    : r.why === 'limit' ? 'This key is already on its five devices. Free one at ' + PORTAL.replace('https://', '') + ' and try again.'
    : r.why === 'revoked' ? 'This key is no longer active (it may have been refunded). Write to svarasupport@gmail.com if that is a surprise.'
    : r.why === 'empty' ? 'Paste the license key from your Polar email.'
    : 'That key was not recognised. Copy it again from the email, without extra spaces. Still stuck? Write to svarasupport@gmail.com.';
}
function markLocks() {
  // PRO marks beside anything the current plan does not include
  const lock = (node) => node && node.classList.add('lockwrap');
  for (const [id, g] of Object.entries(GATES)) {
    if (can(g.f) || !ctl[id]) continue;
    const c = ctl[id];
    if (c.el && c.el.tagName === 'SELECT') {
      [...c.el.options].forEach((o) => { if (!g.ok(+o.value)) o.textContent += '  \u00B7  PRO'; });
    } else if (c.segEls) {
      c.segEls.forEach((b, i) => { if (!g.ok(i)) b.textContent += '  \u00B7  PRO'; });
    } else if (c.wrap) lock(c.wrap);
    else if (c.el) lock(c.el.closest('.field'));
  }
  if (!can('music')) atmoBtns.forEach((b, i) => { if (!atmoFree(ATMOSPHERES[i])) b.classList.add('lockwrap'); });
  document.querySelectorAll('#pages button[data-lock]').forEach((b) => { if (!can(b.dataset.lock)) b.classList.add('lockwrap'); });
  if (!can('asmr') && ctl.scene) [...ctl.scene.el.options].forEach((o) => { o.textContent += '  \u00B7  PRO'; });
  if (!can('wander')) { S.wander = false; ctl.wander.set(false, true); }
  if (!can('drift')) { S.asmrAuto = false; ctl.asmrauto.set(false, true); }
  if (ctl.fig && !can('figures') && !GATES.fig.ok(ctl.fig.get())) ctl.fig.set(1, false);     // free plan: Drift is Pro, so begin with the Flower of Life
  const chip = $('#planchip');
  if (OVERRIDE) { chip.hidden = false; chip.textContent = OVERRIDE === 'free' ? 'Free \u00B7 upgrade' : 'Pro'; chip.className = 'ver planchip ' + OVERRIDE; }
  else if (trialInfo().state === 'on') { const tl = trialInfo().left; if (tl <= 4) { chip.hidden = false; chip.textContent = 'Welcome week \u00B7 ' + tl + (tl === 1 ? ' day' : ' days') + ' left'; chip.className = 'ver planchip free'; } else chip.hidden = true; }
  else if (!can('music')) { chip.hidden = false; chip.textContent = 'Get Pro'; chip.className = 'ver planchip free'; }
  else { chip.hidden = true; }
  const proq = $('#proq');
  if (proq) { proq.hidden = chip.hidden || !chip.classList.contains('free'); proq.title = trialInfo().state === 'on' && !OVERRIDE ? 'Keep it \u00B7 $39' : 'Get Pro \u00B7 $39'; }
  if (typeof syncLooks === 'function' && ctl.fig) syncLooks();
}
/* ================================================================== helpers */
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const kb = (k) => `<span class="kb">[${k}]</span>`;
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function encodeShare(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeShare(str) {
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) {
    try { return JSON.parse(decodeURIComponent(escape(atob(str)))); } catch (e2) { return null; }
  }
}

/* ---------- short share links: only what differs from a fresh start, as plain text
   #z=fig:12~style:3~bpm:62   (old long #s= links keep working) */
let SHARE_DEFAULTS = null;
function shareBase() { if (!SHARE_DEFAULTS) SHARE_DEFAULTS = getState(); return SHARE_DEFAULTS; }
function encodeShort(st) {
  const d = shareBase(), parts = [];
  for (const k of Object.keys(st)) {
    if (k === 'v') continue;
    const v = st[k], b = d[k];
    if (v === b) continue;
    if (typeof v === 'boolean') parts.push(k + ':' + (v ? 1 : 0));
    else if (typeof v === 'number' && Number.isFinite(v)) {
      const r = Math.round(v * 1000) / 1000;
      if (typeof b === 'number' && Math.abs(r - b) < 0.0005) continue;
      parts.push(k + ':' + r);
    }
  }
  return parts.join('~');
}
function decodeShort(str) {
  const d = shareBase(), o = Object.assign({}, d);
  String(str).slice(0, 2000).split('~').forEach((p) => {
    const i = p.indexOf(':'); if (i < 1) return;
    const k = p.slice(0, i); if (!Object.prototype.hasOwnProperty.call(d, k) || k === 'v') return;
    const n = Number(p.slice(i + 1)); if (!Number.isFinite(n)) return;
    o[k] = typeof d[k] === 'boolean' ? n === 1 : n;
  });
  return o;
}
const shareLinkNow = () => location.origin + location.pathname + '#z=' + encodeShort(getState());
function shareLine() {
  const fi = ctl.fig && FIG_INFO[ctl.fig.get()], name = fi ? fi.n : chakraName(S.chakra);
  const sty = audio.style > 0 && STYLES[audio.style] ? ' \u00B7 ' + STYLES[audio.style] : '';
  return name + sty + ' \u00B7 ' + Math.round(S.freq) + ' Hz \u2014 a quiet room of sound and light. Step inside:';
}

/* ---------- accessible modal focus trap + background inert + restore */
const modalStack = [];
const BG_CHROME = ['#panel', '#panel-tab', '#dock', '#looks', '#pause', '#themebtn', '#npbtn', '#mrail', '#scenes', '#figgal'];
function syncBackgroundInert() {
  const locked = modalStack.length > 0;
  BG_CHROME.forEach((sel) => {
    const n = $(sel);
    if (n && !modalStack.some((m) => m.el === n)) n.inert = locked;
  });
}
function modalFocusables(root) {
  return [...root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]):not(.hp), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter((n) => !n.hidden && n.offsetParent !== null);
}
function openModal(overlay, focusTarget) {
  if (!overlay) return;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const idx = modalStack.findIndex((m) => m.el === overlay);
  if (idx >= 0) modalStack.splice(idx, 1);
  modalStack.push({ el: overlay, opener });
  overlay.hidden = false;
  syncBackgroundInert();
  const target = focusTarget || modalFocusables(overlay)[0];
  if (target) setTimeout(() => target.focus(), 20);
}
function closeModal(overlay) {
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  const idx = modalStack.findIndex((m) => m.el === overlay);
  const entry = idx >= 0 ? modalStack.splice(idx, 1)[0] : null;
  syncBackgroundInert();
  if (entry && entry.opener && entry.opener.isConnected) setTimeout(() => entry.opener.focus(), 10);
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !modalStack.length) return;
  const top = modalStack[modalStack.length - 1].el;
  if (top.hidden) return;
  const list = modalFocusables(top);
  if (!list.length) return;
  const first = list[0], last = list[list.length - 1];
  if (e.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
});

function chakraHue(pos) {
  const p = clamp(pos, 0, 6), i = Math.min(5, Math.floor(p));
  return CHAKRA_HUE[i] + (CHAKRA_HUE[i + 1] - CHAKRA_HUE[i]) * (p - i);
}
function pitchHue(hz) {
  const semis = (((12 * Math.log2(Math.max(hz, 20) / 256)) % 12) + 12) % 12;
  for (let i = 0; i < SEMI_AT.length - 1; i++) {
    if (semis <= SEMI_AT[i + 1]) {
      const t = (semis - SEMI_AT[i]) / (SEMI_AT[i + 1] - SEMI_AT[i]);
      const a = CHAKRA_HUE[i], b = i < 6 ? CHAKRA_HUE[i + 1] : 1;
      return (a + (b - a) * t) % 1;
    }
  }
  return 0;
}
function foldHz(hz, lo = 200, hi = 1000) { while (hz < lo) hz *= 2; while (hz > hi) hz /= 2; return hz; }

/* ================================================================== state */
const S = {
  tuning: 0, chakra: 2, free: false, freq: 528, amp: 0.65, kick: 0,
  journey: null, breath: 0, breathT: 0, breathLevel: 0, _breathPhase: '',
  sit: null, capT: 0, capI: 0, capChakra: -1,
  lastNoteHz: 528, playable: false, lore: null, zen: false, shapeIsCircle: 0,
  reduce: false, poured: false, paused: false, pausedFrameDrawn: false, capturing: false, noKeys: false,
  wander: true, wanderT: 0, wanderI: 0, driftT: 0, recent: [], figT: 0, qT: 0, qSeen: [], quotes: null, qCur: null, qHold: 90, qChakra: -1, affUntil: 0,
  asmrAuto: false, asmrT: 0, asmrI: 0, asmrLvl: [0, 0, 0, 0], asmrPush: 0,
  sceneDrift: false, sdT: 0, sceneNow: null, room: null, roomMinute: -1,
};
let canvas = $('#stage');
let plate = null;
let kal = null, kalEl = null, kalWords = null, paintEl = null, spaceEl = null, agesEl = null;                       // the kaleidoscope and its picker (declared early: several things close it)
const audio = new AudioEngine();
const ctl = {};
const SELECT_LABELS = {
  style: 'Music style', inst: 'Instrument', scape: 'Ambience soundscape',
  wandermin: 'Drift interval', arc: 'Time-of-day mood arc', tuning: 'Tuning system',
  timbre: 'Drone timbre', mscale: 'Musical scale', key: 'Musical key', refa: 'Reference pitch',
  asmrsec: 'Texture drift interval', scene: 'Soundscape preset', scenemin: 'Soundscape drift interval',
  sleepdur: 'Sleep duration', focusgoal: 'Focus goal', focusdur: 'Focus duration',
  session: 'Guided session', jdur: 'Chakra journey duration', breath: 'Breath guide pattern',
  sitdur: 'Stillness duration', sitbell: 'Interval bells', looplen: 'Loop length', preset: 'Saved settings',
  figmin: 'Figure rotation interval',
};

/* ================================================================== UI builders */
const pages = $('#pages');
const tabsEl = $('#tabs');
const TAB_NAMES = ['Sound', 'Look', 'Calm', 'Extras'];
// Each tab is a short list of named sections. A section opens in place and closes the others, so the list stays
// readable as a menu: everything a tab can do is visible at a glance, and only one set of settings is open at a time.
function fold(p, title, open, hint, id) {
  const d = el('details', 'fold'); if (open) d.open = true; if (id) d.id = id;
  d.appendChild(el('summary', null, `<span class="ft">${title}</span>${hint ? `<span class="fh">${hint}</span>` : ''}`));
  d.addEventListener('toggle', () => { if (d.open) p.querySelectorAll(':scope > details.fold[open]').forEach((o) => { if (o !== d) o.open = false; }); });
  const inner = el('div', 'fold-body'); d.appendChild(inner); p.appendChild(d); return inner;
}
function openFold(id) {                   // open a section by id (and its tab), then bring it into view
  const d = document.getElementById(id); if (!d) return;
  const pg = d.closest('.page'); const i = pageEls.indexOf(pg); if (i >= 0) showTab(i);
  setPanel(false); d.open = true; setTimeout(() => d.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
}
// controls that still hold state (share links, saved scenes) but are chosen elsewhere now: from the icon rail, or the top bar
const stash = el('div'); stash.hidden = true; $('#panel').appendChild(stash);
const pageEls = TAB_NAMES.map((n, i) => {
  const p = el('div', 'page'); p.id = 'tabpanel-' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', 'tab-' + i);
  pages.appendChild(p); return p;
});
TAB_NAMES.forEach((n, i) => {
  const b = el('button', 'tab', n); b.type = 'button'; b.id = 'tab-' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'tabpanel-' + i);
  b.addEventListener('click', () => showTab(i));
  b.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + TAB_NAMES.length) % TAB_NAMES.length;
      showTab(next); tabsEl.children[next].focus();
    }
  });
  tabsEl.appendChild(b);
});
function showTab(i) {
  [...tabsEl.children].forEach((b, k) => { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
  pageEls.forEach((p, k) => p.classList.toggle('on', k === i));
  pages.scrollTop = 0;
}
const cap = (p, t) => p.appendChild(el('div', 'cap', t));
const note = (p, t) => p.appendChild(el('p', 'note', t));
const rule = (p) => p.appendChild(el('hr'));

function slider(p, id, label, min, max, step, val, fmt, cb) {
  const f = el('div', 'field');
  const lab = el('div', 'lab', `<span>${label}</span><span></span>`);
  const inp = el('input'); inp.type = 'range'; inp.name = 'sv_' + id; inp.autocomplete = 'off'; inp.min = min; inp.max = max; inp.step = step; inp.value = val; inp.defaultValue = String(val);
  inp.setAttribute('aria-label', label);
  const upd = () => { lab.lastChild.textContent = fmt(+inp.value); inp.style.setProperty('--p', ((inp.value - min) / (max - min) * 100) + '%'); };
  let lastOk = +val;
  inp.addEventListener('input', () => {
    const g = GATES[id];
    if (g && !can(g.f) && !g.ok(+inp.value)) { inp.value = lastOk; upd(); gate(g.f); return; }
    lastOk = +inp.value; upd(); cb(+inp.value, true);
  });
  f.append(lab, inp); p.appendChild(f); upd();
  ctl[id] = { get: () => +inp.value, set: (v, silent) => { inp.value = v; upd(); const g = GATES[id]; if (!g || can(g.f) || g.ok(+inp.value)) lastOk = +inp.value; if (!silent) cb(+inp.value, false); }, el: inp };
  return ctl[id];
}
function select(p, id, label, options, val, cb) {
  const f = el('div', 'field');
  if (label) f.appendChild(el('div', 'lab', `<span>${label}</span>`));
  const s = el('select'); s.name = 'sv_' + id; s.autocomplete = 'off'; s.setAttribute('aria-label', label || SELECT_LABELS[id] || id);
  options.forEach((o, i) => { if (o == null) return; const op = el('option'); op.value = i; op.textContent = o; if (i === val) op.defaultSelected = true; s.appendChild(op); });   // null: a retired choice keeps its number but is not offered
  s.value = val;
  let lastOk = +val;
  s.addEventListener('change', () => {
    const g = GATES[id];
    if (g && !can(g.f) && !g.ok(+s.value)) { s.value = lastOk; gate(g.f); return; }
    lastOk = +s.value; cb(+s.value, true);
  });
  f.appendChild(s); p.appendChild(f);
  ctl[id] = { get: () => +s.value, set: (v, silent) => { s.value = v; const g = GATES[id]; if (!g || can(g.f) || g.ok(+s.value)) lastOk = +s.value; if (!silent) cb(+s.value, false); }, el: s };
  return ctl[id];
}
function seg(p, id, labels, val, cb) {
  const w = el('div', 'seg'); const bs = [];
  labels.forEach((l, i) => {
    const b = el('button', null, l); b.type = 'button'; b.setAttribute('aria-pressed', i === val ? 'true' : 'false');
    b.addEventListener('click', () => { const g = GATES[id]; if (g && !can(g.f) && !g.ok(i)) { gate(g.f); return; } set(i, false); }); w.appendChild(b); bs.push(b);
  });
  let cur = val;
  const set = (i, silent) => { cur = i; bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false')); if (!silent) cb(i); };
  p.appendChild(w);
  ctl[id] = { get: () => cur, set, segEls: bs };
  return ctl[id];
}
function toggle(p, id, label, val, cb) {
  const w = el('div', 'tog', `<span>${label}</span>`); const b = el('button'); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-label', label);
  let cur = !!val; b.setAttribute('aria-checked', cur ? 'true' : 'false');
  const set = (v, silent) => { cur = !!v; b.setAttribute('aria-checked', cur ? 'true' : 'false'); if (!silent) cb(cur); };
  b.addEventListener('click', () => { const g = GATES[id]; if (g && !can(g.f) && !g.ok(!cur)) { gate(g.f); return; } set(!cur, false); }); w.appendChild(b); p.appendChild(w);
  ctl[id] = { get: () => cur, set, wrap: w };
  return ctl[id];
}
function button(p, label, cls, cb) {
  const b = el('button', 'b' + (cls ? ' ' + cls : ''), label); b.type = 'button'; b.addEventListener('click', cb); p.appendChild(b); return b;
}

/* ================================================================== toast / caption */
let toastTimer = 0;
function toast(msg, ms = 2800, actionable = false) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); t.classList.toggle('act', actionable);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove('on'); t.classList.remove('act'); }, ms);
}

/* ================================================================== tone / chakra logic */
function tuningHz(i) { return TUNINGS[TUNING_NAMES[S.tuning]].hz[i]; }
function chakraName(i) { return S.lore ? S.lore.chakras[i].name : ['Root', 'Sacral', 'Solar Plexus', 'Heart', 'Throat', 'Third Eye', 'Crown'][i]; }

function setReadout(hz, name, theme) {
  $('#hz').textContent = hz.toFixed(1);
  syncHeader();
  $('#ctheme').textContent = theme || '';
}
// the panel is headed by what is playing and what is on the wall, not by a chakra name
function syncHeader() {
  const n = $('#cname'); if (!n) return;
  let name = '';
  try {
    const s = ctl.style.get(), pic = paintNow();
    const music = s ? STYLES[s] : '';
    const look = pic ? pic.name : (kal && kal.on && kal.current && kal.current.name) || '';
    name = [music, look].filter(Boolean).join(' \u00B7 ');
  } catch (e) { name = ''; }
  if (!name) name = 'Svara';
  if (n.textContent !== name) { n.style.opacity = 0; n.textContent = name; requestAnimationFrame(() => { n.style.opacity = 1; }); }
}
setInterval(syncHeader, 1500);
function setOrbs() {
  updateMotif(S.chakra);
  [...$('#orbs').children].forEach((o, i) => {
    const c = S.lore && S.lore.chakras[i];
    o.classList.toggle('on', !S.free && i === S.chakra);
    o.title = `${chakraName(i)}${c ? ' · ' + c.sanskrit : ''} · ${tuningHz(i).toFixed(1)} Hz`;
    o.setAttribute('aria-label', `${chakraName(i)}${c ? ', ' + c.sanskrit : ''}`);
    o.setAttribute('aria-pressed', (!S.free && i === S.chakra) ? 'true' : 'false');
  });
  const sn = $('#csans'), cc = S.lore && S.lore.chakras[S.chakra];
  sn.innerHTML = cc && !S.free ? `<span class="deva">${cc.sanskrit_deva || ''}</span>${cc.sanskrit}<em>${cc.petals} · ${cc.element_modern}</em>` : '';
}
function updateStageLabel() {
  if (!canvas || !plate) return;
  const tone = S.free ? `${Math.round(S.freq)} Hz free sweep` : `${chakraName(S.chakra)}, ${Math.round(S.freq)} Hz`;
  const fig = typeof figLabel === 'function' && ctl.fig ? figLabel(ctl.fig.get()) : 'Scene';
  const pm = ctl.platemode ? ['smoke and figure', 'square cymatic plate', 'round cymatic plate'][ctl.platemode.get()] : 'smoke and figure';
  canvas.setAttribute('aria-label', `Svara visual stage: ${tone}, ${fig}, ${pm}. Tap to play a tone.`);
}
function applyFrequency(hz, instantAudio) {
  S.freq = hz;
  audio.setFrequency(hz, instantAudio, audio._xfGlide || 0.05);
  if (S.focus) { const c = focusCarrier(hz); if (Math.abs(c - S.focus.carrier) > 0.5) { S.focus.carrier = c; audio.focusRetune(c); } }
  if (plate) plate.setModeForHz(hz);
  updateStageLabel();
}
function selectChakra(i, silent) {
  stopJourney(); if (S.sess && !silent) sessionStop(false);
  if (!silent) audio.dropSlowChange();
  S.chakra = i; S.free = false;
  if (!silent) {
    if (S.kalRefA != null) { audio.refA = S.kalRefA; S.kalRefA = null; }
    if (kal && kal.on && !kal.current.kind && (can('figures') || KALEIDOS[i].id === 'heart')) { pickKaleido(KALEIDOS[i]); return; }     // the dots travel between kaleidoscopes
  }
  let hz;
  if (audio.style !== 0) {                              // music keeps playing: move it into this chakra's key
    const k = KEY_OF_CHAKRA[i]; ctl.key.set(k, true); audio.keyIdx = k; hz = audio.rootHz();
  } else hz = tuningHz(i);
  if (!silent) S.wanderT = 0;
  ctl.freq.set(hz, true);
  applyFrequency(hz, false);
  setReadout(hz, chakraName(i), TUNINGS[TUNING_NAMES[S.tuning]].themes[i]);
  setOrbs();
  if (!silent) strike();
}
function strike(x = 0, y = 0) {
  if (S.paused) return;
  audio.strike(); plate.strike(x, y, 1); S.kick = 1;
  loopCapture({ k: 's', x, y, hz: S.freq });
}

/* ---------- Sound page: music first, everything else tucked into folds */
const KEY_OF_CHAKRA = [0, 2, 4, 5, 7, 9, 11];            // C D E F G A B
/* Endless: a conductor that keeps the music changing for all-day listening and for sleep.
   It never repeats a style straight away, wanders to neighbouring chakras, changes instrument and scale now and then,
   and (optionally) the soundscape. Moods follow the time of day so the morning is brighter and the night is softer. */
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const rr = (a, b) => a + Math.random() * (b - a);
const pickAvoid = (arr, recent) => { const c = arr.filter((v) => !recent.includes(v)); return pick(c.length ? c : arr); };
const DRIFT_POOL = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43];      // the figures Drift may wander through
const REDUCE_EXCLUDE = new Set([4, 22, 24]);                                                                      // high-contrast radial / horizon figures omitted under Reduce motion
const driftPoolNow = () => (S.reduce ? DRIFT_POOL.filter((id) => !REDUCE_EXCLUDE.has(id)) : DRIFT_POOL);
const MOODS = {
  morning: { styles: [62, 65, 59, 1, 4, 6, 9, 2, 10, 12, 16, 17, 21, 27, 34, 35, 43, 50, 56, 57], insts: [2, 5, 6, 1], scapes: [3, 6, 8, 11, 12], bpm: [54, 64], den: [0.42, 0.6], hush: false },
  day: { styles: [62, 63, 64, 65, 37, 43, 45, 47, 50, 1, 4, 2, 5, 6, 3, 10, 12, 15, 16, 17, 20, 21, 22, 26, 27, 32, 34, 35, 52, 53, 55, 56, 57], insts: [1, 6, 7, 0, 2], scapes: [6, 3, 2, 8], bpm: [48, 58], den: [0.35, 0.5], hush: false },
  evening: { styles: [68, 69, 67, 66, 59, 60, 61, 63, 64, 36, 37, 38, 39, 40, 42, 44, 46, 48, 51, 52, 53, 54, 55, 58, 3, 7, 4, 2, 9, 10, 11, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 32, 33, 34, 35], insts: [0, 4, 7, 5, 6], scapes: [2, 1, 6, 8, 9, 11, 12], bpm: [40, 48], den: [0.25, 0.38], hush: false },
  night: { styles: [68, 69, 67, 66, 59, 60, 61, 63, 36, 38, 39, 40, 42, 44, 46, 48, 49, 51, 54, 58, 7, 3, 9, 6, 10, 11, 13, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 32, 33, 34, 35], insts: [0, 4, 5, 7, 6], scapes: [2, 7, 9, 11, 13], bpm: [34, 42], den: [0.18, 0.3], hush: true },
};
const ATMOSPHERES = [
  { name: 'Morning Clarity', sub: 'A flute raga beside a stream', style: 12, inst: 6, scale: 0, chakra: 4, bpm: 54, den: 0.42, scape: 6, scapevol: 0.48, fig: 7, hush: false },
  { name: 'Deep Work', sub: 'Slow chords and soft rain', style: 3, inst: 4, scale: 2, chakra: 5, bpm: 44, den: 0.3, scape: 9, scapevol: 0.5, fig: 2, hush: false },
  { name: 'Quiet Rain', sub: 'Felt piano while a storm passes', style: 15, inst: 7, scale: 4, chakra: 3, bpm: 40, den: 0.25, scape: 1, scapevol: 0.55, fig: 1, hush: true },
  { name: 'Evening Unwind', sub: 'Singing bowls by the ocean', style: 7, inst: 0, scale: 0, chakra: 0, bpm: 36, den: 0.22, scape: 2, scapevol: 0.6, fig: 0, hush: true },
];
const atmoBtns = [];
function syncAtmos() {
  atmoBtns.forEach((b, i) => {
    const on = S.atmoNow === i;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
const atmoFree = (a) => GATES.style.ok(a.style) && GATES.scape.ok(a.scape);
function applyAtmosphere(a, idx) {
  if (!can('music')) {
    if (!atmoFree(a)) { openPro('music'); return; }
    a = { ...a, inst: 0 };
  }
  audio.crossfadeMusic(() => {
    ctl.inst.set(a.inst, true); audio.instrument = a.inst;
    ctl.mscale.set(a.scale, true); audio.scaleIdx = a.scale;
    ctl.bpm.set(a.bpm, true); audio.bpm = a.bpm;
    ctl.den.set(a.den, true); audio.density = a.den;
    ctl.hush.set(a.hush, true); audio.setHush(a.hush);
    ctl.scape.set(a.scape, true); audio.setScape(a.scape, a.scapevol); ctl.scapevol.set(a.scapevol, true);
    ctl.style.set(a.style, true); audio.setStyle(a.style);
    selectChakra(a.chakra, true);
    if (ctl.fig && (can('figures') || GATES.fig.ok(a.fig))) {
      if (ctl.fig.get() === 6) { S.figT = 0; plate.setFigure(a.fig); updateStageLabel(); }
      else ctl.fig.set(a.fig, false);
    }
  }, { fadeOut: 1.5, hold: 0.35, fadeIn: 1.5 });
  S.atmoNow = idx; S.sceneNow = null; S.wanderT = 0; syncAtmos(); syncScenes(); toast(a.name + '  \u00B7  ' + a.sub);
}
function moodNow() {
  const a = ctl.arc ? ctl.arc.get() : 1;
  if (a === 0) return null;
  if (a === 2) return MOODS.night;
  const h = new Date().getHours();
  return h >= 5 && h < 10 ? MOODS.morning : h >= 10 && h < 17 ? MOODS.day : h >= 17 && h < 21 ? MOODS.evening : MOODS.night;
}
function driftNudge() {          // small changes between the big ones, so even a long stretch never sits still
  const m = moodNow(), d0 = m ? m.den : [0.15, 0.65], b0 = m ? m.bpm : [34, 66];
  const d = clamp(ctl.den.get() + rr(-0.05, 0.05), d0[0], d0[1]);
  const b = Math.round(clamp(ctl.bpm.get() + rr(-1.5, 1.5), b0[0], b0[1]));
  ctl.den.set(d, true); audio.density = d; ctl.bpm.set(b, true); audio.bpm = b;
  const r = clamp(ctl.rev.get() + rr(-0.03, 0.03), 0.25, 0.6); ctl.rev.set(r, true); audio.setReverb(r);
}
function startMusicMode() {
  if (S.journey) stopJourney();
  sessionStop(false);
  S.free = false; setOrbs();
}
const DRIFT_XF = { slow: true, fadeOut: 10, hold: 0.6, fadeIn: 12 };   // when the app changes by itself
function wanderNext() {
  const m = moodNow();
  const stPool = S.favs.style.length ? S.favs.style : (m ? m.styles : [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20]);
  const st = pickAvoid(stPool, [audio.style, ...S.recent]);        // always a different style from the one playing
  S.recent = [st, ...S.recent].slice(0, 3);
  const ch = (S.chakra + pick([1, 1, 2, -1, -2, 3]) + 7) % 7;
  const keyWas = audio.keyIdx; audio.keyIdx = KEY_OF_CHAKRA[ch];
  const toHz = audio.rootHz(); audio.keyIdx = keyWas;                  // the tone starts moving now, very slowly
  const from = audio.style;
  audio.crossfadeMusic(() => {
    if (Math.random() < 0.55) { const ins = pickAvoid(m ? m.insts : [0, 1, 2, 3, 4, 5, 6, 7], [audio.instrument]); ctl.inst.set(ins, true); audio.instrument = ins; }
    if (Math.random() < 0.25) { const sc = pickAvoid([0, 1, 2, 3, 4, 5], [audio.scaleIdx]); ctl.mscale.set(sc, true); audio.scaleIdx = sc; }
    if (m) {
      const b = Math.round(rr(m.bpm[0], m.bpm[1])), d = rr(m.den[0], m.den[1]);
      ctl.bpm.set(b, true); audio.bpm = b; ctl.den.set(d, true); audio.density = d;
      if (ctl.hush.get() !== m.hush) { ctl.hush.set(m.hush, true); audio.setHush(m.hush); }
    }
    if (ctl.wscape.get() && !S.npOff.scape) { const sv = pickAvoid(m ? m.scapes : [1, 2, 3, 6, 7, 8, 9], [audio.scape]); ctl.scape.set(sv, true); audio.setScape(sv); }
    ctl.style.set(st, true); audio.setStyle(st);
    selectChakra(ch, true);
    S.atmoNow = -1; syncAtmos();

  }, { ...DRIFT_XF, toHz, guard: () => S.wander && !S.journey && !S.sess && !S.sit && !S.sleep && audio.style === from });
}
function scapeDriftStart() {       // Drift is on from the start: begin with a soundscape that suits the hour, not three minutes of none
  const m = moodNow(), sv = pick(m ? m.scapes : [1, 2, 3, 6, 7, 8, 9]);
  ctl.scape.set(sv, true); audio.setScape(sv, ctl.scapevol.get());
}
{
  const p = pageEls[0];
  // quick one-tap atmospheres for first-minute clarity
  cap(p, 'Atmospheres');
  const ag = el('div', 'atmo-grid');
  ATMOSPHERES.forEach((a, idx) => {
    const b = el('button', 'atmo-btn', `<b>${a.name}</b><small>${a.sub}</small>`); b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => applyAtmosphere(a, idx));
    ag.appendChild(b); atmoBtns.push(b);
  });
  p.appendChild(ag);
  // open on the tab: what is playing and how loud. Everything finer sits in the named sections below.
  cap(p, 'Music');
  select(p, 'style', null, shown('style', STYLES), 1, (v) => {
    S.atmoNow = -1; syncAtmos(); S.wanderT = 0;
    const apply = () => {
      audio.setStyle(v);
      if (v > 0) { startMusicMode(); selectChakra(S.chakra, true); }
      else { selectChakra(S.chakra, true); }
    };
    if (audio.ready) audio.crossfadeMusic(apply, { fadeOut: 1.5, hold: 0.35, fadeIn: 1.5 });
    else apply();
  });
  button(p, 'Browse all music', 'gold', () => { if (sheetMQ.matches && sheetState > 0) applySheet(0); toggleDrawer(mrailEl); });
  select(p, 'inst', null, shown('inst', INSTRUMENTS), 1, (v) => { audio.instrument = v; if (v >= 0 && audio.ready) audio.playNote(audio.scaleHz(0, 0), 0.6, v); });
  slider(p, 'vol', 'Music volume', 0, 1, 0.01, 0.75, (v) => v.toFixed(2), (v) => audio.setVolume(v));
  toggle(p, 'wander', 'Drift: the music changes on its own', true, (v) => { S.wander = v; S.wanderT = 0; });
  cap(p, 'Ambience');
  select(p, 'scape', null, shown('scape', SCAPES), 0, (v) => { S.atmoNow = -1; syncAtmos(); audio.setScape(v); if (v) { toast(SCAPES[v]); if (S.asmrAuto) { S.asmrAuto = false; ctl.asmrauto.set(false, true); } } });
  slider(p, 'scapevol', 'Ambience volume', 0, 1, 0.01, 0.6, (v) => v.toFixed(2), (v) => audio.setScape(undefined, v));

  let f = fold(p, 'Drift settings', false, 'How often it changes, the mood, the ambience');
  select(f, 'wandermin', null, ['Every 1 minute', 'Every 2 minutes', 'Every 3 minutes', 'Every 5 minutes', 'Every 10 minutes'], 2, () => { S.wanderT = 0; });
  select(f, 'arc', null, ['Any mood', 'Follow the time of day', 'Always soft, for sleep'], 1, () => { S.wanderT = 0; });
  toggle(f, 'wscape', 'Drift changes the ambience too', true, (v) => { if (v && audio.ready && !ctl.scape.get()) scapeDriftStart(); });

  f = fold(p, 'Tone and frequency', false, 'Tuning, a free sweep, vibration');
  select(f, 'tuning', null, TUNING_NAMES, 0, (v) => { S.tuning = v; if (!S.free && audio.style === 0) selectChakra(S.chakra, true); else setOrbs(); });
  slider(f, 'freq', 'Free frequency sweep (drone only)', 100, 1100, 0.1, 528, (v) => v.toFixed(1) + ' Hz', (v, user) => {
    if (user) { S.free = true; stopJourney(); sessionStop(false); audio.dropSlowChange(); if (audio.style !== 0) { ctl.style.set(0, true); audio.setStyle(0); } }
    applyFrequency(v, false);
    if (user) { setReadout(v, 'Free Sweep', 'Continuous acoustic resonance'); setOrbs(); }
  });
  slider(f, 'amp', 'Vibration energy and drone volume', 0, 1, 0.01, 0.65, (v) => v.toFixed(2), (v) => { S.amp = v; audio.setAmp(v); });

  f = fold(p, 'Voice and space', false, 'Timbre, OM resonance, binaural, room, space');
  select(f, 'timbre', null, TIMBRES, 0, (v) => audio.setTimbre(v));
  slider(f, 'om', 'OM formant resonance (136.1 Hz)', 0, 1, 0.01, 0, (v) => (v < 0.01 ? 'Off' : Math.round(v * 100) + '%'), (v) => audio.setOm(v));
  select(f, 'beat', 'Binaural offset', ['Off', 'Delta 2 Hz', 'Theta 4 Hz', 'Alpha 10 Hz'], 0, (v) => {
    if (v > 0 && !binauralOK()) { ctl.beat.set(0, true); audio.setBeat(0); askBinauralConsent(() => ctl.beat.set(v, false)); return; }
    if (v > 0 && S.focus) focusStop(false);
    audio.setBeat([0, 2, 4, 10][v]);
  });
  slider(f, 'rev', 'Room', 0, 0.9, 0.01, 0.35, (v) => v.toFixed(2), (v) => audio.setReverb(v));
  select(f, 'revkind', 'Room sound', ['Classic', 'Plate (smooth and long)'], 1, (v) => audio.setReverbKind(v));
  select(f, 'tonetime', 'Tone through the day', ['Softer in the evening', 'Steady all day'], toneSteady() ? 1 : 0, (v) => {
    try { localStorage.setItem('svara.tone', v ? 'steady' : 'day'); } catch (e) { /* private mode */ }
    updateCircadianSound();
    toast(v ? 'The tone now stays the same all day' : 'The top notes soften through the evening and night', 3000);
  });
  select(f, 'space', 'Sound around you (headphones)', ['Off', 'Gentle drift', 'Slow circle (8D)'], 0, (v) => audio.setSpatial(v));
  toggle(f, 'mute', 'Mute audio', false, (v) => audio.setMuted(v));

  f = fold(p, 'Scale, key and feel', false, 'Scale, key, tempo, density');
  select(f, 'mscale', null, SCALES.map((s) => s.name), 0, (v) => { audio.scaleIdx = v; });
  const r = el('div', 'row'); f.appendChild(r);
  select(r, 'key', null, KEYS.map((k) => 'Key ' + k), 0, (v) => { audio.keyIdx = v; if (audio.style > 0) applyFrequency(audio.rootHz(), false); });
  select(r, 'refa', null, ['A = 432', 'A = 440', 'A = 444'], 1, (v) => { audio.refA = [432, 440, 444][v]; if (audio.style > 0) applyFrequency(audio.rootHz(), false); });
  seg(f, 'just', INTONATIONS, 0, (v) => { audio.setIntonation(v); toast('Intonation: ' + INTONATIONS[v], 1800); });
  slider(f, 'bpm', 'Tempo', 30, 100, 1, 54, (v) => v + ' BPM', (v) => { audio.bpm = v; });
  slider(f, 'den', 'Density', 0, 1, 0.01, 0.45, (v) => v.toFixed(2), (v) => { audio.density = v; });
  slider(f, 'sw', 'Swing', 0, 1, 0.01, 0.1, (v) => v.toFixed(2), (v) => { audio.swing = v; });
  slider(f, 'bed', 'Drone bed under music', 0, 1, 0.01, 0.55, (v) => v.toFixed(2), (v) => audio.setDroneBed(v));
  toggle(f, 'playable', 'Playable plate (Tap plays notes)', false, (v) => { S.playable = v; if (v) ctl.tool.set(1); });

  f = fold(p, 'Textures and soundscapes', false, 'Sand, rain, wind and water under the music');
  note(f, 'Soft textures that sit under everything. Pouring sand and brushing add their own grain sounds; drops chime as they fall.');
  toggle(f, 'asmrauto', 'Drift: fade the textures in and out in turn', false, (v) => { S.asmrAuto = v; S.asmrT = 0; });
  select(f, 'asmrsec', null, ['Every 30 seconds', 'Every 60 seconds', 'Every 90 seconds'], 1, () => { S.asmrT = 0; });
  const manual = (user) => { if (user && S.asmrAuto) { S.asmrAuto = false; ctl.asmrauto.set(false, true); } };
  const beds = (v, user) => { manual(user); audio.setBeds(ctl.rain.get(), ctl.wind.get(), ctl.sand.get()); };
  slider(f, 'sand', 'Sand whisper', 0, 1, 0.01, 0, (v) => v.toFixed(2), beds);
  slider(f, 'rain', 'Soft rain', 0, 1, 0.01, 0, (v) => v.toFixed(2), beds);
  slider(f, 'wind', 'Distant wind', 0, 1, 0.01, 0, (v) => v.toFixed(2), beds);
  slider(f, 'drops', 'Water drops', 0, 1, 0.01, 0, (v) => v.toFixed(2), (v, user) => { manual(user); audio.setDrops(v); });
  toggle(f, 'hush', 'Hushed mix (rolls off the highs)', false, (v) => audio.setHush(v));
  select(stash, 'scene', null, SCENES.map((s) => (s.off ? null : s.name)), 0, () => {});      // scenes are chosen from the rail now
  button(f, 'Choose a soundscape', 'gold', () => { if (sheetMQ.matches && sheetState > 0) applySheet(0); toggleDrawer(scenesEl); });
  toggle(f, 'scenedrift', 'Drift between soundscapes', false, (v) => { S.sceneDrift = v; S.sdT = 0; if (v && audio.ready) sceneDriftNext(); toast(v ? 'Drift on: the soundscape will keep changing' : 'Drift off: the soundscape stays as it is', 2200); });
  select(f, 'scenemin', null, ['Change soundscape every 3 minutes', 'Every 5 minutes', 'Every 10 minutes', 'Every 20 minutes'], 1, () => { S.sdT = 0; });
}
function applyScene(sc, quiet, xfOpts) {
  const keepPainting = !!(xfOpts && xfOpts.guard && kal && kal.on && kal.current.kind === 'painting');     // drift changes the sound, never the picture
  if (!keepPainting) kaleidoOff();
  const idx = SCENES.indexOf(sc);
  const run = () => {
    ctl.style.set(sc.style, true); audio.setStyle(sc.style); startMusicMode();
    ctl.inst.set(sc.inst, true); audio.instrument = sc.inst;
    ctl.mscale.set(sc.scale, true); audio.scaleIdx = sc.scale;
    ctl.key.set(sc.key, true); audio.keyIdx = sc.key;
    ctl.bpm.set(sc.bpm, true); audio.bpm = sc.bpm;
    ctl.den.set(sc.den, true); audio.density = sc.den;
    ctl.rain.set(sc.rain, true); ctl.wind.set(sc.wind, true); ctl.sand.set(sc.sand, true);
    audio.setBeds(sc.rain, sc.wind, sc.sand);
    ctl.drops.set(sc.drops, true); audio.setDrops(sc.drops);
    ctl.hush.set(sc.hush, true); audio.setHush(sc.hush);
    S.asmrAuto = false; ctl.asmrauto.set(false, true);
    const sv = sc.scape || 0; ctl.scape.set(sv, true); audio.setScape(sv, sc.scapevol); if (sc.scapevol != null) ctl.scapevol.set(sc.scapevol, true);
    const rootTarget = sc.scale === 7 ? audio.scaleHz(0, 1) : audio.rootHz();
    applyFrequency(rootTarget, false);
    if (!keepPainting) setReadout(audio.scaleHz(0, 1), sc.name, 'Soundscape');
    S.wanderT = 0;
    if (xfOpts && xfOpts.slow) showFig();                      // picture and sound change together
  };
  const showFig = () => {
    if (ctl.scenefig && ctl.scenefig.get() && ctl.fig) {
      const fv = SCENE_FIG[idx], g = GATES.fig;
      if (can(g.f) || g.ok(fv)) {
        if (ctl.fig.get() === 6) { S.figT = 0; plate.setFigure(fv); updateStageLabel(); }
        else ctl.fig.set(fv, false);
      }
    }
  };
  if (audio.ready) audio.crossfadeMusic(run, xfOpts || { fadeOut: 1.5, hold: 0.35, fadeIn: 1.5 });
  else run();
  S.sceneNow = idx; S.sceneStyle = sc.style; S.atmoNow = -1; syncAtmos();
  if (!(xfOpts && xfOpts.slow)) showFig();
  syncScenes();
  if (!quiet) toast('Soundscape: ' + sc.name);
}

/* ---------- Plate page */
// The cymatic plate is Off, Square (Chladni) or Round (mandala). Off is the default: the smoke and the sacred figure come first.
const PLATE_MODES = ['Off', 'Square', 'Round'];
const PLATE_TOAST = ['Sacred figure view', 'Square plate · Chladni', 'Round plate · mandala'];
let plateShown = 2;                                   // the shape the plate comes back as when it is switched on again (round)
function applyPlateMode(v) {
  if (!plate) return;
  if (v > 0) {
    plateShown = v;
    const sh = v === 2 ? 1 : 0;
    if (plate.shape !== sh) { plate.setShape(sh); plate.setModeForHz(S.freq); }
  }
  const on = v > 0;
  if (plate.plateOn !== on) { plate.plateOn = on; if (on) plate.scatter(); }
  updateStageLabel();
  syncLooks();
}
function cyclePlate() {                               // D key and the rail button: Off, Round, Square, Off...
  const v = [2, 0, 1][ctl.platemode.get()];
  ctl.platemode.set(v, false);
  toast(PLATE_TOAST[v], 1800);
}
const POUR_KINDS = ['Stream', 'Heap', 'Shower'];
function pourAll() {
  if (!gate('pour')) return;
  if (ctl.plate && !ctl.plate.get()) ctl.plate.set(true, false);
  S.poured = true;
  plate.startPour(ctl.pourkind.get() + 1, ctl.poursec.get());
  toast('Pouring the sand  ·  ' + POUR_KINDS[ctl.pourkind.get()].toLowerCase());
}
{
  const p = pageEls[1];
  // the figure and the plate shape are picked from the icon rail; this tab shapes how they look
  note(p, 'Pick a world or a symbol, or the plate shape, from the icon rail. Here you shape how they look.');
  button(p, 'Browse worlds and symbols', 'gold', () => { if (sheetMQ.matches && sheetState > 0) applySheet(0); toggleGallery(); });
  select(stash, 'fig', 'Scene', ['Lotus only', 'Flower of Life', 'Metatron\u2019s Cube', 'Infinity streams', 'Golden tunnel', 'Gold filigree', 'Drift: change every few minutes', 'Seed of Life', 'Vesica Piscis', 'Sri Yantra', 'Bagua and Yin Yang', 'Triple Moon', 'Girih star', 'Latin Cross', 'Ichthys (fish)', 'Dove', 'Chi-Rho', 'Triquetra', 'Gothic rose window', 'Event Horizon', 'Spiral Galaxy', 'Rain City', 'Neon Horizon', 'Orbital Station', 'Hyperspace', 'Night Runway', 'Midnight Skyline', '2049 Rain', 'Midnight Lighthouse', 'Alpine Cabin', 'Rain on Glass', 'Night Train', 'Cloud Sea', 'Kyoto Courtyard', 'Orbital Cupola', 'Mist Forest', 'Desert Highway', 'Library in the Rain', 'Venetian Canal', 'Abyssal Observatory', 'Sahara Nomad', 'Shinkansen Sakura', 'Mediterranean Superyacht', 'Aegean Grand Schooner'], 6, (v) => {
    S.figT = 0;
    const nextF = v === 6 ? pickAvoid(driftPoolNow(), [plate._figB]) : v;
    plate.setFigure(nextF);
    audio.setHorizonFig(nextF);
    updateStageLabel(); syncLooks();
  });
  seg(stash, 'platemode', PLATE_MODES, 0, (v) => applyPlateMode(v));
  // older share links and saved scenes carry 'plate' (on/off) and 'shape' (0 square, 1 circle)
  ctl.plate = { get: () => ctl.platemode.get() > 0, set: (v, silent) => ctl.platemode.set(v ? plateShown : 0, silent) };
  ctl.shape = { get: () => (plateShown === 2 ? 1 : 0), set: (v, silent) => { plateShown = v ? 2 : 1; if (ctl.platemode.get() > 0) ctl.platemode.set(plateShown, silent); } };
  cap(p, 'Figure');
  slider(p, 'figamt', 'Figure strength', 0, 1.5, 0.01, 1, (v) => v.toFixed(2), (v) => { plate.figAmt = v; });
  slider(p, 'figsize', 'Figure size  (pinch or scroll)', 0.4, 1.4, 0.01, 0.86, (v) => Math.round(v * 100) + '%', (v) => { plate.figSize = v; });
  button(p, 'Reset view', '', () => { plate.viewScale = 1; plate.yaw = 0; plate.pitch = 1.5; plate.dist = 4.2; ctl.figsize.set(0.86, false); toast('View reset', 1500); });
  slider(p, 'gas', 'Fluid strength  (colour that drifts with the music)', 0, 1.5, 0.01, 0.7, (v) => (v < 0.01 ? 'Off' : Math.round(v * 100) + '%'), (v) => { plate.gasAmt = v; });
  seg(p, 'gasstyle', ['Coloured clouds', 'Inky water'], 0, (v) => {
    plate.gasStyle = v === 1 ? 2 : 1;
    if (ctl.gas && ctl.gas.get() < 0.01) ctl.gas.set(0.75, false);
    toast(v === 1 ? 'Inky water · colourful marbled ink' : 'Coloured clouds', 1800);
  });
  // combined mode accessor for Now Playing: 0 Off, 1 Coloured clouds, 2 Inky water
  ctl.fluidmode = {
    get: () => (ctl.gas.get() < 0.01 ? 0 : (ctl.gasstyle.get() === 1 ? 2 : 1)),
    set: (v) => {
      if (v === 0) { if (ctl.gas.get() > 0.01) NP_MEM.gas = ctl.gas.get(); ctl.gas.set(0, false); }
      else { ctl.gasstyle.set(v === 2 ? 1 : 0, false); if (ctl.gas.get() < 0.01) ctl.gas.set(NP_MEM.gas || 0.75, false); }
    },
  };
  slider(p, 'glass', 'Glass plate  (see the figure through the plate)', 0, 1, 0.01, 0.6, (v) => Math.round(v * 100) + '%', (v) => { plate.glass = v; });
  select(p, 'figmin', 'Figure rotation (in Drift)', ['Every 1 minute', 'Every 2 minutes', 'Every 3 minutes', 'Every 5 minutes', 'Every 10 minutes'], 2, () => { S.figT = 0; });
  select(p, 'quotes', 'Quotes', ['Off', 'Slowly (a new line every 4 minutes)', 'Gently (every minute)', 'Often (every 45 seconds)'], 2, (v) => { if (S.qCur) S.qHold = quoteHold(S.qCur); updatePanelShift(true); });

  let f = fold(p, 'Sky and light', false, 'Stars, lotus, rings, day and night');
  slider(f, 'stars', 'Stars', 0, 1.5, 0.01, 0.6, (v) => v.toFixed(2), (v) => { plate.stars = v; });
  slider(f, 'mand', 'Lotus mandala', 0, 1.5, 0.01, 1, (v) => v.toFixed(2), (v) => { plate.mandala = v; });
  slider(f, 'hyp', 'Hypnotic rings', 0, 1.5, 0.01, 1, (v) => v.toFixed(2), (v) => { plate.hypno = v; });
  slider(f, 'reson', 'Resonance in the figure', 0, 1, 0.01, 0.6, (v) => v.toFixed(2), (v) => { plate.resonance = v; });
  toggle(f, 'bg', 'Backdrop colour follows the frequency', true, (v) => { plate.reactive = v; });
  toggle(f, 'themeauto', 'Day and night follow the clock', themePref === 'auto', (v) => setTheme(v ? 'auto' : (isDay() ? 'day' : 'night')));
  select(f, 'skyevent', 'Special sky events', ['Auto (Seasonal + rare orbital)', 'Christmas Eve (Santa & Rudolph)', 'New Year\u2019s Eve (Gold Hanabi)', 'Orbital Sky (satellite train & rocket launch)', 'All Celebrations (Holiday + orbital)', 'Off (Pure natural sky)'], 0, (v) => {
    const labels = ['Seasonal + orbital sky active', 'Christmas Eve · Santa & Rudolph across the night sky', 'New Year\u2019s Eve · slow golden Hanabi fireworks', 'Orbital Sky · satellite train & rocket launch', 'All sky celebrations active', 'Pure natural sky'];
    toast(labels[v] || labels[0], 2800);
  });
  toggle(f, 'orbit', 'Slow camera orbit', false, (v) => { plate.orbit = v && !S.reduce; });
  toggle(f, 'reduce', 'Reduce motion', false, (v) => {
    S.reduce = v; document.body.classList.toggle('reduce', v);
    if (plate) { plate.motion = v ? 0 : 1; if (v) plate.orbit = false; }
    if (v && ctl.orbit) ctl.orbit.set(false, true);
    if (v && plate && REDUCE_EXCLUDE.has(plate._figB) && ctl.fig) plate.setFigure(1);
    const sr = $('#splash-reduce'); if (sr) sr.setAttribute('aria-pressed', v ? 'true' : 'false');
  });

  f = fold(p, 'Pairings', false, 'Soundscapes and figures that bring each other');
  toggle(f, 'scenefig', 'Each soundscape brings its own figure', true, () => {});
  toggle(f, 'figmusic', 'Each figure brings its own music (chant, raga, neon)', false, () => {});

  f = fold(p, 'Sand and touch', false, 'Brush or tap, grain size, sand colour');
  seg(f, 'tool', ['Brush', 'Tap'], 0, (v) => { plate.tool = v === 0 ? 'brush' : 'tap'; });
  slider(f, 'grain', 'Grain size', 0.5, 2, 0.01, 1, (v) => v.toFixed(2), (v) => { plate.grain = v; });
  select(f, 'tint', 'Sand', Object.keys(TINTS), 0, (v) => { plate.tint = TINTS[Object.keys(TINTS)[v]]; });
  button(f, 'Scatter dust', '', () => plate.scatter());

  f = fold(p, `Pour all the sand ${kb('G')}`, false, 'The plate empties and every grain pours back');
  note(f, 'Empties the plate into a golden hopper and pours every grain back with gravity: falling, bouncing, slumping and settling into the standing wave.');
  seg(f, 'pourkind', POUR_KINDS, 0, () => {});
  slider(f, 'poursec', 'Pouring time', 6, 60, 1, 20, (v) => v + ' s', () => {});
  const pb = button(f, 'Pour all sand', 'gold', pourAll); pb.dataset.lock = 'pour';
}

/* ---------- Guided sessions */
const L_ = (...a) => a;
const SESSIONS = [
  { name: 'Grounding · 10 min', blurb: 'Arrive in the body: root, sacral and heart, with a slow even breath and a low wind.',
    beds: { rain: 0, wind: 0.25, sand: 0.1 }, breath: 3, fade: 30, stages: [
      { c: 0, secs: 240, lines: L_('Let the body be heavy. The ground has you.', 'Feel the places where you are supported.', 'There is nowhere else to be.') },
      { c: 1, secs: 180, lines: L_('Let the breath be soft and wide, like water filling a bowl.', 'Soften the belly. Soften the hips.') },
      { c: 3, secs: 180, lines: L_('Rest attention in the centre of the chest.', 'Breathe as if the breath moves through the heart.', 'Let that be enough.') } ] },
  { name: 'Sleep Descent · 20 min', blurb: 'A slow descent from crown to root with a long exhale and soft rain. The sound fades to silence.',
    beds: { rain: 0.35, wind: 0, sand: 0.1 }, breath: 2, fade: 60, stages: [
      { c: 6, secs: 240, lines: L_('Let the day finish itself.', 'Nothing is left to solve tonight.') },
      { c: 5, secs: 240, lines: L_('Let thoughts drift past like slow clouds.', 'You do not have to follow any of them.') },
      { c: 4, secs: 240, lines: L_('Soften the jaw, the tongue, the throat.', 'Let the exhale be longer than the inhale.') },
      { c: 3, secs: 240, lines: L_('Warmth gathers in the chest.', 'You are safe to rest.') },
      { c: 0, secs: 240, lines: L_('Sink into the bed, into the floor, into the earth.', 'Sleep will come when it comes.') } ] },
  { name: 'Morning Lift · 8 min', blurb: 'An ascending sequence through all seven tones with an even breath. Bright, steady and short.',
    beds: { rain: 0, wind: 0.2, sand: 0 }, breath: 3, fade: 20, stages: [
      { c: 0, secs: 70, lines: L_('Feel your weight. Feel the day beneath you.') },
      { c: 1, secs: 70, lines: L_('Let movement wake up in the hips and the belly.') },
      { c: 2, secs: 70, lines: L_('A small warm sun behind the navel.') },
      { c: 3, secs: 70, lines: L_('Open the chest. Take a generous breath.') },
      { c: 4, secs: 70, lines: L_('Say good morning, silently or aloud.') },
      { c: 5, secs: 65, lines: L_('Look ahead and choose one thing that matters today.') },
      { c: 6, secs: 65, lines: L_('Open the crown. Begin.') } ] },
  { name: 'Heart Opening · 12 min', blurb: 'Gather at the solar plexus, rest long in the heart, and finish at the throat. Rain of notes under the breath.',
    beds: { rain: 0.15, wind: 0, sand: 0 }, breath: 3, fade: 30, stages: [
      { c: 2, secs: 150, lines: L_('Settle the will. Nothing to prove.') },
      { c: 3, secs: 420, lines: L_('Place attention at the centre of the chest.', 'Wish ease for yourself.', 'Wish ease for someone close.', 'Wish ease for everyone, without exception.') },
      { c: 4, secs: 150, lines: L_('Let the heart find its voice.', 'Nothing needs to be said yet.') } ] },
];
/* one guided session per chakra: arrive, feel, the seed sound, rest (6 minutes each) */
const CHAKRA_SESSIONS = [
  { c: 0, name: 'Root', bija: 'LAM', beds: { rain: 0, wind: 0.18, sand: 0.1 },
    blurb: 'Safety, weight and the ground. A red light at the base of the spine, and the seed sound LAM hummed low.',
    arrive: ['Sit or lie down. Let the surface take your weight.', 'Feel the base of the spine and the soles of the feet.'],
    feel: ['Imagine a warm red light at the base of the spine.', 'With each exhale let it sink a little deeper into the earth.', 'Safety is not something to earn. It is already here.'],
    chant: ['The seed sound is LAM. Breathe in, then hum "lahm" on the exhale, low in the belly.', 'Let the sound travel through the hips and into the floor.', 'Or only imagine the syllable, written in gold.'],
    rest: ['Fall silent and notice what has changed.', 'Stay with the ground a little longer.'] },
  { c: 1, name: 'Sacral', bija: 'VAM', beds: { rain: 0.18, wind: 0, sand: 0 },
    blurb: 'Flow, feeling and pleasure. Warm orange water below the navel, and the seed sound VAM.',
    arrive: ['Soften the lower belly and the hips.', 'Let the breath move like a slow tide.'],
    feel: ['Imagine orange light, a pool of warm water below the navel.', 'Let feeling move without needing a name for it.', 'Nothing here needs fixing. It only needs to flow.'],
    chant: ['The seed sound is VAM. Hum "vahm", softly, from the low belly.', 'Let the sound ripple outward like water.'],
    rest: ['Let the sound settle like a pond after rain.', 'Rest in the quiet that is left.'] },
  { c: 2, name: 'Solar Plexus', bija: 'RAM', beds: { rain: 0, wind: 0.1, sand: 0 },
    blurb: 'Will, warmth and quiet strength. A steady golden sun above the navel, and the seed sound RAM.',
    arrive: ['Rest attention just above the navel.', 'Let the belly be soft and the back be tall.'],
    feel: ['Imagine a small golden sun, steady and warm.', 'Strength here is calm, not forced.', 'Let it light the next small thing you choose to do.'],
    chant: ['The seed sound is RAM. Hum "rahm", bright and steady.', 'Feel the sound warm the centre of the body.'],
    rest: ['Let the warmth stay without any effort.', 'You are enough as you are.'] },
  { c: 3, name: 'Heart', bija: 'YAM', beds: { rain: 0.12, wind: 0, sand: 0 },
    blurb: 'Love, ease and connection. Green light in the chest, kind wishes, and the seed sound YAM.',
    arrive: ['Place a hand on the centre of the chest if you like.', 'Feel the heart keeping its quiet time.'],
    feel: ['Imagine green light, soft and spacious as a meadow.', 'Breathe as if the breath moves through the heart.', 'Let someone you care about come to mind, and wish them ease.'],
    chant: ['The seed sound is YAM. Hum "yahm", gentle and open.', 'Let the sound widen the chest.'],
    rest: ['Let the wishes go out, and let the quiet come back.', 'Rest in the warmth of the chest.'] },
  { c: 4, name: 'Throat', bija: 'HAM', beds: { rain: 0, wind: 0.15, sand: 0 },
    blurb: 'Voice and truth. Clear blue light at the throat, and the seed sound HAM.',
    arrive: ['Soften the jaw, the tongue and the throat.', 'Let the shoulders fall away from the ears.'],
    feel: ['Imagine clear blue light at the throat, like open sky.', 'Notice what wants to be said, and what does not.', 'Truth can be quiet.'],
    chant: ['The seed sound is HAM. Hum "hahm" and feel it in the throat.', 'Let the voice be honest and unhurried.'],
    rest: ['Let the voice rest. Silence is also speech.', 'Stay in the open sky.'] },
  { c: 5, name: 'Third Eye', bija: 'OM', beds: { rain: 0, wind: 0, sand: 0 },
    blurb: 'Insight and stillness. Deep indigo between the brows, and the seed sound OM.',
    arrive: ['Close the eyes and rest attention between the brows.', 'Let thoughts pass like clouds.'],
    feel: ['Imagine deep indigo, a still night sky.', 'See clearly without needing to grasp.', 'Whatever appears, let it be seen and let it go.'],
    chant: ['The seed sound is OM. Hum "ohm" and let it end in a long "mm".', 'Feel the vibration in the forehead and the crown of the head.'],
    rest: ['Let the night sky hold the last of the sound.', 'Rest in the clear, quiet mind.'] },
  { c: 6, name: 'Crown', bija: 'OM', beds: { rain: 0, wind: 0.08, sand: 0 },
    blurb: 'Openness and silence. Violet-white light above the head, OM, and the silence after it.',
    arrive: ['Sit tall and let the crown of the head feel light.', 'Let the body be quiet around you.'],
    feel: ['Imagine violet-white light opening above the head.', 'There is nothing to attain. Only room.', 'Let the sense of a separate self loosen, just a little.'],
    chant: ['The seed sound is OM, and then the silence after it.', 'Chant once, softly, and listen as it fades into stillness.'],
    rest: ['Rest in the quiet. There is nothing to do.', 'When you are ready, take a deeper breath and return slowly.'] },
];
SESSIONS.push(...CHAKRA_SESSIONS.map((q) => ({
  name: q.name + ' \u00B7 6 min', blurb: q.blurb, beds: q.beds, breath: 3, fade: 25, chakraSession: true, free: q.c === 0,
  stages: [{ c: q.c, secs: 75, lines: q.arrive }, { c: q.c, secs: 105, lines: q.feel }, { c: q.c, secs: 120, lines: q.chant }, { c: q.c, secs: 60, lines: q.rest }],
})));
let _wantAwake = false;
function keepAwake(on) {
  _wantAwake = !!on;
  try {
    if (on && 'wakeLock' in navigator && !S.wake) navigator.wakeLock.request('screen').then((w) => { S.wake = w; w.addEventListener('release', () => { S.wake = null; }); }).catch(() => {});
    if (!on && S.wake) { S.wake.release(); S.wake = null; }
  } catch (e) { /* not supported */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (_wantAwake && !S.wake) keepAwake(true);
  if (audio.ready && !S.paused) audio.ensureRunning();
});
function sessionStart(idx) {
  kaleidoOff();
  focusStop(false);
  if (idx > 0 && !SESSIONS[idx].free && !gate(SESSIONS[idx].chakraSession ? 'chakraSessions' : 'sessions')) { toast('This session is part of Svara Pro'); return; }
  stopJourney(); sitStop(false);
  if (audio.style !== 0) { ctl.style.set(0, true); audio.setStyle(0); }
  const def = SESSIONS[idx];
  const total = def.stages.reduce((a, st) => a + st.secs, 0);
  S.sess = { def, t: 0, total, stage: -1, acc: 0 };
  S.free = false;
  ctl.rain.set(def.beds.rain, true); ctl.wind.set(def.beds.wind, true); ctl.sand.set(def.beds.sand, true);
  audio.setBeds(def.beds.rain, def.beds.wind, def.beds.sand);
  ctl.breath.set(def.breath, true); S.breath = def.breath; S.breathT = 0;
  audio.playNote(196, 1, 0, 0);
  keepAwake(true);
  $('#sessbtn').textContent = 'End session'; toast(def.name);
}
function sessionStop(done) {
  if (!S.sess) return;
  const q = S.sess; S.sess = null; keepAwake(false);
  S.breath = 0; ctl.breath.set(0, true); setCaption('', 0);
  $('#sessbtn').textContent = 'Begin session'; $('#sessstat').textContent = '';
  if (done) {
    if (/sleep/i.test(q.def.name)) { togglePause(true); setTimeout(() => audio.setFade(1), 2300); }
    else audio.setFade(1, 2);
    toast('Session complete · carry the stillness with you');
  } else {
    audio.setFade(1, 1);
  }
}
function sessionTick(dt) {
  const q = S.sess; q.t += dt;
  const left = q.total - q.t;
  let acc = 0, idx = 0;
  for (let i = 0; i < q.def.stages.length; i++) { if (q.t < acc + q.def.stages[i].secs) { idx = i; break; } acc += q.def.stages[i].secs; idx = i; }
  const st = q.def.stages[idx];
  const into = q.t - acc;
  if (idx !== q.stage) {
    q.stage = idx; S.chakra = idx >= 0 ? st.c : S.chakra; S.capT = 0; S.capI = 0;
    setReadout(tuningHz(st.c), chakraName(st.c), q.def.name.split(' · ')[0]); setOrbs(); audio.strike(); plate.strike(0, 0, 0.8);
  }
  // glide into the next stage's pitch over the last seconds of this one
  let hz = tuningHz(st.c);
  const nx = q.def.stages[idx + 1], glide = Math.min(28, st.secs * 0.4);
  if (nx && into > st.secs - glide) { const k = (into - (st.secs - glide)) / glide, e = k * k * (3 - 2 * k); hz = Math.exp(Math.log(hz) * (1 - e) + Math.log(tuningHz(nx.c)) * e); }
  q.acc += dt; if (q.acc > 0.1) { q.acc = 0; ctl.freq.set(hz, true); applyFrequency(hz, false); $('#hz').textContent = hz.toFixed(1); }
  const m = Math.floor(Math.max(left, 0) / 60), sec = Math.floor(Math.max(left, 0) % 60);
  $('#sessstat').textContent = `${chakraName(st.c)} · ${m}:${String(sec).padStart(2, '0')} remaining`;
  const fade = q.def.fade;
  if (left < fade) { audio.setFade(clamp(left / fade, 0.001, 1)); if (!q.closing && left < fade * 0.5) { q.closing = true; audio.playNote(196, 0.8, 0, 0); } }
  if (left <= 0) sessionStop(true);
}
function sessionCaption() {
  const q = S.sess; const st = q.def.stages[Math.max(0, q.stage)];
  return st.lines;
}

/* ---------- Calm page */
const JOURNEY_SECS = [30, 60, 180];
function startJourney() {
  kaleidoOff();
  sessionStop(false);
  if (audio.style !== 0) { ctl.style.set(0, true); audio.setStyle(0); }
  const dur = JOURNEY_SECS[ctl.jdur.get()];
  S.journey = { t: 0, dur, last: -1 }; S.free = false;
  keepAwake(true); $('#jbtn').textContent = 'End journey';
  toast('Chakra journey begins');
}
function stopJourney(done) {
  if (!S.journey) return;
  S.journey = null; keepAwake(false); $('#jbtn').textContent = 'Begin journey'; $('#jstat').textContent = '';
  if (done) toast('Journey complete · rest in the stillness');
}
function journeyTick(dt) {
  const j = S.journey; j.t += dt;
  const total = j.dur * 7;
  if (j.t >= total) { stopJourney(true); return; }
  const idx = Math.min(6, Math.floor(j.t / j.dur));
  const within = j.t - idx * j.dur;
  const glide = Math.min(20, j.dur * 0.5);
  let hz = tuningHz(idx);
  if (idx < 6 && within > j.dur - glide) {
    const k = (within - (j.dur - glide)) / glide; const e = k * k * (3 - 2 * k);
    hz = Math.exp(Math.log(tuningHz(idx)) * (1 - e) + Math.log(tuningHz(idx + 1)) * e);
  }
  if (idx !== j.last) { j.last = idx; S.chakra = idx; setOrbs(); setReadout(hz, chakraName(idx), TUNINGS[TUNING_NAMES[S.tuning]].themes[idx]); audio.strike(); plate.strike(0, 0, 0.8); }
  j._acc = (j._acc || 0) + dt;
  if (j._acc > 0.1) { j._acc = 0; ctl.freq.set(hz, true); applyFrequency(hz, false); $('#hz').textContent = hz.toFixed(1); }
  $('#jstat').textContent = `${chakraName(idx)} · ${Math.floor(j.t / 60)}:${String(Math.floor(j.t % 60)).padStart(2, '0')} of ${Math.floor(total / 60)}:${String(Math.floor(total % 60)).padStart(2, '0')}`;
}
function sitStart() {
  sleepStop(false); sessionStop(false); focusStop(false);
  const mins = [5, 10, 15, 20, 30, 45, 60][ctl.sitdur.get()];
  if (mins > 10 && !gate('stillnessLong')) { toast('Longer sessions are part of the full edition'); return; }
  S.sit = { total: mins * 60, t: 0, every: [0, 300, 600][ctl.sitbell.get()], nextBell: [0, 300, 600][ctl.sitbell.get()], closing: false };
  S.capT = 0; S.capI = 0;
  audio.playNote(196, 1, 0, 0);
  keepAwake(true); $('#sitbtn').textContent = 'End stillness'; toast(`Stillness begins · ${mins} minutes`);
}
function sitStop(done) {
  if (!S.sit) return;
  S.sit = null; keepAwake(false);
  $('#sitbtn').textContent = 'Begin stillness'; $('#sitstat').textContent = '';
  setCaption('', 0);
  if (done) { togglePause(true); setTimeout(() => audio.setFade(1), 2300); toast('Session complete · carry the stillness with you'); }
  else audio.setFade(1, 1);
}
function sitTick(dt) {
  const s = S.sit; s.t += dt;
  const left = s.total - s.t;
  $('#sitstat').textContent = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.floor(Math.max(left, 0) % 60)).padStart(2, '0')} remaining`;
  if (s.every > 0 && s.t >= s.nextBell && left > 40) { s.nextBell += s.every; audio.playNote(261.6, 0.55, 0, 0); }
  if (left < 25) {
    audio.setFade(clamp(left / 25, 0.001, 1));
    if (!s.closing && left < 15) { s.closing = true; audio.playNote(196, 0.8, 0, 0); }
  }
  if (left <= 0) sitStop(true);
}

/* ---------- sleep mode: the sound fades slowly to silence while the screen dims, then everything rests */
function sleepStart() {
  if (!binauralOK()) { askBinauralConsent(sleepStart); return; }
  focusStop(false);
  const mins = [20, 30, 45, 60, 90, 120, 240, 480][ctl.sleepdur.get()];
  if (mins > 30 && !gate('sleep')) { toast('Nights longer than 30 minutes are part of Svara Pro'); return; }
  sitStop(false); sessionStop(false);
  if (!ctl.scape.get()) { ctl.scape.set(2, true); audio.setScape(2, 0.55); }
  S.wander = false; ctl.wander.set(false, true); S.asmrAuto = false; ctl.asmrauto.set(false, true);
  audio.setHush(true); ctl.hush.set(true, true);
  const sleepy = [7, 3, 9, 10, 15, 16, 17, 18, 20].filter((x) => can('music') || GATES.style.ok(x));
  if (!sleepy.includes(audio.style)) {
    const st = pick(sleepy);
    audio.crossfadeMusic(() => { ctl.style.set(st, true); audio.setStyle(st); startMusicMode(); selectChakra(S.chakra, true); }, { fadeOut: 1.5, hold: 0.35, fadeIn: 1.8 });
  }
  audio.bpm = Math.min(audio.bpm, 40); audio.density = Math.min(audio.density, 0.26);
  S.sleep = { total: mins * 60, t: 0, last: -1, peek: 0, den0: audio.density, bpm0: audio.bpm, next: 420 + rr(0, 240) };
  keepAwake(true); toggleZen(true);
  $('#sleepbtn').textContent = 'End sleep mode'; $('#sleepq').classList.add('on'); toast(`Sleep mode \u00B7 ${mins >= 120 ? mins / 60 + ' hours' : mins + ' minutes'} \u00B7 tap the screen to peek`, 5000);
}
function sleepStop(done) {
  if (!S.sleep) return;
  S.sleep = null; $('#sleepveil').style.opacity = 0; keepAwake(false);
  audio.density = ctl.den.get(); audio.bpm = ctl.bpm.get();
  $('#sleepbtn').textContent = 'Begin sleep mode'; $('#sleepstat').textContent = ''; $('#sleepq').classList.remove('on');
  if (done) { togglePause(true); setTimeout(() => audio.setFade(1), 2300); toast('Good night', 6000); }
  else audio.setFade(1, 1);
}
/* ---------- sacred figures drift, and a line to read fades in and out, matched to the sounding chakra */
const FIG_SECS = [60, 120, 180, 300, 600];
function figTick(dt) {
  if (!ctl.fig || ctl.fig.get() !== 6) return;
  S.figT += dt;
  const every = FIG_SECS[ctl.figmin ? ctl.figmin.get() : 2] || 180;
  if (S.figT >= every) { S.figT = 0; plate.setFigure(pickAvoid(driftPoolNow(), [plate._figB])); updateStageLabel(); }
}
// The two sung tunes show their words, line by line, as the tune plays: Danny Boy (30) and Auld Lang Syne (37).
function songWords(Q) {
  if (!Q) return null;
  const list = audio.style === 30 ? Q.dannyboy : audio.style === 37 ? Q.auldlangsyne : null; if (!list || !list.length) return null;
  const at = audio.style === 30 ? audio.dannyLyricIdx : audio.tuneLyricIdx;
  return { list, idx: (((at || 0) % list.length) + list.length) % list.length };
}
function pickQuote() {
  const Q = S.quotes; if (!Q) return null;
  const LY = songWords(Q);
  if (LY) { S.dannyShownIdx = LY.idx; return LY.list[LY.idx]; }
  const curFig = plate ? plate._figB : 0;
  const isFutureMood = (curFig >= 19 && curFig <= 32) || curFig === 34 || [14, 16, 17, 18, 20, 22, 23].includes(audio.style);
  let list;
  if (S.sit || curFig === 33) list = Q.rest;
  else if (Q.newyear && computeSkyEventVec()[1] > 0.5 && Math.random() < 0.65) list = Q.newyear;
  else if (Q.future && isFutureMood && Math.random() < 0.52) list = Q.future;                                         // sci-fi / night worlds: public-domain reflections on minds, stars & machines
  else if (Q.stars && ctl.stars && ctl.stars.get() > 0.05 && Math.random() < 0.3) list = Q.stars;                    // the stars are showing: a line about them
  else if (Q.ocean && ctl.scape && /ocean|sea|wave/i.test(SCAPES[ctl.scape.get()] || '') && Math.random() < 0.4) list = Q.ocean;   // the ocean is sounding
  else if (!S.free && Math.random() < 0.65) list = Q.chakra[S.chakra] || Q.general;
  else list = Q.general;
  const fresh = list.filter((q) => !S.qSeen.includes(q.t));
  const q = pick(fresh.length ? fresh : list);
  S.qSeen = [q.t, ...S.qSeen].slice(0, 10);
  return q;
}
/* A line is always on screen while Quotes is on. When it changes, the old words lift and dissolve while the new ones
   settle in one by one, arriving warm gold and cooling to ivory; a hairline draws in under them and a glint crosses it. */
const QUOTE_EVERY = [0, 240, 60, 45];
const quoteHold = (q) => Math.max(QUOTE_EVERY[ctl.quotes ? ctl.quotes.get() : 2] || 90, 10 + q.t.split(/\s+/).length * 0.45);
function showQuote(q) {
  if (!q) return;
  const el = $('#quote');
  const leaving = el.querySelectorAll('.qline:not(.out)');
  leaving.forEach((old) => { old.classList.remove('in'); old.classList.add('out'); setTimeout(() => old.remove(), 6000); });
  const line = document.createElement('div'); line.className = 'qline';
  line.style.setProperty('--delay', leaving.length ? '1.1s' : '0s');
  const t = document.createElement('div'); t.className = 'qt';
  const words = q.t.split(/\s+/).filter(Boolean);
  words.forEach((w, i) => { if (i) t.append(' '); const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i); s.textContent = w; t.append(s); });
  const r = document.createElement('div'); r.className = 'qr'; r.style.setProperty('--i', words.length + 1);
  const b = document.createElement('div'); b.className = 'qb'; b.style.setProperty('--i', words.length + 3); b.textContent = '\u2014 ' + q.by;
  line.append(t, r, b); el.append(line);
  requestAnimationFrame(() => requestAnimationFrame(() => line.classList.add('in')));
  S.qCur = q; S.qT = 0; S.qHold = quoteHold(q);
}
function quoteTick(dt) {
  const el = $('#quote'); if (!el) return;
  const mode = ctl.quotes ? ctl.quotes.get() : 0;
  const hide = !mode || !S.quotes || S.sleep || S.sess || S.journey || (kal && kal.on && kal.current.kind === 'painting') || performance.now() < S.affUntil || document.body.classList.contains('on-splash');
  if (hide) { if (el.classList.contains('on')) { el.classList.remove('on'); S.qCur = null; } return; }
  el.classList.add('on');
  const LY = songWords(S.quotes);
  if (LY) {
    if (!S.qCur || S.dannyShownIdx !== LY.idx) {
      S.dannyShownIdx = LY.idx;
      showQuote(LY.list[LY.idx]);
    }
    return;
  }
  if (S.dannyShownIdx != null && S.dannyShownIdx >= 0) S.dannyShownIdx = -1;
  if (!S.qCur) { showQuote(pickQuote()); return; }
  if (S.paused) return;
  S.qT += dt;
  if (S.chakra !== S.qChakra) {                      // a new chakra brings its own line soon, not straight away
    if (S.qChakra >= 0 && !S.free && S.qT > 15) S.qT = Math.max(S.qT, S.qHold - 4);
    S.qChakra = S.chakra;
  }
  if (S.qT >= S.qHold) showQuote(pickQuote());
}
function sleepShift() {          // all-night variety: a gentle change every 7 to 12 minutes, never a jolt
  if (!audio.ready) return;
  const st = pickAvoid([7, 3, 9, 2, 6, 10, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29], [audio.style]);
  audio.crossfadeMusic(() => {
    ctl.style.set(st, true); audio.setStyle(st);
    if (Math.random() < 0.6) { const ins = pickAvoid([0, 4, 5, 6, 7], [audio.instrument]); ctl.inst.set(ins, true); audio.instrument = ins; }
    selectChakra((S.chakra + pick([1, 2, -1, 3]) + 7) % 7, true);
  }, { fadeOut: 3.5, hold: 0.6, fadeIn: 4.0 });
}
function sleepTick(dt) {
  const s = S.sleep; s.t += dt; if (s.peek > 0) s.peek -= dt;
  const f = clamp(s.t / s.total, 0, 1);
  const sec = Math.floor(s.t);
  if (sec !== s.last) {
    s.last = sec;
    const span = Math.min(s.total, 2700), ff = clamp((s.t - (s.total - span)) / span, 0, 1);   // long nights hold steady, then fade over the last 45 minutes
    audio.setFade(Math.max(0.0005, Math.pow(1 - ff, 1.7)));
    audio.density = Math.max(0.06, s.den0 * (1 - 0.7 * f)); audio.bpm = Math.max(30, s.bpm0 * (1 - 0.25 * f));
    if (s.t >= s.next) { s.next = s.t + rr(420, 720); sleepShift(); }
    const left = Math.max(0, s.total - s.t);
    $('#sleepstat').textContent = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} remaining`;
  }
  $('#sleepveil').style.opacity = s.peek > 0 ? 0.12 : Math.min(0.9, 0.2 + f * 1.1);
  if (f >= 1) sleepStop(true);
}
addEventListener('pointerdown', () => { if (S.sleep) S.sleep.peek = 6; });

/* ---------- daily ritual: a chakra for the day, and a quiet streak of days you listened */
const DAILY_KEY = 'svara.daily';
const DAILY_GOAL = 180;               // seconds of listening that count as a day
const WEEKDAY_CHAKRA = [6, 0, 1, 2, 3, 4, 5];   // Sunday: Crown, Monday: Root ... Saturday: Third Eye
const dayStr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const daily = (() => { try { return Object.assign({ days: [], secs: 0, date: '', streak: 0, best: 0 }, JSON.parse(localStorage.getItem(DAILY_KEY) || '{}')); } catch (e) { return { days: [], secs: 0, date: '', streak: 0, best: 0 }; } })();
const saveDaily = () => { try { localStorage.setItem(DAILY_KEY, JSON.stringify(daily)); } catch (e) { /* ignore */ } };
const dailyChakra = () => WEEKDAY_CHAKRA[new Date().getDay()];
function currentStreak() {
  // count back from today (or yesterday, if today is not done yet)
  const set = new Set(daily.days); const d = new Date(); if (!set.has(dayStr(d))) d.setDate(d.getDate() - 1);
  let n = 0; while (set.has(dayStr(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderDaily() {
  const box = $('#daily'); if (!box) return;
  const i = dailyChakra(), c = S.lore && S.lore.chakras[i], col = CHAKRA_CSS[i];
  const st = currentStreak(), done = daily.days.includes(dayStr(new Date()));
  let dots = ''; const dd = new Date(); dd.setDate(dd.getDate() - 6);
  for (let k = 0; k < 7; k++) { dots += `<i class="${daily.days.includes(dayStr(dd)) ? 'on' : ''}"></i>`; dd.setDate(dd.getDate() + 1); }
  box.style.setProperty('--c', col);
  // one quiet line: today's illuminated chakra medallion, name, streak, and a small Tune button
  box.innerHTML = `<img class="dl-med" src="img/chakra-${i}.jpg" alt="" width="34" height="34" loading="lazy"><span class="dl-k">Today</span><span class="dl-name" title="${chakraName(i)} chakra${c ? ' \u00B7 ' + c.note : ''}">${c ? c.sanskrit : chakraName(i)}</span>
    <span class="dl-sub">${st > 0 ? st + (st === 1 ? ' day' : ' days') : 'day 1'}${done ? ' \u00B7 done' : ''}</span><span class="dl-dots" aria-hidden="true">${dots}</span>`;
  const b = el('button', 'dl-go', 'Tune'); b.type = 'button'; b.setAttribute('aria-label', `Tune to today's chakra, ${chakraName(i)}`);
  b.addEventListener('click', () => { if (S.free) S.free = false; selectChakra(i, false); toast(`Today: ${chakraName(i)}`); });
  box.appendChild(b);
}
let dailySave = 0;
function dailyTick(dt) {
  if (S.paused || !audio.ready) return;
  const today = dayStr(new Date());
  if (daily.date !== today) { daily.date = today; daily.secs = 0; }
  const before = daily.secs; daily.secs += dt; dailySave += dt;
  if (before < DAILY_GOAL && daily.secs >= DAILY_GOAL && !daily.days.includes(today)) {
    daily.days.push(today); daily.days = daily.days.slice(-60);
    const st = currentStreak(); daily.streak = st; daily.best = Math.max(daily.best, st);
    saveDaily(); renderDaily();
  } else if (dailySave > 20) { dailySave = 0; saveDaily(); }
}
function setCaption(text, a) { const c = $('#caption'); if (c.textContent !== text) c.textContent = text; c.style.opacity = clamp(a, 0, 1); }
function captionTick(dt) {
  if (S.sess) {
    const lines = sessionCaption();
    S.capT += dt; if (S.capT >= 22) { S.capT = 0; S.capI = (S.capI + 1) % lines.length; }
    setCaption(lines[S.capI % lines.length], Math.min(S.capT / 3, (22 - S.capT) / 3) * 0.92);
    return;
  }
  if (!(S.sit || S.journey) || !S.lore) { if (S.capT !== 0) { S.capT = 0; setCaption('', 0); } return; }
  const idx = S.journey && S.journey.last >= 0 ? S.journey.last : S.chakra;
  if (idx !== S.capChakra) { S.capChakra = idx; S.capT = 0; S.capI = 0; }
  const lines = S.lore.chakras[idx].contemplation;
  S.capT += dt; if (S.capT >= 24) { S.capT = 0; S.capI = (S.capI + 1) % lines.length; }
  setCaption(lines[S.capI % lines.length], Math.min(S.capT / 3, (24 - S.capT) / 3) * 0.9);
}
function breathTick(dt) {
  const b = BREATHS[S.breath];
  if (!b.ph) {
    S.breathLevel = 0; S._breathPhase = '';
    $('#breath').style.opacity = 0;
    const sr = $('#breath-sr'); if (sr && sr.textContent) sr.textContent = '';
    if (audio.ready) audio.setBreathSwell(0, false);
    return;
  }
  const total = b.ph.reduce((a, p) => a + p[1], 0);
  S.breathT = (S.breathT + dt) % total;
  let t = S.breathT, acc = 0;
  for (let i = 0; i < b.ph.length; i++) {
    const [name, len, to] = b.ph[i];
    if (t < acc + len) {
      const k = (t - acc) / len; const prev = b.ph[(i + b.ph.length - 1) % b.ph.length][2];
      const e = k * k * (3 - 2 * k);
      S.breathLevel = prev + (to - prev) * (name === 'Hold' ? 0 : e);
      if (name === 'Hold') S.breathLevel = to;
      const el = $('#breath'); el.textContent = `${name}  ${Math.floor(t - acc) + 1}`; el.style.opacity = 0.35 + 0.55 * S.breathLevel;
      if (S._breathPhase !== name) { S._breathPhase = name; const sr = $('#breath-sr'); if (sr) sr.textContent = name; }
      if (audio.ready) audio.setBreathSwell(S.breathLevel, true);
      return;
    }
    acc += len;
  }
}
/* ================================================================== the zen bell: rings on the hour, with an affirmation */
const BELL_HOURS = Array.from({ length: 24 }, (_, h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`);
const FALLBACK_AFF = ['I am exactly where I need to be.', 'I breathe in calm and breathe out tension.', 'This moment is enough, and so am I.', 'Peace begins with this breath.', 'I am kind to myself today.'];
const bellSaved = (() => { try { return JSON.parse(localStorage.getItem('svara.bell') || '{}'); } catch (e) { return {}; } })();
function bellSave() { try { localStorage.setItem('svara.bell', JSON.stringify({ on: ctl.bell.get(), from: ctl.bellfrom.get(), to: ctl.bellto.get(), vol: ctl.bellvol.get(), aff: ctl.bellaff.get() })); } catch (e) { /* private mode */ } }
const bellInRange = (h, from, to) => (from <= to ? h >= from && h <= to : h >= from || h <= to);
const hourKey = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
let _bellKey = hourKey(new Date());      // loading the page mid-hour never rings
function showAffirmation() {
  const box = $('#affirm'); if (!box) return;
  const list = S.affirm && S.affirm.length ? S.affirm : FALLBACK_AFF;
  S.affSeen = S.affSeen || [];
  const t = pickAvoid(list, S.affSeen); S.affSeen = [t, ...S.affSeen].slice(0, 15);
  const h = new Date().getHours();
  $('#affirm-hour').textContent = `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
  $('#affirm-text').textContent = t;
  box.classList.add('on'); clearTimeout(S.affTO); S.affTO = setTimeout(() => box.classList.remove('on'), 15000);
  S.affUntil = performance.now() + 16500;      // no quote on top of it; a fresh line returns once it has gone
}
function ringBell(withAffirmation) {
  if (!audio.ready) { toast('Press Enter first so Svara can make sound'); return; }
  audio.playZenBell(ctl.bellvol.get());
  if (withAffirmation && ctl.bellaff.get()) showAffirmation();
}
function bellCheck() {
  if (!ctl.bell) return;
  const d = new Date(), k = hourKey(d);
  if (k === _bellKey) return;
  _bellKey = k;
  if (d.getMinutes() > 10 || !ctl.bell.get() || !bellInRange(d.getHours(), ctl.bellfrom.get(), ctl.bellto.get())) return;
  if (!audio.ready || S.paused || S.sleep || S.sit) return;
  ringBell(true);
}
setInterval(bellCheck, 4000);
document.addEventListener('visibilitychange', bellCheck);

/* ---------- Focus: binaural beats on a carrier tuned to the sounding chakra.
   Honest notes only: Svara offers these for relaxation and focus, and makes no medical claims. */
const FOCUS_GOALS = [
  { name: 'Focus Flow', label: 'Focus Flow · 12 → 8 → 10 Hz (Adaptive)', from: 12, to: 10, pro: false, contour: [[0, 12], [0.22, 12], [0.42, 8], [0.78, 8], [1.0, 10]], note: 'A moving binaural beat: 12 Hz to begin, gliding down to 8 Hz, then up to 10 Hz to finish.' },
  { name: 'Deep Focus', label: 'Deep Focus · 14 Hz', from: 12, to: 14, pro: true, note: 'For work and study. The beat settles at 14 Hz, in the low beta range.' },
  { name: 'Calm Mind', label: 'Calm Mind · 10 Hz', from: 10, to: 10, pro: false, note: 'A 10 Hz beat, in the alpha range. For reading, light work or simply unwinding.' },
  { name: 'Meditate', label: 'Meditate · 10 to 6 Hz', from: 10, to: 6, pro: true, note: 'Glides from alpha down into theta, the dreamy edge of deep meditation, over the first third of the session.' },
  { name: 'Sleep', label: 'Sleep · 6 to 2 Hz', from: 6, to: 2, pro: true, sleep: true, note: 'Glides down to a slow 2 Hz delta beat, and everything fades to silence at the end. Best in bed, with soft headphones.' },
  { name: 'Earth Resonance', label: 'Classic · Earth Resonance 7.83 Hz', from: 7.83, to: 7.83, pro: false, note: 'The Schumann resonance: the natural hum of the space between the Earth and its upper atmosphere, discovered in 1952. Many meditators like to tune to it as a way of feeling grounded. It sits where theta meets alpha, the drowsy, dreamy edge of meditation.' },
  { name: 'Alpha Calm', label: 'Classic · Alpha Calm 10.5 Hz', from: 10.5, to: 10.5, pro: true, note: 'The middle of the alpha band, the rhythm of a relaxed but awake mind, often linked with calm, light meditation and easy creativity.' },
  { name: 'Calm Focus', label: 'Classic · Calm Focus 14.1 Hz', from: 14.1, to: 14.1, pro: true, note: 'A low beta beat for still, attentive work.' },
];
const FOCUS_MINS = [25, 50, 90];
const focusCarrier = (hz) => foldHz(hz, 120, 240);       // a low, soft carrier on the chakra's own note
function focusStreak() {
  let days = []; try { days = JSON.parse(localStorage.getItem('svara-focus-days') || '[]'); } catch (e) { /* private mode */ }
  const key = (d) => d.toISOString().slice(0, 10), today = new Date();
  if (!days.includes(key(today))) days.push(key(today));
  days = days.slice(-400); try { localStorage.setItem('svara-focus-days', JSON.stringify(days)); } catch (e) { /* private mode */ }
  let n = 0; const d = new Date(today);
  while (days.includes(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function focusStart() {
  if (!binauralOK()) { askBinauralConsent(focusStart); return; }
  const g = FOCUS_GOALS[ctl.focusgoal.get()], mins = FOCUS_MINS[ctl.focusdur.get()];
  if ((g.pro || mins > 25) && !gate('focus')) return;
  if (!audio.ready) { toast('Tap Enter on the welcome screen first, to start the sound'); return; }
  sleepStop(false); sitStop(false);
  if (ctl.beat && ctl.beat.get() > 0) ctl.beat.set(0, false);       // one beat at a time: the drone's own offset steps aside
  const total = mins * 60, ramp = g.from === g.to ? 0 : total / 3;
  S.focus = { g, total, t: 0, carrier: focusCarrier(S.freq), closing: false };
  audio.focusSpeakers(ctl.focusspk.get());
  if (ctl.focusiso) audio.focusIso(ctl.focusiso.get());
  audio.focusStart(S.focus.carrier, g.from, g.to, ramp, ctl.focusvol.get(), g.contour || null, total);
  keepAwake(true); syncLooks(); countEvent('focus-' + g.name.toLowerCase().replace(/\s+/g, '-'));
  $('#focusbtn').textContent = 'End focus';
  toast(`${g.name} · ${mins} minutes${ctl.focusspk.get() ? '' : ' · headphones on'}`);
  syncMediaSession(g.name, 'Svara Focus', g.label);
}
function focusStop(done) {
  if (!S.focus) return;
  const f = S.focus; S.focus = null;
  audio.focusStop(done ? 6 : 2); keepAwake(false); syncLooks();
  $('#focusbtn').textContent = 'Begin focus'; $('#focusstat').textContent = '';
  if (done) {
    if (f.g.sleep) {
      togglePause(true); audio.setFade(1);
      toast('Good night · sleep session complete', 6000);
    } else {
      audio.playNote(196, 0.7, 0, 0);
      const n = focusStreak();
      toast(`Focus complete · ${Math.round(f.total / 60)} minutes${n > 1 ? ` · ${n}-day streak` : ''}`, 4200);
    }
  } else if (f.g.sleep) {
    audio.setFade(1);
  }
}
function focusTick(dt) {
  const f = S.focus; f.t += dt;
  const left = f.total - f.t, mm = (s) => `${Math.floor(Math.max(s, 0) / 60)}:${String(Math.floor(Math.max(s, 0) % 60)).padStart(2, '0')}`;
  let stage = '';
  if (f.g.contour) {
    const p = clamp(f.t / Math.max(1, f.total), 0, 1);
    stage = p < 0.25 ? ' · Crisp entry' : p < 0.80 ? ' · Deep creative flow' : ' · Calm exit';
  }
  $('#focusstat').textContent = `${f.g.name}${stage} · ${audio.focusBeatNow().toFixed(2)} Hz beat on ${f.carrier.toFixed(1)} Hz · ${mm(left)} remaining`;
  if (!f.closing && left < 60) { f.closing = true; audio.focusLevel(0, 50); }
  if (f.g.sleep && left < 120) audio.setFade(clamp(left / 120, 0.001, 1));
  if (left <= 0) focusStop(true);
}
function focusTestEars() {
  if (!audio.ready) { toast('Tap Enter on the welcome screen first, to start the sound'); return; }
  audio.playDryEarTest(-1);
  toast('Left ear…', 1200);
  setTimeout(() => { audio.playDryEarTest(1); toast('…right ear. If they swapped, turn your headphones round.', 3200); }, 1300);
}
{
  // Calm: today's chakra on one quiet line, then every practice as a named section you can open
  const p = pageEls[2];
  const dcard = el('div', 'daily'); dcard.id = 'daily'; p.appendChild(dcard);

  let f = fold(p, 'Sleep mode', false, 'The sound fades to silence and the screen dims');
  note(f, 'Drift off to a soundscape. The sound fades slowly to silence, the screen dims, and everything rests when the time is up.');
  select(f, 'sleepdur', null, ['20 min', '30 min', '45 min', '60 min', '90 min', '2 hours', '4 hours', '8 hours (all night)'], 1, () => {});
  const slb = button(f, 'Begin sleep mode', 'gold', () => { S.sleep ? sleepStop(false) : sleepStart(); }); slb.id = 'sleepbtn';
  const sls = el('div', 'small'); sls.id = 'sleepstat'; f.appendChild(sls);

  f = fold(p, 'Focus · binaural beats', false, 'A slow beat between the ears, for headphones', 'focus-sec');
  note(f, 'A slow beat your mind hears between two tones, one in each ear, tuned to the chakra you have chosen. Put on headphones; on speakers, switch on speaker mode.');
  select(f, 'focusgoal', null, FOCUS_GOALS.map((g) => g.label), 0, (v) => { $('#focusnote').textContent = FOCUS_GOALS[v].note; });
  const fn = note(f, FOCUS_GOALS[0].note); fn.id = 'focusnote';
  select(f, 'focusdur', null, FOCUS_MINS.map((m) => m + ' min'), 0, () => {});
  slider(f, 'focusvol', 'Beat level', 0, 1, 0.01, 0.5, (v) => Math.round(v * 100) + '%', (v) => { if (S.focus) audio.focusLevel(v, 0.6); });
  toggle(f, 'focusspk', 'No headphones: speaker mode', false, (v) => audio.focusSpeakers(v));
  toggle(f, 'focusiso', 'Isochronic pulse (works on speakers)', false, (v) => audio.focusIso(v));
  const frow = el('div', 'row'); f.appendChild(frow);
  const fb = button(frow, 'Begin focus', 'gold', () => { S.focus ? focusStop(false) : focusStart(); }); fb.id = 'focusbtn';
  button(frow, 'Test left and right', '', focusTestEars);
  const fs = el('div', 'small'); fs.id = 'focusstat'; f.appendChild(fs);
  const fd = el('div', 'small', 'Svara is for relaxation and focus. It is not a medical treatment, and these frequencies are not shown to heal the body. Do not use it while driving; if you have epilepsy, ask your doctor first.'); fd.style.opacity = '.7'; f.appendChild(fd);

  f = fold(p, 'Voyage · 45-minute chapter arc', false, 'Dusk → Deep Night → First Light across five worlds', 'voyage-sec');
  note(f, 'A continuous 45-minute musical and visual arc. Gradually thins density and crossfades worlds using Svara\u2019s 3-second velvet transitions.');
  const vbt = button(f, 'Begin 45-minute voyage', 'gold', () => { S.voyage ? voyageStop(false) : voyageStart(); }); vbt.id = 'voyagebtn';
  const vst = el('div', 'small'); vst.id = 'voyagestat'; f.appendChild(vst);

  f = fold(p, 'Sunrise wake-up ritual', false, 'Gentle 15-minute rose-gold dawn alarm from silence', 'sunrise-sec');
  note(f, 'Rest in darkened stillness. Fifteen minutes before your chosen time, the sky warms slowly from midnight into morning light as soft dawn music swells imperceptibly from silence.');
  const stLab = el('label', 'small', 'Wake time'); stLab.setAttribute('for', 'sunrise-time'); f.appendChild(stLab);
  const stIn = el('input', 'time-in'); stIn.type = 'time'; stIn.id = 'sunrise-time'; stIn.value = '07:00'; f.appendChild(stIn);
  select(f, 'sunmood', null, ['Raga Dawn · gentle morning stream', 'Morning Clarity · sunlit pentatonic', 'Nine Quiet Rooms · courtyard bell piano'], 0, () => {});
  const srow = el('div', 'row'); f.appendChild(srow);
  const sunb = button(srow, 'Arm sunrise ritual', 'gold', () => { S.sunrise ? sunriseStop(false) : sunriseStart(false); }); sunb.id = 'sunrisebtn';
  button(srow, 'Preview 20s dawn', '', () => { if (S.sunrise) sunriseStop(false); sunriseStart(true); });
  const sunst = el('div', 'small'); sunst.id = 'sunrisestat'; f.appendChild(sunst);

  f = fold(p, 'Quiet work cycle', false, 'Calm deep-work intervals with bronze singing-bowl bells', 'pomo-sec');
  note(f, 'Stay in deep flow without noisy ticking clocks. A single warm Zen singing bowl announces each quiet rest interval and gently invites you back.');
  select(f, 'pomocyc', null, ['25 min focus · 5 min rest', '45 min focus · 10 min rest', '50 min focus · 10 min rest', '90 min focus · 15 min rest'], 0, () => {});
  toggle(f, 'pomoloop', 'Continue cycling automatically', true, () => {});
  toggle(f, 'pomohg', 'Auto-sync Sandglass (24K Gold focus ↔ Silver Moon-Dust rest)', true, () => {});
  const pomob = button(f, 'Begin work cycle', 'gold', () => { S.pomo ? pomoStop(false) : pomoStart(); }); pomob.id = 'pomobtn';
  const pomos = el('div', 'small'); pomos.id = 'pomostat'; f.appendChild(pomos);

  f = fold(p, 'Sandglass timer', false, 'Fine-grained glass hourglass — 10 to 60 min or custom', 'hg-sec');
  note(f, 'Watch fine sand gather grain by grain over any sky or sacred figure. Double-tap directly on the glass to flip it; a warm singing bowl sounds when the last grain falls.');
  select(f, 'hgdur', 'Duration', ['10 min', '15 min', '30 min', '45 min', '60 min', 'Custom (minutes)', '1 min (quick preview)'], 2, (v) => {
    const cw = $('#hg-custom-wrap'); if (cw) cw.hidden = (v !== 5);
  });
  const hgCw = el('div', 'row'); hgCw.id = 'hg-custom-wrap'; hgCw.hidden = true; hgCw.style.alignItems = 'center'; hgCw.style.gap = '10px';
  const hgCl = el('label', 'small', 'Minutes (1–180)'); hgCl.setAttribute('for', 'hg-custom'); hgCw.appendChild(hgCl);
  const hgCi = el('input', 'time-in'); hgCi.type = 'number'; hgCi.id = 'hg-custom'; hgCi.min = '1'; hgCi.max = '180'; hgCi.value = '20'; hgCi.style.maxWidth = '92px'; hgCw.appendChild(hgCi);
  f.appendChild(hgCw);
  select(f, 'hgstyle', 'Hourglass style', ['Heirloom Brass & 24K Gold', 'Obsidian & Silver Moon-Dust', 'Kyoto Cedar & Rose-Gold Quartz', 'Celestial Sapphire & Stardust'], 0, () => { hgSyncReadout(); });
  toggle(f, 'hgnum', 'Show quiet countdown below glass', true, () => { hgSyncReadout(); });
  const hgrow = el('div', 'row'); f.appendChild(hgrow);
  const hgb = button(hgrow, 'Start sandglass', 'gold', () => { S.hg ? hgStop(false) : hgStart(); }); hgb.id = 'hgbtn';
  const hgf = button(hgrow, 'Flip glass', '', () => { hgFlip(); }); hgf.id = 'hgflip';
  const hgs = el('div', 'small'); hgs.id = 'hgstat'; f.appendChild(hgs);

  f = fold(p, 'Guided sessions', false, 'Grounding, sleep, and a session for each chakra', 'sess-sec');
  select(f, 'session', null, SESSIONS.map((q) => q.name), 0, (v) => { $('#sessblurb').textContent = SESSIONS[v].blurb; });
  const sbl = note(f, SESSIONS[0].blurb); sbl.id = 'sessblurb';
  const sbt = button(f, 'Begin session', 'gold', () => { S.sess ? sessionStop(false) : sessionStart(ctl.session.get()); }); sbt.id = 'sessbtn';
  const sst = el('div', 'small'); sst.id = 'sessstat'; f.appendChild(sst);

  f = fold(p, 'Chakra journey', false, 'Rise through all seven tones', 'journey-sec');
  note(f, 'A guided ascent through all seven chakras with slow glissandi between each tone. Contemplations appear below the plate.');
  select(f, 'jdur', null, ['30 s per chakra', '60 s per chakra', '180 s per chakra'], 1, () => {});
  const jb = button(f, 'Begin journey', 'gold', () => { if (!gate('journey')) return; S.journey ? stopJourney() : startJourney(); }); jb.id = 'jbtn'; jb.dataset.lock = 'journey';
  const js = el('div', 'small'); js.id = 'jstat'; f.appendChild(js);

  f = fold(p, 'Breath guide', false, 'Eyes-closed Living Breath filter (1.8 ↔ 3.6 kHz) + visual swell');
  note(f, 'Swells the plate, bezel glow, and an eyes-closed Living Breath acoustic filter (1.8 kHz ↔ 3.6 kHz) across both pad and rain bed in exact inhale/exhale sync.');
  select(f, 'breath', null, BREATHS.map((b) => b.label), 0, (v) => { S.breath = v; S.breathT = 0; });

  f = fold(p, 'Stillness timer', false, 'Sit with the plate, with bells to mark the time');
  note(f, 'Sit with the plate. A bowl opens the session, soft bells can mark the time, and the sound fades into silence at the end.');
  select(f, 'sitdur', null, ['5 min', '10 min', '15 min', '20 min', '30 min', '45 min', '60 min'], 3, () => {});
  select(f, 'sitbell', null, ['No interval bells', 'Bell every 5 min', 'Bell every 10 min'], 0, () => {});
  const sb = button(f, 'Begin stillness', 'gold', () => { S.sit ? sitStop(false) : sitStart(); }); sb.id = 'sitbtn';
  const ss = el('div', 'small'); ss.id = 'sitstat'; f.appendChild(ss);

  f = fold(p, 'Zen bell', false, 'A bell and an affirmation on the hour');
  note(f, 'A clear bell rings on the hour, with a positive affirmation on the screen. Svara has to be open for it to ring.');
  toggle(f, 'bell', 'Ring the zen bell on the hour', bellSaved.on === true, bellSave);
  select(f, 'bellfrom', 'From', BELL_HOURS, bellSaved.from != null ? bellSaved.from : 8, bellSave);
  select(f, 'bellto', 'Until (the last bell)', BELL_HOURS, bellSaved.to != null ? bellSaved.to : 22, bellSave);
  slider(f, 'bellvol', 'Bell volume', 0.1, 1, 0.01, bellSaved.vol != null ? bellSaved.vol : 0.8, (v) => Math.round(v * 100) + '%', bellSave);
  toggle(f, 'bellaff', 'Show an affirmation with each bell', bellSaved.aff !== false, bellSave);
  button(f, 'Ring the bell now', 'gold', () => ringBell(true));
}

/* ---------- Studio page */
const PRESET_KEY = 'atelier.web.presets';
function getState() {
  const o = {}; Object.keys(ctl).forEach((k) => { if (!['scene', 'fluidmode', 'bell', 'bellfrom', 'bellto', 'bellvol', 'bellaff', 'session', 'jdur', 'sitdur', 'sitbell', 'sleepdur', 'theme', 'looplen', 'pourkind', 'poursec'].includes(k)) o[k] = ctl[k].get(); });
  o.chakra = S.chakra; o.free = S.free; o.v = 1; return o;
}
function cleanState(raw, preview) {
  // a share link is untrusted input: keep only known controls with plain numbers or booleans
  const o = {}; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return o;
  for (const k of Object.keys(raw)) {
    if (k !== 'chakra' && k !== 'free' && !Object.prototype.hasOwnProperty.call(ctl, k)) continue;
    const v = raw[k];
    if (typeof v === 'number' && Number.isFinite(v)) o[k] = v; else if (typeof v === 'boolean') o[k] = v; else continue;
    const g = GATES[k];
    if (g && !can(g.f) && !g.ok(o[k])) { if (preview && PASSABLE.includes(k)) SHARE_PASS[k] = o[k]; else delete o[k]; }
  }
  for (const k of Object.keys(GONE)) if (GONE[k].includes(o[k])) o[k] = SWAP[k][o[k]];     // an old link may ask for a retired sound
  if ('scene' in o && SCENES[o.scene] && SCENES[o.scene].off) delete o.scene;
  if ('style' in o && !can('music') && !GATES.style.ok(o.style)) delete o.style;
  if ('chakra' in o) o.chakra = Math.max(0, Math.min(6, Math.round(o.chakra)));
  return o;
}
function applyState(o) {
  o = cleanState(o);
  Object.keys(o).forEach((k) => { if (ctl[k] && k !== 'freq') ctl[k].set(o[k], false); });
  if (o.free) { ctl.freq.set(o.freq, true); S.free = true; applyFrequency(o.freq, false); setReadout(o.freq, 'Free Sweep', 'Continuous acoustic resonance'); setOrbs(); }
  else if (o.style > 0) { S.free = false; selectChakra(o.chakra, true); }   // keep the shared chakra and its pitch, with music on too
  else selectChakra(o.chakra, true);
}
const loadPresets = () => { try { return JSON.parse(localStorage.getItem(PRESET_KEY) || '{}'); } catch (e) { return {}; } };
function refreshPresets() {
  const names = Object.keys(loadPresets()); const s = ctl.preset.el; s.innerHTML = '';
  if (!names.length) { const o = el('option'); o.value = ''; o.textContent = '(nothing saved yet)'; s.appendChild(o); }
  names.forEach((n) => { const o = el('option'); o.value = n; o.textContent = n; s.appendChild(o); });
}
function download(blob, name) {
  if (!blob) { toast('Could not prepare file on this browser'); return; }
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
}
async function capturePng() {
  if (!gate('export') || !plate || S.capturing) return;
  S.capturing = true; plate.preserveGas = true;
  try {
    plate.forceSize = [3840, 2160]; plate.panelShift = 0; plate.panelShiftY = 0; plate.topShift = 0; plate.frame(0.0001);
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
    download(blob, `svara_${Math.round(S.freq)}Hz_${Date.now()}.png`);
    if (blob) toast('Saved a 4K still');
  } finally {
    plate.forceSize = null; plate.preserveGas = false; S.capturing = false; updatePanelShift(true);
  }
}
async function captureVideo() {
  if (!gate('export') || !plate) return;
  if (!audio.ready) { toast('Tap Enter first so Svara can record sound and light'); return; }
  if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) { toast('Video postcards are not supported in this browser'); return; }
  if (S.vidRec) return;
  const source = kal && kal.on ? kal.record(true) : canvas;
  const vStream = source.captureStream(30);
  const tracks = [...vStream.getVideoTracks(), ...(audio.recDest ? audio.recDest.stream.getAudioTracks() : [])];
  const combined = new MediaStream(tracks);
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const chunks = [];
  let rec;
  try { rec = mime ? new MediaRecorder(combined, { mimeType: mime }) : new MediaRecorder(combined); } catch (e) { if (kal) kal.record(false); toast('Video recording is unavailable here'); return; }
  S.vidRec = rec;
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    S.vidRec = null; if (kal) kal.record(false);
    vStream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: rec.mimeType || mime || 'video/webm' });
    const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    download(blob, `svara_postcard_${Math.round(S.freq)}Hz_${Date.now()}.${ext}`);
    toast('6-second video postcard saved');
  };
  audio.recFade(6); rec.start();
  toast('Recording 6-second postcard…', 6200);
  setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 6000);
}

/* ---------- 15-second Vertical Reel (9:16) social exporter with Heirloom Collector Frame & minimal gold watermark */
const _uiImgCache = {};
function loadUiImg(src) {
  if (_uiImgCache[src]) return _uiImgCache[src];
  return (_uiImgCache[src] = new Promise((res) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => res(im); im.onerror = () => res(null);
    im.src = src;
  }));
}
async function captureReel() {
  if (!gate('export') || !plate) return;
  if (!audio.ready) { toast('Tap Enter first so Svara can record sound and light'); return; }
  if (typeof MediaRecorder === 'undefined') { toast('Video recording is not supported in this browser'); return; }
  if (S.vidRec) return;
  const W = 720, H = 1280;
  const off = el('canvas'); off.width = W; off.height = H;
  const g = off.getContext('2d');
  const SERIF = '"Cormorant Garamond","Palatino Linotype",Palatino,Georgia,serif';
  const frameImg = await loadUiImg('img/collector-frame-gold.jpg');
  let alive = true;
  const source = kal && kal.on ? kal.record(true, 9 / 16) : canvas;
  const drawFrame = () => {
    if (!alive) return;
    const sw = source.width || 1280, sh = source.height || 720;
    const targetAspect = W / H, srcAspect = sw / sh;
    let sx = 0, sy = 0, cw = sw, ch = sh;
    if (srcAspect > targetAspect) { cw = sh * targetAspect; sx = (sw - cw) * 0.5; }
    else { ch = sw / targetAspect; sy = (sh - ch) * 0.5; }
    g.drawImage(source, sx, sy, cw, ch, 0, 0, W, H);
    // Heirloom 24K brushed-gold filigree collector border + astrolabe ticks baked subtly onto every 9:16 reel frame
    if (frameImg) {
      g.save();
      g.globalCompositeOperation = 'screen';
      g.globalAlpha = 0.72;
      g.drawImage(frameImg, 0, 0, W, H);
      g.restore();
    }
    // Subtle dark gradient veil at bottom for crisp minimal Quiet Luxury watermark
    const grd = g.createLinearGradient(0, H - 150, 0, H);
    grd.addColorStop(0, 'rgba(7,8,11,0)'); grd.addColorStop(1, 'rgba(7,8,11,0.58)');
    g.fillStyle = grd; g.fillRect(0, H - 150, W, 150);
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(214,178,94,0.92)'; g.font = `400 19px ${SERIF}`;
    try { g.letterSpacing = '3px'; } catch (e) { /* ignore */ }
    g.fillText('SVARA  ·  SOOTHING SOUNDS YOU CAN SEE', W / 2, H - 46);
    requestAnimationFrame(drawFrame);
  };
  drawFrame();
  const vStream = off.captureStream(30);
  const tracks = [...vStream.getVideoTracks(), ...(audio.recDest ? audio.recDest.stream.getAudioTracks() : [])];
  const combined = new MediaStream(tracks);
  const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const chunks = [];
  let rec;
  try { rec = mime ? new MediaRecorder(combined, { mimeType: mime }) : new MediaRecorder(combined); } catch (e) { alive = false; if (kal) kal.record(false); toast('Reel recording is unavailable here'); return; }
  S.vidRec = rec;
  const rb = $('#reelbtn');
  if (rb) rb.textContent = 'Recording 15s reel…';
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  rec.onstop = () => {
    alive = false; S.vidRec = null; if (kal) kal.record(false);
    if (rb) rb.textContent = '15-second vertical reel (9:16)';
    vStream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(chunks, { type: rec.mimeType || mime || 'video/webm' });
    const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
    download(blob, `svara_reel_9x16_${Date.now()}.${ext}`);
    toast('15-second vertical reel saved (9:16)');
  };
  audio.recFade(15); rec.start();
  toast('Recording 15-second 9:16 vertical reel…', 15200);
  setTimeout(() => { if (rec.state !== 'inactive') rec.stop(); }, 15000);
}

/* ---------- Long-Form "Voyage Chapters" Engine (45-min Dusk -> Deep Night -> First Light arc) */
const VOYAGE_CHAPTERS = [
  { name: 'I · Dusk Arrival', secs: 540, fig: 26, style: 17, scale: 4, scape: 2, scapevol: 0.34, chakra: 4, den: 0.36, bpm: 48, hush: false },
  { name: 'II · Departure Lounge', secs: 540, fig: 25, style: 16, scale: 4, scape: 9, scapevol: 0.32, chakra: 3, den: 0.30, bpm: 46, hush: true },
  { name: 'III · Above the Clouds', secs: 540, fig: 32, style: 22, scale: 4, scape: 7, scapevol: 0.38, chakra: 5, den: 0.24, bpm: 40, hush: true },
  { name: 'IV · Deep Winter Stillness', secs: 540, fig: 29, style: 24, scale: 5, scape: 9, scapevol: 0.26, chakra: 6, den: 0.20, bpm: 36, hush: true },
  { name: 'V · First Light in Kyoto', secs: 540, fig: 33, style: 21, scale: 0, scape: 9, scapevol: 0.44, chakra: 3, den: 0.24, bpm: 42, hush: true },
];
function voyageApplyChapter(ch) {
  audio.crossfadeMusic(() => {
    ctl.mscale.set(ch.scale, true); audio.scaleIdx = ch.scale;
    ctl.den.set(ch.den, true); audio.density = ch.den;
    ctl.bpm.set(ch.bpm, true); audio.bpm = ch.bpm;
    ctl.hush.set(ch.hush, true); audio.setHush(ch.hush);
    ctl.scape.set(ch.scape, true); audio.setScape(ch.scape, ch.scapevol); ctl.scapevol.set(ch.scapevol, true);
    ctl.style.set(ch.style, true); audio.setStyle(ch.style);
    selectChakra(ch.chakra, true);
    if (plate) { plate.setFigure(ch.fig); audio.setHorizonFig(ch.fig); updateStageLabel(); }
  }, { fadeOut: 3.0, hold: 0.6, fadeIn: 3.5 });
  toast(`Voyage · ${ch.name}`, 3600);
}
function voyageStart() {
  if (!audio.ready) { toast('Tap Enter first to begin a voyage'); return; }
  S.voyage = { i: 0, t: 0, total: VOYAGE_CHAPTERS.reduce((s, c) => s + c.secs, 0) };
  S.wander = false; if (ctl.wander) ctl.wander.set(false, true);
  keepAwake(true);
  const b = $('#voyagebtn'); if (b) b.textContent = 'End voyage';
  voyageApplyChapter(VOYAGE_CHAPTERS[0]);
}
function voyageStop(done) {
  if (!S.voyage) return;
  S.voyage = null; keepAwake(false);
  const b = $('#voyagebtn'); if (b) b.textContent = 'Begin 45-minute voyage';
  const st = $('#voyagestat'); if (st) st.textContent = '';
  if (done) toast('45-minute Voyage complete · resting gently', 5000);
}
function voyageTick(dt) {
  const VY = S.voyage; if (!VY) return;
  VY.t += dt;
  const ch = VOYAGE_CHAPTERS[VY.i];
  const st = $('#voyagestat');
  if (st) {
    const left = Math.max(0, ch.secs - VY.t);
    const mm = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    st.textContent = `${ch.name} (${VY.i + 1}/5) · ${mm} until next chapter`;
  }
  if (VY.t >= ch.secs) {
    VY.i++; VY.t = 0;
    if (VY.i >= VOYAGE_CHAPTERS.length) voyageStop(true);
    else voyageApplyChapter(VOYAGE_CHAPTERS[VY.i]);
  }
}

/* ---------- Gallery / TV Ambient Display Mode (Shift + F): pure museum screen + Wake Lock + 4-min large serif quotes */
/* Showing Svara on a TV. A web page cannot push itself to a Chromecast without Google's Cast kit and a registered receiver,
   so this gives the steps for the device in hand (casting the tab carries the sound too) and then starts the calm TV mode. */
function openCast() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const mac = /Macintosh/.test(ua) && !ios, android = /Android/.test(ua), chromium = /Chrome|Chromium|Edg\//.test(ua) && !ios;
  const steps = [];
  if (ios) steps.push(['iPhone or iPad, to an Apple TV or an AirPlay TV', 'Open Control Centre, tap Screen Mirroring, and choose your TV. The sound comes with it.']);
  else if (android) steps.push(['Android, to a Chromecast or Google TV', 'In Chrome, open the \u22EE menu, choose Cast, and pick your TV. The sound comes with it.']);
  else if (chromium) steps.push(['Chrome or Edge, to a Chromecast, Google TV or Cast-ready TV', 'Open the \u22EE menu, choose Cast, save and share, then Cast. Pick your TV, and under Sources choose Cast tab. The sound comes with it.']);
  if (mac) steps.push(['Safari on a Mac, to an Apple TV or AirPlay TV', 'Click Control Centre in the menu bar, choose Screen Mirroring, and pick your TV.']);
  if (!ios && !android) steps.push(['On the TV itself', 'Open the TV\u2019s web browser and go to ' + location.host + '. Press Enter, then Gallery / TV mode.']);
  else steps.push(['On the TV itself', 'Open the TV\u2019s web browser and go to ' + location.host + '.']);
  const body = $('#cast-body'); body.innerHTML = '<p>Svara shows whatever you are looking at and hearing. Start casting, then choose <b>Start TV mode</b> here to clear the screen for the room.</p>';
  steps.forEach(([h, t]) => { body.appendChild(el('h3', '', h)); body.appendChild(el('p', '', t)); });
  body.appendChild(el('p', 'small', 'Tip: turn the TV\u2019s volume up and the computer\u2019s down. Pictures keep their whole frame on the big screen.'));
  openModal($('#cast'), $('#cast-go'));
}
function toggleGalleryMode(force) {
  const on = force != null ? !!force : !S.galleryMode;
  S.galleryMode = on;
  document.body.classList.toggle('gallery', on);
  if (on) {
    S._galPrevQuotes = ctl.quotes ? ctl.quotes.get() : 2;
    if (ctl.quotes) ctl.quotes.set(1, false);   // Slowly: every 4 minutes
    toggleZen(true);
    keepAwake(true);
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    toast('Gallery / TV mode · press Esc or Shift+F to exit', 2400);
  } else {
    if (S._galPrevQuotes != null && ctl.quotes) ctl.quotes.set(S._galPrevQuotes, false);
    keepAwake(false);
    toggleZen(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  }
}

/* ---------- Sunrise Wake-Up Ritual (Gentle 15-min Rose-Gold Dawn Alarm) */
const SUNRISE_MOODS = [
  { name: 'Raga Dawn', style: 12, inst: 6, scale: 0, scape: 6, scapevol: 0.44, chakra: 4, fig: 33 },
  { name: 'Morning Clarity', style: 1, inst: 6, scale: 0, scape: 3, scapevol: 0.42, chakra: 2, fig: 28 },
  { name: 'Nine Quiet Rooms', style: 27, inst: 2, scale: 0, scape: 9, scapevol: 0.36, chakra: 3, fig: 33 },
];
function sunriseStart(preview = false) {
  if (!audio.ready) { toast('Tap Enter first so Svara can wake you with sound'); return; }
  const tVal = ($('#sunrise-time')?.value || '07:00').split(':');
  const now = new Date();
  let targetMs;
  let rampSecs;
  if (preview) {
    rampSecs = 20;
    targetMs = Date.now() + 20000;
  } else {
    const wake = new Date(now);
    wake.setHours(parseInt(tVal[0] || '7', 10), parseInt(tVal[1] || '0', 10), 0, 0);
    if (wake.getTime() <= now.getTime() + 60000) wake.setDate(wake.getDate() + 1);
    targetMs = wake.getTime();
    rampSecs = 900; // 15-minute rose-gold dawn
  }
  S.sunrise = { targetMs, rampSecs, preview, startedDawn: false, mood: SUNRISE_MOODS[ctl.sunmood ? ctl.sunmood.get() : 0] };
  S.sunrisePrevVol = ctl.vol ? ctl.vol.get() : 0.75;
  audio.setFade(0.001);
  if (plate) plate.day = 0;
  const sv = $('#sleepveil'); if (sv) sv.style.opacity = preview ? '0.68' : '0.92';
  keepAwake(true);
  const b = $('#sunrisebtn'); if (b) b.textContent = 'Disarm sunrise';
  toast(preview ? 'Previewing 20-second rose-gold dawn…' : `Sunrise armed for ${$('#sunrise-time')?.value || '07:00'} · resting in stillness`, 3200);
}
function sunriseStop(done) {
  if (!S.sunrise) return;
  const was = S.sunrise; S.sunrise = null;
  keepAwake(false);
  const sv = $('#sleepveil'); if (sv) sv.style.opacity = '0';
  audio.setFade(1);
  const b = $('#sunrisebtn'); if (b) b.textContent = 'Arm sunrise ritual';
  const st = $('#sunrisestat'); if (st) st.textContent = '';
  if (done) {
    audio.playZenBell(0.75);
    toast(`Good morning · ${was.mood.name}`, 5500);
  }
}
function sunriseTick() {
  const sr = S.sunrise; if (!sr) return;
  const leftSec = (sr.targetMs - Date.now()) / 1000;
  const st = $('#sunrisestat');
  if (leftSec > sr.rampSecs) {
    const hrs = Math.floor(leftSec / 3600), mins = Math.floor((leftSec % 3600) / 60);
    if (st) st.textContent = `Resting until dawn begins · ${hrs ? hrs + 'h ' : ''}${mins}m to wake`;
    return;
  }
  if (!sr.startedDawn) {
    sr.startedDawn = true;
    const m = sr.mood;
    audio.crossfadeMusic(() => {
      ctl.style.set(m.style, true); audio.setStyle(m.style);
      ctl.inst.set(m.inst, true); audio.instrument = m.inst;
      ctl.mscale.set(m.scale, true); audio.scaleIdx = m.scale;
      ctl.scape.set(m.scape, true); audio.setScape(m.scape, m.scapevol);
      selectChakra(m.chakra, true);
      if (plate) plate.setFigure(m.fig);
    }, { fadeOut: 1.0, hold: 0.2, fadeIn: 2.0 });
  }
  const u = clamp(1 - leftSec / sr.rampSecs, 0, 1);
  const smooth = u * u * (3 - 2 * u);
  if (plate) plate.day = smooth;
  const sv = $('#sleepveil'); if (sv) sv.style.opacity = String(clamp((1 - smooth) * (sr.preview ? 0.68 : 0.92), 0, 0.92));
  audio.setFade(0.02 + 0.98 * smooth * smooth);
  if (st) st.textContent = `Dawn breaking · ${Math.round(smooth * 100)}% light · ${Math.max(0, Math.ceil(leftSec))} s`;
  if (leftSec <= 0) sunriseStop(true);
}

/* ---------- Quiet Focus Work-Cycle Bell (Pomodoro Without Clutter) + Sandglass Auto-Sync */
const POMO_DEFS = [[25, 5], [45, 10], [50, 10], [90, 15]];
function hgSyncFromPomo(secs, styleIdx, label, doFlip) {
  if (ctl.hgstyle) ctl.hgstyle.set(styleIdx, true);
  if (!S.hg || !doFlip) {
    S.hg = { total: secs, t: 0, done: false, op: S.hg ? S.hg.op : 0, flipT: 0, flipDur: 1.05, flipped: false, pomoSync: true, phaseLabel: label, curStyle: styleIdx };
    S.hgLastStyle = styleIdx;
    S.hgFlow = 0.65;
    const b = $('#hgbtn'); if (b) b.textContent = 'Put glass away';
    hgSyncReadout();
    return;
  }
  S.hg.pomoSync = true;
  S.hg.done = false;
  S.hg.pendingTotal = secs;
  S.hg.pendingStyle = styleIdx;
  S.hg.pendingLabel = label;
  if (S.reduce) {
    S.hg.total = secs; S.hg.t = 0; S.hg.curStyle = styleIdx; S.hg.phaseLabel = label; S.hg.flipT = 0;
  } else {
    S.hg.flipT = 0.001; S.hg.flipped = false;
  }
  S.hgFlow = 0.85;
  hgSyncReadout();
}
function pomoStart() {
  if (!audio.ready) { toast('Tap Enter first so the bronze singing bowl can ring'); return; }
  const [w, r] = POMO_DEFS[ctl.pomocyc ? ctl.pomocyc.get() : 0];
  S.pomo = { phase: 'work', workSec: w * 60, restSec: r * 60, left: w * 60, rounds: 1, savedDen: ctl.den ? ctl.den.get() : 0.4, syncHg: !ctl.pomohg || ctl.pomohg.get() };
  keepAwake(true);
  const b = $('#pomobtn'); if (b) b.textContent = 'End work cycle';
  if (S.pomo.syncHg) hgSyncFromPomo(w * 60, 0, 'Focus · 24K Gold', false);
  audio.playZenBell(0.55);
  toast(`Quiet focus · ${w} minutes`, 2800);
}
function pomoStop(done) {
  if (!S.pomo) return;
  const pm = S.pomo; S.pomo = null;
  if (ctl.den && pm.savedDen != null) { ctl.den.set(pm.savedDen, true); audio.density = pm.savedDen; }
  if (S.hg && S.hg.pomoSync) hgStop(false);
  keepAwake(false);
  const b = $('#pomobtn'); if (b) b.textContent = 'Begin work cycle';
  const st = $('#pomostat'); if (st) st.textContent = '';
  if (done) toast('Work cycle complete · well done', 4000);
}
function pomoTick(dt) {
  const pm = S.pomo; if (!pm) return;
  pm.left -= dt;
  const st = $('#pomostat');
  if (st) {
    const mm = `${Math.floor(Math.max(0, pm.left) / 60)}:${String(Math.floor(Math.max(0, pm.left) % 60)).padStart(2, '0')}`;
    st.textContent = `${pm.phase === 'work' ? 'Deep focus' : 'Quiet rest'} (cycle ${pm.rounds}) · ${mm} remaining`;
  }
  if (pm.left <= 0) {
    if (pm.phase === 'work') {
      pm.phase = 'rest'; pm.left = pm.restSec;
      audio.playZenBell(0.8);
      if (ctl.den) { const d = Math.max(0.14, pm.savedDen * 0.5); ctl.den.set(d, true); audio.density = d; }
      if (pm.syncHg) hgSyncFromPomo(pm.restSec, 1, 'Rest · Silver Moon-Dust', true);
      toast(`Focus complete · ${Math.round(pm.restSec / 60)} minutes of stillness`, 6000);
    } else if (ctl.pomoloop && ctl.pomoloop.get()) {
      pm.phase = 'work'; pm.left = pm.workSec; pm.rounds++;
      audio.playNote(audio.scaleHz(4, 1), 0.55, 3, 0, false);
      if (ctl.den) { ctl.den.set(pm.savedDen, true); audio.density = pm.savedDen; }
      if (pm.syncHg) hgSyncFromPomo(pm.workSec, 0, 'Focus · 24K Gold', true);
      toast(`Cycle ${pm.rounds} · returning gently to focus`, 4000);
    } else {
      audio.playZenBell(0.75);
      pomoStop(true);
    }
  }
}

/* ---------- Fine-Grained GPU Sandglass Hour Timer (10..60 min or Custom, 4 heirloom styles) */
const HG_MINS = [10, 15, 30, 45, 60, 0, 1];
const HG_STYLES = ['Heirloom Brass & 24K Gold', 'Obsidian & Silver Moon-Dust', 'Kyoto Cedar & Rose-Gold Quartz', 'Celestial Sapphire & Stardust'];
function hgFmt(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` : `${m}:${String(r).padStart(2, '0')}`;
}
function hgChosenSec() {
  const idx = ctl.hgdur ? ctl.hgdur.get() : 2;
  if (idx === 5) {
    const raw = parseFloat($('#hg-custom')?.value || '20');
    return clamp(Math.round(Number.isFinite(raw) ? raw : 20), 1, 180) * 60;
  }
  return (HG_MINS[idx] || 30) * 60;
}
function hgSyncReadout() {
  let rd = $('#hgreadout');
  if (!rd) {
    rd = el('div', 'hgreadout'); rd.id = 'hgreadout'; rd.setAttribute('aria-live', 'off'); rd.hidden = true;
    document.body.appendChild(rd);
  }
  const hg = S.hg;
  const show = !!hg && (ctl.hgnum ? ctl.hgnum.get() : true);
  if (!show) { rd.classList.remove('on'); rd.hidden = true; return; }
  const left = Math.max(0, hg.total - hg.t);
  const stIdx = hg.curStyle != null ? hg.curStyle : (ctl.hgstyle ? ctl.hgstyle.get() : 0);
  const stName = hg.phaseLabel || HG_STYLES[stIdx] || '';
  rd.hidden = false;
  rd.classList.add('on');
  rd.innerHTML = (hg.done ? '0:00' : hgFmt(left)) + `<small>${hg.done ? 'Glass emptied · ' + stName : stName}</small>`;
  const shift = plate ? (plate.panelShift || 0) * 50 : 0;
  rd.style.left = `calc(${(50 + shift).toFixed(2)}%)`;
}
function hgStart() {
  const total = hgChosenSec();
  const mins = Math.round(total / 60);
  S.hg = { total, t: 0, done: false, op: S.hg ? S.hg.op : 0, flipT: 0, flipDur: 1.05, flipped: false };
  S.hgLastStyle = ctl.hgstyle ? ctl.hgstyle.get() : 0;
  S.hgFlow = 0.55;
  keepAwake(true);
  const b = $('#hgbtn'); if (b) b.textContent = 'Put glass away';
  hgSyncReadout();
  toast(`Sandglass turned · ${mins} ${mins === 1 ? 'minute' : 'minutes'}`, 2600);
}
function hgFlip() {
  if (!S.hg) { hgStart(); return; }
  const total = S.hg.pomoSync ? S.hg.total : hgChosenSec();
  S.hg.total = total;
  S.hg.done = false;
  if (S.hg.pomoSync && S.pomo) S.pomo.left = total;
  if (S.reduce) {
    S.hg.t = 0; S.hg.flipT = 0;
  } else {
    S.hg.flipT = 0.001; S.hg.flipped = false;
  }
  S.hgFlow = 0.80;
  if (!S.reduce && navigator.vibrate) try { navigator.vibrate([12, 30, 10]); } catch (e) { /* ignore */ }
  hgSyncReadout();
  toast(`Sandglass flipped · ${Math.round(total / 60)} min`, 2000);
}
function hgStop(done) {
  if (!S.hg) return;
  S.hgFadeOut = S.hg.op || 1;
  S.hgLastProg = clamp(S.hg.t / Math.max(1, S.hg.total), 0, 1);
  S.hgLastStyle = ctl.hgstyle ? ctl.hgstyle.get() : 0;
  S.hg = null;
  keepAwake(false);
  const b = $('#hgbtn'); if (b) b.textContent = 'Start sandglass';
  const st = $('#hgstat'); if (st) st.textContent = '';
  const rd = $('#hgreadout'); if (rd) { rd.classList.remove('on'); rd.hidden = true; }
  if (done) toast('Sandglass put away', 1800);
}
function hgTick(dt) {
  const hg = S.hg; if (!hg) return;
  if (!hg.done && hg.flipT <= 0) {
    hg.t += dt;
    if (hg.t >= hg.total) {
      hg.t = hg.total;
      if (!hg.pomoSync) {
        hg.done = true;
        if (audio.ready) {
          audio.playZenBell(0.75);
          audio.playNote(196, 0.55, 0, 0);
        }
        toast(`The glass has emptied · ${Math.round(hg.total / 60)} min complete`, 6000);
      }
    }
  }
  const st = $('#hgstat');
  if (st) st.textContent = hg.done ? `Complete · ${Math.round(hg.total / 60)} min elapsed (tap Flip to turn again)` : `${hgFmt(hg.total - hg.t)} remaining`;
  hgSyncReadout();
}

/* ---------- Local Smart-Light Bridge (Zero-Cloud WLED & Philips Hue LAN Sync) */
const LIGHT_KEY = 'svara.light';
function loadLightCfg() {
  try {
    const o = JSON.parse(localStorage.getItem(LIGHT_KEY) || '{}');
    if (o.kind != null && ctl.lightkind) ctl.lightkind.set(o.kind, true);
    if (o.ip && $('#light-ip')) $('#light-ip').value = o.ip;
    if (o.key && $('#light-key')) $('#light-key').value = o.key;
    if (o.id && $('#light-id')) $('#light-id').value = o.id;
    S.lightSync = !!o.on;
    if (ctl.lightsync) ctl.lightsync.set(S.lightSync, true);
  } catch (e) { /* private mode */ }
}
function saveLightCfg() {
  try {
    const o = {
      kind: ctl.lightkind ? ctl.lightkind.get() : 0,
      ip: ($('#light-ip')?.value || '').trim(),
      key: ($('#light-key')?.value || '').trim(),
      id: ($('#light-id')?.value || '1').trim() || '1',
      on: !!S.lightSync,
    };
    localStorage.setItem(LIGHT_KEY, JSON.stringify(o));
  } catch (e) { /* ignore */ }
}
function hsvToRgb255(h, s, v) {
  const i = Math.floor(h * 6), f = h * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][((i % 6) + 6) % 6];
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
let _lastLightPush = 0;
function pushRoomLight(force = false, showMsg = false) {
  const ip = ($('#light-ip')?.value || '').trim();
  const st = $('#lightstat');
  if (!ip) { if (showMsg) toast('Enter your WLED or Hue Bridge local IP first'); return; }
  const now = performance.now();
  if (!force && now - _lastLightPush < 1600) return;
  _lastLightPush = now;
  const kind = ctl.lightkind ? ctl.lightkind.get() : 0;
  const h = plate ? ((plate.hue % 1) + 1) % 1 : 0.10;
  const dayA = plate ? clamp(plate._day || 0, 0, 1) : 0;
  const bri = Math.round(clamp(75 + (plate ? plate.energy * 60 : 20) + dayA * 90, 45, 235));
  const [r, g, b] = hsvToRgb255(h, 0.72 - 0.30 * dayA, 1);
  if (kind === 0) {
    // Open-source WLED JSON API (18 = 1.8s smooth transition)
    fetch(`http://${ip}/json/state`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on: true, bri, transition: 18, seg: [{ col: [[r, g, b]] }] }),
    }).then(() => { if (st) st.textContent = `Synced WLED (${ip})`; if (showMsg) toast('WLED lamp glowing with Svara'); })
      .catch(() => { if (st) st.textContent = 'Could not reach LAN lamp (if on HTTPS, allow insecure local LAN or use Svara Desktop)'; if (showMsg) toast('Could not reach WLED on LAN'); });
  } else {
    // Philips Hue local bridge API
    const key = ($('#light-key')?.value || '').trim();
    const id = ($('#light-id')?.value || '1').trim() || '1';
    if (!key) { if (showMsg) toast('Enter your Hue Bridge API username'); return; }
    fetch(`http://${ip}/api/${encodeURIComponent(key)}/lights/${encodeURIComponent(id)}/state`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on: true, hue: Math.round(h * 65535), sat: Math.round((0.72 - 0.30 * dayA) * 254), bri, transitiontime: 18 }),
    }).then(() => { if (st) st.textContent = `Synced Philips Hue light #${id}`; if (showMsg) toast('Philips Hue synced with Svara'); })
      .catch(() => { if (st) st.textContent = 'Could not reach Hue Bridge (if on HTTPS, use Svara Desktop or local preview)'; if (showMsg) toast('Could not reach Hue Bridge on LAN'); });
  }
}

/* ---------- Interactive "Star Whisper" Constellations */
const CONSTELLATION_LORE = {
  'Orion & Taurus': 'The Hunter and the Bull striding silently across the winter meridian.',
  'Leo': 'The Lion following the spring ecliptic, heart-star Regulus burning pale blue.',
  'Cygnus': 'The Northern Cross gliding with outstretched wings down the summer Milky Way.',
  'Cassiopeia': 'The five bright stars of the Queen turning endlessly round the autumn pole.',
};
let _swHideTO = 0;
const skyWorld = () => !!(plate && plate._figB >= 25 && !(kal && kal.on));   // a living world is what is on screen
function updateStarWhisper(clientX, clientY) {
  if (!skyWorld() || (plate._day || 0) > 0.45) { if (plate) plate.starHover = 0; return; }
  const rc = canvas.getBoundingClientRect();
  const fx = (clientX - rc.left) / Math.max(1, rc.width);
  const fy = (clientY - rc.top) / Math.max(1, rc.height);
  // Constellation sits cleanly in upper sky band (fx 0.25..0.78, fy 0.06..0.38)
  const over = fx > 0.24 && fx < 0.80 && fy > 0.05 && fy < 0.38 && !S.zen;
  const overZen = fx > 0.24 && fx < 0.80 && fy > 0.05 && fy < 0.38;
  plate.starHover = overZen ? 1 : 0;
  const elSw = $('#starwhisper');
  if (!elSw) return;
  if (overZen && !elSw.classList.contains('on') && (!S._swCool || performance.now() > S._swCool)) {
    const ai = computeAstroInfo();
    const nm = ai.constellation || 'Orion & Taurus';
    const lr = CONSTELLATION_LORE[nm] || 'Ancient starlight drifting calmly overhead.';
    elSw.innerHTML = `<div class="sw-name">${escHtml(nm)}</div><div class="sw-lore">${escHtml(lr)}</div>`;
    elSw.classList.add('on');
    S._swCool = performance.now() + 9000;
    clearTimeout(_swHideTO);
    _swHideTO = setTimeout(() => elSw.classList.remove('on'), 4200);
  } else if (!overZen && plate.starHover < 0.1 && !over) {
    // let whisper fade naturally via timer
  }
}

/* ---------- share card: a portrait postcard of the sand pattern, with the Sanskrit name, frequency and a line of lore */
function wrapText(g, text, x, y, maxW, lh, maxLines) {
  const words = text.split(' '); let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines) return y; } else line = t;
  }
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}
function svgToImage(svg) {
  return new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
async function makeShareCard() {
  const W = 1080, H = 1440, SQ = 1080;
  const day = document.body.classList.contains('day');
  const bgHex = day ? '#f1e9d6' : '#07080b';
  const inkHex = day ? '#241f16' : '#e9e1cf';
  const inkSoft = day ? 'rgba(36,31,22,.74)' : 'rgba(233,225,207,.82)';
  const goldHex = day ? '#785a18' : '#d6b25e';
  const cv = el('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = bgHex; g.fillRect(0, 0, W, H);
  S.capturing = true; plate.preserveGas = true;
  try {
    plate.forceSize = [SQ, SQ]; plate.panelShift = 0; plate.panelShiftY = 0; plate.topShift = 0; plate.frame(0.0001);
    g.drawImage(canvas, 0, 0, SQ, SQ);
  } finally {
    plate.forceSize = null; plate.preserveGas = false; S.capturing = false; updatePanelShift(true);
  }
  const idx = S.free ? -1 : S.chakra, c = idx >= 0 && S.lore ? S.lore.chakras[idx] : null;
  const col = idx >= 0 ? CHAKRA_CSS[idx] : goldHex;
  // fade the pattern into the base
  const fg = g.createLinearGradient(0, SQ - 260, 0, SQ + 10);
  fg.addColorStop(0, day ? 'rgba(241,233,214,0)' : 'rgba(7,8,11,0)');
  fg.addColorStop(1, day ? 'rgba(241,233,214,1)' : 'rgba(7,8,11,1)');
  g.fillStyle = fg; g.fillRect(0, SQ - 260, W, 270);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const SERIF = '"Cormorant Garamond","Palatino Linotype",Palatino,Georgia,serif';
  const DEVA = "'Noto Sans Devanagari','Nirmala UI','Kohinoor Devanagari','Mangal',serif";
  let y = SQ + 10;
  if (c) {
    g.fillStyle = col; g.font = `600 64px ${DEVA}`; g.fillText(c.sanskrit_deva || '', W / 2, y + 20);
    g.fillStyle = inkHex; g.font = `italic 40px ${SERIF}`; g.fillText(`${c.sanskrit}  ·  ${c.meaning}`, W / 2, y + 74);
  } else {
    g.fillStyle = goldHex; g.font = `italic 52px ${SERIF}`; g.fillText('Free Sweep', W / 2, y + 44);
  }
  g.fillStyle = goldHex; g.font = `500 30px ${SERIF}`;
  const hz = Math.round(S.freq * 10) / 10;
  g.fillText(c ? `${hz} Hz   ·   ${c.note}   ·   ${c.colour}   ·   ${c.name} chakra` : `${hz} Hz   ·   a resonance in sand`, W / 2, y + 128);
  if (c) {
    g.fillStyle = inkSoft; g.font = `italic 34px ${SERIF}`;
    wrapText(g, '\u201C' + c.contemplation[0] + '\u201D', W / 2, y + 190, 820, 46, 3);
  }
  // Heirloom Collector Frame overlay (24K gold botanical filigree + astrolabe ticks + subtle Kyoto washi grain in Day mode)
  const [frameIm, discIm, medIm] = await Promise.all([
    loadUiImg('img/collector-frame-gold.jpg'),
    loadUiImg('img/sandglass-filigree.jpg'),
    idx >= 0 ? loadUiImg(`img/chakra-${idx}.jpg`) : Promise.resolve(null),
  ]);
  if (day) {
    // Delicate warm Kyoto washi paper fibers & antique double-hairline gold collector frame
    g.save();
    g.strokeStyle = 'rgba(134,97,24,.18)'; g.lineWidth = 1;
    for (let k = 0; k < 180; k++) {
      const fx = ((k * 173) % W), fy = ((k * 317) % H), len = 18 + (k % 34), ang = (k % 12) * 0.26;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len); g.stroke();
    }
    g.strokeStyle = 'rgba(120,90,24,.45)'; g.lineWidth = 2.5; g.strokeRect(22, 22, W - 44, H - 44);
    g.strokeStyle = 'rgba(120,90,24,.28)'; g.lineWidth = 1.2; g.strokeRect(32, 32, W - 64, H - 64);
    g.restore();
  } else {
    if (discIm) {
      g.save();
      g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.08;
      g.drawImage(discIm, W / 2 - 220, SQ - 10, 440, 440);
      g.restore();
    }
    if (frameIm) {
      g.save();
      g.globalCompositeOperation = 'screen'; g.globalAlpha = 0.88;
      g.drawImage(frameIm, 0, 0, W, H);
      g.restore();
    } else {
      g.strokeStyle = 'rgba(214,178,94,.35)'; g.lineWidth = 2; g.strokeRect(24, 24, W - 48, H - 48);
    }
  }
  // mark
  const clean = can('shareCardClean');
  g.fillStyle = goldHex; g.font = `500 ${clean ? 26 : 34}px ${SERIF}`;
  try { g.letterSpacing = clean ? '10px' : '14px'; } catch (e) { /* older browsers */ }
  g.fillText('S V A R A', W / 2 + 6, H - (clean ? 66 : 96));
  g.fillStyle = day ? 'rgba(36,31,22,.62)' : 'rgba(233,225,207,.6)'; g.font = `400 ${clean ? 18 : 22}px ${SERIF}`;
  try { g.letterSpacing = '6px'; } catch (e) { /* ignore */ }
  g.fillText('SOOTHING SOUNDS YOU CAN SEE', W / 2 + 3, H - (clean ? 38 : 60));
  if (!clean) { g.font = `400 20px ${SERIF}`; try { g.letterSpacing = '2px'; } catch (e) { /* ignore */ } g.fillText('make your own  \u00B7  ' + location.host, W / 2, H - 30); }
  // Illuminated-manuscript Chakra medallion top-left corner (falls back cleanly to vector symbol)
  if (c) {
    if (medIm) {
      g.save();
      g.beginPath(); g.arc(118, 118, 62, 0, Math.PI * 2); g.closePath(); g.clip();
      g.drawImage(medIm, 52, 52, 132, 132);
      g.restore();
      g.strokeStyle = day ? 'rgba(120,90,24,.65)' : 'rgba(214,178,94,.65)'; g.lineWidth = 2;
      g.beginPath(); g.arc(118, 118, 62, 0, Math.PI * 2); g.stroke();
    } else {
      const im = await svgToImage(chakraSVG(c, 160, { text: false }).replace(/currentColor/g, col).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
      if (im) { g.globalAlpha = 0.9; g.drawImage(im, 52, 52, 120, 120); g.globalAlpha = 1; }
    }
  }
  return new Promise((res) => cv.toBlob(res, 'image/png'));
}
async function shareCard() {
  if (!gate('shareLink') || !plate) return;
  toast('Making your card\u2026');
  const blob = await makeShareCard();
  if (!blob) return;
  const name = `svara_${Math.round(S.freq)}Hz.png`;
  const file = new File([blob], name, { type: 'image/png' });
  const link = shareLinkNow(), text = shareLine() + '\n' + link;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Svara', text });
      return;
    }
    if (navigator.share) { await navigator.share({ title: 'Svara', text }); return; }       // no picture, but still the share sheet
  } catch (e) { if (e && e.name === 'AbortError') return; }
  download(blob, name);
  try { await navigator.clipboard.writeText(text); toast('Card saved \u00B7 message and link copied, just paste it'); } catch (e) { toast('Card saved'); }
}
if (new URLSearchParams(location.search).get('debug') === '1') window.__shareCard = makeShareCard;
/* ---------- loop studio: play for one loop, Svara repeats it, then layer more on top */
const LOOP_LENS = [8, 12, 16, 24, 32];
S.loop = { layers: [], rec: null, t: 0, len: 12 };
function loopMax() { return can('loops') ? 4 : 1; }
function loopCapture(ev) {
  const r = S.loop.rec; if (!r || !r.active) return;
  ev.t = S.loop.t; r.events.push(ev);
}
function loopFire(ev, g) {
  if (!audio.ready) return;
  if (ev.k === 's') { audio.playNote(ev.hz > 700 ? ev.hz / 2 : ev.hz, 0.8 * g, 0, 0, true); plate.strike(ev.x, ev.y, 0.9 * g); S.kick = Math.max(S.kick, 0.6); plate.setModeForHz(foldHz(ev.hz)); S.lastNoteHz = ev.hz; }
  else audio.playNote(ev.hz, ev.v * g, -1, ev.pan);
}
function loopRecToggle() {
  const L = S.loop;
  if (L.rec) { L.rec = null; loopUI(); toast('Recording cancelled'); return; }
  if (L.layers.length >= loopMax()) { if (!can('loops')) gate('loops'); else toast('Four layers is the limit \u00B7 undo or clear one'); return; }
  if (S.paused) togglePause(false);
  if (!L.layers.length) { L.len = LOOP_LENS[ctl.looplen.get()]; L.t = 0; }
  L.rec = { events: [], active: !L.layers.length, armed: !!L.layers.length };
  loopUI();
  toast(L.layers.length ? 'Recording starts at the top of the loop' : 'Recording \u00B7 play the plate, the notes and the chakras');
}
function loopFinishRec() {
  const L = S.loop, r = L.rec; L.rec = null;
  if (!r.events.length) toast('Nothing was played \u00B7 try again');
  else { L.layers.push({ events: r.events, muted: false, gain: 0.85 }); toast(`Layer ${L.layers.length} added \u00B7 it repeats now`); }
  loopUI();
}
function loopTick(dt) {
  const L = S.loop; if (!L.layers.length && !L.rec) return;
  const prev = L.t; L.t += dt; let wrapped = false;
  if (L.t >= L.len) { L.t -= L.len; wrapped = true; }
  for (const ly of L.layers) {
    if (ly.muted) continue;
    for (const ev of ly.events) { if (wrapped ? (ev.t >= prev || ev.t < L.t) : (ev.t >= prev && ev.t < L.t)) loopFire(ev, ly.gain); }
  }
  const r = L.rec;
  if (r && wrapped) { if (r.armed) { r.armed = false; r.active = true; loopUI(); } else if (r.active) loopFinishRec(); }
  const b = $('#loopbadge'); if (b && !b.hidden) b.style.setProperty('--p', (L.t / L.len).toFixed(3));
}
function loopUndo() { const L = S.loop; if (L.rec) L.rec = null; else L.layers.pop(); loopUI(); }
function loopClear() { const L = S.loop; L.layers = []; L.rec = null; L.t = 0; loopUI(); toast('Loop cleared'); }
function loopMuteLast() { const L = S.loop, l = L.layers[L.layers.length - 1]; if (l) { l.muted = !l.muted; loopUI(); } }
function loopUI() {
  const L = S.loop, n = L.layers.length, r = L.rec;
  const bt = $('#loopbtn'), st = $('#loopstat'), b = $('#loopbadge');
  if (bt) bt.textContent = r ? (r.armed ? 'Armed \u00B7 starts at the top of the loop (tap to cancel)' : 'Recording\u2026 (tap to cancel)') : 'Record a layer  [O]';
  if (st) st.textContent = n ? L.layers.map((l, i) => `Layer ${i + 1}${l.muted ? ' (muted)' : ''}: ${l.events.length} ${l.events.length === 1 ? 'note' : 'notes'}`).join('  \u00B7  ') + `  \u00B7  ${L.len} s loop` : 'No layers yet.';
  if (b) {
    b.hidden = !(n || r);
    b.className = 'loopbadge' + (r ? (r.armed ? ' armed' : ' rec') : '');
    b.textContent = r ? (r.armed ? 'LOOP \u00B7 next pass records' : '\u25CF REC') : `LOOP \u00B7 ${n} layer${n > 1 ? 's' : ''}`;
  }
  const db = $('#d-loop'); if (db) db.classList.toggle('live', !!(n || r));
}

/* ---------- sing to the sand: your pitch drives the plate and the colour. Analysed live, never recorded or sent. */
const V = { on: false, stream: null, src: null, an: null, buf: null, hz: 0, hold: 0, acc: 0, lvl: 0, sim: 0, simPh: 0, still: 0, was: 0, sung: -1 };
function nearestChakra(hz) {
  let best = -1, bd = 9;
  for (let i = 0; i < 7; i++) { let x = Math.log2(hz / tuningHz(i)); x -= Math.round(x); const d = Math.abs(x); if (d < bd) { bd = d; best = i; } }
  return { i: best, cents: Math.round(bd * 1200) };
}
async function toggleVoice() {
  if (V.on) { voiceStop(); return; }
  if (!audio.ready) { toast('Press Enter first, then sing'); return; }
  try {
    if (!V.stream) V.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { toast('The microphone is not available. Allow it in the browser to sing to the sand.'); return; }
  const ctx = audio.ctx;
  V.src = ctx.createMediaStreamSource(V.stream);
  V.an = ctx.createAnalyser(); V.an.fftSize = 2048; V.buf = new Float32Array(2048);
  V.src.connect(V.an);                                  // analysis only: never routed to the speakers
  voiceBegin();
}
function voiceBegin() {
  V.on = true; S.voice = true; V.hz = 0; V.lvl = 0;
  stopJourney();
  audio.setFade(0.18);                                  // quieten the room so the microphone hears you
  const b = $('#voicebtn'); if (b) b.textContent = 'Stop singing';
  const d = $('#d-voice'); if (d) d.classList.add('live');
  toast('Sing or hum. The sand follows your note.');
}
function voiceStop() {
  V.on = false; S.voice = false; V.sim = 0;
  try { if (V.src) V.src.disconnect(); } catch (e) { /* ignore */ }
  if (V.stream) { V.stream.getTracks().forEach((t) => t.stop()); V.stream = null; }
  if (!S.sess && !S.sit && !S.sleep) audio.setFade(1);
  [...$('#orbs').children].forEach((o) => o.classList.remove('sung'));
  const b = $('#voicebtn'); if (b) b.textContent = 'Start singing';
  const d = $('#d-voice'); if (d) d.classList.remove('live');
  const vs = $('#voicestat'); if (vs) vs.textContent = '';
  setReadout(S.freq, S.free ? 'Free Sweep' : chakraName(S.chakra), S.free ? 'Continuous acoustic resonance' : TUNINGS[TUNING_NAMES[S.tuning]].themes[S.chakra]);
  applyFrequency(S.freq, false); setOrbs();
}
function voiceTick(dt) {
  if (!V.on) return;
  V.acc += dt; if (V.acc < 0.033) return; V.acc = 0;
  if (!V.sim && !V.an) return;
  let r;
  if (V.sim) {
    const sr = 48000, b = new Float32Array(2048);
    for (let i = 0; i < 2048; i++) b[i] = 0.25 * Math.sin(2 * Math.PI * V.sim * (V.simPh + i) / sr);
    V.simPh += 1600; r = detectPitch(b, sr);
  } else { V.an.getFloatTimeDomainData(V.buf); r = detectPitch(V.buf, audio.ctx.sampleRate); }
  V.lvl += (Math.min(1, r.rms * 9) - V.lvl) * 0.35;
  if (r.hz > 0 && r.conf > 0.8) {
    if (V.was < 0.2) plate.strike(0, 0, 0.5);
    V.was = 1; V.hold = 0.4;
    V.hz = (V.hz && Math.abs(Math.log2(r.hz / V.hz)) < 0.4) ? V.hz * 0.6 + r.hz * 0.4 : r.hz;
    plate.setModeForHz(foldHz(V.hz)); S.lastNoteHz = V.hz;
    const ch = nearestChakra(V.hz), inTune = ch.cents < 35;
    V.still = inTune ? V.still + 0.033 : 0;
    const note = noteName(V.hz);
    $('#hz').textContent = V.hz.toFixed(1);
    const nm = $('#cname'); if (nm.textContent !== 'Your voice') nm.textContent = 'Your voice';
    $('#ctheme').textContent = inTune ? `${note} \u00B7 you are singing ${chakraName(ch.i)}` : `${note} \u00B7 nearest ${chakraName(ch.i)}`;
    [...$('#orbs').children].forEach((o, k) => o.classList.toggle('sung', inTune && k === ch.i));
    const vs = $('#voicestat'); if (vs) vs.textContent = `${note}  \u00B7  ${V.hz.toFixed(1)} Hz  \u00B7  ${inTune ? 'in tune with ' + chakraName(ch.i) : 'nearest ' + chakraName(ch.i)}`;
    if (V.still > 1.2 && V.sung !== ch.i) { V.sung = ch.i; plate.strike(0, 0, 0.9); toast(`${chakraName(ch.i)} \u00B7 held`); }
  } else {
    V.was *= 0.9; V.hold -= 0.033; V.still = 0;
    if (V.hold <= 0 && V.hz) { V.hz = 0; V.sung = -1; [...$('#orbs').children].forEach((o) => o.classList.remove('sung')); const vs = $('#voicestat'); if (vs) vs.textContent = 'Listening\u2026'; }
  }
}

{
  // Studio: things you make and keep, each a named section
  const p = pageEls[3];
  let f = fold(p, `Loop studio ${kb('O')}`, false, 'Play one loop, then layer more on top');
  note(f, 'Play the plate, the notes and the chakras for one loop. Svara repeats it, and you can layer more on top, one pass at a time.');
  select(f, 'looplen', null, LOOP_LENS.map((s) => s + ' second loop'), 1, () => {});
  const lb = button(f, `Record a layer ${kb('O')}`, 'gold', loopRecToggle); lb.id = 'loopbtn';
  const lr = el('div', 'row'); f.appendChild(lr);
  button(lr, 'Mute last', '', loopMuteLast);
  button(lr, 'Undo layer', '', loopUndo);
  button(lr, 'Clear', '', loopClear);
  const ls = el('div', 'small'); ls.id = 'loopstat'; ls.textContent = 'No layers yet.'; f.appendChild(ls);
  note(f, 'Tip: choose Tap under Look, Sand and touch, and switch on Playable plate under Sound, Scale, key and feel, to loop melodies.');

  f = fold(p, `Sing to the sand ${kb('V')}`, false, 'The pattern follows your voice', 'voice-sec');
  note(f, 'Hum or sing and the sand answers: the pattern follows your pitch and the colours follow your note. Headphones are best. Your voice is analysed live in your browser and is never recorded or sent anywhere.');
  const vb = button(f, 'Start singing', 'gold', toggleVoice); vb.id = 'voicebtn';
  const vs = el('div', 'small'); vs.id = 'voicestat'; f.appendChild(vs);
}
{
  const p = pageEls[3];
  let f = fold(p, 'Capture and share', false, 'A share card, 4K still, video postcard, room link');
  button(f, `Share card ${kb('C')}`, 'gold', shareCard);
  const capb = button(f, `Save 4K still ${kb('P')}`, '', capturePng); capb.dataset.lock = 'export';
  const vidb = button(f, '6-second video postcard', '', captureVideo); vidb.dataset.lock = 'export';
  const reelb = button(f, '15-second vertical reel (9:16)', 'gold', captureReel); reelb.id = 'reelbtn'; reelb.dataset.lock = 'export';
  const rb = button(f, `Record audio ${kb('R')}`, '', toggleRecord); rb.id = 'recbtn'; rb.dataset.lock = 'export';
  const rs = el('div', 'small'); rs.id = 'recstat'; f.appendChild(rs);
  button(f, 'Copy share link', '', async () => {
    if (!gate('shareLink')) return;
    const link = shareLinkNow();
    try { await navigator.clipboard.writeText(link); toast('Share link copied'); } catch (e) { prompt('Copy this link', link); }
  });
  button(f, 'Listen together (shared room link)', '', async () => {
    const slug = S.room || ('still-' + Math.floor(1000 + Math.random() * 9000));
    enterRoom(slug);
    const link = location.origin + location.pathname + '#room=' + encodeURIComponent(slug);
    try { await navigator.clipboard.writeText(link); toast(`Room “${slug}” link copied · zero-server sync`); } catch (e) { prompt('Share this room link', link); }
  });

  f = fold(p, 'Saved settings', false, 'Keep, export or import mixes');
  const nm = el('input'); nm.type = 'text'; nm.placeholder = 'Name these settings…'; nm.setAttribute('aria-label', 'Name for these settings'); f.appendChild(nm);
  const saveb = button(f, 'Save current settings', 'gold', () => {
    if (!gate('presets')) return;
    const n = nm.value.trim() || 'Saved ' + new Date().toLocaleTimeString(); const all = loadPresets(); all[n] = getState();
    localStorage.setItem(PRESET_KEY, JSON.stringify(all)); refreshPresets(); ctl.preset.el.value = n; nm.value = ''; toast('Saved ' + n);
  }); saveb.dataset.lock = 'presets';
  select(f, 'preset', null, ['(nothing saved yet)'], 0, () => {});
  const r = el('div', 'row'); f.appendChild(r);
  button(r, 'Load', '', () => { const a = loadPresets()[ctl.preset.el.value]; if (a) { applyState(a); toast('Loaded'); } });
  button(r, 'Delete', '', () => { const all = loadPresets(); delete all[ctl.preset.el.value]; localStorage.setItem(PRESET_KEY, JSON.stringify(all)); refreshPresets(); });
  const xr = el('div', 'row'); f.appendChild(xr);
  button(xr, 'Export .svara.json', '', () => {
    const data = { svara: 1, exported: new Date().toISOString(), current: getState(), presets: loadPresets() };
    download(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `svara-mixes-${dayStr(new Date())}.svara.json`);
    toast('Exported .svara.json');
  });
  const impInp = el('input'); impInp.type = 'file'; impInp.accept = '.json,.svara.json,application/json'; impInp.hidden = true; f.appendChild(impInp);
  impInp.addEventListener('change', async () => {
    const file = impInp.files && impInp.files[0]; impInp.value = ''; if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (parsed.presets && typeof parsed.presets === 'object') {
        const all = loadPresets();
        Object.entries(parsed.presets).forEach(([k, v]) => { all[String(k).slice(0, 48)] = cleanState(v); });
        localStorage.setItem(PRESET_KEY, JSON.stringify(all)); refreshPresets();
      }
      if (parsed.current) applyState(parsed.current);
      toast('Imported Svara mix file');
    } catch (e) { toast('Could not read that .svara.json file'); }
  });
  button(xr, 'Import .svara.json', '', () => impInp.click());

  f = fold(p, 'Display and access', false, 'Fullscreen, Gallery / TV mode, contrast, shortcuts');
  button(f, `Gallery / TV mode ${kb('Shift+F')}`, 'gold', () => toggleGalleryMode());
  button(f, 'Show on your TV (Cast, AirPlay)', '', () => openCast());
  button(f, `Zen fullscreen ${kb('H')}`, '', () => toggleZen());
  button(f, `Hide or show the panel ${kb('[')}`, '', () => setPanel(!S.nopanel));
  button(f, `Browser fullscreen ${kb('F')}`, '', toggleFullscreen);
  toggle(f, 'contrast', 'High contrast interface', false, (v) => document.body.classList.toggle('contrast', v));
  toggle(f, 'bigtext', 'Larger text', false, (v) => document.documentElement.classList.toggle('bigtext', v));
  toggle(f, 'lowpower', 'Desk / battery saver (30 fps)', false, (v) => { if (plate) { plate.lowPower = v; plate.resize(); } });
  toggle(f, 'nokeys', 'Disable single-key shortcuts', false, (v) => { S.noKeys = v; });
  f.appendChild(el('div', 'keys', 'Space strike · K pause · W now playing · T day or night · H hide · I about the painting · N next figure · D plate · G pour · L lore · P capture · C share card · O loop · V sing · F fullscreen'));
  note(f, 'Tab moves between controls; arrow keys adjust sliders. Connect a MIDI keyboard in Chromium browsers to play the plate directly. Svara is an instrument for contemplation, not a medical device.');

  f = fold(p, 'Room lighting · local LAN bridge', false, 'Sync WLED or Philips Hue lamps to Svara (zero cloud)', 'light-sec');
  note(f, 'Mirror Svara\u2019s live chakra colour and twilight warmth onto a local WLED strip or Philips Hue lamp over your home Wi-Fi. Zero cloud servers, zero accounts; settings stay on this device.');
  select(f, 'lightkind', null, ['WLED (Open Source ESP32)', 'Philips Hue (Local Bridge)'], 0, () => saveLightCfg());
  const lIp = el('input', 'time-in'); lIp.id = 'light-ip'; lIp.type = 'text'; lIp.placeholder = 'Device IP (e.g. 192.168.1.42)'; lIp.setAttribute('aria-label', 'Smart light local IP address'); f.appendChild(lIp);
  const lKey = el('input', 'time-in'); lKey.id = 'light-key'; lKey.type = 'text'; lKey.placeholder = 'Hue API username (leave blank for WLED)'; lKey.setAttribute('aria-label', 'Philips Hue local bridge API key'); f.appendChild(lKey);
  const lId = el('input', 'time-in'); lId.id = 'light-id'; lId.type = 'text'; lId.placeholder = 'Hue light ID (default: 1)'; lId.setAttribute('aria-label', 'Philips Hue light ID'); f.appendChild(lId);
  [lIp, lKey, lId].forEach((inp) => inp.addEventListener('change', saveLightCfg));
  const lrow = el('div', 'row'); f.appendChild(lrow);
  toggle(f, 'lightsync', 'Live room-light sync (gentle 1.8 s transitions)', false, (v) => { S.lightSync = v; saveLightCfg(); if (v) pushRoomLight(true); });
  button(lrow, 'Test glow', 'gold', () => pushRoomLight(true, true));
  const lstat = el('div', 'small'); lstat.id = 'lightstat'; f.appendChild(lstat);
  loadLightCfg();

  f = fold(p, 'Stay in touch', false, 'Email updates, our channels, and Svara on your home screen');
  note(f, 'New soundscapes, sessions and instruments are on the way. Leave your email and we will send one short note when they arrive.');
  button(f, 'Join the mailing list', 'gold', () => openJoin('panel'));
  const follow = note(f, 'Follow Svara: ');
  for (const [name, url] of [['Instagram', 'https://www.instagram.com/svarasoundapp/'], ['TikTok', 'https://www.tiktok.com/@svara.sound.app'], ['YouTube', 'https://www.youtube.com/@SvaraSoundApp'], ['Pinterest', 'https://www.pinterest.com/svarasupport/']]) {
    const a = el('a', 'follow-link', name); a.href = url; a.target = '_blank'; a.rel = 'noopener'; follow.append(a, ' ');
  }
  button(f, 'Install Svara on this device', '', () => installApp());
}
async function toggleRecord() {
  if (!gate('export')) return;
  const b = $('#recbtn');
  if (audio.startRecording()) { b.textContent = 'Stop recording'; S.recT0 = performance.now(); return; }
  const blob = await audio.stopRecording();
  b.innerHTML = `Record audio ${kb('R')}`; $('#recstat').textContent = '';
  if (blob) { const ext = blob.type.includes('mp4') ? 'm4a' : 'webm'; download(blob, `svara_${Math.round(S.freq)}Hz_${Date.now()}.${ext}`); toast('Recording saved'); }
}
/* On a phone or tablet, Zen also takes the whole screen, so the browser's address bar and toolbar go away. Leaving Zen
   brings them back. A browser without fullscreen (Safari on iPhone) simply stays as it is. */
let zenOwnsFullscreen = false;
// The first five visits to zen explain it; after that there is no hint. Full screen comes every time, with whatever
// notice the phone puts across the top.
const ZEN_LESSONS = 5;
let zenVisits = (() => { try { return +localStorage.getItem('svara.zenVisits') || 0; } catch (e) { return 0; } })();
function zenFullscreen(on) {
  const root = document.documentElement;
  if (on) {
    if (!matchMedia('(pointer: coarse)').matches || document.fullscreenElement || !root.requestFullscreen) return;
    root.requestFullscreen({ navigationUI: 'hide' }).then(() => { zenOwnsFullscreen = true; }).catch(() => {});
  } else if (zenOwnsFullscreen) {
    zenOwnsFullscreen = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) zenOwnsFullscreen = false; });
// A painting that has gone quiet stays quiet: taps and the mouse no longer bring the whole of the controls back, only
// Controls (or H) does. paintLiteUntil: for how long Pause, Day and night, Now playing and Controls show over it.
let paintQuiet = false, paintLiteUntil = 0;
function paintFull() { paintQuiet = false; paintLiteUntil = 0; paintTouchedAt = performance.now(); if (S.zen) toggleZen(false); }
// the left panel on its own can be put away, leaving everything else; remembered on this device
function setPanel(closed) {
  S.nopanel = !!closed; document.body.classList.toggle('nopanel', S.nopanel);
  $('#d-hide').textContent = S.nopanel ? 'Show Panel' : 'Hide Panel';
  try { localStorage.setItem('svara.nopanel', S.nopanel ? '1' : '0'); } catch (e) { /* private mode */ }
  S._layoutDirty = true;
}
function toggleZen(force) {
  const was = !!S.zen;
  S.zen = force != null ? force : !S.zen; document.body.classList.toggle('zen', S.zen);
  if (S.zen && !was) { zenVisits++; try { localStorage.setItem('svara.zenVisits', String(zenVisits)); } catch (e) { /* private mode */ } }
  zenFullscreen(S.zen);
  if (was && !S.zen) { paintQuiet = false; paintLiteUntil = 0; paintTouchedAt = performance.now(); }
  clearTimeout(zenPeekT); document.body.classList.remove('zen-peek');
  ptSet(S.zen);
  const h = $('#zenhint'); clearTimeout(zenHintT); h.classList.remove('show');
  if (S.zen && zenVisits <= ZEN_LESSONS) { $('#toast').classList.remove('on'); h.classList.add('show'); zenHintT = setTimeout(() => h.classList.remove('show'), 5000); }
}
/* In zen there are no buttons on the screen. One touch (or click, or key) anywhere brings back Pause, Day and night, Now playing
   and the way out of zen for a few seconds, then they fade again. */
let zenPeekT = 0, zenHintT = 0;
function zenPeek(e) {
  if (!S.zen || document.body.classList.contains('on-splash')) return;
  // on a painting a touch of the picture tells its story first; the buttons come with the next one (see the tap below)
  if (e && e.type !== 'keydown' && e.target && e.target.tagName === 'CANVAS' && document.body.classList.contains('painting')) return;
  if (e && e.target && e.target.closest && e.target.closest('#np, .overlay, .lore, .about, #plabel')) return;
  document.body.classList.add('zen-peek');
  clearTimeout(zenPeekT);
  zenPeekT = setTimeout(() => {
    if (document.body.classList.contains('paused') || (npEl && !npEl.hidden)) { zenPeek(); return; }
    document.body.classList.remove('zen-peek');
  }, 4500);
}
['pointerdown', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, zenPeek, { passive: true }));

/* ---------- binaural beats: a safety notice and the user's agreement come first (the beat, Focus and Sleep goals) */
const BIN_KEY = 'svara.binaural.agreed';
function binauralOK() { try { return !!localStorage.getItem(BIN_KEY); } catch (e) { return !!S.binAgreed; } }
let binThen = null;
function askBinauralConsent(then) {
  binThen = typeof then === 'function' ? then : null;
  openModal($('#safety'), $('#safety-agree'));
}
function binauralAgree() {
  try { localStorage.setItem(BIN_KEY, new Date().toISOString()); } catch (e) { S.binAgreed = true; }
  audio.binauralOK = true;
  closeModal($('#safety'));
  const f = binThen; binThen = null;
  if (f) setTimeout(f, 60);
}
function binauralDecline() { binThen = null; closeModal($('#safety')); toast('Binaural beats stay off', 2200); }
audio.binauralOK = binauralOK();
$('#safety-agree').addEventListener('click', binauralAgree);
$('#safety-no').addEventListener('click', binauralDecline);
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.();
}
if (document.documentElement.requestFullscreen && matchMedia('(pointer: coarse)').matches) document.body.classList.add('can-fs');
$('#fsbtn').addEventListener('click', () => {
  if (document.fullscreenElement) { zenOwnsFullscreen = false; document.exitFullscreen().catch(() => {}); }
  else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { zenOwnsFullscreen = true; }).catch(() => {});
});

/* ================================================================== lore overlay */
function buildLore() {
  const nav = $('#lore-nav'), txt = $('#lore-text'), L = S.lore; if (!L) return;
  const btns = [];
  const mark = (i) => btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
  const addBtn = (label, color, fn) => { const b = el('button', null, label); b.type = 'button'; if (color) b.style.color = color; b.addEventListener('click', () => { mark(btns.indexOf(b)); fn(); txt.scrollTop = 0; }); nav.appendChild(b); btns.push(b); return b; };
  const showChakra = (i) => {
    const c = L.chakras[i], col = CHAKRA_TEXT[i] || CHAKRA_CSS[i];
    txt.innerHTML = `<div class="lore-head"><div class="lore-medallion" style="--mc:${col}"><img src="img/chakra-${i}.jpg" alt="${c.sanskrit} illuminated manuscript medallion" width="132" height="132"></div><div><h3 class="ch-${i}" style="color:${col}">${c.sanskrit}</h3><p class="mean">${c.meaning} · ${c.name} chakra</p></div></div>
      <div class="facts"><div><b>COLOUR</b>${c.colour}</div><div><b>NOTE</b>${c.note} (${c.ratio})</div><div><b>ELEMENT</b>${c.element_modern}</div>
      <div><b>PLACE</b>${c.location}</div><div><b>LOTUS</b>${c.petals}</div><div><b>SEED SOUND</b>${c.bija}  ${c.bija_deva}</div>
      <div><b>TRADITIONAL ELEMENT</b>${c.element}</div></div>
      <h4>TRADITION</h4><p>${c.tradition}</p><h4>COLOUR</h4><p>${c.colour_note}</p><h4>SOUND</h4><p>${c.sound_note}</p>
      <h4>THEMES</h4><p>${c.themes}</p><h4>CONTEMPLATION</h4>${c.contemplation.map((l) => `<p><em>${l}</em></p>`).join('')}`;
  };
  const showChart = () => {
    const rows = L.chakras.map((c, i) => `<tr><td style="color:${CHAKRA_TEXT[i]}">${chakraSVG(c, 54)}</td><td><b class="ch-${i}" style="color:${CHAKRA_TEXT[i]}">${i + 1}. ${c.name}</b></td><td><i>${c.sanskrit}</i></td><td>${c.place_short}</td><td>${c.colour_short}</td><td>${c.bija}<br><span class="deva">${c.bija_deva}</span></td><td>${c.element_modern}</td><td>${c.note}</td></tr>`).join('');
    txt.innerHTML = `<h3 style="color:var(--gold-bright)">The seven chakras</h3><p class="mean">At a glance</p>
      <div class="chart-wrap"><table class="chart"><thead><tr><th>Symbol</th><th>Name</th><th>Sanskrit</th><th>Location</th><th>Colour</th><th>Seed sound</th><th>Element</th><th>Note</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="chart-note">${L.chart_note}</p>`;
    txt.querySelectorAll('tbody tr').forEach((tr, i) => {
      tr.style.cursor = 'pointer'; tr.tabIndex = 0; tr.setAttribute('role', 'button');
      tr.setAttribute('aria-label', `Read lore for ${L.chakras[i].name}, ${L.chakras[i].sanskrit}`);
      const openRow = () => { mark(i + 1); showChakra(i); txt.scrollTop = 0; };
      tr.addEventListener('click', openRow);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRow(); } });
    });
  };
  const showTopic = (k, title) => { const t = L[k]; txt.innerHTML = `<h3 style="color:var(--gold-bright)">${title || t.title}</h3>` + t.body.split('\n\n').map((x) => { const ls = x.split('\n'); return ls.length === 2 && ls[0].length < 40 ? `<h4 style="margin-top:20px">${ls[0].toUpperCase()}</h4><p>${ls[1]}</p>` : `<p style="margin-top:14px">${x}</p>`; }).join(''); };
  addBtn('Overview chart', 'var(--gold-bright)', showChart);
  L.chakras.forEach((c, i) => { const b = addBtn(`${c.note} · ${c.name}`, CHAKRA_TEXT[i], () => showChakra(i)); b.dataset.ch = String(i); });
  nav.appendChild(el('hr'));
  addBtn('About the name', 'var(--gold-bright)', () => showTopic('svara'));
  addBtn('Legal and rights', null, () => showTopic('legal'));
  S.loreTopic = (k) => showTopic(k);
  addBtn('Frequencies', null, () => showTopic('frequencies'));
  addBtn('Colour', null, () => showTopic('colour'));
  addBtn('Patterns', null, () => showTopic('cymatics'));
  addBtn('Breath', null, () => showTopic('breath'));
  addBtn('Introduction', null, () => { txt.innerHTML = `<h3 style="color:var(--gold-bright)">The seven wheels</h3><p style="margin-top:14px">${L.intro}</p>`; });
  $('#lore-foot').textContent = L.disclaimer;
  S.loreShow = (i) => { mark(i + 1); showChakra(i); };
}
function openLore() { if (!S.lore) return; S.loreShow(S.free ? 2 : S.chakra); openModal($('#lore'), $('#lore-close')); }
function closeLore() { closeModal($('#lore')); }
$('#lore-open').addEventListener('click', openLore);
$('#lore-close').addEventListener('click', closeLore);
$('#lore').addEventListener('click', (e) => { if (e.target.id === 'lore') closeLore(); });

/* ================================================================== pause, lotus motif, hover lore cards, mailing list */
function syncMediaSession(title, artist = 'Svara', album = 'Soothing Sounds You Can See') {
  try {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album });
    navigator.mediaSession.playbackState = S.paused ? 'paused' : 'playing';
    navigator.mediaSession.setActionHandler('pause', () => togglePause(true));
    navigator.mediaSession.setActionHandler('play', () => togglePause(false));
  } catch (e) { /* older browsers */ }
}
function togglePause(force) {
  const on = force != null ? force : !S.paused;
  if (on === S.paused) return;
  S.paused = on; S.pausedFrameDrawn = false; document.body.classList.toggle('paused', on);
  $('#pause').setAttribute('aria-pressed', on ? 'true' : 'false'); $('#pause').setAttribute('aria-label', on ? 'Resume' : 'Pause');
  const dp = $('#d-pause'); if (dp) dp.textContent = on ? 'Resume' : 'Pause';
  const qp = $('#q-play'); if (qp) qp.textContent = on ? 'Play' : 'Pause';
  audio.setPaused(on);
  try { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'paused' : 'playing'; } catch (e) { /* ignore */ }
  toast(on ? 'Paused  ·  tap or press K to resume' : 'Resumed');
}
$('#pause').addEventListener('click', () => togglePause());
if ($('#d-pause')) $('#d-pause').addEventListener('click', () => togglePause());

function updateMotif(i) {
  const col = CHAKRA_CSS[i] || '#d6b25e';
  document.querySelectorAll('.motif').forEach((m) => {
    const isSplash = !!m.closest('#splash');
    m.style.setProperty('--mc', isSplash ? '#d6b25e' : col);
    // the side panel shows the chosen chakra's own lotus; everywhere else it is the twelve-petal Svara lotus
    const k = m.closest('#panel') ? String(i) : 'brand';
    if (m.dataset.k !== k) { m.dataset.k = k; m.innerHTML = k === 'brand' ? brandLotusSVG(600) : chakraSVG(ORB_FACTS[i], 600, { text: false }); }
  });
}

const lcard = $('#lorecard');
let lcTimer = 0;
function showLoreCard(i, anchor) {
  if (!S.lore) return;
  const c = S.lore.chakras[i], col = CHAKRA_CSS[i];
  clearTimeout(lcTimer);
  const first = (c.tradition || '').split('. ')[0].replace(/\.$/, '') + '.';
  lcard.style.setProperty('--lc2', col); lcard.style.setProperty('--lc', col + '40');
  lcard.innerHTML = `<div class="lc-head"><div class="lc-sym"><img class="lc-med" src="img/chakra-${i}.jpg" alt="" width="84" height="84"></div><div><h4 class="deva">${c.sanskrit_deva || c.sanskrit}</h4><div class="lc-sub">${c.sanskrit} · ${c.meaning}</div><div class="lc-sub">${c.name} chakra</div></div></div>
    <div class="lc-facts"><span>${c.colour}</span><span>${c.note}  ${c.ratio}</span><span>${c.element_modern}</span><span>${c.petals}</span></div>
    <div class="lc-seed"><span class="k">SEED SOUND</span><span class="deva" lang="sa">${c.bija_deva || ''}</span><span class="rom">${c.bija || ''}</span></div>
    <p>${first}</p><p class="lc-quote">“${c.contemplation[0]}”</p><div class="lc-hint">TAP THE JEWEL TO TUNE  ·  L FOR THE FULL LORE</div>`;
  const mobile = matchMedia('(max-width: 860px) and (orientation: portrait)').matches;
  if (mobile) { lcard.style.bottom = (sheetPx(sheetState) + 10) + 'px'; lcard.style.top = ''; }
  else {
    const pr = $('#panel').getBoundingClientRect(), ar = anchor.getBoundingClientRect();
    lcard.style.left = Math.min(innerWidth - 360, pr.right + 14) + 'px';
    lcard.style.top = Math.max(12, Math.min(innerHeight - 360, ar.top - 24)) + 'px'; lcard.style.bottom = '';
  }
  lcard.classList.add('on'); lcard.setAttribute('aria-hidden', 'false');
}
function hideLoreCard() { clearTimeout(lcTimer); lcard.classList.remove('on'); lcard.setAttribute('aria-hidden', 'true'); }

/* ---------- about pop-up: the word, cymatics, and how to begin */
const ABOUT_KEY = 'svara.about';
function seedStrip() {
  const cs = S.lore && S.lore.chakras; if (!cs) return '';
  const items = cs.map((c, i) => `<div class="seed" style="color:${CHAKRA_CSS[i]}">${chakraSVG(c, 58)}<b>${c.bija.split(',')[0]}</b><small>${c.name}</small></div>`).join('');
  return `<h3>The seven seed sounds</h3><p>Each chakra has a bija, a one-syllable seed sound, chanted or imagined at its centre. They are the sounds written inside the symbols.</p><div class="about-seeds">${items}</div>`;
}
function renderAbout() {
  const A = S.lore && S.lore.about; if (!A) return false;
  $('#about-title').textContent = A.title;
  const sec = A.sections.map((x) => `<h3>${x.h}</h3><p>${x.p}</p>`).join('');
  const steps = A.steps.map((x) => `<li>${x}</li>`).join('');
  $('#about-body').innerHTML = `<div class="about-word"><span class="deva" lang="sa">${A.deva}</span><span class="rom">${A.roman}<i>${A.say}</i></span></div><p class="about-gloss">${A.gloss}</p>${sec}${seedStrip()}<h3>How to begin</h3><ol>${steps}</ol>`;
  $('#about-foot-note').textContent = A.note + '  © Svara. All rights reserved.';
  return true;
}
function openAbout() {
  if (!renderAbout()) return;
  updateMotif(S.chakra); openModal($('#about'), $('#about-close'));
  try { localStorage.setItem(ABOUT_KEY, '1'); } catch (e) { /* private mode */ }
}
function closeAbout() { closeModal($('#about')); }
$('#about-close').addEventListener('click', closeAbout);
$('#about').addEventListener('click', (e) => { if (e.target.id === 'about') closeAbout(); });
$('#about-splash').addEventListener('click', (e) => { e.preventDefault(); openAbout(); });
$('#about-foot').addEventListener('click', (e) => { e.preventDefault(); openAbout(); });
$('#about-lore').addEventListener('click', () => { closeAbout(); openLore(); });
$('#about-legal').addEventListener('click', () => { closeAbout(); openLore(); S.loreTopic && S.loreTopic('legal'); });
// First visit: stay calm and never interrupt with a modal; offer one gentle toast instead
const JOIN_KEY = 'atelier-join';
function openJoin(src) {
  $('#join').dataset.src = src || 'app'; $('#join-status').textContent = ''; $('#join-status').className = 'join-status';
  updateMotif(S.chakra); openModal($('#join'), $('#join-email'));
}
function closeJoin() { closeModal($('#join')); }
$('#join-close').addEventListener('click', closeJoin);
$('#join').addEventListener('click', (e) => { if (e.target.id === 'join') closeJoin(); });
$('#join-splash').addEventListener('click', (e) => { e.preventDefault(); openJoin('splash'); });
$('#join-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const st = $('#join-status'), email = $('#join-email').value.trim();
  const say = (t, err) => { st.textContent = t; st.className = 'join-status' + (err ? ' err' : ''); };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return say('Please check the email address.', true);
  if (!$('#join-consent').checked) return say('Please tick the box so we know you would like to hear from us.', true);
  $('#join-go').disabled = true; say('One moment…');
  try {
    const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, consent: true, website: $('#join-hp').value, source: $('#join').dataset.src }) });
    if (r.ok) { say('Thank you. You are on the list.'); try { localStorage.setItem(JOIN_KEY, 'joined'); } catch (x) { /* private mode */ } setTimeout(closeJoin, 2600); }
    else if (r.status === 503 || r.status === 404) say('Signups are not switched on yet. Please check back soon.', true);
    else say('Something went wrong. Please try again in a moment.', true);
  } catch (err) { say('You appear to be offline. Please try again later.', true); }
  $('#join-go').disabled = false;
});
// a single, gentle invitation after a few quiet minutes of listening
let listenSecs = 0;
function joinPromptTick(dt) {
  if (S.paused || !audio.ready) return;
  let seen = ''; try { seen = localStorage.getItem(JOIN_KEY) || ''; } catch (e) { seen = 'x'; }
  if (seen) return;
  listenSecs += dt;
  if (listenSecs > 900 && $('#join').hidden && $('#lore').hidden && !S.sess && !S.sit) {
    try { localStorage.setItem(JOIN_KEY, 'asked'); } catch (e) { /* ignore */ }
    toast('Enjoying this? Leave your email for new soundscapes  ·  tap here', 9000, true);
    $('#toast').onclick = () => { openJoin('prompt'); $('#toast').onclick = null; };
  }
}

/* ================================================================== orbs, dock, keys */
CHAKRA_CSS.forEach((c, i) => {
  const b = el('button', 'orb'); b.type = 'button'; b.style.setProperty('--c', c); b.setAttribute('aria-label', 'Chakra ' + (i + 1)); b.innerHTML = chakraSVG(ORB_FACTS[i], 30, { text: false, bold: true });
  b.addEventListener('click', () => { hideLoreCard(); if (!S.reduce && navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* ignore */ } selectChakra(i); }); $('#orbs').appendChild(b);
  b.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) showLoreCard(i, b); });
  b.addEventListener('mouseleave', hideLoreCard); b.addEventListener('focus', () => showLoreCard(i, b)); b.addEventListener('blur', hideLoreCard);
  let lp = 0; b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') lp = setTimeout(() => { showLoreCard(i, b); lcTimer = setTimeout(hideLoreCard, 5000); }, 450); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(lp)));
});
$('#d-strike').addEventListener('click', () => strike());
$('#d-capture').addEventListener('click', capturePng);
/* Day and night glide: the sky changes over a few seconds and a warm glow rises (sunrise) or sinks (sunset) behind it */
const skyGlow = el('div', 'sky-glow'); skyGlow.setAttribute('aria-hidden', 'true'); document.body.appendChild(skyGlow);
let _glideTO = 0;
function themeGlide(toDay) {
  if (plate) plate.dayRate = S.reduce ? 0 : 1.1;
  document.body.classList.add('theme-glide');
  clearTimeout(_glideTO); _glideTO = setTimeout(() => { if (plate) plate.dayRate = 0; document.body.classList.remove('theme-glide'); }, 3800);
  if (S.reduce || !skyGlow.animate) return;
  skyGlow.style.background = toDay
    ? 'radial-gradient(140% 75% at 50% 100%, rgba(255,208,135,.80) 0%, rgba(255,150,100,.40) 36%, rgba(255,120,90,0) 70%)'
    : 'radial-gradient(140% 75% at 50% 100%, rgba(255,150,100,.72) 0%, rgba(200,90,140,.38) 38%, rgba(70,60,150,0) 72%)';
  skyGlow.animate(toDay
    ? [{ opacity: 0, transform: 'translateY(48%)' }, { opacity: 1, transform: 'translateY(6%)', offset: 0.42 }, { opacity: 0, transform: 'translateY(-34%)' }]
    : [{ opacity: 0, transform: 'translateY(-38%)' }, { opacity: 1, transform: 'translateY(2%)', offset: 0.42 }, { opacity: 0, transform: 'translateY(58%)' }],
  { duration: 2800, easing: 'ease-in-out' });
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* ignore */ }
}
function glideTheme(pref) {                       // switch to a theme with the glide, only when the picture really changes
  const was = isDay();
  setTheme(pref);
  const now = isDay();
  if (now !== was) themeGlide(now);
}
$('#themebtn').addEventListener('click', () => {
  const next = themePref === 'night' ? 'day' : themePref === 'day' ? 'auto' : 'night';
  glideTheme(next);
  toast(next === 'auto' ? 'Live Sky · follows your real clock' : next === 'day' ? 'Daylight' : 'Night', 1800);
});
$('#d-share').addEventListener('click', shareCard);
$('#d-cast').addEventListener('click', () => openCast());
$('#cast-close').addEventListener('click', () => closeModal($('#cast')));
$('#cast-go').addEventListener('click', () => { closeModal($('#cast')); toggleGalleryMode(true); });
$('#d-loop').addEventListener('click', loopRecToggle);
$('#d-voice').addEventListener('click', toggleVoice);
$('#d-hide').addEventListener('click', () => setPanel(!S.nopanel));
$('#d-zen').addEventListener('click', () => toggleZen(true));
$('#panel-close').addEventListener('click', () => setPanel(true));
$('#panel-tab').addEventListener('click', () => setPanel(false));
$('#panel-toggle').addEventListener('click', () => toggleZen());
$('#ctlq').addEventListener('click', () => paintFull());
$('#q-play').addEventListener('click', () => togglePause());
$('#q-sleep').addEventListener('click', () => npGo('sleep'));
$('#q-music').addEventListener('click', () => npGo('music'));
$('#sleepq').addEventListener('click', () => npGo('sleep'));
$('#proq').addEventListener('click', () => openPro());
$('#picq').addEventListener('click', () => npGo('look'));
$('#q-zen').addEventListener('click', () => toggleZen());
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && (e.target.type === 'text' || e.target.type === 'email' || e.target.type === 'number')) return;
  if (e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { hideLoreCard(); if (S.galleryMode) { toggleGalleryMode(false); return; } if (npEl && !npEl.hidden) { npOpen(false); npBtn.focus(); } else if (!$('#veil').hidden) closeModal($('#veil')); else if (!$('#safety').hidden) binauralDecline(); else if (!$('#pro').hidden) closeModal($('#pro')); else if (!$('#cast').hidden) closeModal($('#cast')); else if (!$('#about').hidden) closeAbout(); else if (!$('#join').hidden) closeJoin(); else if (!$('#lore').hidden) closeLore(); else if (!gal.hidden || !$('#mrail').hidden || !$('#scenes').hidden || !adjEl.hidden) closeDrawers(); else if (S.zen) toggleZen(false); else if (paintQuiet) paintFull(); return; }
  if (modalStack.length > 0 || S.noKeys) return;
  if (!plate || $('#splash').classList.contains('gone') === false) return;
  if (e.key === 'F' && e.shiftKey) { toggleGalleryMode(); return; }
  switch (e.key.toLowerCase()) {
    case ' ': if (e.target.tagName !== 'BUTTON') { e.preventDefault(); if (S.paused) togglePause(false); else strike(); } break;
    case 'h': if (paintQuiet && !S.zen) paintFull(); else toggleZen(); break;
    case '[': if (paintQuiet) { paintFull(); setPanel(false); } else setPanel(!S.nopanel); break;
    case 'i': paintInfo(); break;
    case 'k': togglePause(); break;
    case 'g': pourAll(); break;
    case 'l': $('#lore').hidden ? openLore() : closeLore(); break;
    case 'p': capturePng(); break;
    case 'c': shareCard(); break;
    case 'r': toggleRecord(); break;
    case 'o': loopRecToggle(); break;
    case 'v': toggleVoice(); break;
    case 'f': toggleFullscreen(); break;
    case 'n': nextLook(); break;
    case 'w': npOpen(); break;
    case 't': $('#themebtn').click(); break;
    case 'd': cyclePlate(); break;
    case 'j': S.journey ? stopJourney() : (gate('journey') && startJourney()); break;
    case '1': ctl.tool.set(0); break;
    case '2': ctl.tool.set(1); break;
    default:
  }
});

/* ================================================================== pointer */
let drag = null;
const sheetMQ = matchMedia('(max-width: 860px) and (orientation: portrait)');
const panelEl = $('#panel');
let sheetState = 1;         // 0 peek, 1 half, 2 full
const sheetPx = (st) => st === 0 ? 222 + 10 : Math.round(st === 1 ? innerHeight * 0.45 : Math.max(320, innerHeight - 72));
function applySheet(st, animate = true) {
  sheetState = st; document.body.dataset.sheet = String(st);
  panelEl.classList.remove('dragging');
  if (sheetMQ.matches) panelEl.style.height = st === 0 ? '' : sheetPx(st) + 'px';
  else panelEl.style.height = '';
  S._layoutDirty = true;
}
let _layoutTargets = { panelShift: 0, panelShiftY: 0, topShift: 0 };
function measureLayout() {
  if (!plate) return;
  const r = panelEl.getBoundingClientRect();
  if (sheetMQ.matches) {
    _layoutTargets.panelShift = 0;
    const visible = S.zen || S.nopanel ? 0 : Math.max(0, innerHeight - r.top);
    _layoutTargets.panelShiftY = visible / Math.max(1, innerHeight);
    const h = Math.round(visible);
    if (Math.abs(h - (S._sheetH || 0)) > 1) { S._sheetH = h; document.documentElement.style.setProperty('--sheet-h', h + 'px'); }
    document.documentElement.style.setProperty('--stage-cx', '50%');
  } else {
    const dk = $('#dock').getBoundingClientRect();
    _layoutTargets.panelShiftY = S.zen || !dk.height ? 0 : (innerHeight - dk.top + 8) / Math.max(1, innerHeight);
    const lr = looksEl.getBoundingClientRect();
    const leftW = S.zen || S.nopanel || r.width === 0 ? 0 : (r.right + 8);
    const rightW = S.zen || lr.width === 0 ? 0 : (innerWidth - lr.left + 8);
    _layoutTargets.panelShift = (leftW - rightW) / Math.max(1, innerWidth);
    document.documentElement.style.setProperty('--sheet-h', '0px');
    document.documentElement.style.setProperty('--stage-cx', Math.round((leftW + (innerWidth - rightW)) / 2) + 'px');
    const cx = (leftW + innerWidth - rightW) / 2;
    const qw = Math.round(clamp(Math.min(innerWidth - leftW - rightW - 112, 2 * (innerWidth - 196 - cx)), 260, 620));
    if (qw !== S._qw) { S._qw = qw; document.documentElement.style.setProperty('--quote-w', qw + 'px'); }
  }
  const phone = sheetMQ.matches, qOn = !!(ctl.quotes && ctl.quotes.get() > 0);
  let top = 22, base = 96, clear = 0;
  if (phone) {
    const lr = looksEl.getBoundingClientRect(), pr = $('#pause').getBoundingClientRect();
    clear = (S.zen || !lr.height ? pr.bottom : lr.bottom) + 6;
    top = clear + 4; base = 78;
  }
  const qh = qOn ? Math.max(base, quoteEl.offsetHeight) : 0;
  const band = qOn ? top + qh + 14 : clear;
  if (Math.abs(top - (S._qTop || 0)) > 1) { S._qTop = top; document.documentElement.style.setProperty('--quote-top', Math.round(top) + 'px'); }
  _layoutTargets.topShift = band / Math.max(1, innerHeight);
  S._layoutDirty = false;
  S._layoutAt = performance.now();
}
function updatePanelShift(immediate, dt = 0.016) {
  if (!plate) return;
  if (immediate || S._layoutDirty || panelEl.classList.contains('dragging') || (performance.now() - (S._layoutAt || 0) > 650)) measureLayout();
  const kPanel = immediate ? 1 : (1 - Math.exp(-14 * dt));
  const kTop = immediate ? 1 : (1 - Math.exp(-5 * dt));
  plate.panelShift = _layoutTargets.panelShift;
  plate.panelShiftY += (_layoutTargets.panelShiftY - plate.panelShiftY) * (sheetMQ.matches ? kPanel : 1);
  plate.topShift += (_layoutTargets.topShift - plate.topShift) * kTop;
}
const quoteEl = $('#quote');
// drag the sheet by its handle (or tap to cycle, Enter on the keyboard)
{
  const g = $('#grab'); let d = null;
  g.addEventListener('pointerdown', (e) => { g.setPointerCapture(e.pointerId); d = { y0: e.clientY, h0: panelEl.getBoundingClientRect().height, t0: performance.now(), moved: 0, last: e.clientY }; panelEl.classList.add('dragging'); });
  g.addEventListener('pointermove', (e) => {
    if (!d) return; d.moved = Math.max(d.moved, Math.abs(e.clientY - d.y0)); d.v = (e.clientY - d.last); d.last = e.clientY;
    const h = clamp(d.h0 + (d.y0 - e.clientY), 150, innerHeight * 0.92); panelEl.style.height = h + 'px'; document.body.dataset.sheet = h > 260 ? '1' : '0';
  });
  const end = (e) => {
    if (!d) return; const h = panelEl.getBoundingClientRect().height; const moved = d.moved; const flick = d.v || 0; d = null;
    let st;
    if (moved < 8) st = (sheetState + 1) % 3;
    else {
      const cands = [sheetPx(0), sheetPx(1), sheetPx(2)]; const target = h - flick * 8;
      st = cands.reduce((best, c, i) => Math.abs(c - target) < Math.abs(cands[best] - target) ? i : best, 0);
      if (sheetState === 0 && h < cands[0] - 40) { applySheet(0); setPanel(true); return; }
    }
    applySheet(st);
  };
  g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); applySheet((sheetState + 1) % 3); } });
  sheetMQ.addEventListener('change', () => applySheet(sheetState));
  addEventListener('resize', () => applySheet(sheetState));
}
{
  let sw = null;
  panelEl.addEventListener('pointerdown', (e) => { sw = sheetMQ.matches || e.target.closest('input, select, textarea, button, summary, a') ? null : { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  panelEl.addEventListener('pointerup', (e) => {
    const s = sw; sw = null; if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (dx < -70 && -dx > Math.abs(dy) * 1.6) setPanel(true);
  });
  setPanel((() => { try { return localStorage.getItem('svara.nopanel') === '1'; } catch (e) { return false; } })());
}
/* two fingers pinch the whole picture bigger or smaller (the plate and the figure behind it); a lone finger still plays and turns it */
const fingers = new Map(); let pinch = null; let _ptr = null; let _touchTapTO = 0; let _zenWasSleeping = false;
const pinchDist = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
function pinchStart() {
  clearTimeout(_touchTapTO); _touchTapTO = 0;
  const [p, q] = [...fingers.values()];
  pinch = { d0: pinchDist(), s0: plate.viewScale || 1, f0: ctl.figsize.get(), mx0: (p.x + q.x) / 2, my0: (p.y + q.y) / 2, swiped: false };
  if (plate) { plate.setCursor(null, false); plate._dragging = false; }
  drag = null; canvas.classList.remove('dragging');
}
function pinchMove() {
  if (!pinch || fingers.size < 2 || pinch.swiped) return;
  const r = pinchDist() / pinch.d0;
  // two fingers sliding together, up or down, without spreading: up is sunrise, down is sunset
  const [p, q] = [...fingers.values()], dy = (p.y + q.y) / 2 - pinch.my0, dx = (p.x + q.x) / 2 - pinch.mx0;
  if (Math.abs(dy) > 72 && Math.abs(dy) > 2 * Math.abs(dx) && r > 0.8 && r < 1.25) {
    pinch.swiped = true; plate.viewScale = pinch.s0; ctl.figsize.set(pinch.f0, false);      // undo any wobble in the size
    const toDay = dy < 0;
    if (isDay() !== toDay) { glideTheme(toDay ? 'day' : 'night'); toast(toDay ? 'Sunrise · Daylight' : 'Sunset · Night', 2200); }
    return;
  }
  plate.viewScale = clamp(pinch.s0 * r, 0.45, 1.8);
  ctl.figsize.set(clamp(pinch.f0 * r, 0.4, 1.4), false);
}
function fireStageTap(clientX, clientY, button) {
  if (!plate) return;
  if (button === 0 && plate._plateVis < 0.5) {
    drag = { kind: 'sky', x: clientX, y: clientY, lastSwell: performance.now() };
    if (!S.reduce && navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* ignore */ }
    const rc = canvas.getBoundingClientRect(), fx = clamp((clientX - rc.left) / rc.width, 0, 0.999), fy = clamp((clientY - rc.top) / rc.height, 0, 0.999);
    const pan = (fx - 0.5) * 1.5;
    let hue = plate.hue;
    const isHorizon = plate._figB >= 25;
    if (isHorizon && audio.ready) {
      // Interactive "Play the Room" + "Play the Sky": scene-object tactile touches on Horizons!
      const deg = Math.floor(fx * 9) - 2;
      const nhz = audio.scaleHz(deg, fy < 0.52 ? 1 : 0);
      const fig = plate._figB;
      if (fig === 29 && computeSkyEventVec()[0] > 0.05 && fx > 0.44 && fx < 0.72 && fy > 0.44 && fy < 0.76) {
        // Alpine Cabin Christmas mode: tapping the glowing chimney lifts golden embers + soft celesta chord!
        plate.wishTap = [fx, fy, 0.001, 2.0];
        plate.scenePulse = 1.0;
        [0, 2, 4].forEach((d0, k) => audio.playNote(audio.scaleHz(d0, 1), 0.32 - k * 0.05, 5, pan * 0.5 + (k - 1) * 0.2, k > 0, audio.ctx.currentTime + k * 0.09));
      } else if (computeSkyEventVec()[1] > 0.05 && fy < 0.58) {
        // New Year's mode: tapping the sky blooms a quiet custom Hanabi firework right where you touched!
        plate.wishTap = [fx, fy, 0.001, 1.0];
        plate.scenePulse = 1.0;
        audio.playSkyChime(nhz, pan);
        audio.playNote(audio.scaleHz(deg + 2, 1), 0.26, 6, pan * 0.7, true, audio.ctx.currentTime + 0.12);
      } else if (fig === 32 && fy >= 0.48) {
        // Cloud Sea 35,000 ft: tapping the cloud deck gently parts a custom cloud break revealing the next world below!
        const isDayV = (plate._day || 0) >= 0.35;
        const nV = isDayV ? 8 : 5;
        S.cloudTapSlot = ((S.cloudTapSlot ?? -1) + 1) % nV;
        plate.wishTap = [fx, clamp(fy, 0.60, 0.86), 0.001, 3.0 + S.cloudTapSlot];
        plate.scenePulse = 1.0;
        audio.playSkyChime(nhz, pan);
        audio.playCloudEcho(S.cloudTapSlot, isDayV);
        const vNames = isDayV
          ? ['Solar Roof on the Texas Plains', 'Launch Pads · Gulf Coast', 'Mount Fuji · Morning Cloud Sea', 'Grand Canyon · Horseshoe Bend', 'Maldives · Turquoise Coral Atolls', 'Golden Gate Bridge · Pacific Marine Fog', 'Great Pyramids of Giza · The Nile', 'Icelandic Glacial Braided Rivers']
          : ['2049 Metropolis · Pyramid & Geisha', 'Midnight Coast · Lighthouse & Ships', 'Alpine Valley · Night Ski Slopes', 'Kyoto Courtyard · Bamboo & Koi Pond', 'Night Airport · Illuminated Runways'];
        toast(vNames[S.cloudTapSlot], 2400);
      } else if (fig === 33 && fx > 0.58 && fx < 0.86 && fy > 0.36 && fy < 0.72) {
        // Kyoto Courtyard: tapping the stone toro lantern warms its glow & strikes a friction singing bowl!
        plate.scenePulse = 1.0;
        audio.playNote(audio.scaleHz(0, 0), 0.65, 18, (fx - 0.5) * 1.2, false);
      } else if (fig === 28 && fx > 0.56 && fx < 0.84 && fy < 0.62) {
        // Midnight Lighthouse: tapping the lantern/beam pulses the Fresnel glow & sounds a warm bronze bell
        plate.scenePulse = 1.0;
        audio.playZenBell(0.45);
      } else if (fig === 27 && fx > 0.46 && fy > 0.18 && fy < 0.78) {
        // 2049 Rain: Gaze Follows Your Tap! She turns to smile toward you as cyan-gold holographic dust cascades from her fan into the street reflection
        plate.wishTap = [fx, fy, 0.001, 20.0];
        plate.scenePulse = 1.0;
        audio.playNote(audio.scaleHz(2, 0), 0.55, 17, 0.35, false);
        audio.playSkyChime(audio.scaleHz(4, 1), 0.42);
      } else if (fig === 37 && fx < 0.36 && fy > 0.56) {
        // Library in the Rain: tapping the emerald-brass banker's lamp warms its glow & strikes a soft felt-piano chord!
        plate.scenePulse = 1.0;
        [0, 2, 4].forEach((d0, k) => audio.playNote(audio.scaleHz(d0, 0), 0.36 - k * 0.06, 7, -0.35 + k * 0.14, k > 0, audio.ctx.currentTime + k * 0.08));
      } else if (fig === 37 && fx >= 0.36 && fx <= 0.65 && fy > 0.12 && fy < 0.78) {
        // Library in the Rain: tapping the leaded glass pane chimes a raindrop tap
        plate.scenePulse = 0.6;
        audio._playGlassTap?.();
        audio.playSkyChime(nhz, pan);
      } else if (fig === 38) {
        // Venetian Canal: tapping the canal ripples amber lantern reflections & plucks a water harp note
        plate.scenePulse = 0.85;
        audio.playWaterRipple(nhz, pan);
      } else if (fig === 39) {
        // Abyssal Observatory: tapping pulses bioluminescence & sounds a soft sub-aqueous resonant bowl
        plate.scenePulse = 1.0;
        audio.playNote(audio.scaleHz(deg, 0) * 0.5, 0.45, 0, pan, false);
      } else if (fig === 40) {
        // Sahara Nomad: tapping the dunes or desert sky warms the camp lantern & plucks a quiet desert fifth
        plate.scenePulse = 0.9;
        audio.playNote(audio.scaleHz(deg, 0), 0.38, 6, pan, false);
        audio.playNote(audio.scaleHz(deg + 4, 0), 0.24, 6, pan * 0.6, true, audio.ctx.currentTime + 0.14);
      } else if (fig === 41) {
        // Shinkansen Sakura: tapping flutters cherry blossoms & plays a delicate koto harmonic
        plate.scenePulse = 0.95;
        audio.playNote(audio.scaleHz(deg, 1), 0.34, 6, pan, false);
      } else if (fig === 42 || fig === 43) {
        // Mediterranean Superyacht & Aegean Schooner: tapping shimmers the sunlit sea & rings a warm open harp triad
        plate.scenePulse = 0.9;
        audio.playWaterRipple(nhz, pan);
        audio.playNote(audio.scaleHz(deg + 2, 1), 0.24, 5, pan * 0.7, true, audio.ctx.currentTime + 0.11);
      } else if (fig === 30) {
        // Rain on Glass: tapping the glass pane shimmers droplets & plays a delicate glass raindrop chime
        plate.scenePulse = 1.0;
        audio._playGlassTap?.();
        audio.playSkyChime(nhz, pan);
      } else if (fy < 0.52) {
        audio.playSkyChime(nhz, pan);
      } else {
        audio.playWaterRipple(nhz, pan);
      }
      loopCapture({ k: 'n', hz: nhz, v: 0.5, pan });
      const pc = ((Math.round(12 * Math.log2(Math.max(20, nhz) / 261.63)) % 12) + 12) % 12;
      hue = ((((pc * 7) % 12) / 12 + 0.35 * plate.hue) % 1 + 1) % 1;
    } else {
      strike(0, 0);
      if (S.playable && audio.ready) {
        const deg = Math.floor(fx * 10) + Math.floor((1 - fy) * 3), nhz = audio.scaleHz(deg - 3, 0);
        audio.playNote(nhz, 0.7, -1, (fx - 0.5) * 1.6); loopCapture({ k: 'n', hz: nhz, v: 0.7, pan: (fx - 0.5) * 1.6 });
        const pc = ((Math.round(12 * Math.log2(Math.max(20, nhz) / 261.63)) % 12) + 12) % 12;
        hue = ((((pc * 7) % 12) / 12 + 0.35 * plate.hue) % 1 + 1) % 1;
      }
    }
    plate.gasBurst(fx, 1 - fy, hue, 1);
    return;
  }
  const pt = plate.pickPlate(clientX, clientY);
  const toolBrush = plate.tool === 'brush';
  if (button === 0 && pt && pt.inside && toolBrush) { drag = { kind: 'brush' }; plate.setCursor(pt, true); }
  else if (button === 0 && pt && pt.inside && !toolBrush) {
    strike(pt.x, pt.y);
    if (!S.reduce && navigator.vibrate) try { navigator.vibrate(10); } catch (e) { /* ignore */ }
    if (S.playable) {
      const deg = Math.floor((clamp((pt.x + 1) / 2, 0, 0.999)) * 10) + Math.floor((1 - clamp((pt.y + 1) / 2, 0, 0.999)) * 3);
      const nhz = audio.scaleHz(deg - 3, 0); audio.playNote(nhz, 0.7, -1, pt.x * 0.8);
      loopCapture({ k: 'n', hz: nhz, v: 0.7, pan: pt.x * 0.8 });
    }
    drag = { kind: 'none' };
  } else { drag = { kind: 'orbit', x: clientX, y: clientY }; plate._dragging = true; canvas.classList.add('dragging'); }
  if (sheetMQ.matches && sheetState > 0 && !S.zen) applySheet(0);
}
function bindCanvas(cv) {
  let _hgTapAt = 0, _hgTapX = 0, _hgTapY = 0;
  const hitSandglass = (cx, cy) => {
    if (!S.hg || !plate || !plate.hourglass || plate.hourglass[0] < 0.25) return false;
    const rc = cv.getBoundingClientRect();
    const fx = (cx - rc.left) / Math.max(1, rc.width);
    const fy = (cy - rc.top) / Math.max(1, rc.height);
    const hgCx = 0.5 + (plate.panelShift || 0) * 0.5;
    return Math.abs(fx - hgCx) < 0.14 && Math.abs(fy - 0.50) < 0.30;
  };
  cv.addEventListener('pointerdown', (e) => {
    if (!plate) return;
    const isTouch = e.pointerType === 'touch';
    // In Zen mode when controls are hidden, first single tap wakes controls calmly without firing a note/burst
    if (S.zen && !document.body.classList.contains('zen-peek')) {
      _zenWasSleeping = true;
      zenPeek(e);
      if (isTouch) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      return;
    }
    _zenWasSleeping = false;
    if (kal && kal.on && (kal.current.kind === 'rain' || kal.current.kind === 'painting')) return;   // a finger wipes a rainy window, or turns to the next painting
    // Double-tap / double-click directly on the visible Sandglass flips it immediately!
    if (e.button === 0 && hitSandglass(e.clientX, e.clientY)) {
      const nowMs = performance.now();
      if (nowMs - _hgTapAt < 380 && Math.hypot(e.clientX - _hgTapX, e.clientY - _hgTapY) < 42) {
        _hgTapAt = 0;
        clearTimeout(_touchTapTO); _touchTapTO = 0;
        hgFlip();
        return;
      }
      _hgTapAt = nowMs; _hgTapX = e.clientX; _hgTapY = e.clientY;
    }
    if (isTouch) {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (fingers.size === 2) { pinchStart(); return; }
      if (fingers.size > 2) return;
      // Defer single-finger strike/burst briefly so a 2nd pinch finger cancels it cleanly
      const sx = e.clientX, sy = e.clientY, btn = e.button;
      clearTimeout(_touchTapTO);
      _touchTapTO = setTimeout(() => { _touchTapTO = 0; if (!pinch && fingers.size <= 1) fireStageTap(sx, sy, btn); }, 85);
      return;
    }
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    fireStageTap(e.clientX, e.clientY, e.button);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!plate) return;
    if (fingers.has(e.pointerId)) {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) { pinchMove(); return; }
    }
    if (_zenWasSleeping) return;
    updateStarWhisper(e.clientX, e.clientY);
    { // the cursor passing through the smoke displaces it a little
      const rc = cv.getBoundingClientRect(), now = e.timeStamp;
      if (_ptr && now > _ptr.t && !drag && !pinch) {
        const dts = Math.max(0.008, (now - _ptr.t) / 1000), vx = (e.clientX - _ptr.x) / rc.height / dts, vy = -(e.clientY - _ptr.y) / rc.height / dts;
        if (Math.abs(vx) + Math.abs(vy) > 0.01) plate.gasPoke((e.clientX - rc.left) / rc.width, 1 - (e.clientY - rc.top) / rc.height, vx, vy);
      }
      _ptr = { x: e.clientX, y: e.clientY, t: now };
    }
    if (drag && drag.kind === 'brush') plate.setCursor(plate.pickPlate(e.clientX, e.clientY), true);
    else if (drag && drag.kind === 'sky' && plate._figB >= 25 && audio.ready) {
      const nowMs = performance.now();
      const dist = Math.hypot(e.clientX - drag.x, e.clientY - drag.y);
      if (dist > 48 && nowMs - drag.lastSwell > 1400) {
        drag.x = e.clientX; drag.y = e.clientY; drag.lastSwell = nowMs;
        const rc = cv.getBoundingClientRect(), fx = clamp((e.clientX - rc.left) / rc.width, 0, 0.999);
        audio.playSkySwell(audio.scaleHz(Math.floor(fx * 7), 0), (fx - 0.5) * 1.4);
      }
    }
    else if (drag && drag.kind === 'orbit') {
      plate.yaw -= (e.clientX - drag.x) * 0.006; plate.pitch = clamp(plate.pitch + (e.clientY - drag.y) * 0.005, 0.25, 1.5);
      drag.x = e.clientX; drag.y = e.clientY;
    }
  });
  const endDrag = (e) => {
    if (e && fingers.has(e.pointerId)) {
      fingers.delete(e.pointerId);
      if (fingers.size === 2) { pinchStart(); return; }
      if (fingers.size < 2 && pinch) { pinch = null; _ptr = null; }
    }
    if (fingers.size) return;
    _zenWasSleeping = false;
    if (plate) { plate.setCursor(null, false); plate._dragging = false; }
    drag = null; cv.classList.remove('dragging');
  };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('lostpointercapture', endDrag);
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (plate._plateVis < 0.5) { ctl.figsize.set(clamp(ctl.figsize.get() * (1 - e.deltaY * 0.0012), 0.4, 1.4), false); return; }
    plate.dist = clamp(plate.dist * (1 + e.deltaY * 0.001), 2.2, 6);
  }, { passive: false });
  cv.addEventListener('dblclick', () => {
    plate.viewScale = 1;
    if (plate._plateVis < 0.5) { ctl.figsize.set(0.86, false); toast('Figure fitted to the screen', 1500); return; }
    plate.yaw = 0; plate.pitch = 1.5; plate.dist = 4.2; ctl.figsize.set(0.86, false); toast('View reset: looking down onto the plate', 1500);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
}
bindCanvas(canvas);

/* ================================================================== audio hooks */
audio.onNote = (hz, vel) => {
  S.lastNoteHz = hz;
  const f = foldHz(hz);
  plate.setModeForHz(f);
  if (vel > 0.3) plate.strike((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, 0.45 * vel);
};

/* ================================================================== main loop */
let last = performance.now();
function backdropHue() {
  // the backdrop wears the chosen jewel's colour, music or not; only a free tone or a voice follows its pitch
  if (S.voice && V.hz) return pitchHue(V.hz);
  if (S.free && !S.journey) return pitchHue(S.freq);
  const hz = TUNINGS[TUNING_NAMES[S.tuning]].hz; const f = S.freq; let pos = S.chakra;
  if (f <= hz[0]) pos = 0; else if (f >= hz[6]) pos = 6;
  else for (let i = 0; i < 6; i++) if (f <= hz[i + 1]) { pos = i + (f - hz[i]) / (hz[i + 1] - hz[i]); break; }
  return chakraHue(S.journey ? pos : S.chakra);
}
let _lastDraw = 0;
/* Sound protection: crackle in the sound usually means the computer is too busy. If the screen stays slow for a
   while, ease the load once: the 30 fps saver on, and the 3D headphone ambience off. The listener can switch either back. */
let _wsLast = 0, _wsAvg = 0.016, _wsSlow = 0, _wsDone = false;
function watchSmoothness(now) {
  if (_wsDone || !audio.ready || S.paused) { _wsLast = now; return; }
  const dt = (now - _wsLast) / 1000; _wsLast = now;
  if (dt <= 0 || dt > 0.5) return;                       // a hidden tab or a stall is not slow drawing
  _wsAvg = _wsAvg * 0.95 + dt * 0.05;
  _wsSlow = _wsAvg > 0.045 ? _wsSlow + dt : Math.max(0, _wsSlow - dt * 2);   // under about 22 fps
  if (_wsSlow < 15) return;
  _wsDone = true;
  let changed = false;
  if (ctl.lowpower && !ctl.lowpower.get()) { ctl.lowpower.set(true); changed = true; }
  if (ctl.space && ctl.space.get() > 0) { ctl.space.set(0); changed = true; }
  if (changed) toast('Svara eased its visuals to keep the sound smooth. You can change this in the settings panel.', 6500);
}
function loop(now) {
  requestAnimationFrame(loop);
  if (S.capturing || document.hidden || document.body.classList.contains('on-splash')) return;
  watchSmoothness(now);
  // a painting hanging still needs far fewer beats than a living scene: about fifteen a second keeps the sound and the card on time
  const resting = kal && kal.on && kal.still && !S.kalVoice && !S.capturing;
  const minInterval = resting ? 60 : (plate && plate.lowPower) ? 33 : 0;
  if (minInterval && (now - _lastDraw) < minInterval) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now; _lastDraw = now;
  tick(dt);
}
/* Circadian acoustic arc: subtly warms the top end through evening/night so all-day listening stays unfatiguing */
function toneSteady() { try { return localStorage.getItem('svara.tone') === 'steady'; } catch (e) { return false; } }
function updateCircadianSound() {
  if (!audio.ready) return;
  if (toneSteady()) { audio.setCircadianTop(4000); return; }
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  // Morning (7-12): bright & open ~4400 Hz; afternoon: 4000 Hz; evening: 3200 Hz; night (22-5): 2500 Hz
  const hz = h >= 6 && h < 12 ? 4400 : h >= 12 && h < 18 ? 4000 : h >= 18 && h < 22 ? 3200 : 2500;
  audio.setCircadianTop(hz);
}
setInterval(updateCircadianSound, 60000);

/* Zero-server deterministic Listen Together (#room=<name>): same minute -> same chakra, style, and figure on any device */
function mulberry32(seed) {
  return () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashStr(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function syncRoom(force) {
  if (!S.room || !audio.ready || S.paused) return;
  const bucket = Math.floor(Date.now() / 180000); // synchronized 3-minute chapters
  if (!force && bucket === S.roomMinute) return;
  S.roomMinute = bucket;
  const rng = mulberry32(hashStr(S.room + ':' + bucket));
  const styles = [1, 2, 3, 4, 7, 10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29];
  const st = styles[Math.floor(rng() * styles.length)];
  const ch = Math.floor(rng() * 7);
  const figs = driftPoolNow();
  const fig = figs[Math.floor(rng() * figs.length)];
  const scapes = [1, 2, 3, 6, 7, 8, 9];
  const sv = scapes[Math.floor(rng() * scapes.length)];
  audio.crossfadeMusic(() => {
    ctl.style.set(st, true); audio.setStyle(st);
    ctl.scape.set(sv, true); audio.setScape(sv, 0.5);
    selectChakra(ch, true);
    if (ctl.fig) plate.setFigure(fig);
  }, { fadeOut: 3.0, hold: 0.6, fadeIn: 3.5 });
  S.wander = false; if (ctl.wander) ctl.wander.set(false, true);
  toast(`Room “${S.room}” · ${chakraName(ch)} · ${STYLES[st]}`, 3000);
}
function enterRoom(slug) {
  S.room = String(slug).trim().slice(0, 32);
  S.roomMinute = -1;
  if (audio.ready) syncRoom(true);
}

/* Web MIDI input: play Svara from any connected MIDI keyboard (Chromium) */
function initMidi() {
  if (!navigator.requestMIDIAccess || S._midiInit) return;
  S._midiInit = true;
  navigator.requestMIDIAccess().then((access) => {
    const bind = (input) => {
      input.onmidimessage = (m) => {
        const [st, note, vel] = m.data;
        if ((st & 0xf0) === 0x90 && vel > 0 && audio.ready && !S.paused) {
          const hz = audio.refA * Math.pow(2, (note - 69) / 12);
          const v = clamp(vel / 127, 0.15, 1);
          audio.playNote(hz, v, -1, clamp((note - 60) / 36, -0.8, 0.8));
          plate.setModeForHz(foldHz(hz));
          plate.strike(clamp((note - 60) / 36, -0.7, 0.7), 0, v * 0.8);
          plate.gasBurst(clamp((note - 36) / 48, 0.1, 0.9), 0.5, pitchHue(hz), v);
        }
      };
    };
    access.inputs.forEach(bind);
    access.onstatechange = (e) => { if (e.port.type === 'input' && e.port.state === 'connected') bind(e.port); };
  }).catch(() => { /* user declined or unsupported */ });
}

/* The browser slows or stops drawing frames when the screen sleeps, the window is covered or the tab is hidden,
   but the music keeps playing. So Drift, sessions, the sleep fade, figures and quotes keep real time instead:
   each frame, and a once-a-second timer, advance them by the time that has truly passed, one second at most per step. */
let clockAt = performance.now();
function advanceClock() {
  const now = performance.now();
  const gap = Math.min(600, (now - clockAt) / 1000); clockAt = now;
  if (S.paused) return;
  for (let left = gap; left > 0.0005; left -= 1) clockTick(Math.min(1, left));
}
setInterval(advanceClock, 1000);
function clockTick(dt) {
  if (S.room) syncRoom(false);
  if (S.voyage) voyageTick(dt);
  if (S.sunrise) sunriseTick();
  if (S.pomo) pomoTick(dt);
  if (S.hg) hgTick(dt);
  if (S.journey) journeyTick(dt);
  if (S.sit) sitTick(dt);
  if (kal && kal.on) kalTick(dt);
  if (S.focus) focusTick(dt);
  if (S.sleep) sleepTick(dt);
  figTick(dt); quoteTick(dt);
  if (S.sess) sessionTick(dt);
  nyMidnightTick();
  driftTick(dt);
}
function tick(dt) {
  updatePanelShift(false, dt);
  advanceClock();
  if (S.paused) {
    plate.paused = true;
    if (!S.pausedFrameDrawn) { plate.frame(0); S.pausedFrameDrawn = true; }
    paintPaused();
    return;
  }
  S.pausedFrameDrawn = false;
  plate.paused = false;
  loopTick(dt); voiceTick(dt);
  captionTick(dt);
  joinPromptTick(dt); dailyTick(dt);
  breathTick(dt);
  S.kick = Math.max(0, S.kick - dt / 1.4);
  frameTick(dt);
}
function driftTick(dt) {
  if (S.asmrAuto && audio.ready && !S.sess) {                // textures drift: rain, wind, drops, quiet, then round again (off by default)
    S.asmrT += dt;
    if (S.asmrT >= [30, 60, 90][ctl.asmrsec.get()]) { S.asmrT = 0; S.asmrI = (S.asmrI + 1) % 5; if (S.asmrI === 2) S.asmrI = 3; }
    const PEAK = [0.5, 0.5, 0, 0.4];                            // rain, wind, sand (never: its grain crackles, so it is a hand-set texture only), drops
    const w = [S.asmrI === 0, S.asmrI === 1, S.asmrI === 2, S.asmrI === 3];
    S.asmrLvl = S.asmrLvl.map((v, k) => v + ((w[k] ? PEAK[k] : 0) - v) * Math.min(1, dt / 5));
    S.asmrPush += dt;
    if (S.asmrPush > 0.2) {
      S.asmrPush = 0; const [rain, wind, sand, drops] = S.asmrLvl;
      ctl.rain.set(rain, true); ctl.wind.set(wind, true); ctl.sand.set(sand, true); ctl.drops.set(drops, true);
      audio.setBeds(rain, wind, sand); audio.setDrops(drops);
    }
  }
  if (S.wander && audio.ready && audio.style > 0 && !S.journey && !S.sess && !S.sit && !S.sleep && !drag) {
    S.wanderT += dt;
    if (S.wanderT >= [60, 120, 180, 300, 600][ctl.wandermin.get()]) { S.wanderT = 0; wanderNext(); }
    S.driftT += dt; if (S.driftT >= 20) { S.driftT = 0; driftNudge(); }
  }
  if (S.sceneDrift && audio.ready && !S.journey && !S.sess && !S.sit && !S.sleep && !drag) {
    S.sdT += dt;
    if (S.sdT >= [180, 300, 600, 1200][ctl.scenemin.get()]) { S.sdT = 0; sceneDriftNext(); }
  }
}
function nyMidnightTick() {
  const d = new Date(), mo = d.getMonth() + 1, dy = d.getDate(), hr = d.getHours(), mn = d.getMinutes();
  if (mo === 1 && dy === 1 && hr === 0 && mn === 0 && S.nyMidnightYear !== d.getFullYear()) {
    S.nyMidnightYear = d.getFullYear();
    if (audio.ready) audio.playZenBell(0.95);
    const tq = S.quotes && S.quotes.newyear && S.quotes.newyear[0];
    if (tq) showQuote(tq);
    toast(`Happy New Year ${d.getFullYear()} · Ring out the old, ring in the new`, 8000);
  }
}
function computeSkyEventVec() {
  if (S.reduce) return [0, 0, 0, 0];
  const d = new Date(), mo = d.getMonth() + 1, dy = d.getDate(), hr = d.getHours(), mn = d.getMinutes();
  const isNyFinale = (mo === 12 && dy === 31 && hr === 23 && mn >= 59) || (mo === 1 && dy === 1 && hr === 0 && mn <= 3);
  const m = ctl.skyevent ? ctl.skyevent.get() : 0;
  if (m === 1) return [1, 0, 0, 0];
  if (m === 2) return [0, isNyFinale ? 2 : 1, 0, 0];
  if (m === 3) return [0, 0, 1, 1];
  if (m === 4) return [1, isNyFinale ? 2 : 1, 1, 1];
  if (m === 5) return [0, 0, 0, 0];
  // Auto: real calendar seasonal magic (Dec 1-26 Christmas, Dec 31-Jan 2 New Year, 23:59-00:03 Midnight Finale) + SpaceX sky
  const xmas = (mo === 12 && dy >= 1 && dy <= 26) ? 1.0 : 0.0;
  const ny = isNyFinale ? 2.0 : ((mo === 12 && dy === 31) || (mo === 1 && dy <= 2)) ? 1.0 : 0.0;
  return [xmas, ny, 0.85, 0.85];
}
function frameTick(dt) {
  railSync();
  if (plate) {
    audio.setHorizonFig(plate._figB);
    plate.weather = audio.getWeatherLevels();
    const skyEv = computeSkyEventVec();
    plate.skyEvent = skyEv;
    if (plate.wishTap && plate.wishTap[3] > 0 && plate.wishTap[2] < 13) plate.wishTap[2] += dt;
    if (plate._figB === 32 && audio.ready && !S.paused) {
      const isDayV = (plate._day || 0) >= 0.35;
      const autoSlot = Math.floor((plate.time * (plate.motion || 0)) / 48.0);
      if (S.cloudAutoSlot != null && autoSlot !== S.cloudAutoSlot && !(plate.wishTap && plate.wishTap[3] >= 2.5 && plate.wishTap[2] < 12)) {
        audio.playCloudEcho(autoSlot % (isDayV ? 8 : 5), isDayV);
      }
      S.cloudAutoSlot = autoSlot;
    } else {
      S.cloudAutoSlot = null;
    }
    const sky = plate.skyShow;                       // sleigh bells and rocket rumble only while that one is in the sky
    audio.setSkyEvent(sky ? [sky.santa >= 0 ? skyEv[0] : 0, skyEv[1], skyEv[2], sky.starship >= 0 ? skyEv[3] : 0] : skyEv);
    if (S.hg) {
      const hg = S.hg;
      hg.op = Math.min(1, (hg.op || 0) + dt * 1.6);
      let ang = 0;
      if (hg.flipT > 0) {
        hg.flipT += dt;
        const u = clamp(hg.flipT / hg.flipDur, 0, 1);
        const e3 = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        if (u >= 0.5 && !hg.flipped) {
          hg.flipped = true;
          hg.t = 0;
          if (hg.pendingTotal != null) { hg.total = hg.pendingTotal; hg.pendingTotal = null; }
          if (hg.pendingStyle != null) { hg.curStyle = hg.pendingStyle; if (ctl.hgstyle) ctl.hgstyle.set(hg.pendingStyle, true); hg.pendingStyle = null; }
          if (hg.pendingLabel != null) { hg.phaseLabel = hg.pendingLabel; hg.pendingLabel = null; }
        }
        ang = e3 * Math.PI;
        if (u >= 1) { hg.flipT = 0; ang = 0; }
      }
      const prog = clamp(hg.t / Math.max(1, hg.total), 0, 1);
      const stIdx = hg.curStyle != null ? hg.curStyle : (ctl.hgstyle ? ctl.hgstyle.get() : 0);
      plate.hourglass = [hg.op, prog, stIdx, ang];
      if (!hg.done) hgSyncReadout();
    } else if (S.hgFadeOut > 0.001) {
      S.hgFadeOut = Math.max(0, S.hgFadeOut - dt * 1.9);
      plate.hourglass = [S.hgFadeOut, S.hgLastProg || 0, S.hgLastStyle || 0, 0];
    } else if (plate.hourglass && plate.hourglass[0] > 0) {
      plate.hourglass = [0, 0, 0, 0];
    }
    S.hgFlow = Math.max(0, (S.hgFlow || 0) - dt * 0.9);
    document.body.classList.toggle('dark-sky', plate._figB === 34);
    if (S.lightSync) pushRoomLight(false, false);
  }
  const breathF = S.breath ? 0.3 + 0.7 * S.breathLevel : 1;
  const music = audio.style > 0 && !S.journey;
  const e = audio.ready ? audio.getEnergy() : 0.2;
  let amp;
  if (music) amp = clamp(0.12 + e * 0.9, 0, 1.2) * breathF;
  else amp = S.amp * (0.62 + 0.55 * S.kick + 0.5 * Math.min(1, e)) * breathF;
  if (S.voice) amp = clamp(0.08 + V.lvl * 1.25, 0, 1.2) * breathF;
  const k6 = 1 - Math.exp(-6 * dt);
  plate.amp = lerp(plate.amp, amp, k6);
  plate.energy = lerp(plate.energy, Math.max(e * 0.7, S.amp * 0.2) * breathF, k6);
  // Focus: the sand breathes slowly (about six breaths a minute), never flickering at the beat itself
  plate.breath = lerp(plate.breath, S.breath ? S.breathLevel : S.focus ? 0.35 + 0.35 * Math.sin(S.focus.t * Math.PI * 0.2) : 0, k6);
  plate.hueTarget = backdropHue();
  plate.petalTarget = S.free || audio.style > 0 ? 12 : PETALS[S.chakra] || 12;
  // grain sounds: pouring and brushing
  const pouring = plate.isPouring() && plate.pour.time < plate.pour.dur;
  const brushing = drag && drag.kind === 'brush' ? Math.min(1, Math.hypot(plate.cursor.vx, plate.cursor.vy) * 40) : 0;
  S.flow = lerp(S.flow || 0, Math.max(pouring ? 1 : 0, brushing * 0.7, (S.hgFlow || 0) * 0.55), 1 - Math.exp(-4 * dt));
  if (audio.ready) audio.setFlow(S.flow * 0.9);
  gasDrive(dt);
  if (S.recT0 && audio._rec) { const s = (performance.now() - S.recT0) / 1000; $('#recstat').textContent = `Recording ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
  // Skip GPU draw when Sleep veil is nearly opaque (saves battery overnight)
  if (S.sleep && parseFloat($('#sleepveil').style.opacity || '0') >= 0.89) return;
  if (kal && kal.on) { kalFrame(dt); if (kal && kal.covering) { thumbTick(kal.cv, true); return; } }
  plate.frame(dt); thumbTick(canvas, false);
}
const lerp = (a, b, t) => a + (b - a) * t;

/* Gas clouds listen through Meyda (js/vendor/meyda.min.js, MIT): loudness, the bass, note onsets and the sounding pitch class.
   It reads the analyser that is already on the master bus, about 30 times a second; nothing extra sits in the audio path. */
const GD = { buf: null, prev: null, mean: 1, t: 0, loading: false };
function gasDrive(dt) {
  if (!plate.gas || plate.gasAmt <= 0.001 || !audio.ready || S.paused) return;
  const M = window.Meyda;
  if (!M) {
    if (!GD.loading) { GD.loading = true; const sc = document.createElement('script'); sc.src = 'js/vendor/meyda.min.js'; sc.async = true; document.head.appendChild(sc); }
    plate.gasDrive.level = lerp(plate.gasDrive.level, Math.min(1, plate.energy * 1.5), 0.1);    // until Meyda arrives, the plain energy
    return;
  }
  GD.t += dt; if (GD.t < 1 / 30) return; GD.t = 0;
  const an = audio.analyser;
  if (!GD.buf || GD.buf.length !== an.fftSize) { GD.buf = new Float32Array(an.fftSize); GD.prev = null; }
  an.getFloatTimeDomainData(GD.buf);
  M.bufferSize = GD.buf.length; M.sampleRate = audio.ctx.sampleRate;
  let f; try { f = M.extract(['rms', 'amplitudeSpectrum', 'chroma', 'loudness'], GD.buf); } catch (e) { return; }
  const amp = f.amplitudeSpectrum; let flux = 0;                     // spectral flux, by hand: Meyda's own needs a fix upstream
  if (GD.prev) for (let i = 0; i < amp.length; i++) { const d = amp[i] - GD.prev[i]; if (d > 0) flux += d; }
  GD.prev = Float32Array.from(amp);
  const d = plate.gasDrive;
  if (flux > GD.mean * 1.8 + 0.4 && f.rms > 0.008) { d.onset = true; d.punch = Math.min(1, (flux - GD.mean * 1.8) / (GD.mean * 3 + 1)); }  // a note has landed, and how firmly
  GD.mean += (flux - GD.mean) * 0.06;
  d.level = lerp(d.level, Math.min(1, f.rms * 5), 0.25);
  let cs = 0, ct = 1e-6; for (let i = 1; i < amp.length; i++) { cs += i * amp[i]; ct += amp[i]; }   // spectral centroid: how bright the sound is
  d.bright = lerp(d.bright || 0.3, Math.max(0, Math.min(1, Math.log2(1 + cs / ct) / 6)), 0.15);
  const sp = f.loudness.specific, tot = Math.max(1e-6, f.loudness.total);
  d.bass = lerp(d.bass, Math.min(1, ((sp[0] + sp[1] + sp[2] + sp[3]) / tot) * 2.2), 0.1);
  let best = -1, bv = 0.45; f.chroma.forEach((v, i) => { if (v > bv) { bv = v; best = i; } }); d.pc = best;
  if (!d.chroma) d.chroma = new Float32Array(12);
  f.chroma.forEach((v, i) => { d.chroma[i] += (v - d.chroma[i]) * 0.35; });      // the whole chord, smoothed
}

/* ================================================================== look rail: what you see, always one tap away */
const ICON = (body) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ring6 = (r, rr0, cx = 12, cy = 12) => Array.from({ length: 6 }, (_, k) => `<circle cx="${(cx + r * Math.cos(k * Math.PI / 3)).toFixed(2)}" cy="${(cy + r * Math.sin(k * Math.PI / 3)).toFixed(2)}" r="${rr0}"/>`).join('');
const ring8 = Array.from({ length: 8 }, (_, k) => `<circle cx="${(12 + 6.6 * Math.cos(k * Math.PI / 4)).toFixed(2)}" cy="${(12 + 6.6 * Math.sin(k * Math.PI / 4)).toFixed(2)}" r="2.1"/>`).join('');
const trefoilPath = () => { let d = ''; for (let k = 0; k <= 60; k++) { const t = k / 60 * Math.PI * 2; d += (k ? 'L' : 'M') + (12 + (Math.sin(t) + 2 * Math.sin(2 * t)) * 2.7).toFixed(2) + ' ' + (12 - (Math.cos(t) - 2 * Math.cos(2 * t)) * 2.7).toFixed(2); } return d + 'Z'; };
const starPath = (n, r1, r2) => { let d = ''; for (let k = 0; k < 2 * n; k++) { const a = -Math.PI / 2 + k * Math.PI / n, r = k % 2 ? r2 : r1; d += (k ? 'L' : 'M') + (12 + r * Math.cos(a)).toFixed(2) + ' ' + (12 + r * Math.sin(a)).toFixed(2); } return d + 'Z'; };
S.pins = (() => { try { const a = JSON.parse(localStorage.getItem('svara.pins') || 'null'); if (Array.isArray(a)) return a; } catch (e) { /* none saved */ } return []; })();
const savePins = () => { try { localStorage.setItem('svara.pins', JSON.stringify(S.pins)); } catch (e) { /* private mode */ } };
const LOOK_NAMES = { gallery: 'Worlds', paint: 'Paintings', space: 'Deep Space', ages: 'Ages', journey: 'Journey', true: 'Kaleido', mrail: 'Music', scenes: 'Sounds', focus: 'Focus', plate: 'Plate' };
const LOOKS = [
  { fig: 1, label: 'Flower of Life', svg: ICON(`<circle cx="12" cy="12" r="4.2"/>${ring6(4.2, 4.2)}`) },
  { fig: 2, label: 'Metatron\u2019s Cube', svg: ICON('<path d="M12 3.5 19.4 7.75v8.5L12 20.5l-7.4-4.25v-8.5Z"/><path d="M12 3.5v17M4.6 7.75l14.8 8.5M19.4 7.75l-14.8 8.5"/><circle cx="12" cy="12" r="2.4"/>') },
  { fig: 3, label: 'Infinity streams', svg: ICON('<path d="M12 12C9.6 8 4 7.4 4 12s5.6 4 8 0 8.4-4 8 0-5.6 4-8 0Z"/>') },
  { fig: 4, label: 'Golden tunnel', svg: ICON('<rect x="3.5" y="3.5" width="17" height="17" rx="1"/><rect x="7.4" y="7.4" width="9.2" height="9.2"/><rect x="10.3" y="10.3" width="3.4" height="3.4"/><path d="M3.5 3.5l3.9 3.9M20.5 3.5l-3.9 3.9M3.5 20.5l3.9-3.9M20.5 20.5l-3.9-3.9"/>') },
  { fig: 5, label: 'Gold filigree', svg: ICON(`<circle cx="12" cy="12" r="2"/>${ring8}`) },
  { fig: 0, label: 'Lotus only', svg: ICON('<path d="M12 19.5C7 17 6.6 10.4 12 5c5.4 5.4 5 12-0 14.5Z"/><path d="M12 19.5C6.6 19.6 3.4 15.4 3.6 10.2 8 10.6 11 13.6 12 19.5ZM12 19.5c5.4.1 8.6-4.1 8.4-9.3C16 10.6 13 13.6 12 19.5Z"/>') },
  { fig: 6, label: 'Drift: the figure changes every few minutes', svg: ICON('<path d="M3.5 8h3.2c2.6 0 3.6 1.4 5.2 4s2.6 4 5.2 4h3.4M3.5 16h3.2c1.3 0 2.2-.4 3-1.2M13.3 9.2c.8-.8 1.7-1.2 3-1.2h3.4"/><path d="m17.6 5.4 2.9 2.6-2.9 2.6M17.6 13.4l2.9 2.6-2.9 2.6"/>') },
  { fig: 7, label: 'Seed of Life', svg: ICON(`<circle cx="12" cy="12" r="3.3"/>${ring6(3.3, 3.3)}<circle cx="12" cy="12" r="8.4" stroke-opacity=".5"/>`) },
  { fig: 8, label: 'Vesica Piscis', svg: ICON('<circle cx="9" cy="12" r="5.6"/><circle cx="15" cy="12" r="5.6"/>') },
  { fig: 9, label: 'Sri Yantra', svg: ICON('<path d="M12 4 19.4 17H4.6Z"/><path d="M12 20 4.2 7.6h15.6Z"/><path d="M12 7.4 16.2 14.6H7.8Z"/><circle cx="12" cy="11.6" r=".9"/>') },
  { fig: 10, label: 'Bagua and Yin Yang', svg: ICON('<circle cx="12" cy="12" r="8"/><path d="M12 4a4 4 0 0 1 0 8 4 4 0 0 0 0 8"/><circle cx="12" cy="8" r=".9"/><circle cx="12" cy="16" r=".9"/>') },
  { fig: 11, label: 'Triple Moon', svg: ICON('<circle cx="12" cy="12" r="2.6"/><path d="M5.6 7.2A5.2 5.2 0 0 1 5.6 16.8 8 8 0 0 0 5.6 7.2Z"/><path d="M18.4 7.2A5.2 5.2 0 0 0 18.4 16.8 8 8 0 0 1 18.4 7.2Z"/>') },
  { fig: 12, label: 'Girih star', svg: ICON(`<path d="${starPath(10, 8.8, 4.6)}"/><circle cx="12" cy="12" r="1.6"/>`) },
  { fig: 13, label: 'Latin Cross', svg: ICON('<path d="M12 3.5v17M6.5 9h11"/><path d="M12 9m-3.2 0a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0" stroke-opacity=".35"/>') },
  { fig: 14, label: 'Ichthys, the fish', svg: ICON('<path d="M6 12C9 6 16 6 19.5 12 16 18 9 18 6 12Z"/><path d="M6 12 2.5 8.5M6 12l-3.5 3.5"/>') },
  { fig: 15, label: 'Dove', svg: ICON('<path d="M4 15.5c3 1 6 .6 8-1.6 1.5-1.6 2.6-1.6 4-.6l3.4-1-1.6 2.4c-.8 2.2-3 4-6.3 4.2-3.2.1-5.5-1-7.5-3.4Z"/><path d="M11 12.5C9.6 8.6 10.4 5.6 13.6 3.4c.5 3.2-.2 6-2.2 9"/><circle cx="17.4" cy="12" r=".6"/>') },
  { fig: 16, label: 'Chi-Rho', svg: ICON('<path d="M12 3.5v17M6 9l12 9M18 9 6 18"/><path d="M12 3.5h1.6a2.6 2.6 0 0 1 0 5.2H12"/>') },
  { fig: 17, label: 'Triquetra, the Trinity knot', svg: ICON(`<path d="${trefoilPath()}"/>`) },
  { fig: 18, label: 'Gothic rose window', svg: ICON('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="2"/><path d="M12 3.4v6.6M12 14v6.6M3.4 12H10M14 12h6.6M6 6l4.6 4.6M13.4 13.4 18 18M18 6l-4.6 4.6M10.6 13.4 6 18"/>') },
  { fig: 19, label: 'Event Horizon', svg: ICON('<circle cx="12" cy="12" r="3.6"/><ellipse cx="12" cy="12.6" rx="10" ry="2.4"/><path d="M7.2 10.4a5 5 0 0 1 9.6 0"/>') },
  { fig: 20, label: 'Spiral Galaxy', svg: ICON('<path d="M12 12c1.5-1 3 .5 2 2-1.5 2.2-5 1.2-5.2-1.6C8.6 9 12.6 6.6 16 8.2c3.6 1.8 3.4 7.6-.4 9.6M12 12c-1.5 1-3-.5-2-2 1.5-2.2 5-1.2 5.2 1.6.2 3.4-3.8 5.8-7.2 4.2C4.4 14 4.6 8.2 8.4 6.2"/>') },
  { fig: 21, label: 'Rain City', svg: ICON('<circle cx="12" cy="12" r="9.5"/><path d="M6 17v-5h2.5v5M9.5 17V7.5H12V17M13 17v-6.5h2.5V17M16.5 17v-4H18v4M4.5 17h15"/>') },
  { fig: 22, label: 'Neon Horizon', svg: ICON('<circle cx="12" cy="12" r="9.5"/><path d="M7.5 11a4.5 4.5 0 0 1 9 0Z"/><path d="M3 12.5h18M8.5 12.5 6 20M12 12.5V21M15.5 12.5 18 20M5 16h14" stroke-opacity=".7"/>') },
  { fig: 23, label: 'Orbital Station', svg: ICON('<ellipse cx="12" cy="10.5" rx="9.5" ry="3.4"/><circle cx="12" cy="10.5" r="1.4"/><path d="M12 5.5v10M3.6 10.5h7M13.4 10.5h7"/><path d="M3 21.5a14 6 0 0 1 18 0" stroke-opacity=".6"/>') },
  { fig: 24, label: 'Hyperspace', svg: ICON('<circle cx="12" cy="12" r="1.2"/><path d="M12 8V2.5M12 16v5.5M8 12H2.5M16 12h5.5M9 9 5.2 5.2M15 15l3.8 3.8M15 9l3.8-3.8M9 15l-3.8 3.8"/>') },
  { fig: 25, label: 'Night Runway', svg: '' },
  { fig: 26, label: 'Midnight Skyline', svg: '' },
  { fig: 27, label: '2049 Rain', svg: '' },
  { fig: 28, label: 'Midnight Lighthouse', svg: '' },
  { fig: 29, label: 'Alpine Cabin', svg: '' },
  { fig: 30, label: 'Rain on Glass', svg: '' },
  { fig: 31, label: 'Night Train', svg: '' },
  { fig: 32, label: 'Cloud Sea', svg: '' },
  { fig: 33, label: 'Kyoto Courtyard', svg: '' },
  { fig: 34, label: 'Orbital Cupola', svg: '' },
  { fig: 35, label: 'Mist Forest', svg: '' },
  { fig: 36, label: 'Desert Highway', svg: '' },
  { fig: 37, label: 'Library in the Rain', svg: '' },
  { fig: 38, label: 'Venetian Canal', svg: '' },
  { fig: 39, label: 'Abyssal Observatory', svg: '' },
  { fig: 40, label: 'Sahara Nomad', svg: '' },
  { fig: 41, label: 'Shinkansen Sakura', svg: '' },
  { fig: 42, label: 'Mediterranean Superyacht', svg: '' },
  { fig: 43, label: 'Aegean Grand Schooner', svg: '' },
  { gallery: true, label: 'Worlds and symbols', svg: ICON('<rect x="4" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="4" width="6.4" height="6.4" rx="1.3"/><rect x="4" y="13.6" width="6.4" height="6.4" rx="1.3"/><rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.3"/>') },
  { sep: true },
  { kal: 'paint', label: 'Paintings', svg: ICON('<rect x="3" y="4" width="18" height="16" rx="1.5"/><rect x="6" y="7" width="12" height="10" stroke-opacity=".6"/><path d="M6 15l4-3.5 3 2.5 2-1.6 3 2.6"/>') },
  { kal: 'space', label: 'Deep Space', svg: ICON('<circle cx="12" cy="12" r="1.7"/><path d="M13.6 11.3c1.9 1.1 1.9 4-.5 5.500-2.900 1.800-7.300.400-8.400-3.200M10.4 12.7c-1.9-1.1-1.9-4 .500-5.500 2.900-1.800 7.300-.400 8.400 3.200"/><path d="M19.8 13.6c-.700 2.900-3 5.200-5.900 6M4.200 10.4c.700-2.900 3-5.200 5.900-6" stroke-opacity=".55"/><circle cx="19.2" cy="4.8" r=".8"/><circle cx="4.8" cy="19.2" r=".8"/>') },
  { kal: 'ages', label: 'Through the Ages', svg: ICON('<path d="M8.2 12.6V6.2a1.3 1.3 0 0 1 2.6 0v4.6M10.8 10.8V4.7a1.3 1.3 0 0 1 2.6 0v6.1M13.4 11V5.8a1.3 1.3 0 0 1 2.6 0v6.4M16 12.2V8.6a1.3 1.3 0 0 1 2.6 0v6.1c0 3.8-2.5 6.3-5.9 6.3-2.4 0-3.9-1-5.2-2.9l-3-4.4c-.9-1.4.9-2.7 2-1.5l1.7 2"/>') },
  { kal: 'journey', label: 'Fractal Journey', svg: ICON('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" stroke-opacity=".7"/><circle cx="12" cy="12" r="1.6"/>') },
  { kal: true, label: 'Kaleidoscopes', svg: ICON('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9" stroke-opacity=".55"/><path d="M12 7.5l3.9 2.25v4.5L12 16.5l-3.9-2.25v-4.5Z"/>') },
  { mrail: true, label: 'Music styles', svg: ICON('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>') },
  { scenes: true, label: 'Soundscapes', svg: ICON('<path d="M3 13c2-3.2 4-3.2 6 0s4 3.2 6 0 4-3.2 6 0"/><path d="M3 18c2-3.2 4-3.2 6 0s4 3.2 6 0 4-3.2 6 0" stroke-opacity=".6"/><path d="M12 4v3M8.5 5.5l1.5 1.8M15.5 5.5 14 7.3"/>') },
  { focus: true, label: 'Focus: binaural beats', svg: '' },
  { plate: true, label: 'Cymatic plate: off, round or square (D)', svg: ICON('<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.4" stroke-opacity=".6"/><path d="M12 3.4v17.2M3.4 12h17.2" stroke-opacity=".6"/>'),
    svgSquare: ICON('<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M12 4v16M4 12h16"/><path d="m12 7.2 4.8 4.8-4.8 4.8L7.2 12Z"/>') },
];
// icon set v2 (js/icons.js, shared with the desktop app) replaces the drawings above; they stay as the fallback
LOOKS.forEach((Lk) => {
  const k = Lk.fig != null ? 'fig' + Lk.fig : Lk.gallery ? 'gallery' : Lk.mrail ? 'music' : Lk.scenes ? 'scenes' : Lk.plate ? 'plateRound' : Lk.focus ? 'focus' : null;
  if (k && ICONS[k]) Lk.svg = ICON(ICONS[k]);
  if (Lk.plate && ICONS.plateSquare) Lk.svgSquare = ICON(ICONS.plateSquare);
});
const looksEl = $('#looks');
// on phones the rail wraps onto more rows; the Music and Scenes drawers sit just below it
if ('ResizeObserver' in window) new ResizeObserver(() => document.documentElement.style.setProperty('--looks-h', looksEl.offsetHeight + 'px')).observe(looksEl);
const mrailEl = $('#mrail');
const scenesEl = $('#scenes');
const adjEl = el('div', 'figgal soundgal mrail adjust'); adjEl.id = 'adjust'; adjEl.hidden = true; adjEl.setAttribute('role', 'dialog'); adjEl.setAttribute('aria-label', 'Change what is playing');
scenesEl.after(adjEl);
const lookBtns = [];
function closeDrawers(except) {
  if (except !== gal && !gal.hidden) gal.hidden = true;
  if (except !== mrailEl && !mrailEl.hidden) mrailEl.hidden = true;
  if (except !== scenesEl && !scenesEl.hidden) scenesEl.hidden = true;
  if (except !== adjEl && !adjEl.hidden) adjEl.hidden = true;
  if (kalEl && except !== kalEl && !kalEl.hidden) kalEl.hidden = true;
  if (paintEl && except !== paintEl && !paintEl.hidden) paintEl.hidden = true;
  if (spaceEl && except !== spaceEl && !spaceEl.hidden) spaceEl.hidden = true;
  if (agesEl && except !== agesEl && !agesEl.hidden) agesEl.hidden = true;
  syncLooks();
}
function toggleDrawer(drawer) {
  const open = drawer.hidden;
  closeDrawers(open ? drawer : null);
  drawer.hidden = !open;
  if (open && drawer === kalEl) kalSync();
  if (open && drawer === paintEl) { paintSync(); countEvent('gallery-open'); }
  if (open && drawer === spaceEl) spaceFill();
  if (open && drawer === agesEl) agesFill();
  if (open && drawer === gal) renderGallery();
  syncLooks();
}
LOOKS.forEach((L) => {
  if (L.sep) { looksEl.appendChild(el('span', 'look-sep')); return; }
  L.tag = `<span class="nm" aria-hidden="true">${LOOK_NAMES[L.gallery ? 'gallery' : L.kal ? String(L.kal) : L.mrail ? 'mrail' : L.scenes ? 'scenes' : L.plate ? 'plate' : L.focus ? 'focus' : ''] || L.label.split(/[ :,]/)[0]}</span>`;
  const b = el('button', 'look', L.svg + L.tag); b.type = 'button'; b.dataset.label = L.label; b.title = L.label; b.setAttribute('aria-label', L.label);
  if (L.gallery) b.setAttribute('aria-controls', 'figgal');
  if (L.mrail) b.setAttribute('aria-controls', 'mrail');
  if (L.scenes) b.setAttribute('aria-controls', 'scenes');
  if (L.kal) b.classList.add('look-kal');
  let lp = 0, fired = false;
  b.addEventListener('click', () => {
    if (fired) { fired = false; return; }
    if (L.gallery) { toggleGallery(); return; }
    if (L.kal === 'paint') { if (paintEl) { paintOpenWorld(); toggleDrawer(paintEl); } return; }
    if (L.kal === 'space') { if (spaceEl) toggleDrawer(spaceEl); return; }
    if (L.kal === 'ages') { if (agesEl) toggleDrawer(agesEl); return; }
    if (L.kal) { if (kalEl) { toggleDrawer(kalEl); if (!kalEl.hidden) { const at = L.kal === 'journey' ? kalEl.querySelector('.kal-journey') : null; kalEl.scrollTop = at ? at.offsetTop - 8 : 0; } } return; }
    if (L.mrail) { toggleDrawer(mrailEl); return; }
    if (L.scenes) { toggleDrawer(scenesEl); return; }
    if (L.plate) { cyclePlate(); return; }
    if (L.focus) { openFocus(); return; }
    chooseFigure(L.fig);
  });
  if (!L.plate && !L.gallery && !L.kal && !L.mrail && !L.scenes && !L.focus) {                       // right-click or long-press: pin to, or unpin from, the rail
    b.addEventListener('contextmenu', (e) => { e.preventDefault(); togglePin(L.fig); });
    b.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; fired = false; lp = setTimeout(() => { fired = true; togglePin(L.fig); }, 600); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => clearTimeout(lp)));
  }
  looksEl.appendChild(b); lookBtns.push([b, L]);
});
function chooseFigure(fig) {
  const g = GATES.fig; if (!can(g.f) && !g.ok(fig)) { gate(g.f); return false; }
  kaleidoOff();
  ctl.fig.set(fig, false);
  const info = FIG_INFO[fig];
  if (info && info.m != null && ctl.figmusic && ctl.figmusic.get() && (can('music') || GATES.style.ok(info.m)) && audio.style !== info.m) ctl.style.set(info.m, false);
  toast(fig === 6 ? 'Drift: the figure will change every few minutes' : (info ? info.n + '  ·  ' + info.lore : LOOKS.find((L) => L.fig === fig).label), fig === 6 ? 1800 : 3600);
  return true;
}
function openFocus() {                                // the rail's Focus button opens the Focus section of the Calm tab
  closeDrawers();
  if (S.zen) toggleZen(false);
  if (sheetMQ.matches && sheetState < 2) applySheet(2);   // on phones, open the sheet far enough to see it
  openFold('focus-sec');
  if (S.focus) toast(`${S.focus.g.name} is playing · End focus is in the Calm tab`, 2400);
}
function togglePin(fig) {
  const k = S.pins.indexOf(fig), name = FIG_INFO[fig].n;
  if (k >= 0) S.pins.splice(k, 1); else S.pins.push(fig);
  savePins(); syncLooks(); if (!gal.hidden) renderGallery();
  toast(k >= 0 ? `${name} unpinned from the rail` : `${name} pinned to the rail  ★`, 2200);
}
function syncLooks() {
  if (!ctl.fig || !ctl.plate) return;
  refreshFoots();
  const f = ctl.fig.get(), on = ctl.plate.get();
  lookBtns.forEach(([b, L]) => {
    if (L.gallery) { const open = gal && !gal.hidden; b.setAttribute('aria-pressed', open ? 'true' : 'false'); b.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if (L.mrail) { const open = mrailEl && !mrailEl.hidden; b.setAttribute('aria-pressed', open ? 'true' : 'false'); b.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if (L.scenes) { const open = scenesEl && !scenesEl.hidden; b.setAttribute('aria-pressed', open ? 'true' : 'false'); b.setAttribute('aria-expanded', open ? 'true' : 'false'); return; }
    if (L.focus) { b.setAttribute('aria-pressed', S.focus ? 'true' : 'false'); return; }
    if (L.kal) { const kind = kal && kal.on ? (kal.current.kind || 'mandala') : null; b.setAttribute('aria-pressed', (L.kal === 'paint' ? kind === 'painting' && !kal.current.sky && !kal.current.age : L.kal === 'space' ? kind === 'painting' && !!kal.current.sky : L.kal === 'ages' ? kind === 'painting' && !!kal.current.age : (L.kal === 'journey' ? kind === 'journey' : !!kind && kind !== 'journey' && kind !== 'painting')) ? 'true' : 'false'); return; }
    const active = L.plate ? on : L.fig === f;
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (L.plate) { const sq = plateShown === 1; if (b.dataset.sq !== String(sq)) { b.dataset.sq = String(sq); b.innerHTML = (sq ? L.svgSquare : L.svg) + L.tag; } }
    if (!L.plate) {
      b.hidden = !((active && !(kal && kal.on)) || S.pins.includes(L.fig));      // a figure not starred shows only while it is on screen
      b.classList.toggle('pro', !can('figures') && !GATES.fig.ok(L.fig));
    }
  });
}
function nextLook() {
  const order = S.pins.filter((v) => v !== 6), cur = order.indexOf(plate._figB);
  if (!order.length) return;
  for (let k = 1; k <= order.length; k++) {
    const v = order[(cur + k + order.length) % order.length], g = GATES.fig;
    if (can(g.f) || g.ok(v)) {
      if (ctl.fig.get() === 6) { S.figT = 0; plate.setFigure(v); updateStageLabel(); }
      else ctl.fig.set(v, false);
      toast(LOOKS.find((L) => L.fig === v).label, 1800);
      return;
    }
  }
}

/* ================================================================== the gallery: every figure, by tradition, with its story */
const FIG_INFO = {
  0: { n: 'Lotus only', lore: 'Just the lotus, and the sound.' },
  6: { n: 'Drift', lore: 'Let the figure change itself, every few minutes.' },
  1: { n: 'Flower of Life', lore: 'Nineteen overlapping circles, drawn by many traditions to hold the unity of all things.', c: 6 },
  2: { n: 'Metatron’s Cube', lore: 'Thirteen circles joined by straight lines; in it, the old teachers found every Platonic solid.', c: 5 },
  7: { n: 'Seed of Life', lore: 'Seven circles from one: the pattern said to hold the seven days of creation.', c: 1 },
  8: { n: 'Vesica Piscis', lore: 'Two circles, each through the other’s centre. The almond between them is an ancient doorway of form.', c: 3 },
  9: { n: 'Sri Yantra', m: 12, lore: 'Nine interlocking triangles round a single point: in the Shakta tradition, all of creation drawn on one plane.', c: 6 },
  10: { n: 'Bagua and Yin Yang', lore: 'The turning pair and the eight trigrams of the I Ching: change, held in balance.', c: 2 },
  11: { n: 'Triple Moon', lore: 'Waxing, full and waning: the three faces of the moon, long taken as maiden, mother and crone.', c: 1 },
  13: { n: 'Latin Cross', lore: 'A cross of light, held in a halo: for many, the plainest sign of love given freely.', c: 3, m: 11 },
  14: { n: 'Ichthys, the fish', lore: 'Two arcs that make a fish: the quiet sign the first Christians drew in the sand to know one another.', c: 1, m: 11 },
  15: { n: 'Dove', lore: 'The dove with an olive branch: peace after the flood, and the descending Spirit.', c: 6, m: 11 },
  16: { n: 'Chi-Rho', lore: 'The first two Greek letters of Christ laid one on the other, with alpha and omega, the beginning and the end.', c: 5, m: 11 },
  17: { n: 'Triquetra', lore: 'One unbroken line, woven over and under itself three times: an old Celtic and Christian knot of the Trinity.', c: 2, m: 11 },
  18: { n: 'Gothic rose window', lore: 'Twelve lancets round a flower of stone, as in the great cathedrals, where light itself is the sermon.', c: 6, m: 11 },
  19: { n: 'Event Horizon', lore: 'The edge of a black hole, where even light bends home: a dark centre, a ring of fire, and stillness at the heart of motion.', c: 6, m: 14 },
  20: { n: 'Spiral Galaxy', lore: 'Two arms of a hundred billion suns, turning so slowly that a human life is a single breath.', c: 5, m: 14 },
  21: { n: 'Rain City', lore: 'Towers in the rain, seen through a round window late at night: the city as a place to be quiet in.', c: 1, m: 14 },
  22: { n: 'Neon Horizon', lore: 'A banded sun going down behind the hills, and a grid of light running out to meet it.', c: 2, m: 14 },
  23: { n: 'Orbital Station', lore: 'A great wheel turning above the curve of a world, its windows lit, the night all round it.', c: 3, m: 14 },
  24: { n: 'Hyperspace', lore: 'Stars drawn out into lines as you drift towards a single point of light.', c: 4, m: 14 },
  25: { n: 'Night Runway', lore: 'Seen from a quiet departure lounge window: wet-tarmac runways, a distant glowing ATC tower, and slow silent departures and arrivals.', c: 3, m: 16 },
  26: { n: 'Midnight Skyline', lore: 'A future world-capitals skyline over a moonlit bay — Eiffel Tower, Shard, Empire State, Taipei 101, Burj Khalifa, Petronas, Marina Bay Sands & Sydney Opera House beneath mountains, with waterfront monorails and fountains.', c: 5, m: 17 },
  27: { n: '2049 Rain', lore: 'Three depths of futuristic rain-veiled skyline anchored by a monumental stepped pyramid tower, a translucent SVARA स्वर geisha hologram floating in the mist above a rooftop projector, a gliding sky-car, and wet mirror streets.', c: 6, m: 18 },
  28: { n: 'Midnight Lighthouse', lore: 'Rolling coastal swells, breaking surf, ships gliding past with red and green navigation lights, a piercing Fresnel beam, and Earth’s real live lunar phase above.', c: 4, m: 7 },
  29: { n: 'Alpine Cabin', lore: 'A warm glowing A-frame chalet beneath snow-dusted peaks, a distant illuminated night-skiing slope with carving skiers and moving ski-lift chairs, curling woodsmoke, and gentle snowfall.', c: 3, m: 15 },
  30: { n: 'Rain on Glass', lore: 'Slow parallax gaze through a rain-streaked penthouse pane across bokeh skyscrapers, harbour lights, gliding traffic, and Earth’s real live Moon.', c: 5, m: 16 },
  31: { n: 'Night Train', lore: 'An endless, unhurried 4.5-minute sleeper-window voyage gliding through moonlit countryside villages, coastal seas past the Midnight Lighthouse and red/green ships, a futuristic 2049 skyline where the pyramid tower and translucent SVARA स्वर Geisha hologram approach, pass close, and recede into mist, snow-covered Alpine peaks with night skiers, and cedar forests beneath airplanes, satellite trains, rockets and Santa.', c: 1, m: 20 },
  32: { n: 'Cloud Sea', lore: 'Through a panoramic private-jet oval window at 35,000 feet: a sleek blended winglet above an endless sea of clouds that parts to reveal 5 nocturnal worlds by night and 8 sunlit global aerial wonders by day — a solar roof on the Texas plains, Gulf Coast launch pads, Mount Fuji, Grand Canyon & Horseshoe Bend, Maldives Atolls, Golden Gate Bridge in marine fog, Great Pyramids of Giza & the Nile, and Icelandic Glacial Braided Rivers.', c: 6, m: 22 },
  33: { n: 'Kyoto Courtyard', lore: 'Dark wooden engawa veranda looking across a black mirror koi pond toward the radiant gold-leaf Kinkaku-ji Golden Pavilion, a tall 5-tier Japanese pagoda on the misty hillside, a carved stone tōrō lantern on a mossy rock, swaying bamboo, and golden koi beneath rain ripples.', c: 3, m: 27 },
  34: { n: 'Orbital Cupola', lore: 'The seven-window hexagonal observation cupola orbiting seamlessly across three worlds — Mars with 3D craters, Valles Marineris and a young Mars colony (glowing geodesic biodomes, solar farms & twin stainless-steel rockets), the cratered Moon with Earthrise, and Earth’s glowing sapphire atmosphere & aurora — with a classic brushed-silver saucer UFO gliding quietly past the glass.', c: 5, m: 22 },
  35: { n: 'Mist Forest', lore: 'Four layered depths of Black Forest pines rising through drifting silver mist, moonbeam shafts, and quiet golden fireflies beneath Earth’s live Moon.', c: 3, m: 28 },
  36: { n: 'Desert Highway', lore: 'An unhurried 4.5-minute 2 AM road journey down a gently winding American Southwest highway beneath the Milky Way — gliding past Arches National Park’s Delicate Arch & Balanced Rock, Monument Valley’s East & West Mittens, Sedona’s Cathedral Rock spires, Grand Canyon’s layered Vishnu Temple rims, and moonlit Sonoran Saguaro cacti.', c: 1, m: 29 },
  37: { n: 'Library in the Rain', lore: 'A quiet Oxford & Kyoto deep-work study framing mahogany floor-to-ceiling bookshelves, a polished walnut desk, and a glowing emerald-brass banker’s lamp looking out tall leaded glass onto live falling raindrops, refracted city bokeh, and Earth’s real live Moon — pairs naturally with the Sandglass Timer and Quiet Work Cycle.', c: 4, m: 32 },
  38: { n: 'Venetian Canal', lore: 'Dark glassy lagoon canal between shadowy Gothic palazzos, stretching amber lantern reflections across gentle ripples, an arched stone footbridge, and one silent dark gondola gliding beneath Earth’s real live Moon.', c: 1, m: 33 },
  39: { n: 'Abyssal Observatory', lore: 'A warm riveted brushed-brass bathysphere porthole looking into deep midnight-indigo pelagic water where bioluminescent jellyfish, drifting marine snow, and a gliding manta ray breathe to low chakra sub-harmonics.', c: 5, m: 25 },
  40: { n: 'Sahara Nomad', lore: 'Four wind-sculpted twilight erg dune ridges stretching edge-to-edge beneath the blazing real-date Milky Way arch, seasonal constellations, live Moon, and a lone glowing brass camp lantern by a nomad tent.', c: 2, m: 13 },
  41: { n: 'Shinkansen Sakura', lore: 'Misty Japanese mountain valley at twilight with distant Mount Fuji, an arched viaduct carrying a quiet glowing bullet train over river reflections, silhouette sakura branches, and weightless falling cherry-blossom petals.', c: 3, m: 35 },
  42: { n: 'Mediterranean Superyacht', lore: 'You are flying the helicopter. Circle M/Y SVARA, now far out and now close, over deep blue water off a bright coast; every few minutes you set down on her bow pad, rest a moment, and lift away again.', c: 4, m: 21 },
  43: { n: 'Aegean Grand Schooner', lore: 'The two-masted schooner Svara under full sail on Aegean swells. You circle her slowly, now close and now far off, past island villages, a turning lighthouse, a mainland coast and the lamps of small fishing boats.', c: 4, m: 17 },
  12: { n: 'Girih star', lore: 'Ten-pointed stars nested and counter-turning, as in the tilework of Islamic architecture, made for contemplation without images.', c: 4 },
  3: { n: 'Infinity streams', lore: 'One unbroken loop, with no start and no end.', c: 3 },
  4: { n: 'Golden tunnel', lore: 'A corridor of light that draws the eye to a still point.', c: 5 },
  5: { n: 'Gold filigree', lore: 'Lace of gold, folded twelve ways, like the screen of a quiet courtyard.', c: 2 },
};
/* The picker has five tabs. Worlds first (the living scenes), then the symbols by kind. Each tab has titled sections. */
const FIG_TABS = [
  ['Worlds', [['Cities and rooms', [26, 27, 30, 37, 38]], ['Journeys', [25, 31, 32, 34, 36, 41, 42, 43]], ['Wild and quiet places', [28, 29, 33, 35, 39, 40]]]],
  ['Geometry', [['Sacred geometry', [1, 2, 7, 8, 12]], ['Hindu · Tantric', [9]], ['Taoist', [10]], ['Lunar · Pagan', [11]], ['Light and motion', [3, 4, 5]]]],
  ['Faith', [['Christian · contemplative', [13, 14, 15, 16, 17, 18]]]],
  ['Sci-fi', [['The far future', [19, 20, 21, 22, 23, 24]]]],
  ['Simple', [['Just the light', [0, 6]]]]
];
const figTabOf = (id) => Math.max(0, FIG_TABS.findIndex(([, secs]) => secs.some(([, ids]) => ids.includes(id))));
let galTab = null;
const gal = el('div', 'figgal'); gal.id = 'figgal'; gal.hidden = true; gal.setAttribute('role', 'dialog'); gal.setAttribute('aria-label', 'Worlds and symbols');
document.body.appendChild(gal);
function renderGallery() {
  const f = ctl.fig.get(), free = !can('figures');
  gal.innerHTML = '';
  const head = el('div', 'fg-head', '<b>Worlds and symbols</b><span>Tap to show · ★ pins to the rail</span>');
  const x = el('button', 'fg-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', toggleGallery);
  head.appendChild(x); gal.appendChild(head);
  if (galTab == null) galTab = 0;                       // always open on the Worlds tab first
  const tabs = el('div', 'fg-tabs'); tabs.setAttribute('role', 'tablist');
  FIG_TABS.forEach(([name], i) => {
    const t = el('button', 'fg-tab', name); t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', i === galTab ? 'true' : 'false');
    t.addEventListener('click', () => { galTab = i; renderGallery(); gal.scrollTop = 0; });
    tabs.appendChild(t);
  });
  gal.appendChild(tabs);
  FIG_TABS[galTab][1].forEach(([title, ids]) => {
    gal.appendChild(el('div', 'fg-group', title));
    ids.forEach((id) => {
      const info = FIG_INFO[id], L = LOOKS.find((q) => q.fig === id);
      const card = el('div', 'fg-card'); card.classList.toggle('on', id === f); card.classList.toggle('pro', free && !GATES.fig.ok(id));
      const main = el('button', 'fg-main', `<span class="fg-ic">${L.svg}</span><span class="fg-t"><b>${info.n}</b><i>${info.lore}</i></span>`); main.type = 'button';
      main.addEventListener('click', () => { if (chooseFigure(id)) toggleGallery(); });
      const pin = el('button', 'fg-pin', '★'); pin.type = 'button'; pin.title = S.pins.includes(id) ? 'Unpin from the rail' : 'Pin to the rail';
      pin.setAttribute('aria-label', pin.title); pin.classList.toggle('on', S.pins.includes(id));
      pin.addEventListener('click', () => togglePin(id));
      card.append(main, pin);
      if (info.c !== undefined) {
        const tune = el('button', 'fg-tune', `Pairs with ${chakraName(info.c)} · ${tuningHz(info.c).toFixed(0)} Hz — tune to it`); tune.type = 'button';
        tune.addEventListener('click', () => { selectChakra(info.c); chooseFigure(id); toggleGallery(); });
        card.appendChild(tune);
      }
      if (info.m != null) {
        const mus = el('button', 'fg-tune fg-music', `♪ Hear its music: ${STYLES[info.m]}`); mus.type = 'button';
        mus.addEventListener('click', () => { if (!can('music') && !GATES.style.ok(info.m)) { gate('music'); return; } chooseFigure(id); ctl.style.set(info.m, false); toggleGallery(); });
        card.appendChild(mus);
      }
      gal.appendChild(card);
    });
  });
  refreshFoots();
}
function toggleGallery() {
  toggleDrawer(gal);
}
document.addEventListener('pointerdown', (e) => {
  if (!gal.hidden && !gal.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (!mrailEl.hidden && !mrailEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (!scenesEl.hidden && !scenesEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (kalEl && !kalEl.hidden && !kalEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (paintEl && !paintEl.hidden && !paintEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (spaceEl && !spaceEl.hidden && !spaceEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
  else if (agesEl && !agesEl.hidden && !agesEl.contains(e.target) && !looksEl.contains(e.target)) closeDrawers();
});

/* ---------- Paintings: public domain works (National Gallery of Art, and collections worldwide), as painted or gently brought to life */
const NGA = 'https://api.nga.gov/iiif/';
// fifteen well-loved paintings kept on this site (National Gallery of Art, CC0): one is on the wall the moment anyone arrives
const STARTERS = ['0b9cefb5-1ee4-401a-8154-8d4039191a28', 'b479275a-4f8a-4702-83c2-9dcc4cbe60ce', 'f07617e8-43ad-4954-8223-4b40dce37061', '4f117b4f-4efe-4b2e-88e7-a01975003d95', 'e69c25bb-f772-4ac2-966f-2954eb420a84', 'c25be5bf-4592-4102-a908-17082b19542d', 'c49fa4a0-1e3a-4038-b7dd-ad9036146e73', 'b74f7de3-fb66-406b-80b9-3a8381097bf6', '73f10a5d-7d60-4d8f-916e-1ad76ef25421', 'f8b6727d-6998-4f2a-9708-8694b9c69f54', '47966446-8944-44fa-9166-be2c68bbc30a', '9d96691b-10b2-44c9-8670-a642e0cd9ce2', '5f1692b3-d8ed-4a65-a4f5-281387550c8d', '6cbae31a-28c0-4c83-a195-121bf277ba20', '4196f97b-1edb-4fae-aa9f-882afe35978b'];
const PAINT_FREE = ['47966446-8944-44fa-9166-be2c68bbc30a', '9d96691b-10b2-44c9-8670-a642e0cd9ce2', '5f1692b3-d8ed-4a65-a4f5-281387550c8d', '6cbae31a-28c0-4c83-a195-121bf277ba20', '4196f97b-1edb-4fae-aa9f-882afe35978b', '0b9cefb5-1ee4-401a-8154-8d4039191a28', '99758d9d-c10b-4d02-a198-7e49afb1f3a6', 'b479275a-4f8a-4702-83c2-9dcc4cbe60ce',
  '9eae6258-ec1c-442f-b353-a89cff510113', '413faf9b-5d86-468a-8363-eea43c7fe9ba', '73069488-cbc0-412b-a9fd-8094e24e2915', 'f339a180-c87a-446b-8605-060f7b53f1a3', '4f117b4f-4efe-4b2e-88e7-a01975003d95', 'e69c25bb-f772-4ac2-966f-2954eb420a84', '132e789c-27da-4f54-a68d-3e2b691a9448', 'c25be5bf-4592-4102-a908-17082b19542d', '619045a2-672b-4e41-bf0d-f87633686d3b', 'bcc517e0-84c3-4e21-8c08-c9a0181ced29', 'f8b6727d-6998-4f2a-9708-8694b9c69f54', 'b74f7de3-fb66-406b-80b9-3a8381097bf6', 'c49fa4a0-1e3a-4038-b7dd-ad9036146e73', '9fdba581-b3f5-43c5-977a-f0d4c4835581', 'f07617e8-43ad-4954-8223-4b40dce37061', '51c369a2-cc20-43f6-8262-25877c4377eb', '8175e345-711c-463c-9192-9814abaac5b6', '644bd0f2-3a24-4971-a234-3a3a0c76d3ba', '73f10a5d-7d60-4d8f-916e-1ad76ef25421', 'local:renard-108', 'bd772828-3571-450c-a79e-bb547c8ec9c1', 'a/a9/Haeckel_Actiniae.jpg', 'local:morris-strawberry'];
// Works with nudity, death or violence, as museums hold them: blurred, and left out of the slideshow and the
// daily painting, until the visitor says "I agree" and turns "Show everything" on. [painter's last name, titles]
const PAINT_SENSITIVE = [
  ['Renoir', /\bnude\b|\bbathers?\b|bathing|before the bath|^la toilette$|^diana$/i],
  ['Cézanne', /bathers|bather at|murder|meurtre/i],
  ['Degas', /after the bath|drying herself/i],
  ['Gauguin', /bathers|women bathing|boys bathing|two tahitian women|delectable waters|words of the devil/i],
  ['Pissarro', /^the bather$|bather in the woods/i],
  ['Manet', /dead toreador|bullfight|déjeuner sur l.herbe/i],
  ['Monet', /deathbed/i], ['Gogh', /deathbed/i], ['Blake', /death of saint joseph/i], ['Turner', /rape of/i],
  ['Bazille', /homme nu\b/i], ['Krøyer', /boys bathing/i], ['Sargent', /tommies bathing/i],
  ['Titian', /allegory of love|feast of the gods/i], ['Kirchner', /two girls|nude/i], ['Cassatt', /woman bathing/i], ['Goya', /third of may/i], ['Bosch', /earthly delights/i],
];
const paintSensitive = (k) => PAINT_SENSITIVE.some(([who, titles]) => k.artist.endsWith(who) && titles.test(k.name));
let paintShowAll = false;
try { paintShowAll = localStorage.getItem('svara.showall') === '1'; } catch (e) { /* private mode */ }
const paintOk = (k) => paintShowAll || !paintSensitive(k);
function paintSetShowAll(on) {
  paintShowAll = on;
  try { localStorage.setItem('svara.showall', on ? '1' : '0'); } catch (e) { /* private mode */ }
  paintSync();
}
let paintAfterAgree = null;
function paintAsk(then) { paintAfterAgree = then || null; openModal($('#veil'), $('#veil-no')); }
$('#veil-yes').addEventListener('click', () => { const then = paintAfterAgree; paintAfterAgree = null; paintSetShowAll(true); closeModal($('#veil')); if (then) then(); });
$('#veil-no').addEventListener('click', () => { paintAfterAgree = null; closeModal($('#veil')); });
const PAINT_SOUND = {
  figure: { style: 32, scape: 12, vol: 0.3, hz: 432 }, still: { style: 32, scape: 9, vol: 0.3, hz: 417 },
  land: { style: 28, scape: 3, vol: 0.45, hz: 396 }, garden: { style: 33, scape: 12, vol: 0.4, hz: 432 },
  sea: { style: 16, scape: 2, vol: 0.45, hz: 210.42 }, river: { style: 21, scape: 6, vol: 0.45, hz: 285 },
  snow: { style: 24, scape: 10, vol: 0.3, hz: 174 }, rain: { style: 17, scape: 9, vol: 0.5, hz: 285 },
  evening: { style: 15, scape: 11, vol: 0.45, hz: 174 },
  sky: { style: 22, scape: 7, vol: 0.4, hz: 136.1 },          // Orbital Drift over a deep night hum
  age0: { style: 22, scape: 13, vol: 0.3, hz: 136.1 }, age1: { style: 28, scape: 7, vol: 0.35, hz: 174 },
  age2: { style: 21, scape: 6, vol: 0.35, hz: 285 }, age3: { style: 16, scape: 2, vol: 0.35, hz: 396 },
  age4: { style: 33, scape: 12, vol: 0.3, hz: 417 }, age5: { style: 24, scape: 3, vol: 0.35, hz: 432 },
  age6: { style: 27, scape: 9, vol: 0.3, hz: 285 }, age7: { style: 32, scape: 11, vol: 0.35, hz: 432 },
};
const PAINT_HORIZON = { '0b9cefb5-1ee4-401a-8154-8d4039191a28': 0.6 };       // where the water ends, when the guess is wrong
const BLAKE_SOUND = { style: 27, scape: 7, vol: 0.35, hz: 136.1 };
// The running order is dealt by the browser's random number generator, so one painter follows themself only by chance.
// Each work draws a number once a visit (the gallery and the arrows go by it); a slideshow is shuffled afresh each time.
const paintLot = () => crypto.getRandomValues(new Uint32Array(1))[0];
const paintByLot = (a, b) => a.lot - b.lot;
const paintShuffled = (list) => {
  const a = [...list], r = crypto.getRandomValues(new Uint32Array(a.length));
  for (let i = a.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
// a row is [picture, title, painter, year, width, height, mood, medium, size, credit or owner]; a slash in the picture's
// name means it comes from Wikimedia Commons, otherwise from the National Gallery
const paintWork = ([id, title, artist, year, w, h, mood, medium, size, credit, about, page], i) => ({ id, kind: 'painting', name: title, artist, year, w, h, mood, medium, size, credit, commons: id.includes('/'), local: id.startsWith('local:') ? id.slice(6) : '', about, page, lot: paintLot(), words: 'peace', free: PAINT_FREE.includes(id), seed: (i * 0.618) % 1, col: ['#000000', '#000000', '#000000', '#fff3d0', '#000000'], ...(artist === 'William Blake' ? BLAKE_SOUND : PAINT_SOUND[mood]) });
const paintAll = PAINTINGS.map(paintWork);
paintAll.sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0));
const paintStarter = paintAll.find((o) => o.id === STARTERS[crypto.getRandomValues(new Uint32Array(1))[0] % STARTERS.length]) || paintAll[0];
// The Deep Space photographs hang in the same frame as the paintings but have a section of their own: they are not part of
// the paintings panel, the painting of the day or the gallery show. They are served from this site, so they need no museum.
SKY.forEach(([file, title, artist, year, w, h, medium, credit, about, page, free, turns], i) => paintAll.push({ id: `sky-${file}`, file, sky: true, spin: turns ? { x: turns[0], y: 1 - turns[1], dir: turns[2] } : null, kind: 'painting', name: title, artist, year, w, h, mood: 'sky', medium, size: '', credit, about, page, commons: false, lot: paintLot(), words: 'peace', free: !!free, seed: (i * 0.618) % 1, col: ['#000000', '#000000', '#000000', '#fff3d0', '#000000'], ...PAINT_SOUND.sky }));
// Through the Ages is a section of its own too: told in order of time, lit as by a lamp, with a sound for each era.
AGES.forEach(([file, title, era, year, w, h, artist, medium, credit, about, page, free], i) => paintAll.push({ id: `age-${file}`, file, age: true, era, kind: 'painting', name: title, artist, year, w, h, mood: 'lamp', medium, size: '', credit, about, page, commons: false, lot: paintLot(), words: 'peace', free: !!free, seed: (i * 0.618) % 1, col: ['#000000', '#000000', '#000000', '#fff3d0', '#000000'], ...PAINT_SOUND[`age${era}`] }));
const apart = (k) => !!(k.sky || k.age);                       // shown in a section of its own, not among the paintings
const APART = SKY.length + AGES.length;
const shelfOf = (k) => (k.sky ? 'sky' : k.age ? 'age' : 'paint');
const toneOf = (k) => (k.age ? `age${k.era}` : k.mood);
let paintWorld = null;
function paintOpenWorld() {
  paintWorld ||= Promise.all([import('./paintings-world.js'), import('./paintings-more.js')]).then(([{ WORLD }, { MORE }]) => {
    const at = paintAll.length;
    [...WORLD, ...MORE].forEach((r, i) => paintAll.push(paintWork(r, at + i)));
    paintStock();
    setTimeout(paintTodayCard, 0);
  }).catch(() => { paintWorld = null; });          // offline before it was ever fetched: the Gallery's own works still show
  return paintWorld;
}
const PAINT_SCHOOLS = [
  ['British landscape', ['J. M. W. Turner', 'John Constable', 'Thomas Gainsborough', 'John Atkinson Grimshaw', 'Richard Parkes Bonington', 'John Martin', 'John Crome', 'John Sell Cotman', 'Thomas Girtin', 'Samuel Palmer', 'Richard Wilson']],
  ['American landscape', ['Thomas Cole', 'Frederic Edwin Church', 'Albert Bierstadt', 'Asher Brown Durand', 'John Frederick Kensett', 'Sanford Robinson Gifford', 'Jasper Francis Cropsey', 'George Inness', 'Thomas Moran', 'Martin Johnson Heade', 'Fitz Henry Lane', 'Winslow Homer', 'Childe Hassam', 'John Henry Twachtman', 'John Singer Sargent', 'William Merritt Chase', 'James McNeill Whistler']],
  ['European landscape', ['Claude Lorrain', 'Jacob van Ruisdael', 'Meindert Hobbema', 'Aelbert Cuyp', 'Canaletto', 'Caspar David Friedrich', 'Johan Christian Dahl', 'Jean-Baptiste-Camille Corot', 'Charles-François Daubigny', 'Théodore Rousseau', 'Gustave Courbet', 'Peder Severin Krøyer', 'Ivan Shishkin', 'Isaac Levitan', 'Arkhip Kuindzhi', 'Ivan Aivazovsky']],
  ['Japanese prints', ['Utagawa Hiroshige', 'Katsushika Hokusai', 'Ohara Koson']],
  ['Northern quiet', ['Vilhelm Hammershøi', 'Harald Sohlberg', 'Frits Thaulow']],
  ['Visionary', ['William Blake', 'Odilon Redon', 'Mikalojus Konstantinas Čiurlionis']],
  ['Renaissance', ['Giotto', 'Fra Angelico', 'Jan van Eyck', 'Rogier van der Weyden', 'Fra Filippo Lippi', 'Andrea Mantegna', 'Hans Memling', 'Sandro Botticelli', 'Domenico Ghirlandaio', 'Leonardo da Vinci', 'Giovanni Bellini and Titian', 'Giorgione', 'Albrecht Dürer', 'Raphael', 'Titian', 'Hans Holbein the Younger', 'Lucas Cranach the Elder', 'Tintoretto', 'Paolo Veronese', 'El Greco', 'Hieronymus Bosch', 'Pieter Bruegel the Elder']],
  ['Old masters', ['Rembrandt van Rijn', 'Johannes Vermeer', 'Diego Velázquez', 'Francisco de Goya', 'Eugène Delacroix']],
  ['Birds, fishes and nature', ['Louis Renard', 'John James Audubon', 'Mark Catesby', 'Maria Sibylla Merian', 'Ernst Haeckel']],
  ['Prints and design', ['Rockwell Kent', 'William Morris', 'Alphonse Mucha', 'Aubrey Beardsley', 'Walter Crane', 'Arthur Wesley Dow', 'Giovanni Battista Piranesi']],
  ['Modern', ['Gustav Klimt', 'Edvard Munch', 'Vasily Kandinsky', 'Franz Marc', 'Piet Mondrian', 'Henri Matisse', 'Amedeo Modigliani', 'Henri Rousseau', 'Henri de Toulouse-Lautrec', 'Édouard Vuillard', 'Marsden Hartley', 'Ernst Ludwig Kirchner', 'Félix Vallotton', 'Egon Schiele', 'August Macke', 'Paul Klee']],
];
const paintSchool = (artist) => (PAINT_SCHOOLS.find((g) => g[1].includes(artist)) || ['Impressionists and after'])[0];
const PAINT_MOODS = [['Water', ['sea', 'river', 'rain']], ['Gardens', ['garden']], ['Landscapes', ['land', 'snow', 'evening']], ['People', ['figure']], ['Still life', ['still']]];
const paintSize = () => clamp(Math.round(Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) * 1.15), 1200, 3840);   // as fine as the screen can show
let paintPick = 'All', paintWho = '', paintFind = '', paintEvery = (() => { try { return +localStorage.getItem('svara.paintevery') || 45; } catch (e) { return 45; } })(), paintList = paintAll, paintWant = null, paintSoundMood = null, paintSoundAt = 0;
// Commons makes pictures at set widths only; an upright one needs less width to stand as tall
const commonsAt = (k, width) => { const file = k.id.split('/').pop(); return `https://upload.wikimedia.org/wikipedia/commons/thumb/${k.id.split('/').map(encodeURIComponent).join('/')}/${width}px-${encodeURIComponent(file)}`; };
const commonsWidth = (k, long) => { const want = k.w >= k.h ? long : long * k.w / k.h; const steps = [960, 1280, 1920, 3840].filter((n) => n < k.w); return steps.find((n) => n >= want * 0.85) || steps.pop(); };
const paintThumb = (k) => (k.sky ? `sky/${k.file}-thumb.webp` : k.age ? `ages/${k.file}-thumb.webp` : k.local ? `art/${k.local}-thumb.webp` : k.commons ? commonsAt(k, 330) : `${NGA}${k.id}/full/!240,240/0/default.jpg`);
const paintUrl = (k, long) => (STARTERS.includes(k.id) ? `first/${k.id.slice(0, 8)}.webp` : k.sky ? `sky/${k.file}.webp` : k.age ? `ages/${k.file}.webp` : k.local ? `art/${k.local}.webp` : k.commons ? commonsAt(k, commonsWidth(k, long)) : `${NGA}${k.id}/full/!${long},${long}/0/default.jpg`);
const paintPicture = (src, cross) => new Promise((done, fail) => { const img = new Image(); if (cross) img.crossOrigin = 'anonymous'; img.onload = () => done(img); img.onerror = () => fail(new Error('painting')); img.src = src; });
// how near each part of a painting is, where a map has been made for it (the living scene parts near from far with it)
const paintDepth = (k) => (apart(k) || k.local || k.commons || k.artist === 'William Blake' ? Promise.resolve(null) : paintPicture(`depth/${k.id}.jpg`, false).catch(() => null));
const paintLoading = new Map();
function paintLoad(k) {
  if (k.img) return Promise.resolve(k);
  if (!paintLoading.has(k)) {
    paintLoading.set(k, (async () => {
      const long = paintSize();
      const [img, depth] = await Promise.all([paintPicture(paintUrl(k, long), true).catch(() => paintPicture(paintUrl(k, 1280), true)), paintDepth(k)]);
      if (img.decode) await img.decode().catch(() => {});             // unpacked beforehand, so showing it holds nothing up
      k.img = img; k.depth = depth; k.horizon = PAINT_HORIZON[k.id] ?? horizonOf(img);
      return k;
    })().finally(() => paintLoading.delete(k)));
  }
  return paintLoading.get(k);
}
setTimeout(() => paintLoad(paintStarter).catch(() => {}), 0);        // fetched while the welcome screen is still up
// The wall label: words to go with the picture, then title, year, painter, how it was made, and who holds it.
let paintCard = null, paintShown = null, paintQuoteAt = 0, paintBoxAt = 0, paintBoxWant = { l: 0, b: 0, r: 0, t: 0 };
const paintPref = (name, fallback) => { try { const v = localStorage.getItem(name); return v == null ? fallback : v === '1'; } catch (e) { return fallback; } };
const paintKeep = (name, on) => { try { localStorage.setItem(name, on ? '1' : '0'); } catch (e) { /* private mode */ } };
let paintQuotes = paintPref('svara.paintquotes', true);
// the screen while a painting hangs: the picture alone ('full') or with its words beside it. A painting is always shown
// whole; an older saved choice to fill the screen with it (which cut off its edges) counts as 'full'.
let paintScreen = (() => { try { return localStorage.getItem('svara.screen') === 'words' ? 'words' : 'full'; } catch (e) { return 'full'; } })();
// its story: the name alone for a moment when it is hung, all of it when asked for
let paintBriefUntil = 0, paintInfoUntil = 0, paintHeld = false, paintHushUntil = 0;
// the buttons and the story fade away a few seconds after the last touch and leave the picture the whole screen
const paintStayMs = () => PAINT_REST_MS + (paintQuotes ? 4000 : 0);   // longer with a quote, as the facts follow it
const PAINT_REST_MS = 10000;                                  // how long the card stays after a tap, in Zen too
let paintTouchedAt = 0, paintWasResting = false, paintDown = null;
const paintWake = () => { paintTouchedAt = performance.now(); };
let paintWasLite = false, paintWasPeek = false;
addEventListener('pointerdown', (e) => {
  const c = document.body.classList; paintWasResting = c.contains('gallery-rest'); paintWasLite = c.contains('paint-lite'); paintWasPeek = c.contains('zen-peek');
  paintDown = { x: e.clientX, y: e.clientY }; paintWake();
}, true);
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && performance.now() > paintHushUntil) paintWake(); }, true);
addEventListener('keydown', (e) => {
  if (/^(arrowleft|arrowright|escape|shift|[fhi\[])$/i.test(e.key)) return;
  paintWake(); if (paintQuiet) paintLiteUntil = performance.now() + PAINT_REST_MS;          // the keyboard can reach the buttons
}, true);
addEventListener('wheel', paintWake, { capture: true, passive: true });
// A touch of the picture, in turn: its story alone; then Pause, Day and night, Now playing and Controls with it; then
// the picture alone again. While the whole of the controls show, a touch sends them all away.
addEventListener('pointerup', (e) => {
  const d = paintDown; paintDown = null;
  if (!d || !kal || !e.target || e.target.tagName !== 'CANVAS' || Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 8) return;
  if (!document.body.classList.contains('painting')) return;
  const now = performance.now(), zen = document.body.classList.contains('zen');
  const buttons = zen ? paintWasPeek : (!paintWasResting || paintWasLite);
  if (S.paused) { paintInfoUntil = paintInfoUntil > now ? 0 : now + PAINT_REST_MS; return; }      // Play stays on screen
  if (buttons) {
    paintLiteUntil = 0; paintBriefUntil = paintInfoUntil = 0; paintHeld = false; paintTouchedAt = -1e9; paintHushUntil = now + 900;
    if (zen) { clearTimeout(zenPeekT); document.body.classList.remove('zen-peek'); } else paintQuiet = true;
  } else if (paintScreen === 'words' || paintInfoUntil > now) {
    paintInfoUntil = now + paintStayMs();
    if (zen) zenPeek(); else paintLiteUntil = now + PAINT_REST_MS;
  } else paintInfoUntil = now + paintStayMs();
  paintBoxAt = 0;
});
// someone is using a control: leave the buttons where they are
function paintBusy() {
  const a = document.activeElement;
  return document.body.classList.contains('paused') || modalStack.length > 0 || (npEl && !npEl.hidden) || (sheetMQ.matches && sheetState > 0)
    || !!document.querySelector('.figgal:not([hidden]), .scenes:not([hidden])')
    || !!(a && a.closest && a.closest('#panel, #plabel') && a.matches('select, input, textarea, :focus-visible'))
    || (matchMedia('(hover: hover)').matches && !!document.querySelector('#panel:hover, .dock:hover, .looks:hover, #plabel button:hover'));
}
// how every painting is viewed: 'still' as painted (the default), 'live' as a living scene, 'turns' the one and then the other
const paintText = (name, fallback) => { try { return localStorage.getItem(name) || fallback; } catch (e) { return fallback; } };
const paintWrite = (name, value) => { try { localStorage.setItem(name, String(value)); } catch (e) { /* private mode */ } };
let paintView = paintText('svara.paintview', paintPref('svara.living', false) ? 'live' : 'turns'), paintTurnSecs = +paintText('svara.paintturn', '30') || 30;
let paintMix = 0, paintTurnAt = 0, paintMixAt = 0, paintTurnRow = null;
// the paintings you keep with a heart, remembered on this device
let paintHearts = (() => { try { const a = JSON.parse(localStorage.getItem('svara.hearts') || '[]'); return Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, 500) : []; } catch (e) { return []; } })();
// a few small hearts drift up and fade from the heart that was tapped (slow and faint; nothing at all for people who ask for less motion)
function heartSwarm(from) {
  if (!from || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const r = from.getBoundingClientRect(), box = document.createElement('div'); box.className = 'hswarm';
  box.style.left = (r.left + r.width / 2) + 'px'; box.style.top = (r.top + r.height / 2) + 'px';
  const cols = ['#ffd9a0', '#f6b9c6', '#f3a9bd', '#ffe6bf'];
  for (let i = 0; i < 11; i++) {
    const h = document.createElement('i'); h.textContent = '\u2665';
    h.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 120) + 'px');
    h.style.setProperty('--dy', -Math.round(90 + Math.random() * 130) + 'px');
    h.style.setProperty('--w', Math.round(Math.random() * 650) + 'ms');
    h.style.setProperty('--d', Math.round(2300 + Math.random() * 1300) + 'ms');
    h.style.fontSize = Math.round(11 + Math.random() * 12) + 'px'; h.style.color = cols[i % cols.length];
    box.appendChild(h);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4800);
}
function paintHeart(k, from) {
  const had = paintHearts.includes(k.id);
  if (!had) heartSwarm(from);
  paintHearts = had ? paintHearts.filter((id) => id !== k.id) : [...paintHearts, k.id].slice(-500);
  paintWrite('svara.hearts', JSON.stringify(paintHearts));
  toast(had ? 'Taken out of your favourites' : 'Kept in your favourites  \u2665', 2200);
  paintLabel();
  if (spaceEl && !spaceEl.hidden && spaceOnly === 'Hearts') spaceFill();
  if (paintPick === 'Hearts') paintFilter(); else paintSync();
}
// One painting a day, the same for everyone on the same date, free to all until midnight.
let paintDaily = null, paintTodayBtn = null;
async function paintOfDay() {
  await paintOpenWorld();
  const seen = new Map();
  let pool = paintAll.filter((k) => { if (!k.commons || paintSensitive(k)) return false; const n = seen.get(k.artist) || 0; seen.set(k.artist, n + 1); return n < 6; });      // the best known of each painter
  if (!pool.length) pool = paintAll.filter((k) => !apart(k));                                  // offline before the collection was ever fetched
  const d = new Date(), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  const shares = (a, b) => (b ? shares(b, a % b) : a);
  let step = 101; while (shares(step, pool.length) !== 1) step++;
  const pick = pool[(day * step) % pool.length];
  if (paintDaily && paintDaily !== pick) paintDaily.free = PAINT_FREE.includes(paintDaily.id);
  paintDaily = pick; pick.free = true;
  return pick;
}
// desktop splash: today's painting, whole and dimmed, behind the card (not on phones or metered data)
if (matchMedia('(min-width: 900px) and (pointer: fine)').matches && !(navigator.connection && navigator.connection.saveData)) {
  setTimeout(async () => {
    try {
      const k = paintStarter, a = $('#splash-art'); if (!a || !k || !document.body.classList.contains('on-splash')) return;
      const img = new Image(); img.onload = () => { a.style.backgroundImage = `url("${img.src}")`; a.classList.add('on'); }; img.src = paintUrl(k, 900);
    } catch (e) { /* the plain splash is fine */ }
  }, 700);
}
async function paintTodayCard() {
  const k = await paintOfDay();
  if (!paintTodayBtn) return;
  paintTodayBtn.querySelector('img').src = paintThumb(k);
  paintTodayBtn.querySelector('b').textContent = k.name;
  paintTodayBtn.querySelector('i').textContent = [k.artist, k.year].filter(Boolean).join(', ');
  paintTodayBtn.hidden = false;
  paintSync();
}
async function paintToday() {
  const k = await paintOfDay();
  if (S.tour && S.tour.paint) S.tour = null;
  if (await showPainting(k)) closeDrawers();
}
// Every visit opens on one of the paintings kept here, and the gallery follows it: a new one every 45 seconds, each shown as
// painted and then alive. A first visit also shows the buttons for a few seconds. The mark 'g' is counted with the funnel steps.
function paintTour(k) {
  if (paintText('svara.paintevery', '') === '0') return;                  // they chose to stay with one picture
  const tour = S.tour = { paint: true, list: [k], secs: paintEvery, t: 0, i: 0 };
  paintOpenWorld().then(() => {
    if (S.tour !== tour) return;
    tour.list.push(...paintShuffled(paintAll.filter((o) => !apart(o) && (o.free || can('figures')) && paintOk(o) && o !== k)));
  });
}
async function paintArrive(first) {
  try { if (first && !localStorage.getItem('svara.start')) localStorage.setItem('svara.start', 'g'); } catch (e) { /* private mode */ }
  const k = paintStarter;
  if (paintNow() || (kal && kal.on) || modalStack.length) return;
  // the plain picture goes up first: preparing the living effects takes a few seconds the first time on some computers
  const cover = el('img', 'paint-first'); cover.alt = ''; cover.src = paintUrl(k, 2000); $('#stage').after(cover);
  try { await cover.decode(); } catch (e) { /* shown when it arrives */ }
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  paintTurnAt = performance.now();
  const up = await showPainting(k, { keepSound: true });
  setTimeout(() => cover.classList.add('gone'), 400); setTimeout(() => cover.remove(), 2200);
  if (!up) return;
  paintTour(k);
  if (!first) return;
  paintQuiet = true; paintLiteUntil = performance.now() + 9000;            // the buttons, briefly, so there is a way in to see
  toast(`${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click'} the picture for its story and the controls`, 6200);
  addEventListener('pointerdown', () => { const t = $('#toast'); if (t && /the picture for its story/.test(t.textContent)) t.classList.remove('on', 'act'); }, { once: true, capture: true });
}
// A link says what it shows: the campaign tag on the link picks the first thing a visitor sees (the six free living worlds, or the painting itself).
const LAND_WORLD = { 'rain-on-glass': 30, 'rain-hour': 30, '2049-rain': 27, 'night-runway': 25, 'lighthouse': 28, 'cloud-sea': 32, 'kyoto-courtyard': 33 };
const LAND_PAINT = { 'monet-footbridge': 'The Japanese Footbridge', 'monet-japanese-footbridge': 'The Japanese Footbridge', 'monet-parliament': 'The Houses of Parliament, Sunset', 'paris-rain': 'The Louvre, Afternoon, Rainy Weather', 'fog-and-rain': 'Fog off Mount Desert', 'moonlit-turner': 'Keelmen Heaving in Coals by Moonlight', 'turner-dogana': 'Venice: The Dogana and San Giorgio Maggiore', 'turner-approach-venice': 'Approach to Venice', 'canaletto-st-marks': 'The Square of Saint Mark\u2019s, Venice', 'constable-wivenhoe': 'Wivenhoe Park, Essex', 'vangogh-olive-orchard': 'The Olive Orchard', 'vangogh-farmhouse': 'Farmhouse in Provence', 'inness-lake-albano': 'Lake Albano, Sunset', 'pissarro-orchard': 'Orchard in Bloom, Louveciennes' };
const LAND_BACK = { 'paris-rain': 30, 'fog-and-rain': 30, 'moonlit-turner': 28 };      // those paintings are Pro: a free visitor opens on the free world with the same weather
function landingFor(c) { c = String(c || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40); return c in LAND_WORLD || c in LAND_PAINT ? c : null; }
async function startLanding(c) {
  if (modalStack.length || (kal && kal.on) || paintNow()) return;
  if (c in LAND_WORLD) { chooseFigure(LAND_WORLD[c]); return; }
  await paintOpenWorld();
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  const k = paintAll.find((o) => norm(o.name) === norm(LAND_PAINT[c]));
  if (k && (k.free || can('figures')) && (await showPainting(k, { keepSound: true }))) { paintTour(k); return; }
  if (c in LAND_BACK) { chooseFigure(LAND_BACK[c]); return; }
  paintArrive(false);
}
// once a day, a quiet line offering it: a tap shows it, otherwise it fades
async function paintDayNudge() {
  const day = new Date().toDateString();
  if (paintNow() || document.body.classList.contains('zen') || modalStack.length || paintText('svara.dayseen', '') === day) return;
  const k = await paintOfDay();
  if (paintNow()) return;
  paintWrite('svara.dayseen', day);
  toast(`Today\u2019s painting: ${k.name}, ${k.artist} \u00b7 tap to see it`, 9000, true);
  const t = $('#toast');
  t.onclick = () => { t.onclick = null; t.classList.remove('on', 'act'); paintToday(); };
}
// the hybrid at its best: outdoor paintings with water, leaves or weather, each shown as painted and then alive
async function paintPlayLiving() {
  await paintOpenWorld();
  const open = paintAll.filter((o) => (o.free || can('figures')) && paintOk(o) && ['sea', 'river', 'snow', 'rain', 'garden'].includes(o.mood) && o.artist !== 'William Blake');
  const deep = open.filter((o) => !o.commons && !o.local);                        // these have a depth map, so near and far part
  let list = paintShuffled(deep.length >= 12 ? deep : open);
  if (!list.length) list = paintAll.filter((o) => o.free && !apart(o));
  if (paintView !== 'turns') paintSetView('turns');
  paintSoundMood = null;
  if (!(await showPainting(list[0]))) return;
  S.tour = { paint: true, list, secs: Math.max(paintEvery, paintTurnSecs * 4), t: 0, i: 0 };
  closeDrawers();
  toast(`Living scenes: each as painted for ${paintTurnSecs} seconds, then alive`, 4200);
}
async function paintPlayHearts() {
  await paintOpenWorld();
  const mine = paintHearts.map((id) => paintAll.find((k) => k.id === id)).filter((k) => k && !apart(k));
  const list = paintShuffled(mine.filter((o) => (o.free || can('figures')) && paintOk(o)));
  if (!list.length) { if (mine.length) openPro('paint'); else toast('No favourites yet: tap the heart under a painting you like', 4200); return; }
  paintSoundMood = null;
  if (!(await showPainting(list[0]))) return;
  S.tour = { paint: true, list, secs: paintEvery, t: 0, i: 0 };
  closeDrawers();
  toast(list.length === 1 ? 'Your favourite painting' : `Your favourites \u00b7 ${list.length} paintings in turn`, 3600);
}
// how alive the picture is this moment, from 0 to 1: it wakes and settles over two and a half seconds
function paintAlive() {
  const now = performance.now(), dt = Math.min(0.1, (now - paintMixAt) / 1000); paintMixAt = now;
  const on = paintNow(), awake = paintTurnSecs * (on && on.look ? 2 : 1);      // a painting the camera explores stays alive longer: time to draw near and step back
  const want = paintView === 'live' ? 1 : paintView === 'turns' ? +((now - paintTurnAt) / 1000 % (paintTurnSecs + awake) >= paintTurnSecs) : 0;
  paintMix += Math.max(-dt / 2.5, Math.min(dt / 2.5, want - paintMix));
  kal.live = paintMix * paintMix * (3 - 2 * paintMix);
  kal.noSpin = !!S.reduce;                                       // Reduce motion: the glow only, no turning
  if (paintCard) paintCard.querySelectorAll('button[data-view]').forEach((b) => b.classList.toggle('now', paintView === 'turns' && b.dataset.view === (want ? 'live' : 'still')));
}
// a painting just hung: living ones are already awake, the others start still
function paintHang() { paintTurnAt = paintMixAt = performance.now(); paintMix = paintView === 'live' ? 1 : 0; kal.live = paintMix; }
const paintNow = () => (kal && kal.on && kal.current.kind === 'painting' ? kal.current : null);
const paintArriving = () => !!(kal && kal.from && kal.from !== kal.current && kal.mix < 0.85);
const skyTerms = (k) => (/Roman/.test(k.artist) ? 'NASA, resized and trimmed' : k.file === 'serpens' ? 'CC BY 4.0, resized and trimmed' : 'CC BY 4.0, resized');      // NASA's own are not under that licence
const paintOwner = (k) => (k.sky ? `Credit: ${k.credit} · ${skyTerms(k)}` : k.age || k.local ? k.credit : k.commons ? `${k.credit} · picture: Wikimedia Commons` : `National Gallery of Art, Washington${k.credit ? ' · ' + k.credit : ''}`);
function paintLabel() {
  const k = paintNow();
  if (k) $('#starwhisper')?.classList.remove('on');
  document.body.classList.toggle('painting', !!k);
  if (!k) { paintQuiet = false; paintLiteUntil = 0; if (document.body.classList.contains('paint-lite') && !S.zen) ptSet(false); document.body.classList.remove('gallery-rest', 'paint-lite'); if (paintCard) paintCard.classList.remove('show'); paintShown = null; return; }
  if (!paintCard) {
    paintCard = el('div', '', '<blockquote></blockquote><cite></cite><b></b><i></i><small></small><p class="why"></p><span class="views" role="group" aria-label="How the painting is shown"><button type="button" class="heart"></button><button type="button" data-view="still">Original</button><button type="button" data-view="live">Living</button><button type="button" data-view="turns">Hybrid</button><a class="about" target="_blank" rel="noopener">About this painting</a></span>'); paintCard.id = 'plabel'; paintCard.setAttribute('aria-live', 'polite');
    paintCard.querySelectorAll('button[data-view]').forEach((b) => b.addEventListener('click', () => paintSetView(b.dataset.view)));
    paintCard.querySelector('.heart').addEventListener('click', (e) => { const k = paintNow(); if (k) paintHeart(k, e.currentTarget); });
    paintCard.addEventListener('pointerenter', () => { paintHeld = true; });      // it stays while a finger or the mouse is on it
    paintCard.addEventListener('pointerleave', () => { paintHeld = false; });
    paintCard.addEventListener('click', () => { paintInfoUntil = Math.max(paintInfoUntil, performance.now() + paintStayMs()); paintBoxAt = 0; });
    kal.cv.insertAdjacentElement('afterend', paintCard);
  }
  const at = (sel) => paintCard.querySelector(sel);
  const [words, by] = quoteFor(k, k.turn || 0, paintSchool(k.artist));
  at('blockquote').textContent = `“${words}”`; at('cite').textContent = by;
  at('blockquote').hidden = at('cite').hidden = !paintQuotes;
  at('b').textContent = k.name;
  at('i').textContent = [`${k.artist}${k.year ? ', ' + k.year : ''}`, k.medium, k.size].filter(Boolean).join(' · ');
  at('small').textContent = paintOwner(k);
  const note = k.about ? ['About it', k.about] : noteFor(k);
  at('.why').hidden = !note; paintCard.classList.toggle('has-why', !!note);
  if (note) at('.why').replaceChildren(el('strong', '', note[0]), ' ' + note[1]);
  at('.about').hidden = !(k.commons || k.page);
  at('.about').textContent = k.sky ? 'About this photograph' : k.age || k.local ? 'Where it is from' : 'About this painting';
  if (k.page) at('.about').href = k.page;
  if (k.commons) at('.about').href = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(k.id.split('/').pop());
  paintCard.querySelectorAll('button[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === paintView ? 'true' : 'false'));
  const heart = at('.heart'), kept = paintHearts.includes(k.id);
  heart.textContent = kept ? '\u2665' : '\u2661'; heart.setAttribute('aria-pressed', kept ? 'true' : 'false');
  heart.setAttribute('aria-label', kept ? 'Remove from your favourites' : 'Add to your favourites'); heart.title = heart.getAttribute('aria-label');
  // a new picture starts again with its words; the same picture, taking its next quote, keeps its facts in view
  paintCard.classList.add('show');
  if (paintShown !== k) {
    paintShown = k; paintQuoteAt = performance.now(); paintHeld = false;
    const arriving = paintArriving();                                  // its words wait until the picture they describe is there
    paintCard.classList.toggle('moving', arriving);
    paintBriefUntil = paintQuoteAt + 6000 + (arriving ? kal.melt * 1000 : 0);
  }
  paintBoxAt = 0;
}
function paintSetView(view) {
  paintView = view; paintWrite('svara.paintview', view);
  paintTurnAt = performance.now();                            // taking turns begins with the painting as it is
  paintLabel(); paintSync();
  toast(view === 'live' ? (paintNow() && paintNow().sky ? (paintNow().spin && !S.reduce ? 'The galaxy draws near and turns, very slowly' : S.reduce ? 'The bright places glow and fade, very slowly' : 'A slow camera comes near and drifts across it') : 'The scene is alive: water, leaves and light move gently')
    : view === 'turns' ? `As painted for ${paintTurnSecs} seconds, then alive for ${paintTurnSecs}, in turn` : 'Shown as it was painted', 3000);
}
// The picture has the whole screen; its story is a small card at the foot of it, there only when asked for.
function paintCardFrame(now, W, H, showing) {
  const asked = now < paintInfoUntil, brief = !showing && !asked && now < paintBriefUntil, on = showing || asked || brief;
  paintCard.classList.toggle('away', !on);
  paintCard.classList.remove('lifted');
  paintBoxWant = { l: 0, b: 0, r: 0, t: 0 };
  if (!on) { paintHeld = false; return; }                 // it keeps its shape while it fades
  paintCard.classList.toggle('brief', brief);
  paintCard.classList.toggle('bare', brief);              // asked for: the heart and the views come with its story
  let lo = 0, hi = W, floor = 0;
  if (showing) {                                          // clear of the panel, the dock and the icon column
    const seen = (node) => { if (!node) return null; const s = getComputedStyle(node), r = node.getBoundingClientRect(); return s.display !== 'none' && r.width > 0 && r.height > 0 && r.right > 1 && r.left < W - 1 && r.bottom > 1 && r.top < H - 1 ? r : null; };
    const panel = seen($('#panel')), dock = seen($('#dock')), rail = seen(looksEl);
    if (panel && panel.width >= W * 0.6) floor = H - panel.top;
    else if (panel && panel.left < W / 2) lo = panel.right;
    if (rail && rail.height > rail.width) hi = rail.left;
    if (dock && dock.top > H / 2 && dock.right > lo && dock.left < hi) floor = Math.max(floor, H - dock.top);
  }
  paintCard.style.width = 'max-content';
  paintCard.style.maxWidth = `${Math.max(240, Math.min(620, hi - lo - 16))}px`;
  const wide = paintCard.offsetWidth, tall = paintCard.offsetHeight;
  const scale = Math.max(0.6, Math.min(1, (H - floor - 16) / tall));
  paintCard.style.left = `${Math.max(lo + wide / 2 + 6, Math.min(hi - wide / 2 - 6, W / 2))}px`;
  paintCard.style.bottom = floor ? `${floor + 8}px` : 'calc(10px + env(safe-area-inset-bottom))';
  paintCard.style.transform = `translateX(-50%) scale(${scale.toFixed(3)})`;
}
function paintInfo() {                                    // the I key: the story alone, without the buttons
  if (!paintNow() || !paintCard) return;
  const c = paintCard.classList, now = performance.now();
  if (c.contains('card') && !c.contains('away') && !c.contains('brief')) { paintInfoUntil = paintBriefUntil = 0; paintHeld = false; paintTouchedAt = -1e9; paintHushUntil = now + 900; }
  else paintInfoUntil = now + paintStayMs();
  paintBoxAt = 0;
}
// With "Words beside it", the painting has four parts of the screen in five and its words the fifth: under it, or beside it
// on a wide screen. Either way the picture keeps its place whether or not the buttons show, so it never changes size by itself.
function paintFrame() {
  const k = paintNow();
  if (!k || !paintCard) return;
  if (!paintArriving()) paintCard.classList.remove('moving');
  const now = performance.now();
  if (paintQuotes && now - paintQuoteAt > 80000) { paintQuoteAt = now; k.turn = (k.turn || 0) + 1; paintLabel(); }
  paintAlive();
  paintCard.style.filter = kal.dusk > 0.01 ? `brightness(${(1 - kal.dusk).toFixed(3)})` : '';
  if (now - paintBoxAt > 100) {
    paintBoxAt = now;
    const body = document.body.classList, W = innerWidth, H = innerHeight, asp = k.w / k.h;
    const zen = body.contains('zen');
    if (paintHeld) { if (zen || body.contains('gallery-rest')) paintInfoUntil = now + paintStayMs(); else paintTouchedAt = now; }
    if (!kal.mirror && !zen && !paintQuiet && now - paintTouchedAt > PAINT_REST_MS && !paintBusy()) paintQuiet = true;
    if (paintQuiet && (S.paused || (npEl && !npEl.hidden))) paintLiteUntil = Math.max(paintLiteUntil, now + 4000);
    const rest = !kal.mirror && !zen && paintQuiet, lite = rest && now < paintLiteUntil;
    body.toggle('gallery-rest', rest);
    if (lite !== body.contains('paint-lite')) { body.toggle('paint-lite', lite); }
    const showing = !kal.mirror && (zen ? body.contains('zen-peek') : !rest);       // are there buttons on the screen?
    const card = paintScreen !== 'words' && !kal.mirror, paintWords = paintScreen === 'words';
    paintCard.classList.toggle('card', card);
    if (card) { paintCardFrame(now, W, H, showing && !zen); Object.assign(kal.box, paintBoxWant); return; }
    paintCard.classList.remove('brief'); paintCard.style.maxWidth = '';
    const words = paintWords || showing || !!kal.mirror;
    paintCard.classList.toggle('bare', !showing && !(now < paintInfoUntil));
    paintCard.classList.toggle('away', !words);
    const side = kal.mirror && kal.safe ? Math.max(0, (W - H * kal.safe) / 2) : 0;   // a video upright keeps the middle
    const room = W - side * 2;
    const belowTall = Math.min(H * 0.8, room / asp), besideTall = Math.min(H, room * 0.8 / asp);
    const beside = paintWords && !kal.mirror && W > H && room * 0.2 >= 150 && (besideTall > belowTall * 1.06 || H * 0.2 < 130);
    const column = beside ? Math.max(200, Math.min(420, room * 0.2)) : 0;
    paintCard.style.width = `${beside ? column : Math.max(220, Math.min(860, room - 12))}px`;
    const tall = paintCard.offsetHeight;
    let box, x, bottom, scale = 1;
    if (!paintWords) {
      box = { l: side, r: side, t: 0, b: 0 }; x = W / 2; bottom = 8;
    } else if (beside) {
      const wideAs = Math.min(W - column, H * asp), left = (W - wideAs - column) / 2;
      box = { l: left, r: W - left - wideAs, t: 0, b: 0 };
      scale = Math.min(1, (H - 8) / tall);
      x = left + wideAs + column / 2; bottom = (H - tall * scale) / 2;
    } else {
      const fifth = H * 0.2, high = Math.min(H - fifth, room / asp);
      const strip = Math.max(fifth, Math.min(H * 0.24, H - high));
      const top = Math.max(0, (H - high - strip) / 2);
      box = { l: side, r: side, t: top, b: H - top - high };
      scale = Math.min(1, (strip - 6) / tall);
      x = W / 2; bottom = Math.max(3, H - top - high - strip + (strip - tall * scale) / 2);
      if (top > 1) bottom = H - top - high - tall * scale - 8;                      // close under a picture that leaves room
    }
    let lifted = false;
    if (showing) {                                                                 // the words step clear of the buttons
      const seen = (node) => { if (!node) return null; const s = getComputedStyle(node), r = node.getBoundingClientRect(); return s.display !== 'none' && r.width > 0 && r.height > 0 && r.right > 1 && r.left < W - 1 && r.bottom > 1 && r.top < H - 1 ? r : null; };
      let floor = 0;
      const panel = seen($('#panel')), dock = seen($('#dock')), rail = seen(looksEl);
      if (panel && panel.width >= W * 0.6) floor = H - panel.top;
      if (dock && dock.top > H / 2 && dock.left < x + 150 && dock.right > x - 150) floor = Math.max(floor, H - dock.top);
      const w = paintCard.offsetWidth * scale;
      if (panel && panel.width < W * 0.6 && panel.left < W / 2 && x - w / 2 < panel.right) x = Math.min(W - w / 2 - 4, panel.right + w / 2 + 4);
      if (beside && rail && rail.height > rail.width && x + w / 2 > rail.left) x = rail.left - w / 2 - 4;
      if (floor + 8 > bottom) { bottom = floor + 8; lifted = true; }
    }
    paintCard.classList.toggle('lifted', lifted || !paintWords);
    paintCard.style.left = `${x}px`;
    paintCard.style.bottom = `${bottom}px`;
    paintCard.style.transform = `translateX(-50%) scale(${scale.toFixed(3)})`;
    paintBoxWant = { l: box.l / W, r: box.r / W, t: box.t / H, b: box.b / H };
  }
  Object.assign(kal.box, paintBoxWant);                                            // set at once: no gliding, no zoom
}
// Paused, the picture holds still, but its words must still be placed, and a new painting or layout drawn once.
let paintDrawn = '';
function paintPaused() {
  if (!paintNow()) return;
  const unfinished = kal.mix < 1;
  kal.mix = 1;                                  // paused, there is no time for a transition: show the new one whole
  paintFrame();
  if (unfinished) paintDrawn = '';
  const at = [kal.current.id, ...Object.values(kal.box), innerWidth, innerHeight].join('|');
  if (at !== paintDrawn) { paintDrawn = at; kal.frame(0, true); }
}
// the same label onto a picture being recorded
function paintLabelOn(g, W, H, safe) {
  const k = paintNow();
  if (!k) return;
  const s = Math.min(W, H) / 44, wide = Math.min(W * 0.94, safe ? H * safe * 0.94 : W), serif = "'Cormorant Garamond', Georgia, serif", lines = [];
  const wrap = (text, font, colour, lead) => {
    g.font = font;
    for (const part of text.split('\n')) {
      let line = '';
      for (const word of part.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && g.measureText(next).width > wide) { lines.push([line, font, colour, lead]); line = word; } else line = next; }
      lines.push([line, font, colour, lead]);
    }
  };
  if (paintQuotes) { const [words, by] = quoteFor(k, k.turn || 0, paintSchool(k.artist)); wrap(`“${words}”`, `italic ${s * 1.2}px ${serif}`, '#fff6dd', s * 1.45); wrap(by, `${s * 0.8}px ${serif}`, '#cdb98a', s * 1.25); }
  wrap(k.name, `600 ${s * 1.05}px ${serif}`, '#f4ead2', s * 1.35);
  wrap(`${k.artist}${k.year ? ', ' + k.year : ''} · ${k.commons || k.local || apart(k) ? k.credit : 'National Gallery of Art, Washington'}`, `italic ${s * 0.85}px ${serif}`, '#d9c9a3', s * 1.15);
  let y = H - lines.reduce((a, l) => a + l[3], 0) - s * 0.6;
  g.save(); g.textAlign = 'center'; g.textBaseline = 'top'; g.shadowColor = '#000'; g.shadowBlur = s * 0.5;
  for (const [text, font, colour, lead] of lines) { g.font = font; g.fillStyle = colour; g.fillText(text, W / 2, y); y += lead; }
  g.restore();
}
let paintHung = 0;
// opts.tour: moved on by the gallery itself, so the music only changes with the mood, and not often
async function showPainting(k, opts = {}) {
  if (!k.free && !can('figures')) { openPro('paint'); return false; }
  if (!paintOk(k)) { paintAsk(() => showPainting(k, opts).then((ok) => { if (ok) closeDrawers(); })); return false; }
  paintWant = k;
  if (!k.img) {
    if (!opts.tour && !opts.keepSound) toast(k.sky ? 'Fetching the photograph…' : 'Fetching the painting…', 2000);
    try { await paintLoad(k); } catch (e) { if (paintWant === k && !opts.tour && !opts.keepSound) toast('That painting could not be fetched. Please check the connection.', 4000); return false; }
  }
  if (paintWant !== k) return false;
  const quiet = opts.keepSound || (opts.tour && paintSoundMood && (paintSoundMood === toneOf(k) || (!k.age && performance.now() - paintSoundAt < 240000)));   // a new era brings its own sound
  const from = kal && kal.on ? kal.current : null;
  if (from !== k) { k.look = !k.sky && !k.age && !S.reduce && paintHung++ % 2 === 0; k.looked = 0; k.lookAt = 0; }
  pickKaleido(k, { keepTour: !!(opts.tour || opts.keepShow), gently: !!opts.tour, silent: !!quiet });
  if (!quiet) { paintSoundMood = toneOf(k); paintSoundAt = performance.now(); }
  if (S.tour && S.tour.paint) { S.tour.i = Math.max(0, S.tour.list.indexOf(k)); S.tour.t = 0; S.tour.waiting = false; }
  if (sheetMQ.matches && sheetState > 0 && !(from && from.kind === 'painting')) applySheet(0);   // on a phone, give the picture the room
  k.turn = (k.turn ?? -1) + 1;                                       // a second visit reads another line
  if (opts.keepSound) paintTouchedAt = -1e9;            // a first visit: the picture and nothing else
  else if (!opts.tour && !opts.step) paintWake();
  paintHang(); paintLabel();
  if (!opts.tour && !opts.keepSound) paintAhead(k);
  for (const o of paintAll) if (o.img && o !== k && o !== from) { o.img = null; o.depth = null; }     // keep the memory small
  paintOpenWorld();
  return true;
}
function paintOrder(k) {
  const open = (o) => (o.free || can('figures')) && paintOk(o);
  const shelf = paintList.includes(k) ? paintList : paintAll.filter((o) => shelfOf(o) === shelfOf(k));      // a photograph steps to photographs
  const list = S.tour && S.tour.paint && S.tour.list.includes(k) ? S.tour.list.filter(open) : shelf.filter(open).sort(paintByLot);
  return list;
}
// Someone who chose a picture by hand may well press Next: a few seconds later that one is fetched, ready. (A running
// show fetches its own next one, well ahead.) Not on a connection that asks to save data.
let paintAheadTimer = 0;
function paintAhead(k) {
  clearTimeout(paintAheadTimer);
  const net = navigator.connection;
  if (net && (net.saveData || /2g/.test(net.effectiveType || ''))) return;
  paintAheadTimer = setTimeout(() => {
    if (paintNow() !== k || (S.tour && S.tour.paint)) return;
    const list = paintOrder(k), next = list[(list.indexOf(k) + 1) % list.length];
    if (next && next !== k && !next.img) paintLoad(next).catch(() => {});
  }, 4000);
}
function paintStep(by, step) {
  const k = kal && kal.on && kal.current.kind === 'painting' ? kal.current : null;
  if (!k) return;
  const list = paintOrder(k);
  if (!list.length) return;
  const at = list.indexOf(k);
  showPainting(list[(at + by + list.length) % list.length], { step, keepShow: !!(S.tour && S.tour.paint) });      // a running show carries on
  if (S.tour && S.tour.paint) S.tour.t = 0;
}
async function paintPlay() {
  await paintOpenWorld();
  let list = paintList.filter((o) => (o.free || can('figures')) && paintOk(o));
  if (!list.length) list = paintAll.filter((o) => o.free && !apart(o));
  list = paintShuffled(list);
  paintSoundMood = null;
  if (!(await showPainting(list[0]))) return;
  S.tour = { paint: true, list, secs: paintEvery, t: 0, i: 0 };
  closeDrawers();
  toast(list.length > 3 ? `The gallery is open · ${list.length} paintings` : 'The gallery is open · the three free paintings', 3600);
}
// A choice in the Paintings panel should be seen at once: with no painting up, one is hung from the selection. A new
// selection (switch) also replaces a painting that is not part of it, and a running show carries on within it.
function paintShowSelection(switching) {
  const cur = kal && kal.on && kal.current.kind === 'painting' ? kal.current : null;
  if (cur && (!switching || paintList.includes(cur))) return;
  const open = paintList.filter((o) => (o.free || can('figures')) && paintOk(o));
  if (!open.length) { if (paintList.length) toast('Those paintings are part of Pro: tap one to see', 3600); return; }
  if (S.tour && S.tour.paint) { S.tour.list = paintShuffled(open); S.tour.i = 0; S.tour.t = 0; showPainting(S.tour.list[0], { keepShow: true }); return; }
  showPainting(open.sort(paintByLot)[0]);
}
// "A new painting every…": choosing a time starts the paintings changing, from the one on the screen; Off leaves it there.
function paintChangeEvery(secs) {
  const running = S.tour && S.tour.paint;
  if (!secs) { paintWrite('svara.paintevery', 0); if (running) { S.tour = null; toast('The painting stays', 2400); } paintSync(); return; }
  const open = paintList.filter((o) => (o.free || can('figures')) && paintOk(o));
  if (!open.length) { toast('Those paintings are part of Pro: tap one to see', 3600); return; }
  paintEvery = secs; paintWrite('svara.paintevery', secs);
  toast(`A new painting every ${secs < 60 ? secs + ' seconds' : secs === 60 ? 'minute' : secs === 90 ? 'minute and a half' : secs / 60 + ' minutes'}`, 3200);
  if (running) { S.tour.secs = secs; S.tour.t = 0; return; }
  const cur = kal && kal.on && kal.current.kind === 'painting' ? kal.current : null;
  const list = paintShuffled(open.filter((o) => o !== cur));
  if (cur) list.unshift(cur);
  S.tour = { paint: true, list, secs, t: 0, i: 0 };
  if (!cur) showPainting(list[0], { keepShow: true });
}
// arrows (or a TV remote) and a sideways swipe move to the next painting
addEventListener('keydown', (e) => {
  if (!kal || !kal.on || kal.current.kind !== 'painting' || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  if (modalStack.length || (e.target.closest && e.target.closest('input, textarea, select, [role="slider"], [role="tablist"]'))) return;
  e.preventDefault(); e.stopImmediatePropagation(); paintStep(e.key === 'ArrowRight' ? 1 : -1, true);
}, true);
let paintSwipe = null;
addEventListener('pointerup', (e) => {
  const s = paintSwipe; paintSwipe = null;
  if (!s || s.id !== e.pointerId) return;
  const dx = e.clientX - s.x, dy = e.clientY - s.y;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) { paintTouchedAt = -1e9; paintStep(dx < 0 ? 1 : -1, true); }
});

paintEl = el('div', 'figgal soundgal'); paintEl.id = 'paintgal'; paintEl.hidden = true; paintEl.setAttribute('role', 'dialog'); paintEl.setAttribute('aria-label', 'Paintings');
const paintChips = [], paintCards = [], spaceCards = [], agesCards = [];
const paintGrid = el('div', 'paint-grid'), paintMore = el('button', 'paint-more'), paintPainter = document.createElement('select'), paintCount = el('span');
let paintShownTo = 0;
paintMore.type = 'button'; paintMore.addEventListener('click', () => paintPage());
function paintSync() {
  paintChips.forEach(([btn, on]) => btn.setAttribute('aria-pressed', on() ? 'true' : 'false'));
  if (paintTurnRow) paintTurnRow.hidden = paintView !== 'turns';
  [...paintCards, ...spaceCards, ...agesCards].forEach(([b, k]) => { b.classList.toggle('on', !!kal && kal.on && kal.current === k); b.classList.toggle('locked', !k.free && !can('figures')); b.classList.toggle('hearted', paintHearts.includes(k.id)); b.classList.toggle('veiled', !paintOk(k)); });
}
const paintStays = () => paintText('svara.paintevery', '') === '0';
const paintPace = (running) => (running ? S.tour.secs : paintStays() ? 0 : paintEvery);
function paintKeepGoing(k) {
  if (paintStays() || S.tour || paintNow() !== k) return;
  const others = (list) => paintShuffled(list.filter((o) => o !== k && (o.free || can('figures')) && paintOk(o)));
  let run;
  if (k.age) { const all = agesOpen(), at = all.indexOf(k); run = at < 0 ? [k, ...all] : [...all.slice(at), ...all.slice(0, at)]; }   // onwards through time
  else run = [k, ...others(k.sky ? spaceOpen() : paintList)];
  if (run.length > 1) S.tour = { paint: true, list: run, secs: paintEvery, t: 0, i: 0 };
  paintSync();
}
function paintCardFor(k) {
  const b = el('button', 'paint-card'); b.type = 'button'; b.title = `${k.name} · ${k.artist}`;
  const img = document.createElement('img'); img.loading = 'lazy'; img.decoding = 'async'; img.alt = `${k.name}, ${k.artist}`; img.src = paintThumb(k);
  b.append(img, el('span'));
  b.lastChild.textContent = k.free ? `${k.name} · free` : k.name;
  b.addEventListener('click', () => { if (S.tour && S.tour.paint) S.tour = null; showPainting(k).then((ok) => { if (ok) { closeDrawers(); paintKeepGoing(k); } }); });
  return b;
}
function paintPage() {
  const next = paintList.slice(paintShownTo, paintShownTo + 48);
  next.forEach((k) => { const b = paintCardFor(k); paintGrid.insertBefore(b, paintMore); paintCards.push([b, k]); });
  paintShownTo += next.length;
  paintMore.hidden = paintShownTo >= paintList.length;
  paintMore.textContent = `Show more · ${paintList.length - paintShownTo} to go`;
  paintSync();
}
function paintFilter(name) {
  if (name !== undefined) paintPick = name;
  const mood = PAINT_MOODS.find((m) => m[0] === paintPick), words = paintFind.trim().toLowerCase().split(/\s+/).filter(Boolean);
  paintList = paintAll.filter((k) => !apart(k) && (!mood || mood[1].includes(k.mood)) && (paintPick !== 'Hearts' || paintHearts.includes(k.id))
    && (!paintWho || (paintWho.startsWith('school:') ? paintSchool(k.artist) === paintWho.slice(7) : k.artist === paintWho))
    && (!words.length || words.every((w) => `${k.name} ${k.artist} ${k.year} ${k.commons || k.local ? k.credit : 'National Gallery of Art'}`.toLowerCase().includes(w))))
    .sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0) || paintByLot(a, b));      // the free ones first, then as dealt
  paintCards.length = 0; paintShownTo = 0; paintGrid.replaceChildren(paintMore); paintGrid.scrollTop = 0;
  paintCount.textContent = paintList.length === paintAll.length - APART ? `${paintList.length.toLocaleString()} works · museums and collections worldwide` : paintPick === 'Hearts' && !paintList.length ? 'No favourites yet · tap the heart under a painting' : `${paintList.length.toLocaleString()} of ${(paintAll.length - SKY.length).toLocaleString()} works`;
  paintPage();
}
// the list of painters, gathered by school, once the works are in
function paintStock() {
  const tally = new Map(); paintAll.filter((k) => !apart(k)).forEach((k) => tally.set(k.artist, (tally.get(k.artist) || 0) + 1));
  const surname = (a) => a.split(' ').pop();
  paintPainter.replaceChildren(new Option('All painters', ''));
  ['Impressionists and after', ...PAINT_SCHOOLS.map((g) => g[0])].forEach((school) => {
    const names = [...tally.keys()].filter((a) => paintSchool(a) === school).sort((a, b) => surname(a).localeCompare(surname(b)));
    if (!names.length) return;
    const group = document.createElement('optgroup'); group.label = school;
    if (names.length > 1) group.appendChild(new Option(`All: ${school.toLowerCase()}`, `school:${school}`));
    names.forEach((a) => group.appendChild(new Option(`${a} (${tally.get(a)})`, a)));
    paintPainter.appendChild(group);
  });
  paintPainter.value = paintWho;
  paintFilter();
}
// timers and choices (the rows with a heading) go behind one button, so the pictures come first
function paintTuck(root) {
  const rows = [...root.children].filter((r) => r.classList.contains('kal-chips') && r.querySelector(':scope > b'));
  if (!rows.length) return;
  const box = el('div', 'paint-set'), b = el('button', 'paint-settings', 'Slideshow and filters \u25be');
  box.hidden = true; b.type = 'button'; b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', String(!box.hidden)); b.textContent = box.hidden ? 'Slideshow and filters \u25be' : 'Hide the choices \u25b4'; });
  rows[0].before(b, box); rows.forEach((r) => box.appendChild(r));
}
(() => {
  const head = el('div', 'fg-head', '<b>Paintings</b>'); head.appendChild(paintCount);
  const x = el('button', 'fg-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); paintEl.appendChild(head);
  const chips = (title, list, isOn, act) => {
    const row = el('div', 'kal-chips', title ? `<b>${title}</b>` : '');
    list.forEach(([label, v]) => { const c = el('button', '', label); c.type = 'button'; c.addEventListener('click', () => { act(v); paintSync(); }); row.appendChild(c); paintChips.push([c, () => isOn() === v]); });
    paintEl.appendChild(row);
    return row;
  };
  const hung = (act) => (v) => { act(v); paintShowSelection(false); };
  const acts = el('div', 'kal-chips');
  const button = (label, act) => { const b = el('button', 'paint-act', label); b.type = 'button'; b.addEventListener('click', act); acts.appendChild(b); };
  button('▶ Play the gallery', paintPlay);
  button('\u2665 Play my favourites', paintPlayHearts);
  button('\u2726 Show me living scenes', paintPlayLiving);
  button('‹ Back', () => paintStep(-1));
  button('Next ›', () => paintStep(1));
  button('Close the painting', () => { kaleidoOff(); closeDrawers(); toast('Back to worlds and symbols'); });
  paintEl.appendChild(acts);
  paintTodayBtn = el('button', 'paint-today', '<img alt=""><span><small>Today\u2019s painting · free to everyone</small><b></b><i></i></span>');
  paintTodayBtn.type = 'button'; paintTodayBtn.hidden = true; paintTodayBtn.addEventListener('click', paintToday); paintEl.appendChild(paintTodayBtn);
  chips('A new painting every', [['Off', 0], ['20 s', 20], ['45 s', 45], ['1 min', 60], ['1½ min', 90], ['3 min', 180], ['10 min', 600]], () => paintPace(S.tour && S.tour.paint), paintChangeEvery);
  chips('View every painting', [['Original', 'still'], ['Living', 'live'], ['Hybrid: both in turn', 'turns']], () => paintView, hung(paintSetView));
  paintTurnRow = chips('Original and living swap every', [['10 s', 10], ['20 s', 20], ['30 s', 30], ['1 min', 60]], () => paintTurnSecs, hung((v) => { paintTurnSecs = v; paintWrite('svara.paintturn', v); paintTurnAt = performance.now(); }));
  const find = el('div', 'paint-find');
  const box = document.createElement('input'); box.type = 'text'; box.placeholder = 'Find a title, painter or museum'; box.setAttribute('aria-label', 'Find a painting'); box.autocomplete = 'off';
  let soon = 0;
  box.addEventListener('input', () => { clearTimeout(soon); soon = setTimeout(() => { paintFind = box.value; paintFilter(); }, 250); });
  paintPainter.setAttribute('aria-label', 'Painter');
  paintPainter.addEventListener('change', () => { paintWho = paintPainter.value; paintFilter(); paintShowSelection(true); });
  find.append(box, paintPainter); paintEl.appendChild(find);
  chips('', [['All', 'All'], ...PAINT_MOODS.map((m) => [m[0], m[0]]), ['\u2665 Favourites', 'Hearts']], () => paintPick, (v) => { paintFilter(v); paintShowSelection(true); }).classList.add('paint-filter');
  chips('Collections', [['Fish and birds', 'school:Birds, fishes and nature'], ['Renaissance', 'school:Renaissance'], ['Modern', 'school:Modern'], ['Prints', 'school:Prints and design']], () => paintWho, (v) => { paintWho = paintWho === v ? '' : v; paintPainter.value = paintWho; paintFilter(); paintShowSelection(true); });
  paintEl.appendChild(paintGrid);
  if ('IntersectionObserver' in window) new IntersectionObserver((seen) => { if (seen.some((e) => e.isIntersecting) && !paintMore.hidden && !paintEl.hidden) paintPage(); }, { root: paintGrid, rootMargin: '200px' }).observe(paintMore);
  chips('The screen', [['Picture alone', 'full'], ['Words beside it', 'words']], () => paintScreen, hung((v) => { paintScreen = v; paintWrite('svara.screen', v); paintBoxAt = 0; }));
  chips('Sensitive works', [['Blurred', false], ['Show everything', true]], () => paintShowAll, (v) => { if (v && !paintShowAll) paintAsk(); else if (!v) paintSetShowAll(false); });
  chips('A quote with it', [['On', true], ['Off', false]], () => paintQuotes, hung((v) => { paintQuotes = v; paintKeep('svara.paintquotes', v); paintLabel(); }));
  chips('Play for', [['No end', 0], ['30 min', 30], ['1 hour', 60], ['2 hours', 120], ['8 hours', 480]], () => S.playMins || 0, kalPlayFor);
  chips('Breathe with it', [['Off', 0], ['Calm', 3], ['4-7-8', 2]], () => S.breath || 0, (i) => { ctl.breath.set(i, true); S.breath = i; S.breathT = 0; kalSync(); });
  document.body.appendChild(paintEl);
  paintStock();
  paintTuck(paintEl);
})();

/* ---------- Deep Space: photographs from space and from great telescopes, in a section of their own */
let spaceOnly = 'All', spaceGrid = null, spaceCount = null;
const spaceShelf = () => paintAll.filter((o) => o.sky && (spaceOnly !== 'Hearts' || paintHearts.includes(o.id)));
const spaceOpen = () => spaceShelf().filter((o) => o.free || can('figures'));
const spaceTouring = () => !!(S.tour && S.tour.paint && S.tour.list.every((o) => o.sky));
async function playSpace(first) {
  const list = paintShuffled(spaceOpen());
  if (!list.length) { toast('No favourites yet: tap the heart under a photograph you like', 4200); return; }
  if (first && first.sky) list.unshift(...list.splice(list.indexOf(first), 1));
  paintSoundMood = null;
  if (!(await showPainting(list[0]))) return;
  S.tour = { paint: true, list, secs: paintEvery, t: 0, i: 0 };
  closeDrawers(); paintSync();
  toast(`Deep Space \u00b7 ${list.length} photographs, one after another`, 3600);
}
function spaceStep(by) {
  const k = paintNow();
  if (k && k.sky) { paintStep(by); return; }
  const list = spaceOpen();
  if (list.length) showPainting(list[0]);
}
function spaceEvery(secs) {
  const running = spaceTouring();
  if (!secs) { paintWrite('svara.paintevery', 0); if (running) { S.tour = null; toast('The photograph stays', 2400); } paintSync(); return; }
  paintEvery = secs; paintWrite('svara.paintevery', secs);
  toast(`A new photograph every ${secs < 60 ? secs + ' seconds' : secs === 60 ? 'minute' : secs === 90 ? 'minute and a half' : secs / 60 + ' minutes'}`, 3200);
  if (running) { S.tour.secs = secs; S.tour.t = 0; return; }
  const k = paintNow(), list = paintShuffled(spaceOpen().filter((o) => o !== k));
  if (k && k.sky) list.unshift(k);
  if (!list.length) return;
  S.tour = { paint: true, list, secs, t: 0, i: 0 };
  if (!(k && k.sky)) showPainting(list[0], { keepShow: true });
}
function spaceFill() {
  if (!spaceGrid) return;
  spaceCards.length = 0; spaceGrid.replaceChildren();
  const list = spaceShelf().sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0) || paintByLot(a, b));
  list.forEach((k) => { const b = paintCardFor(k); spaceGrid.appendChild(b); spaceCards.push([b, k]); });
  spaceCount.textContent = spaceOnly === 'Hearts' && !list.length ? 'No favourites yet \u00b7 tap the heart under a photograph' : `${list.length} photographs \u00b7 Roman, Webb, Hubble and more`;
  paintSync();
}
(() => {
  spaceEl = el('div', 'figgal soundgal'); spaceEl.id = 'spacegal'; spaceEl.hidden = true; spaceEl.setAttribute('role', 'dialog'); spaceEl.setAttribute('aria-label', 'Deep Space');
  const head = el('div', 'fg-head', '<b>Deep Space</b>'); spaceCount = el('span'); head.appendChild(spaceCount);
  const x = el('button', 'fg-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); spaceEl.appendChild(head);
  const acts = el('div', 'kal-chips');
  const button = (label, act) => { const b = el('button', 'paint-act', label); b.type = 'button'; b.addEventListener('click', act); acts.appendChild(b); };
  button('\u25b6 Play Deep Space', () => playSpace());
  button('\u2039 Back', () => spaceStep(-1));
  button('Next \u203a', () => spaceStep(1));
  button('Close the photograph', () => { kaleidoOff(); closeDrawers(); toast('Back to worlds and symbols'); });
  spaceEl.appendChild(acts);
  const chips = (title, list, isOn, act) => {
    const row = el('div', 'kal-chips', title ? `<b>${title}</b>` : '');
    list.forEach(([label, v]) => { const c = el('button', '', label); c.type = 'button'; c.addEventListener('click', () => { act(v); paintSync(); }); row.appendChild(c); paintChips.push([c, () => isOn() === v]); });
    spaceEl.appendChild(row);
  };
  chips('View', [['Original', 'still'], ['Living', 'live'], ['Hybrid: both in turn', 'turns']], () => paintView, (v) => { paintSetView(v); const k = paintNow(); if (!(k && k.sky) && spaceOpen().length) showPainting(spaceOpen()[0]); });
  chips('A new photograph every', [['Off', 0], ['45 s', 45], ['1 min', 60], ['1½ min', 90], ['3 min', 180], ['10 min', 600]], () => paintPace(spaceTouring()), spaceEvery);
  chips('', [['All', 'All'], ['\u2665 Favourites', 'Hearts']], () => spaceOnly, (v) => { spaceOnly = v; spaceFill(); });
  spaceGrid = el('div', 'paint-grid'); spaceEl.appendChild(spaceGrid);
  document.body.appendChild(spaceEl);
  spaceFill();
})();

/* ---------- Through the Ages: from the first marks on rock to the Renaissance, in order of time */
let agesOnly = 'All', agesGrid = null, agesCount = null;
const agesShelf = () => paintAll.filter((o) => o.age && (agesOnly === 'All' || (agesOnly === 'Hearts' ? paintHearts.includes(o.id) : o.era === agesOnly)));
const agesOpen = () => agesShelf().filter((o) => (o.free || can('figures')) && paintOk(o));
const agesTouring = () => !!(S.tour && S.tour.paint && S.tour.list.every((o) => o.age));
async function playAges(from) {
  const list = agesOpen();
  if (!list.length) { if (agesShelf().length) openPro('paint'); else toast('No favourites yet: tap the heart under a work you like', 4200); return; }
  const at = from && from.age ? Math.max(0, list.indexOf(from)) : 0, run = [...list.slice(at), ...list.slice(0, at)];
  paintSoundMood = null;
  if (!(await showPainting(run[0]))) return;
  S.tour = { paint: true, list: run, secs: paintEvery, t: 0, i: 0 };
  closeDrawers(); paintSync();
  toast(`Through the Ages \u00b7 ${run.length} works, oldest first`, 3600);
}
function agesStep(by) {
  const k = paintNow();
  if (k && k.age) { paintStep(by); return; }
  const list = agesOpen();
  if (list.length) showPainting(list[0]);
}
function agesEvery(secs) {
  const running = agesTouring();
  if (!secs) { paintWrite('svara.paintevery', 0); if (running) { S.tour = null; toast('This one stays', 2400); } paintSync(); return; }
  paintEvery = secs; paintWrite('svara.paintevery', secs);
  toast(`A new work every ${secs < 60 ? secs + ' seconds' : secs === 60 ? 'minute' : secs === 90 ? 'minute and a half' : secs / 60 + ' minutes'}`, 3200);
  if (running) { S.tour.secs = secs; S.tour.t = 0; return; }
  playAges(paintNow());
}
function agesFill() {
  if (!agesGrid) return;
  agesCards.length = 0; agesGrid.replaceChildren();
  const list = agesShelf();
  let era = -1;
  list.forEach((k) => {
    if (k.era !== era) { era = k.era; agesGrid.appendChild(el('div', 'fg-group age-era', ERAS[era])); }
    const b = paintCardFor(k); agesGrid.appendChild(b); agesCards.push([b, k]);
  });
  agesCount.textContent = agesOnly === 'Hearts' && !list.length ? 'No favourites yet \u00b7 tap the heart under a work' : `${list.length} works, oldest first`;
  paintSync();
}
(() => {
  agesEl = el('div', 'figgal soundgal'); agesEl.id = 'agesgal'; agesEl.hidden = true; agesEl.setAttribute('role', 'dialog'); agesEl.setAttribute('aria-label', 'Through the Ages');
  const head = el('div', 'fg-head', '<b>Through the Ages</b>'); agesCount = el('span'); head.appendChild(agesCount);
  const x = el('button', 'fg-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); agesEl.appendChild(head);
  const acts = el('div', 'kal-chips');
  const button = (label, act) => { const b = el('button', 'paint-act', label); b.type = 'button'; b.addEventListener('click', act); acts.appendChild(b); };
  button('\u25b6 Walk through time', () => playAges());
  button('\u2039 Back', () => agesStep(-1));
  button('Next \u203a', () => agesStep(1));
  button('Close the picture', () => { kaleidoOff(); closeDrawers(); toast('Back to worlds and symbols'); });
  agesEl.appendChild(acts);
  const chips = (title, list, isOn, act) => {
    const row = el('div', 'kal-chips', title ? `<b>${title}</b>` : '');
    list.forEach(([label, v]) => { const c = el('button', '', label); c.type = 'button'; c.addEventListener('click', () => { act(v); paintSync(); }); row.appendChild(c); paintChips.push([c, () => isOn() === v]); });
    if (list.length > 6) row.classList.add('paint-filter');                 // the eras in one sliding line, so the works get the room
    agesEl.appendChild(row);
  };
  chips('View', [['Original', 'still'], ['Living', 'live'], ['Hybrid: both in turn', 'turns']], () => paintView, (v) => { paintSetView(v); const k = paintNow(); if (!(k && k.age) && agesOpen().length) showPainting(agesOpen()[0]); });
  chips('A new work every', [['Off', 0], ['45 s', 45], ['1 min', 60], ['1½ min', 90], ['3 min', 180], ['10 min', 600]], () => paintPace(agesTouring()), agesEvery);
  chips('', [['All', 'All'], ...ERAS.map((e, i) => [e, i]), ['\u2665 Favourites', 'Hearts']], () => agesOnly, (v) => { agesOnly = v; agesFill(); });
  agesGrid = el('div', 'paint-grid'); agesEl.appendChild(agesGrid);
  document.body.appendChild(agesEl);
  agesFill();
})();

/* ---------- kaleidoscopes, rain windows and the fractal journey, each with its own quiet sound */
kalEl = el('div', 'figgal soundgal'); kalEl.id = 'kalgal'; kalEl.hidden = true; kalEl.setAttribute('role', 'dialog'); kalEl.setAttribute('aria-label', 'Kaleidoscopes');
const kalCards = [];
const kalHz = (k) => (k.hz == null ? tuningHz(k.chakra) : k.hz);
const kalPref = (name) => { try { return localStorage.getItem(name) !== '0'; } catch (e) { return true; } };
const kalKeep = (name, on) => { try { localStorage.setItem(name, on ? '1' : '0'); } catch (e) { /* private mode */ } };
const kalOpt = { words: kalPref('svara.kalwords'), symbols: kalPref('svara.kalsymbols') };
// your own words (names of people you love, say): kept on this device only
const kalMine = () => { try { const a = JSON.parse(localStorage.getItem('svara.mywords') || '[]'); return Array.isArray(a) ? a.filter((w) => typeof w === 'string').slice(0, 40) : []; } catch (e) { return []; } };
const kalWrite = (w) => { if (kal) { kal.fog.safe = kal.mirror ? kal.safe : 0; kal.fog.write(w); } };
// your own photo behind the glass: shrunk, then kept in this browser's own store. It is never sent anywhere.
const kalStore = (mode, act) => new Promise((done, fail) => {
  const open = indexedDB.open('svara-photo', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('p');
  open.onerror = () => fail(open.error);
  open.onsuccess = () => {
    const db = open.result, tx = db.transaction('p', mode), req = act(tx.objectStore('p'));
    tx.oncomplete = () => { db.close(); done(req.result); };
    tx.onerror = tx.onabort = () => { db.close(); fail(tx.error); };
  };
});
const kalCanvasOf = async (blob) => {
  const pic = await createImageBitmap(blob), k = Math.min(1, 2048 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  c.getContext('2d').drawImage(pic, 0, 0, c.width, c.height); pic.close();
  return c;
};
const kalFile = document.createElement('input'); kalFile.type = 'file'; kalFile.accept = 'image/*';
kalFile.addEventListener('change', async () => {
  const f = kalFile.files && kalFile.files[0]; kalFile.value = '';
  if (!f) return;
  let c;
  try { c = await kalCanvasOf(f); } catch (e) { toast('That picture could not be opened. Try a JPG or PNG.', 4000); return; }
  pickKaleido(PHOTO_WINDOW); if (kal) kal.photo = c;
  try { const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9)); await kalStore('readwrite', (s) => s.put(blob, 'window')); }
  catch (e) { toast('Your photo is showing, but this browser would not keep it', 4000); }
});
async function kalPhotoWindow() {
  if (!can('figures')) { openPro('kalei'); return; }
  if (kal && kal.photo) { pickKaleido(PHOTO_WINDOW); return; }
  let blob = null;
  try { blob = await kalStore('readonly', (s) => s.get('window')); } catch (e) { /* private mode */ }
  if (!blob) { kalFile.click(); return; }
  try { const c = await kalCanvasOf(blob); pickKaleido(PHOTO_WINDOW); if (kal) kal.photo = c; } catch (e) { kalFile.click(); }
}
async function kalPhotoForget() {
  try { await kalStore('readwrite', (s) => s.delete('window')); } catch (e) { /* nothing kept */ }
  if (kal) { kal.photo = null; if (kal.on && kal.current === PHOTO_WINDOW) pickKaleido(RAINS[0]); }
  toast('Your photo has been removed from this device', 3200);
}
// kind words, sacred figures and crystals over the picture: rings round a mirrored one, only the middle over a window or the journey
function kalSpeak() {
  if (!kal || !kal.on) { if (kalWords) kalWords.hide(); return; }
  if (kal.current.kind === 'painting') { if (kalWords) kalWords.hide(); return; }         // nothing is laid over a painting
  const k = kal.current, pane = k.kind === 'rain' && !k.fold;                 // a plain window: words are written in the mist
  if (!kalWords) { kalWords = new KalWords(kal.cv); kalWords.setMine(kalMine()); }
  kal.fog.clear();
  kalWords.show(k.words, k.col[3], { rings: !k.kind || k.fold > 0, words: kalOpt.words, symbols: kalOpt.symbols && !pane, write: pane && kalOpt.words ? kalWrite : null });
}
const kalChips = [];
function kalSync() {
  kalCards.forEach(([card, k, line]) => { card.classList.toggle('on', !!kal && kal.on && !!k && (kal.current === k || (k.voice && !!S.kalVoice))); if (k && !k.voice) line.textContent = `${Math.round(kalHz(k) * 10) / 10} Hz · ${k.with}`; });
  kalChips.forEach(([btn, on]) => btn.setAttribute('aria-pressed', on() ? 'true' : 'false'));
  paintSync(); paintLabel();
  syncLooks();
}
function kaleidoOff() {
  if (!kal || !kal.on) return;
  kalStopVoice(); kalStopTimer(); kalUnfade(); S.tour = null; S.playMins = 0;
  kal.touch = null; kal.zoom = 1; kal.dusk = 0;
  if (S.kalRefA != null) { audio.refA = S.kalRefA; S.kalRefA = null; }
  kal.hide(); kalSpeak(); kalSync(); paintLabel();
  if (!S.sleep && !S.sit && !S.sess && !S.journey) keepAwake(false);
}
function kaleidoSound(k, gently) {
  const run = () => {
    ctl.style.set(k.style, true); audio.setStyle(k.style); startMusicMode();
    ctl.inst.set(0, true); audio.instrument = 0;
    ctl.mscale.set(0, true); audio.scaleIdx = 0;
    ctl.bpm.set(44, true); audio.bpm = 44;
    ctl.den.set(0.28, true); audio.density = 0.28;
    ['rain', 'wind', 'sand', 'drops'].forEach((n) => ctl[n].set(0, true)); audio.setBeds(0, 0, 0); audio.setDrops(0);
    S.asmrAuto = false; ctl.asmrauto.set(false, true);
    ctl.scape.set(k.scape, true); audio.setScape(k.scape, k.vol); ctl.scapevol.set(k.vol, true);
    if (S.kalRefA != null) { audio.refA = S.kalRefA; S.kalRefA = null; }
    const hz = kalHz(k);                                                   // exactly the frequency on the card
    let root = hz; while (root < 254.2) root *= 2; while (root >= 508.3) root /= 2;          // the music sits in the same octave as usual
    const semi = Math.round(12 * Math.log2(root / 261.63));
    S.kalRefA = audio.refA; audio.refA = root / Math.pow(2, (60 + semi - 69) / 12);
    ctl.key.set(semi, true); audio.keyIdx = semi;
    audio.dropSlowChange();
    if (k.hz == null) { S.chakra = k.chakra; S.free = false; } else S.free = true;
    ctl.freq.set(hz, true); applyFrequency(hz, false);
    const sub = k.kind === 'painting' ? 'Paintings' : k.kind === 'journey' ? 'Fractal Journey' : (k.kind === 'rain' ? 'Rain on glass' : (k.id === 'today' ? `${k.moon} · today’s mandala` : null));
    setReadout(hz, sub || k.hz != null ? k.name : chakraName(k.chakra), sub || (k.hz == null ? TUNINGS[TUNING_NAMES[S.tuning]].themes[k.chakra] : 'Traditional tone'));
    setOrbs();
  };
  S.wander = false; ctl.wander.set(false, true); S.sceneDrift = false; S.wanderT = 0;
  if (audio.ready) audio.crossfadeMusic(run, gently ? { fadeOut: 10, hold: 1, fadeIn: 12 } : { fadeOut: 4, hold: 0.5, fadeIn: 6 });
  else run();
}
function pickKaleido(k, opts = {}) {
  if (!k.free && k.id !== 'heart' && !can('figures')) { openPro('kalei'); return; }
  if (!kal) { kal = new Kaleido($('#stage')); kal.overlay = (g, w, h, safe) => { if (kalWords) kalWords.paint(g, w, h, safe); paintLabelOn(g, w, h, safe); }; }
  if (!opts.keepTour) {
    kalUnfade();
    S.tour = k.kind === 'journey' ? { list: JOURNEY, secs: CHAPTER_SECONDS, loop: true, t: 0, i: JOURNEY.indexOf(k) } : null;
    kalStopVoice();
  }
  kal.melt = opts.gently ? 30 : 6;
  if (!kal.show(k, opts.gently)) { toast('This device cannot draw this one'); return; }
  keepAwake(true);
  if (S.playMins && !S.playFor) kalStartTimer();
  if (!opts.silent) kaleidoSound(k, opts.gently);
  kalSpeak(); kalSync();
  if (!opts.silent && k.kind !== 'painting') toast(`${k.name} · ${Math.round(kalHz(k) * 10) / 10} Hz`, 2600);
}
// the journey can end in sleep: the last chapter warms, darkens and falls quiet
const kalEnds = () => { try { return localStorage.getItem('svara.journeyend') !== '0'; } catch (e) { return true; } };
const kalUnfade = () => { if (S.tour && S.tour.fading) audio.setFade(1, 1); };
const kalGoodNight = () => { keepAwake(false); togglePause(true); setTimeout(() => audio.setFade(1), 2300); toast('Good night', 6000); kal.dusk = 1; kalSync(); };
// root to crown: the seven chakra mandalas, each melting into the next
function kalAscent() {
  if (!can('figures')) { openPro('kalei'); return; }
  S.tour = { list: KALEIDOS.slice(0, 7), secs: ASCENT_SECONDS, loop: false, t: 0, i: 0 };
  kalStopVoice();
  pickKaleido(KALEIDOS[0], { keepTour: true });
  toast('Root to Crown · 21 minutes', 4000);
}
// today's mandala: made from the date and the moon, free, and the same for whoever opens the link
const isoToday = () => { const d = new Date(), two = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const kalDays = {};
const kalDay = (iso) => (kalDays[iso] ||= todayMandala(iso));
async function kalShare() {
  const k = kalDay(isoToday());
  const url = `${location.origin}${location.pathname}?today=${k.iso}`;
  const text = `My Svara mandala for today, under a ${k.moon.toLowerCase()}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Svara', text, url }); return; }
    await navigator.clipboard.writeText(`${text}: ${url}`); toast('Link copied · paste it anywhere', 3200);
  } catch (e) { if (!e || e.name !== 'AbortError') toast(url, 9000, true); }
}
// voice mandala: hum, and the pattern forms round your note (the microphone is analysed on this device, never recorded)
const kalHummed = {};
function kalVoice() {
  if (S.kalVoice) { kalStopVoice(); toast('Voice mandala closed'); return; }
  if (!can('figures')) { openPro('kalei'); return; }
  S.tour = null;
  if (!kal || !kal.on) pickKaleido(KALEIDOS[S.chakra] || KALEIDOS[3], { silent: true });
  if (!kal || !kal.on) return;
  S.kalVoice = { held: 0, next: '', shown: '', heard: false };
  if (!V.on) toggleVoice();
  kalSync();
}
function kalStopVoice() {
  if (!S.kalVoice) return;
  S.kalVoice = null;
  if (V.on) voiceStop();
  if (kal) { kal.dusk = 0; kal.zoom = 1; }
  kalSync();
}
// play for a chosen time: the colours warm and dim to black, the sound fades at the very end
function kalStartTimer() {
  S.playFor = { total: S.playMins * 60, t: 0, fading: false };
  keepAwake(true);
}
function kalStopTimer() {
  if (S.playFor && S.playFor.fading) audio.setFade(1, 1);
  S.playFor = null; S.kalPeek = 0;
}
function kalPlayFor(mins) {
  if (mins > 30 && !gate('sleep')) return;
  kalStopTimer(); S.playMins = mins;
  if (kal && kal.on && mins) kalStartTimer();
  toast(mins ? `Playing for ${mins >= 120 ? mins / 60 + ' hours' : mins + ' minutes'}, then fading to rest` : 'Playing with no end', 3000);
  kalSync();
}
// once a moment, whether or not anything is being drawn
function kalTick(dt) {
  if (!kal || !kal.on || S.paused) return;
  const tour = S.tour;
  if (tour && tour.paint) {                                              // the gallery moves on; the next one is fetched ahead
    tour.t += dt;
    const next = tour.list[(tour.i + 1) % tour.list.length];
    if (tour.t > tour.secs - 25 && !next.img) paintLoad(next).catch(() => {});
    if (tour.t >= tour.secs && !tour.waiting) { tour.waiting = true; tour.t = 0; showPainting(next, { tour: true }).then((ok) => { if (!ok && S.tour === tour) { tour.i = (tour.i + 1) % tour.list.length; tour.waiting = false; } }); }
  }
  const ending = tour && tour.list === JOURNEY && tour.i === JOURNEY.length - 1 && !S.playFor && !S.sleep && !S.sit && !S.sess && kalEnds();
  if (tour && !tour.paint && (tour.t += dt) >= tour.secs) {
    const next = tour.i + 1 < tour.list.length ? tour.i + 1 : (tour.loop ? 0 : -1);
    if (ending) { S.tour = null; kalGoodNight(); return; }
    else if (next < 0) { S.tour = null; toast('Rest here as long as you like', 4000); }
    else { tour.i = next; tour.t = 0; pickKaleido(tour.list[next], { gently: true, keepTour: true }); }
  }
  let dim = 0;
  if (ending && S.tour === tour) {
    const x = clamp((tour.t - 30) / (tour.secs - 40), 0, 1), left = tour.secs - tour.t; dim = x * x * (3 - 2 * x);
    if (left < 60) { tour.fading = true; audio.setFade(clamp(left / 60, 0.001, 1)); }
  } else if (tour && tour.fading) { tour.fading = false; audio.setFade(1, 1); }
  const p = S.playFor;
  if (p && !S.sleep && !S.sit && !S.sess) {
    p.t += dt;
    const left = p.total - p.t, dark = Math.min(p.total - 60, 45 * 60);         // black by 45 minutes on a long night
    const x = clamp((p.t - dark * 0.5) / (dark * 0.5), 0, 1); dim = x * x * (3 - 2 * x);
    const fade = Math.min(180, p.total * 0.1);
    if (left < fade) { p.fading = true; audio.setFade(clamp(left / fade, 0.001, 1)); }
    if (left <= 0) { S.playFor = null; S.playMins = 0; kalGoodNight(); return; }
  }
  if (S.kalPeek > 0) { S.kalPeek -= dt; dim = Math.min(dim, 0.2); }
  if (!S.kalVoice) kal.dusk += (dim - kal.dusk) * Math.min(1, dt * 1.5);
}
// every frame: breathing, humming, and the drawing itself
function kalFrame(dt) {
  const b = BREATHS[S.breath];
  kal.zoom = b && b.ph ? 1.09 - 0.2 * S.breathLevel : 1;
  kal.swell = b && b.ph && !S.reduce ? S.breathLevel : null;
  const v = S.kalVoice;
  if (v) {
    if (V.on) v.heard = true;
    else if (v.heard) { kalStopVoice(); return; }
    const level = V.on ? clamp(V.lvl * 1.4, 0, 1) : 0;
    kal.dusk += (0.42 * (1 - level) - kal.dusk) * Math.min(1, dt * 3);
    kal.zoom = 1.07 - 0.17 * level;
    if (V.on && V.hz) {
      const ch = nearestChakra(V.hz).i, pc = ((Math.round(12 * Math.log2(V.hz / 261.63)) % 12) + 12) % 12, key = `${ch}-${pc}`;
      if (key !== v.next) { v.next = key; v.held = 0; } else v.held += dt;
      if (v.held > 0.8 && key !== v.shown) {                               // hold a note and its own pattern forms
        v.shown = key; kal.melt = 3;
        kal.show(kalHummed[key] ||= { ...KALEIDOS[ch], free: true, fold: 5 + pc, seed: pc / 12 }); kalSpeak();
      }
    }
  }
  if (kalWords) { kalWords.box.style.setProperty('--breath', (1 / kal.zoom).toFixed(3)); kalWords.box.style.filter = kal.dusk > 0.01 ? `brightness(${(1 - kal.dusk).toFixed(3)})` : ''; }
  paintFrame();
  if (kal.dusk < 0.985 || kal.mirror) kal.frame(dt, false, v ? (V.lvl || 0) : (S.kick || 0) * 0.6, S.reduce);
}
// a touch on the picture sends a soft light through the mirrors (and lifts the dimming for a moment)
let kalFinger = null;
addEventListener('pointermove', (e) => { if (e.pointerId === kalFinger && kal && kal.on) { kal.fog.wipe(e.clientX, e.clientY); if (S.playFor) S.kalPeek = 12; } });
['pointerup', 'pointercancel'].forEach((ev) => addEventListener(ev, (e) => { if (e.pointerId === kalFinger) { kalFinger = null; if (kal) kal.fog.wipe(null); } }));
addEventListener('pointerdown', (e) => {
  if (!kal || !kal.on) return;
  if (S.playFor) S.kalPeek = 12;
  if (e.target !== canvas && e.target !== document.body && e.target !== document.documentElement) return;
  if (kal.current.kind === 'painting') { paintSwipe = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
  if (kal.current.kind === 'rain') { kalFinger = e.pointerId; kal.fog.wipe(null); kal.fog.wipe(e.clientX, e.clientY); return; }
  const m = Math.min(innerWidth, innerHeight);
  kal.touch = { x: (e.clientX - innerWidth / 2) / m * 2, y: (innerHeight / 2 - e.clientY) / m * 2, age: 0 };
});
(() => {
  const head = el('div', 'fg-head', '<b>Kaleidoscopes</b><span>Slow and quiet · play as long as you like</span>');
  const x = el('button', 'fg-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); kalEl.appendChild(head);
  const make = (swatch, name, k, act, note) => {
    const card = el('div', 'fg-card');
    const main = el('button', 'fg-main', `<span class="fg-ic"><span style="display:block;width:30px;height:30px;border-radius:50%;background:${swatch}"></span></span><span class="fg-t"><b>${name}</b><i>${note || ''}</i></span>`); main.type = 'button';
    main.addEventListener('click', act);
    card.appendChild(main); kalEl.appendChild(card);
    if (!can('figures') && (k ? !k.free && k.id !== 'heart' : name !== 'Remove my photo')) card.classList.add('pro');
    kalCards.push([card, k, main.querySelector('i')]);
    return main.querySelector('i');
  };
  const section = (cls, title, line) => kalEl.appendChild(el('div', `kal-sec ${cls}`, `<b>${title}</b><span>${line}</span>`));
  const chips = (title, list, isOn, act) => {
    const row = el('div', 'kal-chips', `<b>${title}</b>`);
    list.forEach(([label, v]) => { const c = el('button', '', label); c.type = 'button'; c.addEventListener('click', () => act(v)); row.appendChild(c); kalChips.push([c, () => isOn() === v]); });
    kalEl.appendChild(row);
  };
  chips('Play for', [['No end', 0], ['30 min', 30], ['1 hour', 60], ['90 min', 90], ['2 hours', 120], ['8 hours', 480]], () => S.playMins || 0, kalPlayFor);
  chips('Breathe with it', [['Off', 0], ['Calm', 3], ['Box', 1], ['4-7-8', 2]], () => S.breath || 0, (i) => { ctl.breath.set(i, true); S.breath = i; S.breathT = 0; kalSync(); });
  make('conic-gradient(#c8503c, #efc94a, #5fc98f, #4ba3e6, #7a6ae0, #b48ae8, #c8503c)', 'Root to Crown', null, kalAscent, 'Seven mandalas melting into one another · 21 minutes');
  make('radial-gradient(circle at 36% 36%, #fff6dd 0 30%, #9db2d8 34%, #243154 72%)', 'Today’s mandala', null, () => pickKaleido(kalDay(isoToday())), 'New every day, from the date and the moon · free');
  make('#2a2a2e', 'Share today’s mandala', null, kalShare, 'Send a friend the same one');
  make('repeating-radial-gradient(circle, #e9c46a 0 2px, #3b1f4f 3px 6px)', 'Voice mandala', { voice: true }, kalVoice, 'Hum, and a pattern forms round your note');
  section('kal-tones', 'One for every tone', 'Chakra and traditional frequencies');
  KALEIDOS.forEach((k) => make(`repeating-conic-gradient(from 0deg, ${k.col[1]} 0 12deg, ${k.col[2]} 12deg 24deg, ${k.col[3]} 24deg 30deg, ${k.col[1]} 30deg 45deg)`, k.name, k, () => pickKaleido(k)));
  section('kal-rain', 'Rain on glass', 'Wipe the mist with your finger');
  RAINS.forEach((k) => make(`radial-gradient(circle at 32% 34%, ${k.col[3]} 0 14%, transparent 24%), radial-gradient(circle at 68% 66%, ${k.col[4]} 0 10%, transparent 20%), radial-gradient(circle at 60% 30%, ${k.col[2]} 0 18%, ${k.col[1]} 42%, ${k.col[0]} 100%)`, k.name, k, () => pickKaleido(k)));
  make('linear-gradient(135deg, #8fa8c8, #2a3242 60%, #d9a06a)', 'Your own photo', PHOTO_WINDOW, kalPhotoWindow);
  make('#2a2a2e', 'Choose another photo', null, () => { if (!can('figures')) { openPro('kalei'); return; } kalFile.click(); }, 'It stays on this device');
  make('#2a2a2e', 'Remove my photo', null, kalPhotoForget, 'Delete it from this device');
  section('kal-journey', 'Fractal Journey', 'Six chapters · 21 minutes · it breathes with you when “Breathe with it” is on');
  chips('After the last chapter', [['Drift to sleep', true], ['Go round again', false]], kalEnds, (v) => { try { localStorage.setItem('svara.journeyend', v ? '1' : '0'); } catch (e) { /* private mode */ } kalSync(); });
  JOURNEY.forEach((k) => make(`repeating-radial-gradient(circle, ${k.col[0]} 0 3px, ${k.col[2]} 3px 4px, ${k.col[1]} 4px 7px, ${k.col[3]} 7px 8px)`, k.name, k, () => pickKaleido(k)));
  section('kal-more', 'And also', 'Words, figures, video and the way back');
  const toggle = (name, key, store, on, off) => {
    const line = make('#2a2a2e', name, null, () => { kalOpt[key] = !kalOpt[key]; kalKeep(store, kalOpt[key]); line.textContent = kalOpt[key] ? on : off; kalSpeak(); }, kalOpt[key] ? on : off);
    return line;
  };
  const mine = el('div', 'kal-mine', '<b>Your own words</b><span>Names of people you love, or any words. One per line. They stay on this device.</span>');
  const box = el('textarea'); box.rows = 3; box.maxLength = 900; box.setAttribute('aria-label', 'Your own words'); box.value = kalMine().join('\n');
  const keep = el('div', 'kal-chips'), save = el('button', '', 'Keep my words'); save.type = 'button';
  save.addEventListener('click', () => {
    const list = box.value.split(/[\n,;]+/).map((w) => w.trim().slice(0, 24)).filter(Boolean).slice(0, 40);
    try { localStorage.setItem('svara.mywords', JSON.stringify(list)); } catch (e) { /* private mode */ }
    box.value = list.join('\n');
    if (list.length && !kalOpt.words) { kalOpt.words = true; kalKeep('svara.kalwords', true); wordsLine.textContent = 'On · from 30 languages'; }
    if (kalWords) kalWords.setMine(list);
    kalSpeak();
    toast(list.length ? `Your ${list.length === 1 ? 'word is' : list.length + ' words are'} woven in` : 'Your words have been removed', 3000);
  });
  keep.appendChild(save); mine.append(box, keep); kalEl.appendChild(mine);
  const wordsLine = toggle('Kind words', 'words', 'svara.kalwords', 'On · from 30 languages', 'Off');
  toggle('Sacred figures and crystals', 'symbols', 'svara.kalsymbols', 'On · a figure for each tone, a crystal for each word', 'Off');
  make('#2a2a2e', 'Save a 15-second video', null, () => { closeDrawers(); captureReel(); }, 'Upright, with sound, for sharing');
  make('#2a2a2e', 'Close the kaleidoscope', null, () => { kaleidoOff(); toast('Back to worlds and symbols'); }, 'Return to worlds and symbols');
  document.body.appendChild(kalEl);
})();

/* ================================================================== scene and music rails: the sounds, always one tap away */
const SCENE_FIG = [1, 2, 5, 3, 0, 4, 2, 3, 1, 0, 5, 4, 1, 0, 2, 4, 3, 5, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 28, 30, 33, 35, 36, 35, 29, 37, 28, 36, 33, 43];     // the sacred figure each scene brings with it
const SCENE_PART = [[1, 2], [3], [0, 1], [0, 1], [0], [2], [2, 3], [3, 2], [1, 3], [0, 1], [2, 3], [3], [0, 1], [2, 3], [3], [2], [1, 2], [0], [0, 1, 2, 3], [2, 3], [2, 3], [2, 3], [2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3], [2, 3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [2, 3]];   // dayparts: 0 morning, 1 day, 2 evening, 3 night
function dayPart() { const h = new Date().getHours(); return h >= 5 && h < 10 ? 0 : h >= 10 && h < 17 ? 1 : h >= 17 && h < 21 ? 2 : 3; }
function partNow() { const a = ctl.arc ? ctl.arc.get() : 1; return a === 2 ? 3 : a === 0 ? null : dayPart(); }
S.favs = (() => { try { const o = JSON.parse(localStorage.getItem('svara.favs') || '{}'); return { scene: (o.scene || []).filter((i) => SCENES[i] && !SCENES[i].off), style: (o.style || []).filter((i) => !GONE.style.includes(i)) }; } catch (e) { return { scene: [], style: [] }; } })();
function toggleFav(kind, i, label) {
  const a = S.favs[kind], k = a.indexOf(i);
  if (k >= 0) a.splice(k, 1); else a.push(i);
  try { localStorage.setItem('svara.favs', JSON.stringify(S.favs)); } catch (e) { /* private mode */ }
  toast(k >= 0 ? `${label} removed from your Drift favourites` : `${label} is now a Drift favourite  \u2605  Drift will rotate only through your favourites`, 2800);
  syncScenes();
}
const SCENE_ICONS = [
  ICON('<path d="M3 18c3-3 6-3 9 0s6 3 9 0"/><path d="M8 5l-1 3M12 4l-1 3M16 5l-1 3"/>'),                                                       // Sand & Rain
  ICON('<path d="M5 4h14"/><path d="M8 4v9M12 4v12M16 4v7"/><circle cx="8" cy="15" r="1.2"/><circle cx="12" cy="18" r="1.2"/><circle cx="16" cy="13" r="1.2"/>'), // Midnight Chimes
  ICON('<path d="M12 3.5 19 10l-7 10.5L5 10Z"/><path d="M5 10h14M9 10l3-6.5 3 6.5-3 10.5Z"/>'),                                                   // Crystal Lull
  ICON('<circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="9" stroke-opacity=".6"/>'),                    // Water Garden
  ICON('<path d="M3 17h18"/><path d="M7 17a5 5 0 0 1 10 0"/><path d="M12 6v2.5M5.5 9l1.8 1.8M18.5 9l-1.8 1.8"/>'),                              // Temple Dawn
  ICON('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.2 1.4.9 2 1.7 2.4C10.2 8 11 5.5 12 3Z"/>'),                               // Handpan Fireside
  ICON('<path d="M17.5 14.5A7 7 0 0 1 9.5 6.5a7 7 0 1 0 8 8Z"/>'),                                                                              // Moonlit Garden
  ICON('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 8c1 1.6 1.4 2.4 0 3.4-1.4-1-1-1.8 0-3.4ZM15 11c1 1.6 1.4 2.4 0 3.4-1.4-1-1-1.8 0-3.4Z"/>'), // Rain on Glass
  ICON('<path d="M3 11c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/><path d="M3 17c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>'),                                           // Ocean Lullaby
  ICON('<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z"/><path d="M5 19 14 10"/>'),                                                              // Forest Morning
  ICON('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9"/><path d="M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'),                         // Winter Hearth
  ICON('<path d="M13 3 6 13.5h5L10 21l8-11h-5.5Z"/>'),                                                                                          // Thunder Lullaby
];
const MUSIC_ICONS = [
  ICON('<path d="M3.5 12h17"/><circle cx="12" cy="12" r="3.2"/>'),                                                                              // Off: the pure drone
  ICON('<circle cx="5" cy="17" r="1.4"/><circle cx="9.7" cy="13" r="1.4"/><circle cx="14.4" cy="9" r="1.4"/><circle cx="19" cy="5.5" r="1.4"/><path d="M5 17l4.7-4 4.7-4 4.6-3.5" stroke-opacity=".5"/>'), // Arpeggio Garden
  ICON('<circle cx="7" cy="17" r="1.6"/><circle cx="14" cy="19" r="1.6"/><circle cx="17.5" cy="13" r="1.6"/><path d="M8.6 17V6M15.6 19V10M19 13V4" /><path d="M8.6 6l3-1.5"/>'), // Rain of Notes
  ICON('<circle cx="12" cy="6.5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="17.5" r="2.2"/>'),                                  // Chord Pads
  ICON('<path d="M3 15c3-8 5-8 7 0s4 8 7-1c.8-2.4 1.8-3.6 4-4"/><circle cx="20.5" cy="10" r="1"/>'),                                             // Melody Drift
  ICON('<circle cx="12" cy="12" r="7.5" stroke-opacity=".5"/><circle cx="12" cy="4.5" r="1.4"/><circle cx="19.1" cy="9.7" r="1.4"/><circle cx="16.4" cy="18.1" r="1.4"/><circle cx="7.6" cy="18.1" r="1.4"/><circle cx="4.9" cy="9.7" r="1.4"/>'), // Euclidean Pulse
  ICON('<path d="M12 4c-3.6 0-5.5 2.6-5.5 6.4V15l-1.8 2.4h14.6L17.5 15v-4.6C17.5 6.6 15.6 4 12 4Z"/><path d="M10.2 19.4a2 2 0 0 0 3.6 0"/>'),    // Wind Chimes
  ICON('<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 7.5c1-1 1-2 0-3M12 7.5c1-1 1-2 0-3M16 7.5c1-1 1-2 0-3" stroke-opacity=".6"/>'),         // Bowl Swells
  ICON('<circle cx="9" cy="17" r="3.8"/><path d="M11.8 14.3 20 5.5"/><path d="M13 12.5l2.2 2.2" stroke-opacity=".6"/>'),                          // Tanpura Drone
  ICON('<rect x="4" y="9" width="16" height="10" rx="2"/><path d="M4 9l2-3h12l2 3"/><circle cx="12" cy="14" r="2"/>'),                           // Lullaby Box
  ICON('<path d="M4 4h16M6 4v16M18 4v16"/><circle cx="12" cy="13" r="4.4"/><circle cx="12" cy="13" r="1.4"/>'),                                   // Gamelan Dream
  ICON('<path d="M3 7h18M3 10.5h18M3 14h18M3 17.5h18" stroke-opacity=".55"/><rect x="6" y="9" width="3.4" height="3.4" fill="currentColor" stroke="none"/><rect x="12" y="12.4" width="3.4" height="3.4" fill="currentColor" stroke="none"/><rect x="17" y="8.6" width="3" height="3" fill="currentColor" stroke="none"/>'),   // Gregorian Chant
  ICON('<path d="M4 18c0-6 3-10 8-10s8 4 8 10"/><circle cx="12" cy="5" r="1.4"/><path d="M12 8v3M9 18h6" stroke-opacity=".6"/>'),                                         // Raga Dawn
  ICON('<path d="M3.5 16 12 5l8.5 11Z"/><path d="M3 19.5h18" stroke-opacity=".6"/><circle cx="12" cy="3.2" r=".5"/>'),                                                       // Nile Evening
  ICON('<path d="M3 20v-6h3v6M7 20V9h3v11M11 20v-8h3v8M15 20v-5h3v5M2.5 20h19"/><circle cx="18.5" cy="5.5" r="2.2"/>'),                                                     // Neon Nocturne
];
// icon set v2 (js/icons.js, shared with the desktop app) replaces the drawings above; they stay as the fallback
SCENES.forEach((_, i) => { const b = ICONS['scene' + i]; if (b) SCENE_ICONS[i] = ICON(b); });
STYLES.forEach((_, i) => { const b = ICONS['style' + i]; if (b) MUSIC_ICONS[i] = ICON(b); });
// Music and soundscapes use the same card panel as the sacred figures: a name, a plain description and a star
function makeSoundPanel(root, cfg) {
  const cards = [];                                     // [item index, card, pin]
  let now = -1, drift = false;
  const head = el('div', 'fg-head', `<b>${cfg.title}</b><span>Tap to play · ★ adds to Drift</span>`);
  const x = el('button', 'fg-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); root.appendChild(head);
  const makeCard = (svg, name, desc) => {
    const card = el('div', 'fg-card');
    const main = el('button', 'fg-main', `<span class="fg-ic">${svg}</span><span class="fg-t"><b>${name}</b><i>${desc}</i></span>`); main.type = 'button';
    card.appendChild(main); root.appendChild(card);
    return [card, main];
  };
  const [driftCard, driftBtn] = makeCard(LOOKS.find((L) => L.fig === 6).svg, 'Drift', cfg.driftDesc);
  driftBtn.addEventListener('click', cfg.onDrift);
  const placed = new Set();
  const addGroup = (title, ids) => {
    if (!ids.length) return;
    root.appendChild(el('div', 'fg-group', title));
    ids.forEach((i) => {
      const it = cfg.items[i]; placed.add(i);
      const [card, main] = makeCard(it.svg, it.label, it.desc);
      main.addEventListener('click', () => cfg.onPick(i));
      let pin = null;
      if (it.canFav) {
        pin = el('button', 'fg-pin', '★'); pin.type = 'button';
        pin.addEventListener('click', () => cfg.onFav(i));
        card.appendChild(pin);
      }
      if (it.meta) card.appendChild(el('div', 'fg-meta', it.meta));
      if (it.link) {
        const b = el('button', 'fg-tune', it.link.text); b.type = 'button'; b.addEventListener('click', it.link.go);
        card.appendChild(b);
      }
      cards.push([i, card, pin]);
    });
  };
  cfg.groups.forEach(([title, keys]) => addGroup(title, keys.map((k) => cfg.items.findIndex((it) => it.key === k)).filter((i) => i >= 0 && !cfg.items[i].hide)));
  addGroup('More', cfg.items.map((_, i) => i).filter((i) => !placed.has(i) && !cfg.items[i].hide));
  const paint = () => {
    cards.forEach(([i, card, pin]) => {
      card.classList.toggle('on', i === now);
      card.querySelector('.fg-main').setAttribute('aria-pressed', i === now ? 'true' : 'false');
      card.classList.toggle('pro', !!cfg.items[i].pro());
      if (!pin) return;
      const fav = cfg.favs().includes(i);
      pin.classList.toggle('on', fav);
      pin.title = fav ? 'Remove from Drift favourites' : 'Add to Drift favourites';
      pin.setAttribute('aria-label', pin.title); pin.setAttribute('aria-pressed', fav ? 'true' : 'false');
    });
    driftCard.classList.toggle('on', drift); driftBtn.setAttribute('aria-pressed', drift ? 'true' : 'false');
  };
  return { sync(n, d) { now = n; drift = !!d; paint(); } };
}
// the line under a soundscape: which music it plays, over what
const sceneMix = (sc) => {
  const bed = sc.scape ? [SCAPES[sc.scape]] : [['rain', 'Soft rain'], ['wind', 'Distant wind'], ['sand', 'Sand whisper'], ['drops', 'Water drops']].filter(([k]) => sc[k] >= (k === 'sand' ? 0.1 : 0.2)).map(([, n]) => n);
  return ['♪ ' + STYLES[sc.style], ...bed].join(' · ');
};
const sceneRail = makeSoundPanel($('#scenes'), {
  title: 'Soundscapes', groups: SCENE_GROUPS,
  items: SCENES.map((sc, i) => ({ key: sc.name, label: sc.name, desc: SCENE_INFO[sc.name] || '', meta: sceneMix(sc), canFav: true, hide: !!sc.off, svg: SCENE_ICONS[i] || SCENE_ICONS[0], pro: () => !can('asmr') || (sc.pack && !can('packs')) })),
  onPick: (i) => {
    const sc = SCENES[i];
    if (!gate('asmr')) return;
    if (sc.pack && !gate('packs')) { toast('Night & Nature soundscapes are part of the full edition'); return; }
    ctl.scene.set(i, true); applyScene(sc);
  },
  favs: () => S.favs.scene, onFav: (i) => toggleFav('scene', i, SCENES[i].name),
  driftDesc: 'Move from soundscape to soundscape on its own. Star your favourites and Drift keeps to them.',
  onDrift: () => {
    const nv = !S.sceneDrift;
    if (nv && !gate('asmr')) return;
    ctl.scenedrift.set(nv, false);
  },
});
const musicRail = makeSoundPanel($('#mrail'), {
  title: 'Music', groups: STYLE_GROUPS,
  items: STYLES.map((name, i) => {
    const world = i > 0 ? Object.keys(FIG_INFO).map(Number).find((id) => FIG_INFO[id].m === i) : undefined;      // the scene this music was written for
    return {
      key: name, label: name.replace(' (drone only)', ': pure tone'), desc: STYLE_INFO[name] || '', canFav: i > 0, hide: GONE.style.includes(i), svg: MUSIC_ICONS[i] || MUSIC_ICONS[0], pro: () => i > 1 && !can('music') && !GATES.style.ok(i),
      link: world === undefined ? null : { text: `Pairs with ${FIG_INFO[world].n} — show it`, go: () => { if (!can('music') && !GATES.style.ok(i)) { gate('music'); return; } chooseFigure(world); ctl.style.set(i, false); closeDrawers(); } },
    };
  }),
  onPick: (i) => {
    const g = GATES.style;
    if (!can(g.f) && !g.ok(i)) { gate(g.f); return; }
    ctl.style.set(i, false);
  },
  favs: () => S.favs.style, onFav: (i) => toggleFav('style', i, STYLES[i]),
  driftDesc: 'Let the music change by itself: style, key and instrument. Star your favourites and Drift keeps to them.',
  onDrift: () => {
    const nv = !S.wander;
    if (nv && !can('wander')) { gate('wander'); return; }
    ctl.wander.set(nv, false); toast(nv ? 'Drift on: the music will keep changing' : 'Drift off: the music stays as it is', 2200);
  },
});
let _railKey = '', _railMusicKey = null, _npTO = 0;
function showNowPlaying() {
  const st = ctl.style ? ctl.style.get() : audio.style;
  const np = $('#nowplaying'); if (!np || !audio.ready || st < 1) return;
  const scene = S.sceneNow != null && S.sceneStyle === st ? SCENES[S.sceneNow].name : '';
  np.textContent = [STYLES[st], scene, chakraName(S.chakra)].filter(Boolean).join('  \u00B7  ');
  np.classList.add('on'); clearTimeout(_npTO); _npTO = setTimeout(() => np.classList.remove('on'), 7000);
}
function railSync() {
  const st = ctl.style ? ctl.style.get() : audio.style;
  const k = [st, S.wander, S.sceneNow, S.sceneDrift, can('music'), can('asmr'), can('packs'), S.favs.scene.join(','), S.favs.style.join(',')].join('|');
  if (k === _railKey) return;
  _railKey = k;
  const mk = st + '|' + S.sceneNow;
  if (_railMusicKey !== null && mk !== _railMusicKey) showNowPlaying();
  _railMusicKey = mk;
  musicRail.sync(st, S.wander);
  sceneRail.sync(S.sceneNow == null ? -1 : S.sceneNow, S.sceneDrift);
}
function syncScenes() { _railKey = ''; railSync(); }

/* ================================================================== Now Playing: every layer that is sounding or showing,
   each with its own switch, and the mixes you keep, to play again whenever you like */
const npEl = $('#np'), npBtn = $('#npbtn');
const NP_MEM = {};               // what a layer was before it was switched off here, so switching it back on returns it as it was
S.npOff = {};                    // layers switched off here: Drift leaves them off
const ico = (k) => (ICONS[k] ? ICON(ICONS[k]) : '');
/* ---- pictures you have looked at: a few recent ones, each with a small preview kept on this device ---- */
const RECENT_KEY = 'svara.recent', THUMB_KEY = 'svara.thumbs';
const lsRead = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const lsWrite = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full, or private mode */ } };
const okThumb = (u) => typeof u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{20,60000}$/.test(u);
let recents = lsRead(RECENT_KEY, []); recents = Array.isArray(recents) ? recents.filter((r) => r && typeof r.key === 'string' && typeof r.name === 'string' && ['paint', 'kal', 'fig'].includes(r.t)).slice(0, 8) : [];
let catThumbs = lsRead(THUMB_KEY, {}); if (!catThumbs || typeof catThumbs !== 'object') catThumbs = {};
function addRecent(e) {
  recents = [e, ...recents.filter((r) => r.key !== e.key)].slice(0, 8);
  lsWrite(RECENT_KEY, recents.map(({ key, t, id, name, img }) => ({ key, t, id, name, img: okThumb(img) ? img : undefined })));
}
function visualCat() { try { if (paintNow()) return 'paint'; if (kal && kal.on && kal.current) return kal.current.kind === 'journey' ? 'journey' : 'kal'; } catch (e) { /* not yet */ } return 'worlds'; }
function visualNow() {                                           // what is on the screen, in a form that can be put back
  try {
    const p = paintNow(); if (p) return { key: 'p:' + p.id, t: 'paint', id: p.id, name: p.name };
    if (kal && kal.on && kal.current) { const c = kal.current; if (c.kind === 'journey' || c.voice || !c.id || !kalById(c.id)) return null; return { key: 'k:' + c.id, t: 'kal', id: c.id, name: c.name }; }
    const f = ctl.fig.get(); return f === 6 ? null : { key: 'f:' + f, t: 'fig', id: f, name: figLabel(f) };
  } catch (e) { return null; }
}
const kalById = (id) => (id === 'today' ? kalDay(isoToday()) : KALEIDOS.find((k) => k.id === id) || RAINS.find((k) => k.id === id) || null);
let vwKey = '', vwSince = 0, vwDone = '', thumbWant = null;
const thumbCv = document.createElement('canvas'); thumbCv.width = 128; thumbCv.height = 80;
setInterval(() => {                                              // a picture that stays for a few seconds is worth remembering
  if (document.body.classList.contains('on-splash') || document.hidden) return;
  const v = visualNow(), cat = visualCat(), key = v ? v.key : 'c:' + cat, now = performance.now();
  if (key !== vwKey) { vwKey = key; vwSince = now; thumbWant = null; return; }
  if (now - vwSince < 3500 || vwDone === key) return;
  vwDone = key;
  if (cat === 'paint') { if (v) addRecent(v); return; }
  thumbWant = { v, cat };
}, 1000);
function thumbTick(src, fromKal) {                               // called right after a frame is drawn, so the canvas still holds it
  if (!thumbWant || (thumbWant.cat === 'kal' || thumbWant.cat === 'journey') !== !!fromKal) return;
  const w = thumbWant; thumbWant = null;
  let oldOverlay, recording = false;
  try {
    if (fromKal) { oldOverlay = kal.overlay; kal.overlay = null; src = kal.record(true); recording = true; }     // the kaleidoscope's own flat copy of a frame
    const g = thumbCv.getContext('2d'), sw = src.width, sh = src.height; if (!sw || !sh) return;
    const s = Math.max(128 / sw, 80 / sh), dw = sw * s, dh = sh * s;
    g.fillStyle = '#000'; g.fillRect(0, 0, 128, 80); g.drawImage(src, (128 - dw) / 2, (80 - dh) / 2, dw, dh);
    const url = thumbCv.toDataURL('image/jpeg', 0.6); if (!okThumb(url)) return;
    catThumbs[w.cat] = url; lsWrite(THUMB_KEY, catThumbs);
    if (w.v) addRecent({ ...w.v, img: url });
  } catch (e) { /* no preview this time */ }
  finally { if (recording) { try { kal.record(false); } catch (e) { /* ignore */ } kal.overlay = oldOverlay; } }
}
// the same picture as a small image: paintings from their own file, everything else from the copy taken on this device
function thumbFor(r) {
  if (r.t === 'paint') { const k = paintAll.find((o) => o.id === r.id); return k ? { url: paintThumb(k), whole: true } : null; }
  return okThumb(r.img) ? { url: r.img, whole: false } : null;
}
const thumbHtml = (t) => (t ? `<img class="adj-th${t.whole ? ' whole' : ''}" src="${escHtml(t.url)}" alt="" loading="lazy" decoding="async">` : '');
async function putBack(r) {
  if (r.t === 'fig') chooseFigure(r.id);
  else if (r.t === 'kal') { const k = kalById(r.id); if (k) pickKaleido(k); }
  else if (r.t === 'paint') { await paintOpenWorld(); const k = paintAll.find((o) => o.id === r.id); if (k) await showPainting(k); }
}
// Surprise me: any picture you may see, and the sound that belongs to it (each look carries its own music and mood)
async function surpriseMe() {
  const pro = can('figures'), here = visualNow(), kinds = [];
  const figs = LOOKS.filter((L) => L.fig != null && L.fig >= 19 && (pro || GATES.fig.ok(L.fig)) && !(here && here.t === 'fig' && here.id === L.fig));
  const kals = [...KALEIDOS, ...RAINS].filter((k) => (pro || k.free) && !(here && here.t === 'kal' && here.id === k.id));
  await paintOpenWorld();
  const pics = paintAll.filter((o) => !apart(o) && (o.free || pro) && paintOk(o) && o.artist !== 'William Blake' && !(here && here.t === 'paint' && here.id === o.id));
  if (pics.length) kinds.push('paint', 'paint'); if (figs.length) kinds.push('fig'); if (kals.length) kinds.push('kal');
  if (!kinds.length) return;
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)], kind = pickOne(kinds);
  if (kind === 'paint') await showPainting(pickOne(pics));
  else if (kind === 'kal') pickKaleido(pickOne(kals));
  else {
    const L = pickOne(figs); chooseFigure(L.fig);
    const m = FIG_INFO[L.fig] && FIG_INFO[L.fig].m;
    if (m != null && (can('music') || GATES.style.ok(m)) && audio.style !== m) ctl.style.set(m, false);
  }
  setTimeout(() => { if (adjKey === 'look' && !adjEl.hidden) renderAdjust('look'); }, 1200);
}
const visualName = () => { try { const p = paintNow(); if (p) return p.name; if (kal && kal.on && kal.current) return kal.current.name || 'A kaleidoscope'; } catch (e) { /* not yet */ } return figLabel(ctl.fig.get()); };
const figLabel = (f) => (f === 6 ? 'Drifting from figure to figure' : f === 0 ? 'The lotus' : (LOOKS.find((L) => L.fig === f) || { label: 'A sacred figure' }).label);
// a layer that is one control: off is offVal; on restores what it was, or a sensible first value
const lay = (key, id, cat, icon, name, offVal, firstOn) => ({
  key, cat, icon, name,
  active: () => !!ctl[id] && ctl[id].get() !== offVal,
  off() { NP_MEM[key] = ctl[id].get(); S.npOff[key] = true; ctl[id].set(offVal, false); },
  on() { const v = NP_MEM[key]; delete S.npOff[key]; ctl[id].set(v != null && v !== offVal ? v : firstOn, false); },
});
// a layer that is a running session: it can be ended here, and begun again with the same choices
const run = (key, cat, icon, name, isOn, stop, start) => ({ key, cat, icon, name, active: isOn, off() { NP_MEM[key] = 1; stop(); }, on() { delete NP_MEM[key]; start(); } });
const NP_LAYERS = [
  Object.assign(lay('music', 'style', 'Music', () => MUSIC_ICONS[ctl.style.get() || NP_MEM.music || 2] || '', () => { const s = ctl.style.get() || NP_MEM.music || 2; return s <= 6 ? `${STYLES[s]} · ${INSTRUMENTS[ctl.inst.get()]}` : STYLES[s]; }, 0, 2), {
    off() { NP_MEM.music = ctl.style.get(); S.npOff.music = true; if (S.wander) { NP_MEM.wander = true; ctl.wander.set(false, false); } ctl.style.set(0, false); },
    on() { delete S.npOff.music; ctl.style.set(NP_MEM.music || 2, false); if (NP_MEM.wander) { delete NP_MEM.wander; ctl.wander.set(true, false); } },
  }),
  lay('scape', 'scape', 'Ambience', () => ico('scape' + (ctl.scape.get() || NP_MEM.scape || 9)), () => SCAPES[ctl.scape.get() || NP_MEM.scape || 9], 0, 9),
  lay('om', 'om', 'Resonance', () => ico('tone'), () => 'OM harmonic drone (136.1 Hz)', 0, 0.35),
  lay('rain', 'rain', 'Texture', () => ico('texRain'), () => 'Soft rain on the glass', 0, 0.4),
  lay('wind', 'wind', 'Texture', () => ico('texWind'), () => 'Distant wind', 0, 0.35),
  lay('sand', 'sand', 'Texture', () => ico('texSand'), () => 'Sand whisper', 0, 0.1),
  lay('drops', 'drops', 'Texture', () => ico('texDrops'), () => 'Water drops', 0, 0.4),
  lay('fig', 'figamt', 'Figure', () => ico('fig' + ctl.fig.get()), () => figLabel(ctl.fig.get()), 0, 1),
  lay('stars', 'stars', 'Sky', () => ico('stars'), () => 'Stars', 0, 0.6),
  lay('mand', 'mand', 'Sky', () => ico('fig0'), () => 'Lotus mandala', 0, 0.6),
  Object.assign(lay('quotes', 'quotes', 'Words', () => ico('quote'), () => { const t = ctl.quotes.el.options[ctl.quotes.el.selectedIndex].textContent.replace(/ \(.*\)/, ''); return t === 'Off' ? 'Quotes (off)' : 'Quotes, ' + t.toLowerCase(); }, 0, 2), { always: true }),
  lay('breath', 'breath', 'Breath', () => ico('breath'), () => BREATHS[ctl.breath.get() || NP_MEM.breath || 3].label, 0, 3),
  lay('wander', 'wander', 'Drift', () => ico('fig6'), () => 'The music changes on its own', false, true),
  lay('scenedrift', 'scenedrift', 'Drift', () => ico('scenes'), () => 'Soundscape to soundscape', false, true),
  run('focus', 'Focus', () => ico('focus'), () => (S.focus ? S.focus.g.name : 'Binaural beats'), () => !!S.focus, () => focusStop(false), focusStart),
  run('sleep', 'Sleep', () => ico('sleep'), () => 'Sleep mode', () => !!S.sleep, () => sleepStop(false), sleepStart),
  run('sit', 'Stillness', () => ico('sit'), () => 'Stillness timer', () => !!S.sit, () => sitStop(false), sitStart),
  run('hg', 'Sandglass', () => ico('sit'), () => (S.hg ? (S.hg.done ? 'Sandglass · complete' : `Sandglass · ${hgFmt(Math.max(0, S.hg.total - S.hg.t))}`) : 'Sandglass timer'), () => !!S.hg, () => hgStop(false), hgStart),
  run('sess', 'Session', () => ico('journey'), () => (S.sess ? S.sess.def.name : 'Guided session'), () => !!S.sess, () => sessionStop(false), () => { npOpen(false); if (S.zen) toggleZen(false); if (sheetMQ.matches && sheetState < 2) applySheet(2); openFold('sess-sec'); }),
  run('journey', 'Journey', () => ico('journey'), () => 'Chakra journey', () => !!S.journey, () => stopJourney(false), () => { npOpen(false); if (S.zen) toggleZen(false); if (sheetMQ.matches && sheetState < 2) applySheet(2); openFold('journey-sec'); }),
];
const NP_SEGS = [
  { id: 'fluidmode', cat: 'Fluid backdrop', icon: () => ico('gas'), opts: [[1, 'Clouds'], [2, 'Inky water'], [0, 'Off']],
    name: (v) => (v === 2 ? 'Inky water · marbled ink' : v === 1 ? 'Coloured clouds' : 'Off') },
  { id: 'platemode', cat: 'Cymatic plate', icon: () => ico('plateRound'), opts: [[2, 'Round'], [1, 'Square'], [0, 'Off']],
    name: (v) => (v === 2 ? 'Round plate · mandala' : v === 1 ? 'Square plate · Chladni' : 'No plate') },
  { id: 'beat', cat: 'Binaural beat', icon: () => ico('focus'), opts: [[0, 'Off'], [1, 'Delta'], [2, 'Theta'], [3, 'Alpha']],
    name: (v) => ['Off · use headphones for a beat', 'Delta · 2 Hz, deep rest', 'Theta · 4 Hz, drifting', 'Alpha · 10 Hz, calm focus'][v] },
];
// Volume sliders inside Now playing. Each one moves the same control as its slider in Controls, so limits and saving behave alike.
const NP_VOL = { music: 'vol', scape: 'scapevol', om: 'om', rain: 'rain', wind: 'wind', sand: 'sand', drops: 'drops' };
function npSlider(id, label) {
  const src = ctl[id].el, s = el('input', 'np-vol'); s.type = 'range';
  s.min = id === 'vol' || id === 'scapevol' || id === 'amp' ? src.min : '0.02';   // a texture stays listed; its switch turns it off
  s.max = src.max; s.step = src.step; s.value = src.value; s.setAttribute('aria-label', label);
  const fill = () => s.style.setProperty('--p', ((s.value - s.min) / (s.max - s.min) * 100) + '%');
  s.addEventListener('input', () => { src.value = s.value; src.dispatchEvent(new Event('input')); s.value = src.value; fill(); });
  s.addEventListener('pointerup', () => s.blur());   // so the list can refresh again after a drag
  fill(); return s;
}
let npKey = '';
/* The picker beside the rail, for everything in Now playing that is not music or a soundscape: it lists the choices, or
   holds the sliders, and leaves the left panel where it is. */
const ADJ_TEXT = { sleep: 'Drift off to a soundscape. The sound fades slowly to silence, the screen dims, and everything rests when the time is up.', sit: 'Sit with the plate. A bowl opens the session, soft bells can mark the time, and the sound fades into silence at the end.', hg: 'Watch fine sand gather grain by grain. A warm singing bowl sounds when the last grain falls.', journey: 'A guided ascent through all seven chakras with slow glissandi between each tone.', focus: 'A slow beat your mind hears between two tones, one in each ear. Put on headphones. Svara is not a medical treatment.' };
const ADJ = {
  tone: { title: 'Tone', blocks: [{ chakras: true }, { slider: 'amp', label: 'Tone volume' }] },
  scape: { title: 'Ambience', blocks: [{ slider: 'scapevol', label: 'Ambience volume' }, { choice: 'scape', icon: (i) => ico('scape' + i) || ' ' }] },
  textures: { title: 'Textures', blocks: [{ slider: 'rain', label: 'Soft rain' }, { slider: 'wind', label: 'Distant wind' }, { slider: 'sand', label: 'Sand whisper' }, { slider: 'drops', label: 'Water drops' }] },
  om: { title: 'Resonance', blocks: [{ slider: 'om', label: 'OM harmonic drone (136.1 Hz)' }] },
  sky: { title: 'Sky', blocks: [{ slider: 'stars', label: 'Stars' }, { slider: 'mand', label: 'Lotus mandala' }] },
  quotes: { title: 'Words', blocks: [{ choice: 'quotes', icon: () => ico('quote') || ' ' }] },
  breath: { title: 'Breath guide', blocks: [{ choice: 'breath', icon: () => ico('breath') || ' ' }] },
  look: { title: 'Picture', blocks: [{ looks: true }] },
  sleep: { title: 'Sleep mode', blocks: [{ note: ADJ_TEXT.sleep }, { group: 'How long' }, { choice: 'sleepdur' }, { action: '#sleepbtn' }, { group: 'Other quiet timers' }, { goto: 'hg', label: 'Sandglass \u203A' }, { goto: 'sit', label: 'Stillness \u203A' }] },
  focus: { title: 'Focus', blocks: [{ note: ADJ_TEXT.focus }, { group: 'Goal' }, { choice: 'focusgoal', desc: (i) => FOCUS_GOALS[i].note }, { group: 'How long' }, { choice: 'focusdur' }, { slider: 'focusvol', label: 'Beat level' }, { action: '#focusbtn' }] },
  sit: { title: 'Stillness', blocks: [{ note: ADJ_TEXT.sit }, { group: 'How long' }, { choice: 'sitdur' }, { group: 'Bells' }, { choice: 'sitbell' }, { action: '#sitbtn' }] },
  hg: { title: 'Sandglass', blocks: [{ note: ADJ_TEXT.hg }, { group: 'How long' }, { choice: 'hgdur', hide: (i) => i >= 5 }, { group: 'Style' }, { choice: 'hgstyle' }, { action: '#hgbtn' }, { action: '#hgflip' }] },
  sess: { title: 'Guided session', blocks: [{ choice: 'session', desc: (i) => SESSIONS[i].blurb }, { action: '#sessbtn' }] },
  journey: { title: 'Chakra journey', blocks: [{ note: ADJ_TEXT.journey }, { group: 'Pace' }, { choice: 'jdur' }, { action: '#jbtn' }] },
};
const ADJ_ALIAS = { rain: 'textures', wind: 'textures', sand: 'textures', drops: 'textures', stars: 'sky', mand: 'sky' };
let adjKey = '';
function adjSlider(id, label) {
  const src = ctl[id].el, wrap = el('div', 'adj-slider'), s = el('input', 'np-vol'); s.type = 'range';
  s.min = src.min; s.max = src.max; s.step = src.step; s.value = src.value; s.setAttribute('aria-label', label);
  const out = el('span', '', ''), fill = () => { s.style.setProperty('--p', ((s.value - s.min) / (s.max - s.min) * 100) + '%'); out.textContent = Math.round((s.value - s.min) / (s.max - s.min) * 100) + '%'; };
  s.addEventListener('input', () => { src.value = s.value; src.dispatchEvent(new Event('input')); s.value = src.value; fill(); });
  s.addEventListener('pointerup', () => s.blur());
  fill(); wrap.append(el('label', '', ''), s); wrap.firstChild.append(el('span', '', escHtml(label)), out); wrap.firstChild.firstChild.textContent = label;
  return wrap;
}
function renderAdjust(key) {
  const spec = ADJ[key]; if (!spec) return;
  adjKey = key; adjEl.innerHTML = '';
  const head = el('div', 'fg-head', `<b>${spec.title}</b><span>Tap to change</span>`);
  const x = el('button', 'fg-x', '\u00D7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', () => closeDrawers());
  head.appendChild(x); adjEl.appendChild(head);
  const syncs = [], later = [];
  const card = (svg, name, desc) => {
    const c = el('div', 'fg-card'), b = el('button', 'fg-main', `${svg ? `<span class="fg-ic">${svg}</span>` : ''}<span class="fg-t"><b>${escHtml(name)}</b>${desc ? `<i>${escHtml(desc)}</i>` : ''}</span>`); b.type = 'button';
    c.appendChild(b); adjEl.appendChild(c); return [c, b];
  };
  spec.blocks.forEach((blk) => {
    if (blk.group) adjEl.appendChild(el('div', 'fg-group', blk.group));
    else if (blk.note) adjEl.appendChild(el('p', 'adj-note', blk.note));
    else if (blk.slider) adjEl.appendChild(adjSlider(blk.slider, blk.label));
    else if (blk.chakras) {
      adjEl.appendChild(el('div', 'fg-group', 'Chakra tone'));
      for (let i = 0; i < 7; i++) {
        const [c, b] = card('', chakraName(i), `${Math.round(tuningHz(i))} Hz`);
        b.addEventListener('click', () => { if (S.free) S.free = false; selectChakra(i, false); setTimeout(() => syncs.forEach((f) => f()), 120); });
        syncs.push(() => c.classList.toggle('on', !S.free && S.chakra === i));
      }
    } else if (blk.choice) {
      const id = blk.choice, sel = ctl[id].el;
      [...sel.options].forEach((o) => {
        const i = +o.value; if (blk.hide && blk.hide(i)) return;
        const [c, b] = card(blk.icon ? blk.icon(i) : '', o.textContent.replace(/\s*\u00B7\s*PRO$/, ''), blk.desc ? blk.desc(i) : '');
        b.addEventListener('click', () => { sel.value = String(i); sel.dispatchEvent(new Event('change')); setTimeout(() => { syncs.forEach((f) => f()); if (adjKey === key && /^(session|focusgoal)$/.test(id)) renderAdjust(key); }, 120); });
        syncs.push(() => { c.classList.toggle('on', +sel.value === i); const g = GATES[id]; c.classList.toggle('pro', !!(g && !can(g.f) && !g.ok(i))); });
      });
    } else if (blk.looks) {
      // what is on the screen, and every other way to look: each card opens that gallery beside the rail
      const rail = (pred) => { const f = lookBtns.find(([b, L]) => pred(L)); return f ? f[0] : null; };
      const kindNow = () => (kal && kal.on ? (kal.current.kind || 'mandala') : null);
      adjEl.appendChild(el('p', 'adj-note', 'Now showing: ' + visualName()));
      const sur = el('button', 'adj-act adj-surprise', 'Surprise me'); sur.type = 'button'; sur.addEventListener('click', () => { surpriseMe(); }); adjEl.appendChild(sur);
      adjEl.appendChild(el('div', 'fg-group', 'Choose a kind of picture'));
      const dailyThumb = paintDaily ? { url: paintThumb(paintDaily), whole: true } : null;
      [
        ['Paintings', 'Great paintings, as painted or gently alive', (L) => L.kal === 'paint', () => kindNow() === 'painting' && !(paintNow() && apart(paintNow())), (LOOKS.find((L) => L.kal === 'paint') || {}).svg, dailyThumb],
        ['Deep Space', 'Photographs from Roman, Webb, Hubble and Rubin', (L) => L.kal === 'space', () => !!(paintNow() && paintNow().sky), (LOOKS.find((L) => L.kal === 'space') || {}).svg, null],
        ['Through the Ages', 'From the first marks on rock to the Renaissance', (L) => L.kal === 'ages', () => !!(paintNow() && paintNow().age), (LOOKS.find((L) => L.kal === 'ages') || {}).svg, null],
        ['Kaleidoscopes and rainy windows', 'Kaleidoscopes, bokeh windows and mandalas', (L) => L.kal === true, () => { const k = kindNow(); return !!k && k !== 'painting' && k !== 'journey'; }, (LOOKS.find((L) => L.kal === true) || {}).svg, okThumb(catThumbs.kal) ? { url: catThumbs.kal } : null],
        ['Fractal journey', 'A slow zoom into a fractal', (L) => L.kal === 'journey', () => kindNow() === 'journey', (LOOKS.find((L) => L.kal === 'journey') || {}).svg, okThumb(catThumbs.journey) ? { url: catThumbs.journey } : null],
        ['Worlds and symbols', 'Sacred figures, cities, skylines and living worlds', (L) => !!L.gallery, () => !kindNow(), (LOOKS.find((L) => L.gallery) || {}).svg, okThumb(catThumbs.worlds) ? { url: catThumbs.worlds } : null],
      ].forEach(([name, desc, pred, isNow, svg, th]) => {
        const [c, b] = card(th ? thumbHtml(th) : (svg || ''), name, desc); if (th) c.classList.add('has-th');
        b.addEventListener('click', () => { const r = rail(pred); if (r) r.click(); });
        syncs.push(() => c.classList.toggle('on', !!isNow()));
      });
      const here = visualNow(), rec = recents.filter((r) => !(here && r.key === here.key) && (r.t !== 'paint' || paintAll.some((o) => o.id === r.id))).slice(0, 6);
      if (rec.length) {
        adjEl.appendChild(el('div', 'fg-group', 'Recent'));
        rec.forEach((r) => {
          const th = thumbFor(r), [c, b] = card(th ? thumbHtml(th) : ico(r.t === 'fig' ? 'fig' + r.id : 'fig0') || '', r.name, { paint: 'Painting', kal: 'Kaleidoscope or window', fig: 'World or symbol' }[r.t]);
          if (th) c.classList.add('has-th');
          b.addEventListener('click', async () => { await putBack(r); setTimeout(() => { if (adjKey === 'look' && !adjEl.hidden) renderAdjust('look'); }, 1500); });
        });
      }
      const pins = S.pins.filter((v) => v !== 6 && FIG_INFO[v]);
      if (pins.length) {
        adjEl.appendChild(el('div', 'fg-group', 'Your starred figures'));
        pins.forEach((fig) => {
          const [c, b] = card(ico('fig' + fig), FIG_INFO[fig].n, '');
          b.addEventListener('click', () => { chooseFigure(fig); setTimeout(() => syncs.forEach((f) => f()), 120); });
          syncs.push(() => { c.classList.toggle('on', !kindNow() && ctl.fig.get() === fig); c.classList.toggle('pro', !can('figures') && !GATES.fig.ok(fig)); });
        });
      }
    } else if (blk.goto) {
      const b = el('button', 'adj-act adj-go', blk.label); b.type = 'button'; b.addEventListener('click', () => openAdjust(blk.goto)); adjEl.appendChild(b);
    } else if (blk.action) {
      const target = document.querySelector(blk.action); if (!target) return;
      const b = el('button', 'adj-act', target.textContent); b.type = 'button';
      b.addEventListener('click', () => { target.click(); setTimeout(() => { b.textContent = target.textContent; }, 150); });
      adjEl.appendChild(b);
    }
  });
  syncs.forEach((f) => f());
  adjEl.scrollTop = 0;
  refreshFoots();
}
function openAdjust(key) {
  key = ADJ_ALIAS[key] || key; if (!ADJ[key]) return false;
  renderAdjust(key);
  if (adjEl.hidden) { closeDrawers(adjEl); adjEl.hidden = false; syncLooks(); }
  return true;
}
// where each layer is chosen: a drawer beside the rail, or its place in the panel
function npGo(key) {
  const quiet = paintQuiet || (S.zen && !!paintNow());
  npOpen(false); if (S.zen) toggleZen(false);
  const drawer = key === 'music' || key === 'wander' ? mrailEl : key === 'scenedrift' ? scenesEl : key === 'picture' ? (paintNow() && paintNow().sky ? spaceEl : paintNow() && paintNow().age ? agesEl : paintEl) : null;
  if (ADJ[ADJ_ALIAS[key] || key]) {
    if (quiet) paintQuiet = true;
    if (sheetMQ.matches && sheetState > 0) applySheet(0);
    setTimeout(() => openAdjust(key), 0);
    return;
  }
  if (drawer || key === 'fig') {
    if (quiet) paintQuiet = true;                                   // choosing from a drawer leaves the panel away
    if (sheetMQ.matches && sheetState > 0) applySheet(0);
    setTimeout(() => { if (key === 'fig') { if (gal.hidden) toggleGallery(); return; } if (key === 'picture') paintOpenWorld(); if (drawer.hidden) toggleDrawer(drawer); }, 0);
    return;
  }
  if (quiet) paintFull();
  closeDrawers(); setPanel(false); if (sheetMQ.matches && sheetState < 2) applySheet(2);
  if (key === 'tone') { if ($('#extras').hidden) $('#extras-open').click(); return; }
  const sec = { focus: 'focus-sec', hg: 'hg-sec', sess: 'sess-sec', journey: 'journey-sec' }[key];
  if (sec) { openFold(sec); return; }
  const target = key === 'sleep' ? $('#sleepbtn') : key === 'sit' ? ctl.sitdur && ctl.sitdur.el : ctl[key] && ctl[key].el;
  if (!target) return;
  const i = pageEls.indexOf(target.closest('.page')); if (i >= 0) showTab(i);
  for (let d = target.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
  const spot = target.closest('.field') || target;
  setTimeout(() => { spot.scrollIntoView({ behavior: 'smooth', block: 'center' }); spot.classList.add('np-flash'); setTimeout(() => spot.classList.remove('np-flash'), 2400); target.focus({ preventScroll: true }); }, 90);
}
const npGoButton = (key, icon, cat, name) => {
  const b = el('button', 'np-go', `<span class="np-ic">${icon}</span><span><span class="np-cat">${escHtml(cat)}</span><span class="np-name">${escHtml(name)}</span></span>`);
  b.type = 'button'; b.title = 'Change this'; b.addEventListener('click', () => npGo(key)); return b;
};
function npRender(force) {
  if (!npEl || npEl.hidden) return;
  npFoot();
  // Never wipe DOM mid-interaction if a keyboard/screen-reader user is focused inside the lists
  const focusedInList = !force && document.activeElement && (npEl.querySelector('.np-list')?.contains(document.activeElement) || npEl.querySelector('.np-mixes')?.contains(document.activeElement));
  if (focusedInList) return;
  const rows = NP_LAYERS.filter((L) => L.always || L.active() || L.key in NP_MEM);
  const pic = paintNow();
  const key = (pic ? pic.id : visualName()) + rows.map((L) => L.key + (L.active() ? 1 : 0) + L.name()).join('|') + '|' + S.chakra + S.free + NP_SEGS.map((G) => (ctl[G.id] ? ctl[G.id].get() : 0)).join('') + Object.keys(loadPresets()).join(',');
  const hz = S.free ? Math.round(S.freq) + ' Hz' : `${chakraName(S.chakra)} · ${Math.round(S.freq * 10) / 10} Hz`;
  if (!force && key === npKey) { const shown_ = npEl.querySelector('.np-tone .np-name'); if (shown_ && shown_.textContent !== hz) shown_.textContent = hz; return; }
  npKey = key;
  const scene = S.sceneNow != null && SCENES[S.sceneNow] ? `<span class="np-scene">Soundscape: ${escHtml(SCENES[S.sceneNow].name)}</span>` : '';
  const list = npEl.querySelector('.np-list'); list.innerHTML = '';
  const tone = el('div', 'np-tone', `<button type="button" class="np-go" title="Change this">${ico('tone')}<span><span class="np-cat">Tone</span><span class="np-name">${escHtml(hz)}</span>${scene}</span></button>`);
  tone.querySelector('.np-go').addEventListener('click', () => npGo('tone'));
  if (ctl.amp) tone.appendChild(npSlider('amp', 'Tone volume'));
  list.appendChild(tone);
  if (!pic) {                                                       // the main picture, whatever it is: change it from here
    const r = el('div', 'np-row'), kon = kal && kal.on, kk = kon ? (LOOKS.find((L) => (kal.current.kind === 'journey' ? L.kal === 'journey' : L.kal === true)) || {}).svg : ico('fig' + ctl.fig.get());
    r.appendChild(npGoButton('look', kk || '', 'Picture', visualName())); list.appendChild(r);
  }
  if (pic) { const r = el('div', 'np-row'); r.appendChild(npGoButton('look', (LOOKS.find((L) => L.kal === 'paint') || {}).svg || '', 'Picture', `${pic.name} · ${pic.artist}`)); list.appendChild(r); }
  // Quiet astronomical micro-readout (real UTC lunar phase, constellation & active celestial events — never shown in Zen)
  if (skyWorld()) {
  const ai = computeAstroInfo();
  const illumPct = Math.round(ai.illum <= 1 ? ai.illum * 100 : ai.illum);
  const astroBits = [`${ai.phaseName} · ${illumPct}% lit · Day ${Math.max(1, Math.round(ai.ageDays))}`, ai.constellation];
  if (ai.showerName) astroBits.push(`${ai.showerName} active`);
  if (ai.dayCoVis > 0.15) astroBits.push('Sun & Moon share the sky');
  if (ai.seasonalEvent) astroBits.push(ai.seasonalEvent);
  const sev = computeSkyEventVec();
  if (sev[0] > 0.5) astroBits.push('Santa & Rudolph');
  if (sev[1] > 0.5) astroBits.push('Gold Hanabi');
  if (sev[2] > 0.5 || sev[3] > 0.5) astroBits.push('Satellites & rocket');
  list.appendChild(el('div', 'np-astro', `${ico('stars')}<div><span class="np-cat">Live Sky${themePref === 'auto' ? ' · Auto' : ''}</span><span class="np-name">${escHtml(astroBits.join(' · '))}</span></div>`));
  }
  rows.forEach((L) => {
    const on = L.active();
    const r = el('div', 'np-row' + (on ? '' : ' off'));
    r.appendChild(npGoButton(L.key, L.icon(), L.cat, L.name()));
    const sw = el('button', 'np-sw'); sw.type = 'button'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', on ? 'true' : 'false');
    sw.setAttribute('aria-label', `${L.cat}: ${L.name()}`);
    sw.addEventListener('click', () => { if (L.active()) L.off(); else L.on(); syncLooks(); setTimeout(() => npRender(true), 60); });
    r.appendChild(sw);
    const vol = NP_VOL[L.key];
    if (on && vol && ctl[vol]) r.appendChild(npSlider(vol, `${L.cat} volume: ${L.name()}`));
    list.appendChild(r);
  });
  // pick-one rows: the plate (round, square or off) and the binaural beat between the ears
  NP_SEGS.forEach((G) => {
    const cur = ctl[G.id] ? ctl[G.id].get() : 0;
    const r = el('div', 'np-row np-segrow', `<span class="np-ic">${G.icon()}</span><div><span class="np-cat">${escHtml(G.cat)}</span><span class="np-name">${escHtml(G.name(cur))}</span></div>`);
    const g = el('div', 'np-seg'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', G.cat);
    G.opts.forEach(([v, lab]) => {
      const b = el('button', 'np-opt' + (cur === v ? ' on' : ''), lab); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', cur === v ? 'true' : 'false');
      b.addEventListener('click', () => { ctl[G.id].set(v, false); syncLooks(); setTimeout(() => npRender(true), 60); });
      g.appendChild(b);
    });
    r.appendChild(g); list.appendChild(r);
  });
  if (!rows.length) list.appendChild(el('p', 'np-empty', 'Only the tone is sounding. Choose music, a soundscape or an ambience, and it will appear here.'));
  // your mixes
  const mx = npEl.querySelector('.np-mixes'); mx.innerHTML = '';
  const all = loadPresets(), names = Object.keys(all);
  if (!names.length) mx.appendChild(el('p', 'np-empty', 'Nothing saved yet. Save what is playing now, and it will wait here for you.'));
  names.forEach((n) => {
    const safeLabel = escHtml(n);
    const o = all[n], bits = [o.style > 0 ? MUSIC_ICONS[o.style] : '', o.scape > 0 ? ico('scape' + o.scape) : '', o.figamt > 0 ? ico('fig' + (o.fig || 0)) : '', o.breath > 0 ? ico('breath') : ''].filter(Boolean).join('');
    const r = el('div', 'np-mix', `<button type="button" class="np-play" aria-label="Play ${safeLabel}">${ico('mixes')}<span class="np-name"></span><span class="np-bits">${bits}</span></button><button type="button" class="np-del" aria-label="Delete ${safeLabel}">×</button>`);
    r.querySelector('.np-name').textContent = n;
    r.querySelector('.np-play').addEventListener('click', () => { S.npOff = {}; Object.keys(NP_MEM).forEach((k) => delete NP_MEM[k]); applyState(all[n]); syncLooks(); toast('Playing ' + n); setTimeout(() => npRender(true), 80); });
    const delBtn = r.querySelector('.np-del');
    let armTO = 0;
    delBtn.addEventListener('click', () => {
      if (!delBtn.classList.contains('arm')) {
        delBtn.classList.add('arm'); delBtn.textContent = 'Delete?';
        clearTimeout(armTO);
        armTO = setTimeout(() => { delBtn.classList.remove('arm'); delBtn.textContent = '×'; }, 3500);
        return;
      }
      clearTimeout(armTO);
      const a = loadPresets(); delete a[n]; localStorage.setItem(PRESET_KEY, JSON.stringify(a)); refreshPresets(); npRender(true);
      toast('Removed “' + n + '”', 2000);
    });
    mx.appendChild(r);
  });
  const nm = npEl.querySelector('.np-save input');
  if (!nm.value) nm.placeholder = [chakraName(S.chakra), ctl.style.get() ? STYLES[ctl.style.get()] : '', ctl.scape.get() ? SCAPES[ctl.scape.get()] : ''].filter(Boolean).join(' · ');
}
function npOpen(open) {
  if (!npEl) return;
  const show = open == null ? npEl.hidden : open;
  npEl.hidden = !show; npBtn.setAttribute('aria-expanded', show ? 'true' : 'false');
  if (show) { closeDrawers(); npRender(true); setTimeout(() => npEl.querySelector('.np-close').focus(), 30); }
}
if (npEl) {
  npBtn.addEventListener('click', () => npOpen());
  npEl.querySelector('.np-close').addEventListener('click', () => { npOpen(false); npBtn.focus(); });
  npEl.querySelector('.np-save').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!gate('presets')) return;
    const inp = npEl.querySelector('.np-save input'), n = (inp.value || inp.placeholder || 'My mix').trim().slice(0, 48);
    const all = loadPresets(); all[n] = getState(); localStorage.setItem(PRESET_KEY, JSON.stringify(all)); refreshPresets();
    inp.value = ''; toast('Saved “' + n + '” · play it again from Now playing'); npRender(true);
  });
  document.addEventListener('pointerdown', (e) => { if (!npEl.hidden && !npEl.contains(e.target) && !npBtn.contains(e.target)) npOpen(false); });
  setInterval(() => npRender(false), 700);
}
function crossfadeScene(i) {           // automatic drift: the same long, soft change as the music drift
  ctl.scene.set(i, true);
  const sc = SCENES[i], keyWas = audio.keyIdx, scaleWas = audio.scaleIdx;
  audio.keyIdx = sc.key; audio.scaleIdx = sc.scale;
  const toHz = sc.scale === 7 ? audio.scaleHz(0, 1) : audio.rootHz();
  audio.keyIdx = keyWas; audio.scaleIdx = scaleWas;
  applyScene(sc, true, { ...DRIFT_XF, toHz, guard: () => S.sceneDrift && !S.journey && !S.sess && !S.sit && !S.sleep });
}
function sceneDriftNext() {
  let ok = SCENES.map((s, i) => i).filter((i) => !SCENES[i].off && can('asmr') && (!SCENES[i].pack || can('packs')));
  if (!ok.length) return;
  const fav = ok.filter((i) => S.favs.scene.includes(i)); if (fav.length) ok = fav;          // favourites win
  const part = partNow(); if (part !== null) { const f = ok.filter((i) => SCENE_PART[i].includes(part)); if (f.length) ok = f; }   // then the time of day
  crossfadeScene(pickAvoid(ok, [S.sceneNow]));
}

/* ================================================================== boot */
if (new URLSearchParams(location.search).get('resume') === '1') {
  const sp = $('#splash'); sp.style.transition = 'none'; sp.classList.add('gone');
  document.body.classList.remove('on-splash');
}
async function boot() {
  try {
    plate = new SandPlate(canvas);
  } catch (err) {
    console.warn('WebGL2 float plate unavailable, using 2D canvas fallback:', err);
    plate = new FallbackPlate(canvas);
    if (plate.canvas && plate.canvas !== canvas) { canvas = plate.canvas; bindCanvas(canvas); }
    const dbg = new URLSearchParams(location.search).get('debug') === '1';
    $('#splash-fine').textContent = dbg
      ? 'WebGL fallback: ' + (err && err.message ? err.message : String(err)).slice(0, 320)
      : 'WebGL2 graphics are paused in this browser — restart the browser to restore clouds & horizons, or continue in 2D audio mode.';
  }
  if (new URLSearchParams(location.search).get('debug') === '1') {
    // paint('Title or id'): hang that painting (used by the video maker; only with ?debug=1)
    const paintByName = async (q) => { await paintOpenWorld(); const s = String(q).toLowerCase(); const k = paintAll.find((o) => o.id === q) || paintAll.find((o) => o.name.toLowerCase() === s) || paintAll.find((o) => o.name.toLowerCase().includes(s)); return k ? showPainting(k) : false; };
    window.__atelier = { get kal() { return kal; }, paint: paintByName, plate, audio, S, ctl, V, tick: (dt) => tick(dt), clock: (dt) => clockTick(dt), voiceSim: (hz) => { V.sim = hz; if (hz && !V.on) voiceBegin(); }, loop: { rec: loopRecToggle, clear: loopClear } };
  }
  try { S.lore = await (await fetch('data/lore.json?v=7')).json(); buildLore(); renderDaily(); } catch (e) { console.warn('lore unavailable', e); }
  try { S.quotes = await (await fetch('data/quotes.json?v=9')).json(); } catch (e) { console.warn('quotes unavailable', e); }
  try { S.affirm = (await (await fetch('data/affirmations.json?v=2')).json()).affirmations; } catch (e) { console.warn('affirmations unavailable', e); }
  refreshPresets();
  shareBase();                                         // the fresh-start values a short link is measured against
  applyPlateMode(ctl.platemode.get());                // the plate starts off: the smoke and the figure are the hero
  if (ctl.fig.get() === 6) plate.setFigure(pickAvoid(driftPoolNow(), [1]));   // figures Drift from the start
  syncLooks(); syncScenes();
  showTab(0);
  applySheet(sheetMQ.matches ? 1 : 1); updatePanelShift(true);
  selectChakra(2, true);
  plate.setModeForHz(528);
  applyTheme();
  markLocks();
  rememberCampaign();
  try {
    const u = new URL(location.href); let hit = false;
    for (const k of ['customer_session_token', 'checkout_id']) if (u.searchParams.has(k)) { u.searchParams.delete(k); hit = true; }
    if (hit) history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch (e) { /* ignore */ }
  recheck().then((r) => { if (r === 'revoked') { toast('Your Svara Pro key is no longer active', 5000); setTimeout(() => location.reload(), 3500); } });
  if (new URLSearchParams(location.search).get('unlocked') === '1' && !hasLicense()) setTimeout(() => openPro(null, { paid: true }), 600);
  // restore a shared scene ("Postcard Link" arrival card) or a synchronized room
  if (location.hash.startsWith('#s=') || location.hash.startsWith('#z=')) {
    const o = location.hash.startsWith('#z=') ? decodeShort(location.hash.slice(3)) : decodeShare(location.hash.slice(3));
    if (o) {
      S.pendingShare = cleanState(o, true);
      const figNm = o.fig != null && FIG_INFO[o.fig] ? FIG_INFO[o.fig].n : '';
      const styNm = o.style > 0 && STYLES[o.style] ? STYLES[o.style] : '';
      const subParts = [figNm, styNm].filter(Boolean).join(' · ');
      const scCopy = $('.splash-copy');
      if (scCopy) {
        scCopy.innerHTML = `<span class="postcard-badge">Someone shared a quiet room with you</span><br>${escHtml(subParts || 'A custom sound-and-light atmosphere awaits.')}`;
      }
    }
  } else if (location.hash.startsWith('#room=')) {
    S.room = decodeURIComponent(location.hash.slice(6)).trim().slice(0, 32);
    const scCopy = $('.splash-copy');
    if (scCopy) scCopy.innerHTML = `<span class="postcard-badge">Shared listening room · ${escHtml(S.room)}</span><br>Tap Enter to listen in calm zero-server sync.`;
  }
  // returning from changelog/legal: resume audio on the first gesture
  if (new URLSearchParams(location.search).get('resume') === '1') {
    const wake = () => {
      removeEventListener('pointerdown', wake); removeEventListener('keydown', wake);
      if (!audio.ready) startStudioAudio(false);
    };
    addEventListener('pointerdown', wake, { once: true });
    addEventListener('keydown', wake, { once: true });
    setTimeout(() => toast('Welcome back · tap anywhere or press Space to start sound', 3600), 300);
  }
  if (S._enterPending) {
    S._enterPending = false;
    startStudioAudio(true);
  }
  requestAnimationFrame(loop);
}
// Every visit opens on a new combination: a style, an instrument, a scale, a tempo and a chakra, drawn from what suits the hour,
// never the same style or instrument as the last visit. (?c=3 still opens in the Heart.)
function randomStart(qc) {
  const m = moodNow() || MOODS.day; let last = {};
  try { last = JSON.parse(localStorage.getItem('svara.last') || '{}'); } catch (e) { /* none yet */ }
  const st = pickAvoid(can('music') ? m.styles : m.styles.filter((v) => FREE_STYLES.includes(v)), [last.st]), ins = can('music') ? pickAvoid(m.insts, [last.ins]) : 0, sc = pickAvoid([0, 1, 2, 3, 4, 5], [last.sc]);
  const ch = qc >= 0 && qc <= 6 ? qc : pickAvoid([0, 1, 2, 3, 4, 5, 6], [last.ch]);
  const b = Math.round(rr(m.bpm[0], m.bpm[1])), d = rr(m.den[0], m.den[1]);
  ctl.inst.set(ins, true); audio.instrument = ins;
  ctl.mscale.set(sc, true); audio.scaleIdx = sc;
  ctl.bpm.set(b, true); audio.bpm = b; ctl.den.set(d, true); audio.density = d;
  ctl.style.set(st, true); audio.setStyle(st);
  selectChakra(ch, true);
  try { localStorage.setItem('svara.last', JSON.stringify({ st, ins, sc, ch })); } catch (e) { /* private mode */ }
}
// design preview "Three doors": only with ?ui=next, and nothing else changes without it
if (new URLSearchParams(location.search).get('ui') === 'next') {
  import('./next.js').then((m) => m.start({
    paintAll, thumb: paintThumb, open: paintOpenWorld, can: () => can('figures'), pro: () => openPro('figures'),
    full: () => { if (paintQuiet && !S.zen) paintFull(); else if (S.zen) toggleZen(); if (S.nopanel) setPanel(false); },
    starters: STARTERS.map((id) => paintAll.find((k) => k.id === id)).filter(Boolean),
    pick: (k) => { if (S.tour && S.tour.paint) S.tour = null; showPainting(k).then((ok) => { if (ok) { closeDrawers(); paintKeepGoing(k); } }); },
  })).catch((e) => console.warn('next ui', e));
}
// a visit that asks for nothing in particular opens on a painting; a shared or campaign link shows what it names
function paintPlainVisit() {
  const q = new URLSearchParams(location.search);
  return !S.pendingShare && !S.room && !q.get('today') && !q.get('unlocked') && !['today', 'sky', 'space', 'ages'].includes(q.get('painting')) && !landingFor(q.get('utm_campaign'));
}
function startStudioAudio(showWelcome = true) {
  // the picture does not wait for the sound: it goes up at once and the music follows
  if (showWelcome && paintPlainVisit()) {
    let first = false;
    try { first = !localStorage.getItem('svara.last'); } catch (e) { /* private mode: as any other visit */ }
    paintArrive(first);
  }
  return audio.start().then(() => {
    audio.setAmp(S.amp); audio.setTimbre(0); audio.setFrequency(S.freq, true);
    updateCircadianSound();
    if (S.pendingShare) { applyState(S.pendingShare); S.pendingShare = null; }
    else if (S.room) { syncRoom(true); }
    else {
      const qc = parseInt(new URLSearchParams(location.search).get('c'), 10);      // ?c=3 opens in the Heart (used by the weekly email)
      let first = false;
      try { first = !localStorage.getItem('svara.last') && Number.isNaN(qc); } catch (e) { /* private mode: as any other visit */ }
      randomStart(qc);
      if (first) { ctl.style.set(15, true); audio.setStyle(15); }     // Piano Nocturne
      const shared = new URLSearchParams(location.search).get('today');
      const landing = (!shared && !['today', 'sky', 'space', 'ages'].includes(new URLSearchParams(location.search).get('painting'))) ? landingFor(new URLSearchParams(location.search).get('utm_campaign')) : null;
      if (shared && /^\d{4}-\d{2}-\d{2}$/.test(shared)) setTimeout(() => pickKaleido(kalDay(shared)), 1500);
      else if (new URLSearchParams(location.search).get('painting') === 'today') setTimeout(paintToday, 1500);
      else if (['sky', 'space'].includes(new URLSearchParams(location.search).get('painting'))) setTimeout(playSpace, 1500);
      else if (new URLSearchParams(location.search).get('painting') === 'ages') setTimeout(playAges, 1500);
      else if (landing) setTimeout(() => startLanding(landing), 900);
      else if (new URLSearchParams(location.search).get('unlocked')) setTimeout(paintDayNudge, 14000);
      if (S.wander && ctl.wscape.get() && !ctl.scape.get()) scapeDriftStart();
    }
    syncMediaSession(chakraName(S.chakra) + (audio.style > 0 ? ' · ' + STYLES[audio.style] : ''));
    initMidi();
    setTimeout(() => strike(), 250);
    }).catch((e) => { console.warn('audio unavailable', e); toast('Audio could not start in this browser'); });
}
/* ---------- install on the home screen, and a calm note when the network drops */
let installEvt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
addEventListener('appinstalled', () => { installEvt = null; toast('Svara is installed'); });
function installApp() {
  countEvent('install-click');
  if (matchMedia('(display-mode: standalone)').matches) { toast('Svara is already installed'); return; }
  if (installEvt) { installEvt.prompt(); installEvt.userChoice.finally(() => { installEvt = null; }); return; }
  toast(/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'Tap Share, then Add to Home Screen' : 'Use the browser menu: Install Svara, or Add to Home Screen', 6000);
}
addEventListener('offline', () => toast('You are offline \u00B7 Svara keeps working', 4000));
addEventListener('online', () => toast('Back online', 2000));
const APP_VERSION = 'v5.42';
$('#appver').textContent = APP_VERSION;
if (planName() === 'pro') { const bt = $('.brand-title'); if (bt && bt.firstChild) { bt.firstChild.textContent = 'SVARA '; const pr = el('span', 'brand-pro', 'Pro'); bt.insertBefore(pr, $('#appver')); } }
(() => {
  const open = $('#extras-open'), box = $('#extras');
  const set = (on) => { box.hidden = !on; open.setAttribute('aria-expanded', String(on)); };
  try { set(localStorage.getItem('svara.extras') === '1'); } catch (e) { /* stays closed */ }
  open.addEventListener('click', () => { set(box.hidden); try { localStorage.setItem('svara.extras', box.hidden ? '0' : '1'); } catch (e) { /* private mode */ } });
})();
$('#planchip').addEventListener('click', () => openPro());
$('#pro-close').addEventListener('click', () => closeModal($('#pro')));
$('#pro').addEventListener('click', (e) => { if (e.target.id === 'pro') closeModal($('#pro')); });
$('#pro-join').addEventListener('click', () => { closeModal($('#pro')); openJoin('pro'); });
$('#pro-buy').addEventListener('click', () => { countEvent('pro-buy-click'); });
$('#pro-havekey').addEventListener('click', () => { S.proKeyOpen = true; $('#pro-keybox').hidden = false; $('#pro-key').focus(); });
$('#pro-unlock').addEventListener('click', tryUnlock);
$('#pro-key').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); tryUnlock(); } });
$('#pro-remove').addEventListener('click', async () => {
  const b = $('#pro-remove');
  if (b.dataset.force) { removeLicense(); location.reload(); return; }
  b.disabled = true;
  const freed = await releaseLicense();
  b.disabled = false;
  if (freed) { location.reload(); return; }
  b.dataset.force = '1'; b.textContent = 'No connection. Tap again to remove it from this device only';
});
$('#pro-switch').addEventListener('click', () => { const u = new URL(location.href); u.searchParams.set('plan', OVERRIDE === 'free' ? 'pro' : 'free'); location.href = u.toString(); });
const splashReduceBtn = $('#splash-reduce');
if (splashReduceBtn) {
  splashReduceBtn.addEventListener('click', () => {
    const next = !S.reduce;
    if (ctl.reduce) ctl.reduce.set(next, false);
    toast(next ? 'Motion reduced · calmer display active' : 'Full motion restored', 2200);
  });
}
// On a computer or an Android phone, entering takes the whole screen; Esc or the back gesture leaves it. An iPhone
// browser cannot, so it is told once how to get there.
function enterFullScreen() {
  const root = document.documentElement;
  if (matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone) return;
  if (root.requestFullscreen) { if (!document.fullscreenElement) root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); return; }
  if (!/iphone|ipod/i.test(navigator.userAgent) || paintText('svara.a2hs', '')) return;
  setTimeout(() => { paintWrite('svara.a2hs', 1); toast('For the full screen: tap Share, then Add to Home Screen', 6000); }, 180000);
}
$('#enter').addEventListener('click', () => {
  countEvent('enter');
  setTimeout(trialNotes, 6500);
  enterFullScreen();
  $('#splash').classList.add('gone');
  $('#splash').inert = true;                 // Tab must not land on the hidden welcome screen
  document.body.classList.remove('on-splash');
  S._layoutDirty = true;
  try { sessionStorage.setItem('svara.entered', '1'); } catch (e) { /* ignore */ }
  // Unlock Web Audio synchronously inside the user gesture even if plate boot is still finishing
  if (!plate) {
    audio.start().catch(() => {});
    S._enterPending = true;
    return;
  }
  startStudioAudio(true);
});
if (matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(() => ctl.reduce && ctl.reduce.set(true), 0);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1') && new URLSearchParams(location.search).get('debug') !== '1') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
} else if ('serviceWorker' in navigator && new URLSearchParams(location.search).get('debug') === '1') {
  // debug mode: drop any worker and cache an earlier visit left behind, so edits always show on reload
  navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
  if (window.caches) caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
}
requestAnimationFrame(() => boot());
if (location.hash === '#join') setTimeout(() => openJoin('link'), 600);
