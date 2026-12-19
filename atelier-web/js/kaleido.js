// Svara kaleidoscopes: slow mirrored mandalas, one for every tone. All drawn live on the graphics card.
// Everything moves slowly on purpose: a full turn takes about fifteen minutes and a ring takes over a minute to drift outward.

import { Fog } from './fog.js';

// hz null: follow the chakra tone of the chosen tuning. fold: mirrored sectors. weave/lace/petals/beads: how much of each layer.
export const KALEIDOS = [
  { id: 'root', words: 'root', name: 'Root Ember', chakra: 0, fold: 8, weave: 1.0, lace: 0.55, petals: 0.8, beads: 0.6, scale: 4.2, style: 26, scape: 7, vol: 0.5, col: ['#14060a', '#7d1f2b', '#e0663a', '#f2cf8a', '#1f8f86'], shape: [0.1, 1.0, 0.95, 0.0], with: 'Chamber of Dusk and a deep night hum' },
  { id: 'sacral', words: 'sacral', name: 'Sacral Tide', chakra: 1, fold: 12, weave: 0.9, lace: 0.8, petals: 0.7, beads: 0.8, scale: 5.0, style: 7, scape: 6, vol: 0.45, col: ['#160a16', '#8a3b12', '#f0933d', '#ffe0b0', '#2e4fa8'], shape: [0.07, 0.0, 0.45, 0.55], with: 'bowl swells and a gentle stream' },
  { id: 'solar', words: 'solar', name: 'Solar Bloom', chakra: 2, fold: 10, weave: 1.0, lace: 0.5, petals: 1.0, beads: 0.7, scale: 4.6, style: 3, scape: 3, vol: 0.5, col: ['#16110a', '#8a6414', '#efc94a', '#fff3c4', '#7a3fa0'], shape: [0.22, 0.35, 0.3, 0.0], with: 'slow chords and a quiet forest' },
  { id: 'heart', words: 'heart', name: 'Heart Lotus', chakra: 3, fold: 12, weave: 0.85, lace: 0.65, petals: 1.0, beads: 0.6, scale: 3.8, style: 21, scape: 11, vol: 0.55, col: ['#04120f', '#11634a', '#5fc98f', '#f4d4c8', '#d9618a'], shape: [0.13, 0.0, 0.25, 0.0], with: 'Mirror Plateaux and the lake at dusk' },
  { id: 'throat', words: 'throat', name: 'Sky Voice', chakra: 4, fold: 16, weave: 0.9, lace: 0.9, petals: 0.55, beads: 0.8, scale: 5.4, style: 16, scape: 2, vol: 0.45, col: ['#050c1c', '#12467e', '#4ba3e6', '#dff1ff', '#e2a94e'], shape: [0.05, 0.75, 0.85, 0.35], with: 'Airports Drift and ocean waves' },
  { id: 'brow', words: 'brow', name: 'Indigo Eye', chakra: 5, fold: 6, weave: 1.0, lace: 0.9, petals: 0.7, beads: 0.5, scale: 4.4, style: 25, scape: 9, vol: 0.45, col: ['#08061a', '#2f2a7a', '#7a6ae0', '#cfc6ff', '#e08a3c'], shape: [0.28, 1.0, 0.6, -0.5], with: 'Lucid Stillness and soft rain' },
  { id: 'crown', words: 'crown', name: 'Thousand Petals', chakra: 6, fold: 24, weave: 0.8, lace: 0.7, petals: 1.0, beads: 0.9, scale: 3.4, style: 22, scape: 12, vol: 0.5, col: ['#100819', '#5a2f86', '#b48ae8', '#fdeeff', '#e9c46a'], shape: [0.06, 0.2, 0.2, 0.25], with: 'Orbital Drift and garden wind chimes' },
  { id: 'om', words: 'om', name: 'Om · Earth Year', hz: 136.1, fold: 9, weave: 0.7, lace: 0.5, petals: 0.9, beads: 1.0, scale: 3.2, style: 8, scape: 10, vol: 0.4, col: ['#0f0a06', '#5a3418', '#b9793a', '#ecd9b0', '#2f7a6b'], shape: [0.04, 0.5, 0.7, 0.0], with: 'a tanpura drone and brown noise' },
  { id: 'deep', words: 'deep', name: 'Deep Well', hz: 174, fold: 7, weave: 1.0, lace: 0.8, petals: 0.5, beads: 0.5, scale: 3.6, style: 27, scape: 13, vol: 0.5, col: ['#02080c', '#0d3d4a', '#2f8f95', '#b9e6dc', '#5b52b8'], shape: [0.18, 0.0, 0.5, 0.8], with: 'Nine Quiet Rooms and crystal cave drips' },
  { id: 'moon', words: 'moon', name: 'Moon Silver', hz: 210.42, fold: 14, weave: 0.75, lace: 0.95, petals: 0.65, beads: 0.9, scale: 4.8, style: 15, scape: 11, vol: 0.5, col: ['#060913', '#34456e', '#9db2d8', '#f4f1e6', '#8a6fc0'], shape: [0.12, 0.85, 0.4, -0.3], with: 'Piano Nocturne and the lake at dusk' },
  { id: 'moss', words: 'moss', name: 'Moss Temple', hz: 285, fold: 5, weave: 1.0, lace: 0.6, petals: 0.9, beads: 0.7, scale: 4.0, style: 24, scape: 8, vol: 0.6, col: ['#080f09', '#2f5233', '#8fae5a', '#eadfae', '#c2673a'], shape: [0.3, 0.6, 0.55, 0.0], with: 'Arctic Stillness and a slow rainstick' },
  { id: 'rose', words: 'rose', name: 'Rose Gold 432', hz: 432, fold: 18, weave: 0.9, lace: 0.55, petals: 0.95, beads: 0.8, scale: 4.3, style: 32, scape: 12, vol: 0.45, col: ['#140a0d', '#7a3a4c', '#d98c92', '#ffe6cf', '#3f8f9f'], shape: [0.09, 0.3, 0.75, 0.2], with: 'Gymnopédie and garden wind chimes' },
];

// Rain on glass: out-of-focus lights behind a wet window. fold 0 is a plain window, otherwise the pane is mirrored
// into a mandala and the drops run outward from the centre.
export const RAINS = [
  { id: 'r-harbour', kind: 'rain', words: 'moon', name: 'Midnight Window', hz: 210.42, fold: 0, drift: 0.4, style: 17, scape: 9, vol: 0.55, col: ['#050914', '#16335c', '#5b8fd6', '#ffd9a0', '#ff8a5c'], with: 'Harbour Nocturne and soft rain' },
  { id: 'r-hearth', kind: 'rain', words: 'root', name: 'Café Glow', chakra: 0, fold: 0, drift: 0.25, style: 15, scape: 9, vol: 0.5, col: ['#120a06', '#5a2e12', '#e89a45', '#ffd9a0', '#c8503c'], with: 'Piano Nocturne and soft rain' },
  { id: 'r-train', kind: 'rain', words: 'deep', name: 'Night Train Window', hz: 174, fold: 0, drift: 5.0, style: 20, scape: 9, vol: 0.45, col: ['#04070c', '#10283a', '#3f8f9f', '#f4e2b0', '#d7704a'], with: 'Night Train and soft rain' },
  { id: 'r-neon', kind: 'rain', words: 'sacral', name: 'Neon Rain Bloom', chakra: 1, fold: 8, drift: 0.5, style: 18, scape: 1, vol: 0.4, col: ['#0c0414', '#3b0f52', '#d9479a', '#59d8e8', '#ffb35c'], with: 'Tears in Rain with gentle thunder' },
  { id: 'r-forest', kind: 'rain', words: 'moss', name: 'Forest Pane', hz: 285, fold: 12, drift: 0.3, style: 28, scape: 3, vol: 0.5, col: ['#040c07', '#13442a', '#57b56e', '#e8f0b0', '#d9a045'], with: 'Black Forest Mist and a quiet forest' },
  { id: 'r-drop', kind: 'rain', words: 'heart', name: 'Droplet Mandala', chakra: 3, fold: 16, drift: 0.3, style: 2, scape: 13, vol: 0.45, col: ['#02100f', '#0b4a48', '#3fc2a8', '#eafff2', '#f08fb0'], with: 'Rain of Notes and crystal cave drips' },
  { id: 'r-pearl', kind: 'rain', words: 'rose', name: 'Pearl Lanterns', hz: 432, fold: 6, drift: 0.35, style: 33, scape: 12, vol: 0.35, col: ['#10070c', '#4a1f38', '#c77fa4', '#ffe9d0', '#8d9be8'], with: 'Clair de Lune and garden wind chimes' },
];

// your own photo behind the wet glass; the photo is kept on this device and never sent anywhere
export const PHOTO_WINDOW = { id: 'r-photo', kind: 'rain', photo: true, words: 'peace', name: 'Your Window', hz: 174, fold: 0, drift: 0, style: 15, scape: 9, vol: 0.5, col: ['#0a0c12', '#2a3242', '#8fa8c8', '#f2e6cc', '#d9a06a'], with: 'your own photo behind the glass · soft rain' };

// Fractal Journey: an endless slow glide through gates of ornament. Six chapters; each new one arrives from the distance.
// orn: which three ornaments the chapter uses, and how many times they repeat around the circle.
export const JOURNEY = [
  { id: 'j-threshold', kind: 'journey', words: 'deep', name: 'I · The Threshold', hz: 174, style: 16, scape: 2, vol: 0.4, col: ['#02060f', '#0a2647', '#2f7fa8', '#8fd8d2', '#e8f4ff'], orn: [0, 3, 1, 8], with: 'Airports Drift and ocean waves' },
  { id: 'j-garden', kind: 'journey', words: 'moss', name: 'II · Garden of Light', hz: 285, style: 21, scape: 6, vol: 0.45, col: ['#030d07', '#123d24', '#4f9e58', '#d8d46a', '#f6f2c8'], orn: [1, 3, 0, 10], with: 'Mirror Plateaux and a gentle stream' },
  { id: 'j-heart', kind: 'journey', words: 'heart', name: 'III · The Heart Gate', hz: 528, style: 25, scape: 11, vol: 0.5, col: ['#0e0410', '#451238', '#b8457c', '#5fc9a0', '#ffe2e8'], orn: [1, 0, 4, 12], with: 'Lucid Stillness and the lake at dusk' },
  { id: 'j-crystal', kind: 'journey', words: 'brow', name: 'IV · Crystal Halls', hz: 741, style: 24, scape: 13, vol: 0.45, col: ['#05061a', '#1d2266', '#6a72d8', '#9fe0f0', '#f4f6ff'], orn: [2, 4, 3, 6], with: 'Arctic Stillness and crystal cave drips' },
  { id: 'j-stars', kind: 'journey', words: 'om', name: 'V · Ocean of Stars', hz: 432, style: 22, scape: 7, vol: 0.45, col: ['#03030c', '#191047', '#5236a0', '#c08ae0', '#ffe9c0'], orn: [5, 0, 4, 9], with: 'Orbital Drift and a deep night hum' },
  { id: 'j-home', kind: 'journey', words: 'peace', name: 'VI · Coming Home', hz: 136.1, style: 27, scape: 9, vol: 0.45, col: ['#0c0503', '#3d1a0c', '#a85a2c', '#e8b060', '#ffedc8'], orn: [0, 1, 5, 7], with: 'Nine Quiet Rooms and soft rain' },
];
export const CHAPTER_SECONDS = 210;
export const ASCENT_SECONDS = 180;       // root to crown: seven of the mandalas, three minutes each

export const MOON_NAMES = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
// how far through its cycle the moon is, 0 new, 0.5 full (to within about half a day)
export const moonPhase = (date) => { const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000; return ((days / 29.530588853) % 1 + 1) % 1; };
// the same date always gives the same mandala, so a shared link opens the very one that was shared
export function todayMandala(iso) {
  const day = new Date(`${iso}T12:00:00Z`);
  let h = 2166136261;
  for (const ch of iso) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const moon = Math.round(moonPhase(day) * 8) % 8, week = day.getUTCDay();
  const base = pick(KALEIDOS), accent = pick(KALEIDOS);
  return {
    id: 'today', free: true, iso, moon: MOON_NAMES[moon], words: ['solar', 'moon', 'root', 'throat', 'brow', 'heart', 'om'][week],
    name: `Today · ${MOON_NAMES[moon]}`, hz: [136.1, 174, 285, 396, 210.42, 417, 528, 639][moon],
    fold: pick([6, 7, 8, 9, 10, 12, 14, 16, 18]), scale: 3.3 + rnd() * 2, seed: rnd(),
    weave: 0.7 + rnd() * 0.3, lace: 0.45 + rnd() * 0.5, petals: 0.5 + rnd() * 0.5, beads: 0.5 + rnd() * 0.5,
    shape: [0.04 + rnd() * 0.24, rnd(), 0.2 + rnd() * 0.7, rnd() - 0.5],
    style: [22, 15, 26, 16, 21, 25, 8][week], scape: pick([11, 12, 13, 9, 6, 3, 2]), vol: 0.48,
    col: [base.col[0], base.col[1], base.col[2], base.col[3], accent.col[4] === base.col[4] ? accent.col[2] : accent.col[4]],
    with: `drawn from the date and the moon · free`,
  };
}     // three and a half minutes each, twenty-one for the whole journey

// shared by every picture: breathing (uZoom), the light where you touched (uTouch), and the warm dimming for sleep (uDusk)
const EXTRA = `
uniform float uDusk, uZoom;
uniform vec3 uTouch;      // where (x, y) and how long ago in seconds (below zero: nowhere)
vec3 touched(vec2 uv, float n){
  if (uTouch.z < 0.0) return vec3(0.0);
  float a = wedge(atan(uv.y, uv.x), n), ta = wedge(atan(uTouch.y, uTouch.x + 1e-5), n);
  float d = distance(length(uv) * vec2(cos(a), sin(a)), length(uTouch.xy) * vec2(cos(ta), sin(ta)));   // mirrored with the glass
  float ring = exp(-pow((d - uTouch.z * 0.15) * 12.0, 2.0)) * 0.6 + exp(-d * d * 70.0);
  return vec3(1.0, 0.84, 0.58) * ring * smoothstep(0.0, 0.45, uTouch.z) * exp(-uTouch.z * 0.42) * 0.75;
}
vec3 dusk(vec3 col){
  col = mix(col, col * vec3(1.0, 0.62, 0.32), smoothstep(0.0, 0.65, uDusk));
  return col * (1.0 - smoothstep(0.08, 1.0, uDusk));
}
`;

const HEAD = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes;
uniform float uT, uGlow;
#define TAU 6.28318530718
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float wedge(float a, float n){ float s = TAU / n; return abs(mod(a, s) - s * 0.5); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
` + EXTRA + `
vec3 finish(vec3 col){
  col = dusk(col * (0.96 + uGlow * 0.12));
  return col + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0;
}
`;

const RAIN = HEAD + `
uniform float uFold, uDrift, uPhotoAsp;
uniform vec3 uCA[5];
uniform sampler2D uMask, uPhoto;       // where the glass is wiped (red) or breathed on (green), and your photo

// your own photo, seen through the glass: the mistier, the softer
vec3 photo(vec2 st, float soft){
  float asp = uRes.x / uRes.y;
  vec2 q = st - 0.5;
  if (uPhotoAsp > asp) q.x *= asp / uPhotoAsp; else q.y *= uPhotoAsp / asp;
  q = q * 0.96 + 0.5;
  float lod = clamp(log2(max(1.0, soft * 90.0)), 0.0, 7.0), spread = soft * 0.09;
  vec3 col = textureLod(uPhoto, q, lod).rgb * 2.0;
  for (int i = 0; i < 8; i++){
    float a = float(i) * 0.785398;
    col += textureLod(uPhoto, q + spread * vec2(cos(a), sin(a)) * (mod(float(i), 2.0) < 0.5 ? 1.0 : 0.55), lod).rgb;
  }
  return col / 10.0;
}

// small far lamps that only come into view where the glass is clear
vec3 sparks(vec2 p){
  vec2 q = p * 13.0, id = floor(q), f = fract(q) - 0.5;
  float h = h21(id + 31.0);
  if (h < 0.8) return vec3(0.0);
  vec2 d = f - (vec2(h21(id + 2.0), h21(id + 5.0)) - 0.5) * 0.7;
  float tw = 0.75 + 0.25 * sin(uT * (0.2 + h) + h * 50.0);
  return (h > 0.93 ? uCA[4] : uCA[3]) * (exp(-dot(d, d) * 380.0) * 1.3 + exp(-dot(d, d) * 50.0) * 0.22) * tw * smoothstep(1.1, -0.3, p.y);
}

// city lights far behind the glass, out of focus. soft is how misted the glass is here.
vec3 lights(vec2 p, float soft){
  vec3 col = mix(uCA[0] * 1.2, uCA[1] * 0.5, smoothstep(1.1, -1.2, p.y)) + uCA[1] * 0.22 * exp(-abs(p.y + 0.35) * 2.2);
  for (int L = 0; L < 3; L++){
    float k = float(L), sc = 1.6 + k * 1.2;
    vec2 q = p * sc + vec2(k * 7.31 + uT * 0.006 * (k + 1.0) * uDrift, k * 3.17);
    vec2 id = floor(q);
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++){
      vec2 c = id + vec2(i, j);
      float h = h21(c + k * 19.7);
      if (h < 0.5) continue;
      float rad = 0.16 + 0.32 * h21(c + 9.2);
      float d = length(q - c - vec2(h21(c + 3.1), h21(c + 5.7)));
      float disc = 1.0 - smoothstep(rad - soft * 0.6, rad + soft, d);
      float rim = smoothstep(rad * 0.45, rad * 0.95, d);
      float pick = h21(c + 13.3);
      vec3 lc = pick > 0.78 ? uCA[4] : (pick > 0.45 ? uCA[3] : uCA[2]);
      col += lc * disc * (0.17 + 0.2 * rim) * (0.72 + 0.28 * sin(uT * (0.05 + 0.12 * h) + h * 40.0));
    }
  }
  return col;
}

// drops resting on the glass; each gathers and dries very slowly. returns (position in the drop, cover, radius)
vec4 still(vec2 g, float sc, float keep){
  vec2 q = g * sc, id = floor(q), f = fract(q) - 0.5;
  if (h21(id + sc) > keep) return vec4(0.0);
  float life = fract(uT / (80.0 + 110.0 * h21(id + 1.7)) + h21(id + 8.8));
  float rad = (0.11 + 0.17 * h21(id + 4.4)) * smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.82, life);
  if (rad < 0.01) return vec4(0.0);
  vec2 d = f - (vec2(h21(id + 2.3), h21(id + 7.9)) - 0.5) * 0.4;
  vec2 n = d / rad;
  return vec4(n, 1.0 - smoothstep(0.86, 1.02, length(n)), rad / sc);
}

// a drop that slides, hesitates, and slides again, leaving beads and a clear streak behind it
vec4 slide(vec2 g, float sc, float top, out float trail){
  float c = floor(g.x * sc);
  trail = 0.0;
  float h = h21(vec2(c, sc));
  if (h < 0.3) return vec4(0.0);
  float t = uT / (30.0 + 45.0 * h21(vec2(c, sc + 3.0))) + h * 7.0;
  float run = floor(t); t = fract(t);
  t += sin(t * 37.7) / 46.0;
  float y = top + 0.25 - (2.0 * top + 0.6) * t;
  float x = (fract(g.x * sc) - 0.5) / sc - (h21(vec2(c, run)) - 0.5) * 0.45 / sc - sin(g.y * 8.0 + h * 20.0) * 0.013;
  float rad = 0.030 + 0.024 * h21(vec2(c, run + 9.0));
  float above = g.y - y;
  trail = (1.0 - smoothstep(rad * 0.3, rad * 0.8, abs(x))) * smoothstep(0.0, rad, above) * (1.0 - smoothstep(0.1, 0.9, above));
  vec2 n = vec2(x, above * 0.8) / rad;
  float m = 1.0 - smoothstep(0.86, 1.02, length(n));
  float br = rad * 0.38 * (1.0 - smoothstep(0.0, 0.8, above)) * step(rad * 1.3, above);
  if (br > 0.002){
    vec2 b = vec2(x, (fract(g.y * 13.0 + h * 3.0) - 0.5) / 13.0) / br;
    float bm = 1.0 - smoothstep(0.75, 1.05, length(b));
    if (bm > m) return vec4(b, bm, br);
  }
  return vec4(n, m, rad);
}

void main(){
  float m = min(uRes.x, uRes.y);
  vec2 at = (gl_FragCoord.xy - 0.5 * uRes) / m * 2.0, uv = at * uZoom;
  vec2 p = uv, g = uv;
  float top = uRes.y / m;
  if (uFold > 0.5){
    float r = length(uv), a = wedge(atan(uv.y, uv.x) + uT * TAU / 1100.0, uFold);
    p = r * vec2(cos(a), sin(a));
    g = vec2(p.y + 0.02, 0.9 - p.x);                   // in the mirrored panes "down" means outward
    p += vec2(0.15, 0.2);
    top = 1.5;
  }
  vec4 drop = vec4(0.0); float trail = 0.0;
  vec4 d = still(g, 23.0, 0.55); if (d.z > drop.z) drop = d;
  d = still(g + 3.7, 12.0, 0.4); if (d.z > 0.0) drop = d;
  d = still(g + 9.1, 6.5, 0.22); if (d.z > 0.0) drop = d;
  for (int i = 0; i < 2; i++){
    float tr; d = slide(g + float(i) * 0.137, i == 0 ? 3.1 : 5.3, top, tr);
    trail = max(trail, tr);
    drop.z *= 1.0 - tr;                                  // the sliding drop sweeps the small ones away
    if (d.z > 0.0) drop = d;
  }
  vec2 st = gl_FragCoord.xy / uRes, mk = texture(uMask, st).rg;
  float wiped = smoothstep(0.07, 0.7, mk.r), breath = smoothstep(0.03, 0.8, mk.g) * (1.0 - wiped);
  drop.z *= 1.0 - wiped;                                 // a finger takes the drops with it
  float cover = drop.z;
  vec2 off = -drop.xy * drop.w * 2.8 * cover;            // each drop is a small lens: it turns the view upside down
  if (uFold > 0.5) off = vec2(-off.y, off.x);
  float pg = uPhotoAsp > 0.0 ? 0.5 : 1.0;                  // your own photo: the glass is half as clouded
  float soft = mix(mix(0.2 * pg, 0.09 * pg, trail), 0.035, cover);
  soft = mix(soft + breath * 0.06, 0.008, wiped);
  vec3 col;
  if (uPhotoAsp > 0.0) col = photo(st + off * m * 0.5 / uRes, soft);
  else col = lights(p + off, soft) + sparks(p + off) * wiped;
  float mist = (1.0 - cover) * (1.0 - trail * 0.8) * (1.0 - wiped);
  vec3 fog = uPhotoAsp > 0.0 ? mix(vec3(dot(col, vec3(0.33))), col, 0.45) * 0.72 + 0.07 : vec3(dot(col, vec3(0.33))) * 0.55 + uCA[1] * 0.16;
  col = mix(col, fog, mist * (uPhotoAsp > 0.0 ? 0.3 : (uFold > 0.5 ? 0.16 : 0.34)));
  col = mix(col, fog * 0.7 + 0.17 + uCA[3] * 0.07, breath * 0.8 * (1.0 - cover));
  // what the finger cleared is brighter, with a thin line of light where the water was pushed aside
  col = col * (1.0 + wiped * 0.3) + uCA[3] * (wiped * (1.0 - wiped) * 0.95 + wiped * 0.05);
  col += uCA[3] * h21(floor(gl_FragCoord.xy / 2.0)) * 0.012 * mist;      // the grain of a fogged pane
  float l = length(drop.xy);
  col *= 1.0 + cover * (0.28 - 0.8 * smoothstep(0.55, 1.0, l));
  col += cover * uCA[3] * ((1.0 - smoothstep(0.0, 0.34, length(drop.xy - vec2(-0.34, 0.42)))) * 0.75
         + smoothstep(0.55, 0.9, l) * smoothstep(0.1, -0.9, drop.y) * 0.3);
  col *= 1.0 - 0.5 * smoothstep(0.8, 2.3, length(uv));
  col = (uPhotoAsp > 0.0 ? col * 1.08 / (1.0 + col * 0.12) : col * 1.35 / (1.0 + col * 0.55)) + touched(at, max(1.0, uFold));
  O = vec4(finish(col), 1.0);
}`;

const GLIDE = HEAD + `
uniform float uTravel, uSince;
uniform vec3 uCA[5], uCB[5];
uniform vec4 uOA, uOB;

vec3 pal(float x, bool fresh){
  x = fract(x) * 6.0; if (x > 3.0) x = 6.0 - x;
  int i = int(min(floor(x), 2.0)); float f = smoothstep(0.0, 1.0, x - float(i));
  vec3 a, b;
  if (fresh){ a = i == 0 ? uCB[1] : (i == 1 ? uCB[2] : uCB[3]); b = i == 0 ? uCB[2] : (i == 1 ? uCB[3] : uCB[4]); }
  else { a = i == 0 ? uCA[1] : (i == 1 ? uCA[2] : uCA[3]); b = i == 0 ? uCA[2] : (i == 1 ? uCA[3] : uCA[4]); }
  return mix(a, b, f);
}

// distance to the drawn lines of one gate; it lives in a ring between 0.45 and 1.25 so the far gates show through
float gate(vec2 p, int kind, float n, float seed){
  float r = length(p), a = atan(p.y, p.x), half_ = 3.14159265 / n;
  float f = wedge(a, n);
  vec2 q = r * vec2(cos(f), sin(f));
  float d = abs(r - 1.16);
  if (kind == 0){                                          // circles inside circles
    d = min(d, abs(length(q - vec2(0.84, 0.0)) - 0.25));
    d = min(d, abs(length(q - 0.68 * vec2(cos(half_), sin(half_))) - 0.14));
    d = min(d, abs(r - 0.56));
  } else if (kind == 1){                                   // petals
    float t = f / half_;
    d = min(d, abs(r - (0.78 + 0.3 * pow(max(1.0 - t * t, 0.0), 0.6))));
    d = min(d, abs(r - (0.7 + 0.24 * pow(abs(1.0 - t), 1.6))));
    d = min(d, abs(r - (0.54 + 0.06 * cos(a * n * 2.0))));
  } else if (kind == 2){                                   // woven lattice
    float u = r * 6.0, v = a * n / TAU;
    float w = min(abs(fract(u + v) - 0.5), abs(fract(u - v) - 0.5)) / 7.0;
    d = min(d, max(w, max(0.68 - r, r - 1.0)));
    d = min(d, min(abs(r - 0.68), abs(r - 1.0)));
  } else if (kind == 3){                                   // folding filigree
    vec2 z = q * 1.55;
    float best = 1.0;
    for (int i = 0; i < 5; i++){
      z = abs(z) / clamp(dot(z, z), 0.25, 3.0) - vec2(0.86 + 0.08 * sin(seed * 31.0 + uT / 90.0), 0.6 + 0.06 * sin(seed * 17.0));
      best = min(best, abs(length(z) - 0.62) * (0.26 + 0.05 * float(i)));
    }
    d = min(d, max(best, max(0.6 - r, r - 1.12)));
  } else if (kind == 4){                                   // star polygons
    float c1 = abs(q.x * cos(half_ * 2.0) + q.y * sin(half_ * 2.0) - 0.7);
    float c2 = abs(q.x * cos(half_ * 3.0) + q.y * sin(half_ * 3.0) - 0.5);
    d = min(d, max(min(c1, c2), r - 1.16));
  } else {                                                 // strings of pearls
    for (int i = 0; i < 4; i++){
      float k = float(i), rr = 0.56 + 0.17 * k, s = TAU / (n * (2.0 + k));
      float ang = mod(a + k * 0.4 + sin(uT / 29.0 + k) * 0.05, s) - s * 0.5;
      d = min(d, max(length(vec2(ang * rr, r - rr)) - (0.014 + 0.004 * k), 0.0));
    }
  }
  return d;
}

float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}

void main(){
  float m = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / m * 2.0;
  float px = 2.0 / m;
  vec2 at = uv;
  uv *= uZoom * (1.0 - 0.01 * sin(uT / 1.9));
  float R = length(uv);
  const int N = 5;                                         // five gates in view: enough to hold the eye, few enough to rest it
  float come = clamp(uSince / float(N), 0.0, 1.0);          // how far the new chapter has arrived
  vec3 c0 = mix(uCA[0], uCB[0], come), c1 = mix(uCA[1], uCB[1], come), c2 = mix(uCA[2], uCB[2], come), c4 = mix(uCA[4], uCB[4], come);

  vec3 col = c0 + c1 * 0.34 * exp(-R * 1.1) + c2 * 0.2 * exp(-R * 4.5) + c4 * 0.22 * exp(-R * R * 90.0);
  vec2 w = rot(uT * 0.004) * uv * 1.7;
  float cloud = noise(w + noise(w * 2.1 + uT * 0.008)) * 0.65 + noise(w * 3.3 - uT * 0.006) * 0.35;
  col += mix(c1, c2, noise(w * 0.8 + 4.0)) * smoothstep(0.42, 0.9, cloud) * 0.34;
  for (int i = 0; i < 2; i++){                             // two depths of small stars
    float k = float(i);
    vec2 s = rot(uT * 0.002 * (k + 1.0)) * uv * (14.0 + 12.0 * k), id = floor(s), f = fract(s) - 0.5;
    float h = h21(id + k * 57.0);
    if (h > 0.9) col += c4 * exp(-dot(f, f) * 90.0) * (0.25 + 0.2 * sin(uT * 0.15 + h * 90.0));
  }

  for (int i = 0; i < N; i++){
    float ph = (float(i) + uTravel) / float(N);
    float z = fract(ph), cyc = floor(ph);                    // z: 0 far away, 1 passing us
    float seed = h21(vec2(float(i) * 7.13 + 1.0, mod(cyc, 289.0)));
    float s = 0.1 * exp(z * 3.3);
    float al = smoothstep(0.08, 0.5, z) * (1.0 - smoothstep(0.7, 1.0, z));   // the far, crowded ones stay faint
    float r = R / s;
    if (r < 0.34 || r > 1.34 || al < 0.002) continue;
    bool fresh = z * float(N) < uSince;
    vec4 o = fresh ? uOB : uOA;
    float dir = seed > 0.5 ? 1.0 : -1.0;
    vec2 p = rot(seed * TAU + dir * (uT * 0.006 + z * 0.5)) * uv / s;
    float pick = fract(seed * 7.0);
    int kind = int(pick < 0.34 ? o.x : (pick < 0.67 ? o.y : o.z));
    float n = o.w;
    float d = gate(p, kind, n, seed) * s;                    // back to screen measure
    float lw = px * (0.7 + 1.6 * z);
    float ink = 1.0 - smoothstep(lw * 0.6, lw * 2.0, d);
    float halo = exp(-d / (lw * 8.0));
    vec3 c = pal(seed * 0.9 + r * 0.45 + cyc * 0.13, fresh);
    col += (c * (ink * 0.85 + halo * 0.24) + pal(seed + 0.5, fresh) * 0.035) * al;
  }
  col *= 1.0 - 0.5 * smoothstep(0.85, 2.3, R);
  col = col * 1.3 / (1.0 + col * 0.7) + touched(at, 8.0);
  O = vec4(finish(col), 1.0);
}`;

// A painting, shown as it was painted: whole, still and true to its colours. When asked to live, the eye drifts slowly
// into it, near and far part a little, water moves, leaves stir, cloud shadows pass and small things float in the air.
// Where there are people, nothing on the canvas is bent.
const PAINT = HEAD + `
uniform sampler2D uPic, uDepth;    // uDepth: how near each part is (white near), where a map has been made
uniform float uAsp, uAge, uSeed, uHorizon, uLive, uDeep, uBack;
uniform vec4 uBox;                 // room to leave: left, bottom, right, top, as parts of the screen
uniform vec4 uCam;                 // the slow camera over a photograph from space: the point looked at (from the bottom left), screen dots
uniform vec3 uAt;                  // per picture height (0: none), turn; where that point sits on screen, and how softly the edges melt
uniform int uMood;                 // 0 figure, 1 still life, 2 land, 3 garden, 4 sea, 5 river, 6 snow, 7 rain, 8 evening, 9 photograph from space, 10 early work under a lamp
uniform int uTr;                   // going from one painting to the next: which way (-1 none), see TRANSITIONS
uniform float uTp, uTin;           // how far along, 0 to 1; and 1 while drawing the one arriving, 0 the one leaving
float gBlur = 0.0; vec2 gShift = vec2(0.0);

float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}

// things in the air, at three depths
float motes(vec2 p, float fall, float sway, float size, float keep){
  float sum = 0.0;
  for (int i = 0; i < 3; i++){
    float k = float(i), sc = 5.0 + k * 4.0;
    vec2 q = p * sc + vec2(sin(uT * 0.11 + k * 2.0 + p.y * 3.0) * sway, uT * fall * (1.0 - k * 0.22));
    vec2 id = floor(q), f = fract(q) - 0.5;
    float h = h21(id + k * 41.0);
    if (h < keep) continue;
    vec2 d = f - (vec2(h21(id + 3.0), h21(id + 9.0)) - 0.5) * 0.6 - vec2(sin(uT * 0.4 + h * 30.0), cos(uT * 0.3 + h * 17.0)) * 0.08;
    float r = size * (1.0 - k * 0.2);
    sum += smoothstep(r, r * 0.25, length(d)) * (1.0 - k * 0.25) * (0.75 + 0.25 * sin(uT * 0.7 + h * 50.0));
  }
  return sum;
}

void paint(){
  // the frame the painting hangs in, and this point's place in it
  vec2 lo = uBox.xy, hi = 1.0 - uBox.zw, room = max((hi - lo) * uRes, vec2(1.0));
  vec2 st = (gl_FragCoord.xy - lo * uRes) / room - gShift;
  float screen = room.x / room.y;
  float m = min(room.x, room.y);
  vec2 at = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y) * 2.0;

  // as painted: all of the canvas, still, its colours untouched, on a quiet wall
  vec2 pStill; vec3 wall, asPainted;
  {
    vec2 q = st - 0.5;
    if (screen > uAsp) q.x *= screen / uAsp; else q.y *= uAsp / screen;   // the whole canvas, never cut
    vec2 p = q * 1.012 + 0.5;
    vec2 e = min(p, 1.0 - p) * vec2(uAsp, 1.0);
    float out_ = max(0.0, -min(e.x, e.y));
    wall = vec3(0.052, 0.047, 0.044) * (1.0 + 0.35 * exp(-dot(at, at) * 0.5)) * (1.0 - 0.45 * exp(-out_ * 55.0));
    if (uBack > 0.5){                                                   // the wall takes the painting's own colours, softened (used for the video maker)
      float sa = uRes.x / uRes.y; vec2 cq = gl_FragCoord.xy / uRes - 0.5;
      vec2 cu = sa < uAsp ? vec2(cq.x * sa / uAsp, cq.y) : vec2(cq.x, cq.y * uAsp / sa);
      wall = textureLod(uPic, clamp(cu + 0.5, 0.0, 1.0), 5.0).rgb * 0.38 * (1.0 - 0.4 * exp(-out_ * 40.0)) + wall * 0.25;
    }
    asPainted = mix(wall, texture(uPic, clamp(p, 0.0, 1.0), gBlur).rgb, smoothstep(-0.0015, 0.0015, min(e.x, e.y)));
    pStill = p;
  }
  float a = clamp(uLive, 0.0, 1.0);                                     // 0 as painted, 1 alive; between, it wakes
  if (a < 0.001){ O = vec4(dusk(asPainted) + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0, 1.0); return; }

  if (uMood == 9){
    // a real photograph of the sky: nothing in it is bent and nothing is added; its bright places slowly swell and settle.
    // Alive, a slow camera comes near and goes over it, and a spiral galaxy turns the way its arms trail.
    vec2 q9 = pStill;
    vec3 around = wall;
    float soft9 = 0.0015;
    if (uCam.z > 0.0){
      vec2 d = (gl_FragCoord.xy - uAt.xy) / uCam.z;
      float cs = cos(uCam.w), sn = sin(uCam.w);
      d = mat2(cs, -sn, sn, cs) * d;                                    // looked up turned back, so it is seen turned on
      q9 = uCam.xy + d / vec2(uAsp, 1.0);
      soft9 = uAt.z;
      around = vec3(0.017, 0.018, 0.024);
    }
    vec2 e9 = min(q9, 1.0 - q9) * vec2(uAsp, 1.0);
    float seen = smoothstep(-0.0015, soft9, min(e9.x, e9.y));
    vec2 s9 = clamp(q9, 0.001, 0.999);
    vec3 pic = texture(uPic, s9, gBlur).rgb;
    vec3 glow = textureLod(uPic, s9, 3.5).rgb;
    float bright = smoothstep(0.08, 0.7, dot(pic, vec3(0.333)));
    float breath = 0.5 + 0.5 * sin(uT * 0.42 + noise(s9 * 3.0 + uSeed * 5.0) * 6.2832);
    vec3 lit = pic * (1.0 + (breath - 0.5) * 0.14 * bright) + glow * glow * (1.0 - pic) * breath * 0.2;
    vec3 col9 = mix(asPainted, mix(around, lit, seen), a);
    O = vec4(dusk(col9) + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0, 1.0); return;
  }

  if (uCam.z > 0.0){
    // a painting looked over closely: nothing in it moves; the eye comes slowly nearer, wanders a little, and steps back
    vec2 ql = uCam.xy + (gl_FragCoord.xy - uAt.xy) / uCam.z / vec2(uAsp, 1.0);
    vec2 el = min(ql, 1.0 - ql) * vec2(uAsp, 1.0);
    vec3 near = mix(wall, texture(uPic, clamp(ql, 0.001, 0.999), gBlur).rgb, smoothstep(-0.0015, uAt.z, min(el.x, el.y)));
    vec3 coll = mix(asPainted, near, a);
    O = vec4(dusk(coll) + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0, 1.0); return;
  }

  if (uMood == 10){
    // an early work by lamplight: nothing in it moves or bends; a wide warm light passes very slowly over it, with no flicker
    vec2 e10 = min(pStill, 1.0 - pStill) * vec2(uAsp, 1.0);
    float on10 = smoothstep(-0.0015, 0.0015, min(e10.x, e10.y));
    vec2 lp = vec2(0.5 + sin(uT * 0.085 + uSeed * 6.0) * 0.34, 0.6 + sin(uT * 0.057 + uSeed * 3.0) * 0.14);
    vec2 dl = (pStill - lp) * vec2(uAsp, 1.0);
    float lamp = exp(-dot(dl, dl) * 2.4);
    vec3 lit = asPainted * (0.74 + 0.36 * lamp) * mix(vec3(1.0), vec3(1.07, 0.99, 0.87), lamp);
    vec3 col10 = mix(asPainted, mix(wall * (1.0 + lamp * 0.5), lit, on10), a);
    O = vec4(dusk(col10) + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0, 1.0); return;
  }

  // living: the whole canvas stays in view, hung just as it was, on a soft ground of its own colours; the life is inside it
  vec2 drift = vec2(sin(uAge * 0.11 + uSeed * 6.0), sin(uAge * 0.083 + uSeed * 9.0) * 0.5) * 0.028;
  vec2 p = pStill;                                                     // never zoomed, in or out

  bool outdoor = uMood >= 2;
  // near and far move by different amounts
  float depth = outdoor ? smoothstep(uHorizon + 0.04, 0.0, p.y) : smoothstep(0.75, 0.1, length((p - 0.5) * vec2(1.0, 0.9))) * 0.6;
  if (uDeep > 0.5){
    // a real depth map: the eye sways a little from side to side, and near things slide past far ones
    vec2 eye = vec2(sin(uAge * 0.36 + uSeed * 6.0), sin(uAge * 0.27 + uSeed * 9.0) * 0.45) * (outdoor ? 0.024 : 0.016);
    vec2 q0 = p;
    for (int i = 0; i < 3; i++){                                        // step back to the point that lands here
      depth = texture(uDepth, clamp(p, 0.0, 1.0)).r;
      p = mix(p, q0 - eye * (depth - 0.45), 0.8);
    }
    // the edges of the canvas stay straight: the depth is felt inside them
    p = mix(q0, p, smoothstep(0.0, 0.11, min(min(q0.x, 1.0 - q0.x), min(q0.y, 1.0 - q0.y))));
    depth = texture(uDepth, clamp(p, 0.0, 1.0)).r;
  } else p -= drift * (depth - 0.3) * 0.9 * smoothstep(0.0, 0.11, min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y)));
  p = mix(pStill, p, a);                                               // the view moves over from the hung picture

  vec2 bend = vec2(0.0);
  vec3 c = textureLod(uPic, clamp(p, 0.0, 1.0), 2.5).rgb;              // the colour round about, to tell water and leaves
  if (outdoor){
    float below = smoothstep(uHorizon + 0.02, uHorizon - 0.06, p.y);
    float blue = smoothstep(-0.06, 0.08, c.b - c.r);
    float water = below * (uMood == 4 ? 0.45 + 0.55 * blue : (uMood == 5 ? 0.3 + 0.7 * blue : blue * 0.5));
    float far = 1.0 - smoothstep(0.0, uHorizon, p.y);
    float wave = sin(p.y * (210.0 - 120.0 * far) - uT * 1.35 + noise(p * vec2(9.0, 26.0) + uT * 0.16) * 5.0);
    bend += vec2(wave * 0.0055, sin(p.x * 34.0 + uT * 0.9 + p.y * 80.0) * 0.0022) * water * (0.45 + 0.75 * far);
    float leaf = smoothstep(0.0, 0.09, c.g - max(c.b, c.r * 0.92)) * (1.0 - water);
    bend += (vec2(noise(p * 17.0 + uT * 0.23), noise(p * 17.0 + 9.0 - uT * 0.19)) - 0.5) * 0.011 * leaf * (0.6 + 0.4 * sin(uT * 0.37 + p.x * 4.0));
    float sky = smoothstep(uHorizon + 0.02, uHorizon + 0.16, p.y) * smoothstep(0.34, 0.62, dot(c, vec3(0.33)));
    if (uDeep > 0.5) sky *= 1.0 - smoothstep(0.04, 0.16, depth);        // only what is truly far off drifts as cloud
    bend += (vec2(noise(p * vec2(3.0, 6.0) + vec2(uT * 0.085, 0.0)), noise(p * vec2(5.0, 7.0) - uT * 0.06)) - 0.5) * vec2(0.03, 0.01) * sky;
  }
  vec2 s = clamp(p + bend * a, 0.001, 0.999);
  vec3 col = texture(uPic, s, gBlur).rgb;
  vec2 e = min(p, 1.0 - p) * vec2(uAsp, 1.0);
  float inside = smoothstep(-0.0015, 0.0015, min(e.x, e.y));
  vec3 ground = textureLod(uPic, clamp((st - 0.5) * 0.55 + 0.5 + drift, 0.0, 1.0), 6.0).rgb;
  float shadow = exp(-max(0.0, -min(e.x, e.y)) * 26.0) * (1.0 - inside);
  col = mix(mix(wall, ground * 0.34 * (1.0 - 0.6 * shadow), a), col, inside);
  vec3 plain = col;                                                     // before light, snow and the rest

  // light moving over it, as through passing cloud or leaves
  float light = noise(st * vec2(screen, 1.0) * 1.7 + vec2(uT * 0.08, -uT * 0.028)) * 0.65 + noise(st * vec2(screen, 1.0) * 4.3 - uT * 0.09) * 0.35;
  col *= 1.0 + (light - 0.5) * (outdoor ? 0.3 : 0.16) * inside;
  if (uMood == 4 || uMood == 5){                                        // the sun catching the water
    float below = smoothstep(uHorizon, uHorizon - 0.1, p.y) * inside;
    float g = h21(floor(p * vec2(260.0 * uAsp, 620.0)) + floor(uT * 2.0 + h21(floor(p * 90.0)) * 6.0));
    col += vec3(1.0, 0.95, 0.8) * step(0.995, g) * smoothstep(0.4, 0.75, dot(col, vec3(0.33))) * below * 0.55;
  }
  vec2 air = at + drift * 2.0;
  if (uMood == 6) col += vec3(0.92, 0.95, 1.0) * motes(air, 0.45, 0.8, 0.075, 0.45) * 0.75;                       // snow
  else if (uMood == 7){ vec2 r = vec2(air.x * 46.0 + air.y * 5.0, air.y * 3.2 + uT * 2.6); float h = h21(floor(r));
    col += vec3(0.75, 0.82, 0.9) * step(0.86, h) * smoothstep(0.09, 0.0, abs(fract(r.x) - 0.5)) * smoothstep(0.0, 0.5, fract(r.y)) * 0.24; }   // fine rain
  else if (uMood == 3) col = mix(col, vec3(1.0, 0.86, 0.88), min(1.0, motes(air, 0.12, 1.4, 0.06, 0.8)) * 0.65);   // petals
  else if (uMood == 8) col += vec3(1.0, 0.82, 0.4) * motes(air, -0.05, 1.2, 0.05, 0.86) * 0.5;                     // fireflies
  else col += vec3(1.0, 0.93, 0.75) * motes(air, -0.05, 0.9, 0.038, outdoor ? 0.82 : 0.87) * 0.42;                 // dust in the light

  col *= 1.0 - 0.14 * smoothstep(0.9, 2.2, length(at));
  col = mix(plain, col, a);
  if (any(lessThan(st, vec2(0.0))) || any(greaterThan(st, vec2(1.0)))) col = mix(col, wall, a);
  float ring = 0.0;
  if (uTouch.z >= 0.0){ float d = distance(at, uTouch.xy); ring = exp(-pow((d - uTouch.z * 0.15) * 10.0, 2.0)) * smoothstep(0.0, 0.4, uTouch.z) * exp(-uTouch.z * 0.6); }
  col += vec3(1.0, 0.86, 0.6) * ring * 0.2 * a;
  col = dusk(col);
  O = vec4(col + (h21(gl_FragCoord.xy * 0.731) - 0.5) / 255.0, 1.0);
}

// TRANSITIONS, all soft and slow: 0 dissolve, 1 through the dark, 2 a wide slow wipe, 3 soft clouds where the one
// picture dissolves and the next appears, 4 a wide soft circle opening, 5 soft focus. No hard or ragged edge anywhere,
// nothing travels quickly, and none of them zooms.
float soft(float d, float p, float w){ float edge = mix(-w - 0.02, 1.0 + w + 0.02, p); return 1.0 - smoothstep(edge - w, edge + w, d); }
void main(){
  if (uTr < 0){ paint(); return; }
  float p = smoothstep(0.0, 1.0, uTp);
  if (uTr == 5) gBlur = 6.0 * (uTin > 0.5 ? 1.0 - p : p);
  paint();
  vec3 dark = vec3(0.030, 0.027, 0.025);
  if (uTr == 1) O.rgb = mix(dark, O.rgb, clamp(uTin > 0.5 ? p * 2.0 - 1.0 : 1.0 - p * 2.0, 0.0, 1.0));
  bool fade = uTr == 0 || uTr == 5;                        // the plain fades: the old one is already leaving as the new one comes
  if (uTin < 0.5){ if (fade) O.rgb = mix(O.rgb, dark, smoothstep(0.0, 0.75, p)); return; }
  vec2 v = gl_FragCoord.xy / uRes, wide = vec2(uRes.x / uRes.y, 1.0);
  float a = smoothstep(0.2, 1.0, p);
  if (uTr == 1) a = step(0.5, p);                          // both are dark at that moment
  else if (uTr == 2) a = soft(v.x, p, 0.4);
  else if (uTr == 3) a = soft(noise(v * wide * 5.0 + uSeed * 9.0) * 0.6 + noise(v * wide * 13.0) * 0.4, p, 0.6);
  else if (uTr == 4) a = soft(length((v - 0.5) * wide) / length(wide * 0.5), p, 0.4);
  O.a = a;
}`;

const MOODS = ['figure', 'still', 'land', 'garden', 'sea', 'river', 'snow', 'rain', 'evening', 'sky', 'lamp'];

// where the sky meets the land, guessed from a small copy of the picture: the sharpest change of colour, row to row
export function horizonOf(img) {
  const c = document.createElement('canvas'); c.width = 48; c.height = 64;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 48, 64);
  const d = g.getImageData(0, 0, 48, 64).data, rows = [];
  for (let y = 0; y < 64; y++) { const s = [0, 0, 0]; for (let x = 0; x < 48; x++) for (let i = 0; i < 3; i++) s[i] += d[(y * 48 + x) * 4 + i] / 48; rows.push(s); }
  let best = 0.5, most = 0;
  for (let y = 13; y < 45; y++) {
    let diff = 0;
    for (let i = 0; i < 3; i++) { let above = 0, below = 0; for (let k = 1; k <= 5; k++) { above += rows[y - k][i] / 5; below += rows[y + k - 1][i] / 5; } diff += Math.abs(above - below); }
    if (diff > most) { most = diff; best = 1 - y / 64; }           // measured from the bottom, as the drawing does
  }
  return best;
}

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes;
uniform float uT, uGlow;
uniform vec4 uA, uLayA, uShA;   // (fold, scale, seed), (weave, lace, petals, beads), (lobes, point, facets, twist)
uniform vec3 uCA[5];
#define TAU 6.28318530718

vec3 ramp(vec3 C[5], float x){
  x = fract(x) * 6.0;                     // out and back through the colours, so there is never a hard seam
  if (x > 3.0) x = 6.0 - x;
  int i = int(min(floor(x), 2.0)); float f = smoothstep(0.0, 1.0, x - float(i));
  return mix(C[i], C[i + 1], f);
}
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float wedge(float a, float n){ float s = TAU / n; return abs(mod(a, s) - s * 0.5); }
` + EXTRA + `
float ink(float d, float w, float px){ return 1.0 - smoothstep(w, w + px * 1.5, abs(d)); }

vec3 mandala(vec2 uv, vec4 cfg, vec4 lay, vec4 sh, vec3 C[5], float px){
  float n = cfg.x, seed = cfg.z;
  float r = length(uv), ang = atan(uv.y, uv.x);
  float turn = uT * TAU / 900.0;                               // one full turn in fifteen minutes
  float a = wedge(ang + turn + sh.w * r * (1.0 + 0.3 * sin(uT / 113.0)), n);
  vec2 p = r * vec2(cos(a), sin(a));
  float half_ = 3.14159265 / n;
  float t = a / half_;                                          // 0 on one mirror, 1 on the other

  vec3 col = mix(C[1] * 0.55, C[0], smoothstep(0.0, 1.25, r));

  // weave: overlapping scallops in rings that drift outward, like lace
  float lobe = sh.x * pow(abs(cos(t * 1.5707963)), 1.0 + 2.0 * sh.y) * (1.0 + 0.25 * sin(uT / 67.0));
  float u = log(r * (1.0 + lobe) + 0.06) * cfg.y - uT / 75.0;
  float row = floor(u);
  float across = max(1.0, floor(n / 9.0) + 1.0);
  float v = t * across + 0.5 * mod(row, 2.0);
  vec2 q = vec2(fract(v) - 0.5, fract(u));
  float d = mix(length(q * vec2(1.0, 0.9)), (abs(q.x) + abs(q.y) * 0.9) * 0.86, sh.y);
  float fw = px * cfg.y / (r + 0.06);                            // how much of a scallop one pixel covers
  float fine = clamp(1.0 - fw * 7.0, 0.0, 1.0);
  float arcs = 0.5 + 0.5 * cos(d * TAU * 4.0 - uT * 0.05);
  vec3 scal = ramp(C, row * 0.137 + d * 0.45 + seed + uT / 420.0);
  scal = mix(scal, C[4] * (0.8 + 0.5 * arcs), 0.62 * smoothstep(0.5, 1.0, cos(row * 2.0944 + d * 5.0 + seed * 6.0 + uT / 140.0)));   // jewel bands
  float cover = smoothstep(0.62, 0.55, d);
  col = mix(col, ramp(C, row * 0.137 + 0.55 + seed) * 0.34, (1.0 - cover) * lay.x * 0.7);    // the ground between the scallops
  col = mix(col, scal * (0.5 + 0.7 * mix(0.5, arcs, fine)), cover * lay.x * 0.88);
  col += C[3] * ink(d - 0.56, 0.008, fw) * 0.28 * lay.x * fine;
  col += C[2] * ink(d - 0.14 - 0.03 * sin(uT / 23.0 + row), 0.035, fw) * 0.35 * lay.x * fine;

  // lace: a folding fractal that opens and closes over minutes
  vec2 z = p * (1.7 + 0.1 * sin(uT / 97.0));
  vec2 c = vec2(0.86 + 0.07 * sin(uT / 71.0 + seed * 9.0), 0.58 + 0.07 * sin(uT / 89.0 + seed * 17.0));
  float thread = 0.0, tint = 0.0;
  for (int i = 0; i < 5; i++){
    z = abs(z) / clamp(dot(z, z), 0.22, 3.0) - c;
    float m = exp(-22.0 * abs(length(z) - 0.62));
    thread += m * (1.0 - float(i) * 0.14);
    tint += m * float(i);
  }
  thread = thread / (1.0 + thread);
  col += mix(ramp(C, 0.35 + tint * 0.09 + seed + uT / 300.0), C[4] * 1.5, clamp(tint * 0.22, 0.0, 0.75)) * thread * lay.y * 0.8 * smoothstep(0.05, 0.3, r);

  // facets: mirrors within mirrors make a slowly shifting stained glass with fine gold leading
  vec2 g = p; float id = 0.0, lead = 0.0;
  for (int i = 0; i < 4; i++){
    float k = float(i);
    g -= vec2(0.31, 0.11) * (1.0 - k * 0.19) * (1.0 + 0.16 * sin(uT / 83.0 + k * 2.0 + seed * 11.0));
    id += step(0.0, g.x) * (k + 1.0) + step(0.0, g.y) * (k + 2.0) * 1.7;
    g = abs(g) * rot(0.55 + 0.47 * k + 0.09 * sin(uT / 101.0 + k));
    lead += ink(min(g.x, g.y), 0.0011, px) * (1.0 - k * 0.17);
  }
  float reach = smoothstep(0.07, 0.3, r) * (1.0 - 0.45 * smoothstep(0.9, 1.6, r));
  col = mix(col, mix(ramp(C, id * 0.093 + seed + uT / 520.0), C[4], step(0.7, fract(id * 0.311))) * 0.95, sh.z * 0.4 * reach);
  col += C[3] * lead * sh.z * 0.2 * reach;
  col = mix(col, C[4], smoothstep(0.075, 0.02, length(g - vec2(0.09, 0.09))) * sh.z * 0.5 * reach);   // jewels

  // petals: rings of petals, each ring turning very slowly against the next
  for (int i = 4; i >= 0; i--){
    float k = float(i);
    float m = n * (i < 2 ? 0.5 : 1.0);
    float dir = mod(k, 2.0) < 0.5 ? 1.0 : -1.0;
    float s = TAU / m;
    float pt = abs(mod(ang + dir * uT * TAU / 640.0 + k * 0.37, s) - s * 0.5) / (s * 0.5);
    float base = 0.11 + 0.19 * k + 0.012 * sin(uT / 31.0 + k * 1.7);
    float edge = base + (0.07 + 0.012 * k) * pow(max(1.0 - pt * pt, 0.0), 0.7);
    float e = r - edge;
    float inside = smoothstep(px, -px, e) * smoothstep(base - 0.05, base + 0.02, r);
    col = mix(col, ramp(C, k * 0.21 + seed + (r - base) * 2.2) * 0.75, inside * lay.z * 0.34);
    col += C[3] * (ink(e, 0.0022, px) * 0.5 + exp(-abs(e) * 90.0) * 0.1) * lay.z;
    col += C[2] * ink(e + 0.022 + 0.008 * pt, 0.0012, px) * 0.45 * lay.z;
  }

  // beads: strings of small soft lights
  for (int i = 0; i < 4; i++){
    float k = float(i);
    float rb = 0.205 + 0.19 * k + 0.008 * sin(uT / 19.0 + k);
    float count = n * (2.0 + k);
    float s = TAU / count;
    float off = mod(ang + (mod(k, 2.0) < 0.5 ? -1.0 : 1.0) * uT * TAU / 800.0, s) - s * 0.5;
    float bd = length(vec2(off * r, r - rb));
    float size = 0.0065 + 0.0016 * k;
    float lit = 0.7 + 0.3 * sin(uT / 13.0 + k * 2.1);
    col += (mix(C[3], C[4] * 1.6, mod(k, 2.0)) * smoothstep(size + px * 1.5, size - px, bd) * 0.8 + C[2] * exp(-bd * 70.0) * 0.16) * lit * lay.w;
  }

  // heart of the flower
  float star = 0.05 + 0.014 * cos(wedge(ang - turn * 2.0, n) * n) + 0.004 * sin(uT / 11.0);
  col = mix(col, C[1], smoothstep(px, -px, r - star) * 0.7);
  col += C[3] * (ink(r - star, 0.002, px) * 0.8 + exp(-r * r * 420.0) * 0.7) + C[2] * exp(-r * 9.0) * 0.16;
  return col;
}

void main(){
  float m = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / m * 2.0;
  float px = 2.0 / m;
  vec2 at = uv;
  uv *= uZoom * (1.0 - 0.012 * sin(uT / 1.9));                   // a slow breath, or yours
  vec3 col = mandala(uv, uA, uLayA, uShA, uCA, px);
  float r = length(uv);
  col *= 1.0 - 0.55 * smoothstep(0.75, 2.0, r);                  // soft dark edges
  col = col * 1.45 / (1.0 + col * 0.55);
  col = max(mix(vec3(dot(col, vec3(0.3, 0.6, 0.1))), col, 1.22), 0.0);   // jewel colours, still soft
  col = dusk(col * (0.96 + uGlow * 0.12) + touched(at, uA.x));
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // no banding
  O = vec4(col, 1.0);
}`;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// the ways one painting gives way to the next, dealt in a shuffled round so none repeats until all have had a turn
const WAYS = 6;
// the two busiest places of a picture (most change from dot to dot), away from its edges, as points from the bottom left
function detailSpots(img) {
  try {
    const N = 48, C = 6, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, N, N);
    const d = x.getImageData(0, 0, N, N).data, v = (i, j) => { const p = (j * N + i) * 4; return d[p] * 0.3 + d[p + 1] * 0.6 + d[p + 2] * 0.1; };
    const cells = [];
    for (let cy = 1; cy < C + 1; cy++) for (let cx = 1; cx < C + 1; cx++) {
      let sum = 0;
      for (let j = cy * C; j < cy * C + C; j++) for (let i = cx * C; i < cx * C + C; i++) sum += Math.abs(v(i, j) - v(i - 1, j)) + Math.abs(v(i, j) - v(i, j - 1));
      cells.push({ sum, at: [(cx * C + C / 2) / N, 1 - (cy * C + C / 2) / N] });
    }
    cells.sort((a, b) => b.sum - a.sum);
    const first = cells[0].at, second = (cells.find((o) => Math.hypot(o.at[0] - first[0], o.at[1] - first[1]) > 0.3) || cells[1]).at;
    return [first, second];
  } catch (e) { return [[0.4, 0.55], [0.62, 0.42]]; }
}

export class Kaleido {
  constructor(after) {
    this.on = false; this.current = null; this.from = null; this.mix = 1; this.t = Math.random() * 3000; this.glow = 0;
    this.travel = 7 + Math.random() * 50; this.changedAt = -100;
    this.dusk = 0; this.zoom = 1; this.touch = null; this.melt = 6; this.mirror = null; this.overlay = null;
    this.swell = null; this.fog = new Fog(); this.photo = null; this.tex = {};
    this.live = false; this.box = { l: 0, b: 0, r: 0, t: 0 };
    const cv = document.createElement('canvas');
    cv.id = 'kaleido'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;visibility:hidden;transition:opacity 4s ease,visibility 0s linear 4s';
    after.insertAdjacentElement('afterend', cv);
    this.cv = cv; this.gl = null; this.progs = {};
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; this.progs = {}; this.tex = {}; });
    cv.addEventListener('webglcontextrestored', () => this._init());
  }

  _init() {
    const gl = this.cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    gl.bindVertexArray(gl.createVertexArray());
    this.gl = gl;
    return true;
  }

  // a picture handed to the graphics card; made once, filled again when its source changes
  _texture(name, unit, source, fill, mipmaps) {
    const gl = this.gl;
    let t = this.tex[name];
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (!t) {
      t = this.tex[name] = { id: gl.createTexture(), of: null };
      gl.bindTexture(gl.TEXTURE_2D, t.id);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      fill = true;
    } else gl.bindTexture(gl.TEXTURE_2D, t.id);
    if (fill || t.of !== source) {
      t.of = source;
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    }
  }

  // each family has its own program, made the first time it is asked for
  _program(kind) {
    if (kind in this.progs) return this.progs[kind];
    const gl = this.gl;
    const sh = (type, src) => {
      const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x);
      if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn('kaleidoscope shader', kind, gl.getShaderInfoLog(x));
      return x;
    };
    const pg = gl.createProgram();
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, { mandala: FS, rain: RAIN, journey: GLIDE, painting: PAINT }[kind])); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { console.warn('kaleidoscope link', kind, gl.getProgramInfoLog(pg)); return (this.progs[kind] = null); }
    const u = {};
    ['uRes', 'uT', 'uGlow', 'uA', 'uLayA', 'uShA', 'uCA', 'uCB', 'uFold', 'uDrift', 'uTravel', 'uSince', 'uOA', 'uOB', 'uDusk', 'uTr', 'uTp', 'uTin', 'uZoom', 'uTouch', 'uMask', 'uPhoto', 'uPhotoAsp', 'uPic', 'uDepth', 'uCam', 'uAt', 'uDeep', 'uAsp', 'uAge', 'uSeed', 'uHorizon', 'uMood', 'uLive', 'uBox', 'uBack'].forEach((k) => { u[k] = gl.getUniformLocation(pg, k); });
    return (this.progs[kind] = { pg, u });
  }

  // paintings are large: hold only the one showing and the one it is melting from
  _drop(...keep) {
    const want = keep.flatMap((k) => [`pic-${k.id}`, `pic-${k.id}#d`]);
    for (const name of Object.keys(this.tex)) {
      if (name.startsWith('pic-') && !want.includes(name)) { this.gl.deleteTexture(this.tex[name].id); delete this.tex[name]; }
    }
  }

  // k is one of KALEIDOS, RAINS, JOURNEY or a painting; returns false where the device cannot draw it
  show(k, arrive) {
    if (!this.gl && !this._init()) return false;
    const kind = k.kind || 'mandala';
    if (!this._program(kind)) return false;
    if (this.current !== k) {
      const was = this.on && this.current ? this.current : k;
      this.from = was; this.current = k;
      if (kind === 'painting') { k.since = performance.now(); k.spun = 0; k.spunAt = 0; k.pan = 0; }
      this._drop(was, k);
      if (arrive && kind === 'journey' && was.kind === 'journey' && was !== k) { this.mix = 1; this.changedAt = this.travel; }   // moving on by itself: the new chapter arrives from the distance
      else { this.mix = was === k ? 1 : 0; this.changedAt = -100; }                                                              // chosen by hand: one melts into the next
      if (kind === 'painting') {                                                                                             // a painting arrives in a few seconds, never half a minute
        this.melt = arrive ? 7 : 4.5;                 // unhurried: longer still when the gallery moves on by itself
        if (was !== k) this.trans = this._way();
      }
    }
    if (!this.on) { this.on = true; this.shownAt = performance.now(); }
    clearTimeout(this._off);
    this.cv.style.transition = 'opacity 4s ease';
    this.cv.style.visibility = 'visible';
    this.frame(0.05, true);
    this.cv.style.opacity = '1';
    return true;
  }

  _way() {
    if (!this.ways || !this.ways.length) {
      this.ways = [...Array(WAYS).keys()];
      const r = crypto.getRandomValues(new Uint32Array(WAYS));
      for (let i = WAYS - 1; i > 0; i--) { const j = r[i] % (i + 1); [this.ways[i], this.ways[j]] = [this.ways[j], this.ways[i]]; }
    }
    return this.ways.pop();
  }

  hide() {
    if (!this.on) return;
    this.on = false;
    this.cv.style.transition = 'opacity 4s ease,visibility 0s linear 4s';
    this.cv.style.opacity = '0'; this.cv.style.visibility = 'hidden';
  }

  // true once it fully covers what is underneath, so that need not be drawn
  get covering() { return this.on && performance.now() - this.shownAt > 4200; }

  // Where the slow camera is over a photograph from space. It sets off from the whole picture and takes nine seconds to
  // come near; then it zooms in and out (a minute and a half each round) and pans to and fro, never faster than a drift.
  _camera(k, w, h) {
    if (!(+this.live > 0)) { k.spun = 0; k.spunAt = 0; k.pan = 0; return null; }
    const now = performance.now(), dt = Math.min(0.1, (now - (k.spunAt || now)) / 1000);
    k.spun = (k.spun || 0) + dt; k.spunAt = now;
    const t = k.spun, dpr = w / Math.max(1, this.cv.clientWidth);
    const asp = k.img.width / k.img.height, b = this.box;
    const roomW = Math.max(1, w * (1 - b.l - b.r)), roomH = Math.max(1, h * (1 - b.b - b.t));
    const fit = Math.min(roomW / asp, roomH) / 1.012, sharp = k.img.height * 1.8;      // never stretched far past its own detail
    const breathe = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 240);          // in and out once in four minutes
    let near, base, x = 0.5, y = 0.5, turn = 0, soft = 0.012;
    if (k.spin) {                                              // turning: the core in the middle, one turn in fifteen minutes
      const reach = Math.min(Math.min(k.spin.x, 1 - k.spin.x) * asp, Math.min(k.spin.y, 1 - k.spin.y));
      base = Math.min(Math.max((0.39 * Math.hypot(w, h)) / reach, fit * 1.25), Math.max(fit * 1.25, sharp));
      near = base * (1 + 0.18 * breathe);
      x = k.spin.x; y = k.spin.y; turn = k.spin.dir * ((2 * Math.PI) / 900) * ((t * t) / (t + 20)); soft = 0.16;
    } else {                                                   // the others: fill the screen, then pan over what lies beyond it
      const cover = Math.max(w / asp, h);
      base = Math.min(cover * 1.08, Math.max(cover * 1.02, sharp));
      near = Math.min(cover * (1.08 + 0.18 * breathe), Math.max(cover * 1.02, sharp));
      const ax = Math.max(0, 0.5 - w / (2 * near * asp) - 0.004), ay = Math.max(0, 0.5 - h / (2 * near) - 0.004);
      const far = Math.max(ax * asp, ay) * near;
      const period = Math.max(300, (2 * Math.PI * far) / (5 * dpr));                   // at most about 5 points a second
      k.pan = (k.pan || 0) + dt / period;
      x = 0.5 + ax * Math.sin(2 * Math.PI * k.pan); y = 0.5 + ay * Math.sin(2 * Math.PI * k.pan * 0.8);
    }
    // Drawing near takes longer the further there is to come (1 to 3 min), so the edges of the screen never hurry.
    const span = Math.min(180, Math.max(60, (0.1 * Math.hypot(w, h) * Math.log(Math.max(1, base / fit))) / dpr));
    const g0 = Math.min(1, t / span), g = g0 * g0 * (3 - 2 * g0), mix = (p, q) => p + (q - p) * g;
    return { x: mix(0.5, x), y: mix(0.5, y), s: fit * Math.pow(near / fit, g), turn, soft: mix(0.0015, soft),
      ax: mix(b.l * w + roomW / 2, w / 2), ay: mix(b.b * h + roomH / 2, h / 2) };
  }

  // Where the eye is over a painting looked at closely. A round takes a minute: whole for a moment, twenty seconds drawing
  // near a detail, a slow drift to one side, twenty seconds stepping back. The details are the busiest parts of the canvas.
  _look(k, w, h) {
    if (!(+this.live > 0)) { k.looked = 0; k.lookAt = 0; return null; }
    const now = performance.now();
    k.looked = (k.looked || 0) + Math.min(0.1, (now - (k.lookAt || now)) / 1000); k.lookAt = now;
    const round = Math.floor(k.looked / 64), t = k.looked % 64, spots = k.spots || (k.spots = detailSpots(k.img));
    const asp = k.img.width / k.img.height, b = this.box;
    const roomW = Math.max(1, w * (1 - b.l - b.r)), roomH = Math.max(1, h * (1 - b.b - b.t));
    const fit = Math.min(roomW / asp, roomH) / 1.012;
    const near = fit * Math.min(1.7, Math.max(1.25, (k.img.height * 1.5) / fit));      // close, but not past the picture's own detail
    const ease = (p) => { const q = Math.min(1, Math.max(0, p)); return q * q * q * (q * (q * 6 - 15) + 10); };
    const g = t < 36 ? ease((t - 2) / 20) : 1 - ease((t - 36) / 22);
    const s = fit * Math.pow(near / fit, g), mix = (p, q) => p + (q - p) * g;
    const from = spots[round % spots.length], to = spots[(round + 1) % spots.length], drift = 0.35 * ease((t - 12) / 40);
    // no further toward an edge than keeps the picture filling what it can of the screen
    const hold = (v, half) => (half >= 0.5 ? 0.5 : Math.min(1 - half, Math.max(half, v)));
    const x = hold(from[0] + (to[0] - from[0]) * drift, w / (2 * s * asp)), y = hold(from[1] + (to[1] - from[1]) * drift, h / (2 * s));
    return { x: mix(0.5, x), y: mix(0.5, y), s, turn: 0, soft: 0.0015, ax: mix(b.l * w + roomW / 2, w / 2), ay: mix(b.b * h + roomH / 2, h / 2) };
  }

  _draw(k, w, h, way = -1, along = 0, arriving = 1) {
    const P = this._program(k.kind || 'mandala'); if (!P) return;
    const gl = this.gl, u = P.u;
    gl.useProgram(P.pg);
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uGlow, this.glow);
    gl.uniform1f(u.uDusk, this.dusk); gl.uniform1f(u.uZoom, this.zoom);
    const tc = this.touch; gl.uniform3f(u.uTouch, tc ? tc.x : 0, tc ? tc.y : 0, tc ? tc.age : -1);
    if (!k.kind) {
      gl.uniform4f(u.uA, k.fold, k.scale, k.seed ?? (Math.max(0, KALEIDOS.indexOf(k)) * 0.173) % 1, 0);
      gl.uniform4f(u.uLayA, k.weave, k.lace, k.petals, k.beads);
      gl.uniform4fv(u.uShA, k.shape);
      gl.uniform3fv(u.uCA, k.col.flatMap(rgb));
    } else if (k.kind === 'painting') {
      this._texture(`pic-${k.id}`, 2, k.img, false, true);
      gl.uniform1i(u.uPic, 2); gl.uniform1f(u.uAsp, k.img.width / k.img.height);
      if (k.depth) this._texture(`pic-${k.id}#d`, 3, k.depth, false, false);
      gl.uniform1i(u.uDepth, 3); gl.uniform1f(u.uDeep, k.depth ? 1 : 0);
      gl.uniform1f(u.uAge, (performance.now() - k.since) / 1000); gl.uniform1f(u.uSeed, k.seed);
      gl.uniform1f(u.uHorizon, k.horizon); gl.uniform1i(u.uMood, MOODS.indexOf(k.mood));
      gl.uniform1i(u.uTr, way); gl.uniform1f(u.uTp, along); gl.uniform1f(u.uTin, arriving);
      const cam = this.noSpin ? null : k.sky ? this._camera(k, w, h) : k.look ? this._look(k, w, h) : null;
      gl.uniform4f(u.uCam, cam ? cam.x : 0.5, cam ? cam.y : 0.5, cam ? cam.s : 0, cam ? cam.turn : 0);
      gl.uniform3f(u.uAt, cam ? cam.ax : 0, cam ? cam.ay : 0, cam ? cam.soft : 0.0015);
      gl.uniform1f(u.uLive, +this.live || 0); gl.uniform1f(u.uBack, this.back ? 1 : 0); gl.uniform4f(u.uBox, this.box.l, this.box.b, this.box.r, this.box.t);
    } else if (k.kind === 'rain') {
      gl.uniform1f(u.uFold, k.fold); gl.uniform1f(u.uDrift, k.drift);
      const pic = k.photo ? this.photo : null;
      this._texture('mask', 0, this.fog.cv, this.fog.dirty); this.fog.dirty = false;
      this._texture('photo', 1, pic, false, true);
      gl.uniform1i(u.uMask, 0); gl.uniform1i(u.uPhoto, 1); gl.uniform1f(u.uPhotoAsp, pic ? pic.width / pic.height : 0);
      gl.uniform3fv(u.uCA, k.col.flatMap(rgb));
    } else {
      const a = this.from && this.from.kind === 'journey' ? this.from : k;
      gl.uniform1f(u.uTravel, this.travel % 14000); gl.uniform1f(u.uSince, Math.min(100, this.travel - this.changedAt));
      gl.uniform3fv(u.uCA, a.col.flatMap(rgb)); gl.uniform3fv(u.uCB, k.col.flatMap(rgb));
      gl.uniform4fv(u.uOA, a.orn); gl.uniform4fv(u.uOB, k.orn);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // true while a painting hangs exactly as painted, with nothing moving
  get still() { return !!this.current && this.current.kind === 'painting' && this.mix >= 1 && !this.live && !this.mirror; }

  frame(dt, force, level = 0, calm = false) {
    const gl = this.gl; if (!gl || !this.current) return;
    this._acc = (this._acc || 0) + dt;
    if (!force && this._acc < 1 / 31) return;                       // thirty frames a second is plenty for something this slow
    const step = Math.min(this._acc, 0.1); this._acc = 0;
    const pace = calm ? 0.35 : 1;
    this.t += step * pace;
    const sw = this.swell;                                          // breathing with you: quicker as the breath fills, slower as it leaves
    this.travel += step * pace / 9 * (sw == null ? 1 : 0.45 + 1.1 * sw);   // a new gate every nine seconds
    if (this.current.kind === 'rain') { this.fog.fit(); this.fog.step(step); }
    this.mix = Math.min(1, this.mix + step / this.melt);
    if (this.touch && (this.touch.age += step) > 9) this.touch = null;
    this.glow += (Math.min(1, level + (sw || 0) * 0.5) - this.glow) * Math.min(1, step * 0.8);
    const fine = this.current.kind === 'painting', dpr = Math.min(window.devicePixelRatio || 1, fine ? 2 : 1.5);
    let w = Math.round(this.cv.clientWidth * dpr), h = Math.round(this.cv.clientHeight * dpr);
    const shrink = Math.min(1, Math.sqrt((fine ? (this.mirror ? 2100000 : 8300000) : 1700000) / Math.max(1, w * h)));
    w = Math.max(2, Math.round(w * shrink)); h = Math.max(2, Math.round(h * shrink));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    // a painting shown as painted does not change from one frame to the next: draw it once, then only when something about it does
    if (this.still) {
      const b = this.box, sig = [this.current.id, w, h, this.dusk.toFixed(4), this.zoom.toFixed(4), b.l.toFixed(4), b.b.toFixed(4), b.r.toFixed(4), b.t.toFixed(4), this.back ? 1 : 0, !!this.current.depth].join('|');
      if (!force && sig === this._sig) return;
      this._sig = sig;
    } else this._sig = '';
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    if (this.mix >= 1 || this.from === this.current) this._draw(this.current, w, h);
    else if (this.current.kind === 'painting' && this.from.kind === 'painting') {
      const way = calm ? 0 : this.trans || 0;                        // Reduce motion: the plain dissolve only
      this._draw(this.from, w, h, way, this.mix, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this._draw(this.current, w, h, way, this.mix, 1);
    } else {
      this._draw(this.from, w, h);
      gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, this.mix); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
      this._draw(this.current, w, h);
    }
    if (this.mirror) {                                              // copied at once, while the drawing is still there
      const m = this.mirror;
      if (m.width !== w || m.height !== h) { m.width = w; m.height = h; }
      const g = m.getContext('2d'); g.drawImage(this.cv, 0, 0);
      if (this.overlay) this.overlay(g, w, h, this.safe);
    }
  }

  // a second canvas that carries the picture and its words, for saving videos
  record(on, safe) {
    this.safe = safe;
    this.mirror = on ? document.createElement('canvas') : null;
    if (on) this.frame(0.05, true);
    return this.mirror;
  }
}
