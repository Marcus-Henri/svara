// Original vector lotus yantras for the seven chakras (drawn here, not copied).
// Petal counts and inner figures follow the Sat-Chakra-Nirupana tradition:
//   Muladhara   4 petals, a square holding a downward triangle
//   Svadhisthana 6 petals, a circle holding a crescent moon
//   Manipura    10 petals, a downward triangle
//   Anahata     12 petals, a hexagram (two interlaced triangles)
//   Vishuddha   16 petals, a circle holding a downward triangle
//   Ajna         2 petals, a circle holding a downward triangle
//   Sahasrara   1000 petals, drawn as rings of petals around a still centre

const FONT = "'Noto Sans Devanagari','Nirmala UI','Kohinoor Devanagari','Mangal',serif";
const DEFAULTS = { bija_deva: '', petal_n: 12, petal_draw: 12, bija: '', name: 'Chakra' };

function petalPath(r0, r1, w) {
  const m1 = r0 + (r1 - r0) * 0.28, m2 = r0 + (r1 - r0) * 0.72;
  return `M0,${-r0} C${w},${-m1} ${w},${-m2} 0,${-r1} C${-w},${-m2} ${-w},${-m1} 0,${-r0} Z`;
}
function ring(n, r0, r1, rot, fillA, sw) {
  const circ = 2 * Math.PI * ((r0 + r1) / 2 * 0.62);
  const w = Math.max(2.2, Math.min(10, (circ / n) * 0.46));
  const d = petalPath(r0, r1, w);
  let out = '';
  for (let k = 0; k < n; k++) {
    const a = rot + (360 / n) * k;
    out += `<path d="${d}" transform="rotate(${a.toFixed(2)})" fill="currentColor" fill-opacity="${fillA}" stroke="currentColor" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  return out;
}
const tri = (r, down) => { const s = down ? 1 : -1; return `M0,${s * r} L${(r * 0.866).toFixed(2)},${(-s * r * 0.5).toFixed(2)} L${(-r * 0.866).toFixed(2)},${(-s * r * 0.5).toFixed(2)} Z`; };

// The Svara lotus: twelve petals with a fine inner line, the same shape as the logo. Used wherever the lotus stands
// for Svara itself; the chakra symbols keep their own traditional petal counts.
export function brandLotusSVG(size = 600) {
  const petal = (r0, r1, w, deg) => {
    const L = r1 - r0, h = w / 2, R = ((h * h + L * L / 4) / (2 * h)).toFixed(2), a = deg * Math.PI / 180;
    const at = (r) => `${(r * Math.sin(a)).toFixed(2)},${(-r * Math.cos(a)).toFixed(2)}`;
    return `M${at(r0)}A${R},${R} 0 0 1 ${at(r1)}A${R},${R} 0 0 1 ${at(r0)}Z`;
  };
  let out = '';
  for (let k = 0; k < 12; k++) {
    out += `<path d="${petal(19.5, 46.5, 10.4, k * 30)}" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="0.85" stroke-linejoin="round"/>`;
    out += `<path d="${petal(21.6, 44.4, 7.8, k * 30)}" fill="none" stroke="currentColor" stroke-width="0.42" stroke-linejoin="round"/>`;
  }
  return `<svg class="chakra-sym" viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${out}</svg>`;
}

/**
 * chakraSVG(c, size, opts)
 *   c    chakra record from lore.json (petal_n, petal_draw, bija_deva, ...)
 *   opts.text  draw the Devanagari seed syllable in the centre (default true)
 *   opts.bold  heavier line weight, for tiny icons such as the orbs
 */
export function chakraSVG(c, size = 96, opts = {}) {
  c = { ...DEFAULTS, ...c };
  const text = opts.text !== false, k = opts.bold ? 1.7 : 1;
  const sw = 1.3 * k;
  const n = c.petal_draw, idx = c.petal_n;
  let petals;
  if (n === 2) petals = ring(2, 11, 47, 90, 0.22, 1.4 * k);
  else if (n >= 24) petals = ring(24, 25, 48, 0, 0.12, 0.9 * k) + ring(12, 19, 39, 15, 0.22, 1.1 * k);
  else petals = ring(n, 19, 47, 0, 0.2, sw);

  const so = text ? 0.7 : 1;                              // inner figure opacity: softer when it sits behind a syllable
  const st = `fill="none" stroke="currentColor" stroke-opacity="${so}" stroke-width="${sw}" stroke-linejoin="round"`;
  let inner = '';
  if (!opts.petalsOnly) {
    if (idx === 4) inner = `<rect x="-12.5" y="-12.5" width="25" height="25" ${st}/><path d="${tri(9, true)}" ${st}/>`;
    else if (idx === 6) inner = `<circle r="14" ${st}/><path d="M-8,-2 A8.5,8.5 0 1 0 8,-2 A9.5,9.5 0 0 1 -8,-2 Z" fill="currentColor" fill-opacity="${text ? 0.3 : 0.7}" stroke="currentColor" stroke-width="${sw * 0.8}"/>`;
    else if (idx === 10) inner = `<path d="${tri(14, true)}" ${st}/>`;
    else if (idx === 12) inner = `<path d="${tri(14, false)}" ${st}/><path d="${tri(14, true)}" ${st}/>`;
    else if (idx === 16) inner = `<circle r="14" ${st}/><path d="${tri(10, true)}" ${st}/>`;
    else if (idx === 2) inner = `<circle r="14" ${st}/><path d="${tri(9, true)}" ${st}/>`;
    else inner = `<circle r="14" ${st}/><circle r="9" ${st} stroke-opacity="${so * 0.7}"/><circle r="4" fill="currentColor" fill-opacity="${text ? 0 : 0.8}" stroke="none"/>`;
  }

  const fs = idx === 1000 ? 15 : 13;
  const label = text && c.bija_deva
    ? `<text x="0" y="${(fs * 0.34).toFixed(1)}" text-anchor="middle" font-size="${fs}" fill="currentColor" font-family="${FONT}" font-weight="600">${c.bija_deva}</text>` : '';
  const aria = text ? `role="img" aria-label="${c.name} chakra symbol: ${c.petal_n} petals, seed sound ${c.bija}"` : 'aria-hidden="true"';
  return `<svg class="chakra-sym" viewBox="-50 -50 100 100" width="${size}" height="${size}" ${aria}>${petals}${inner}${label}</svg>`;
}

// Static facts used by the orbs, before the lore file has loaded.
export const ORB_FACTS = [
  { petal_n: 4, petal_draw: 4 }, { petal_n: 6, petal_draw: 6 }, { petal_n: 10, petal_draw: 10 },
  { petal_n: 12, petal_draw: 12 }, { petal_n: 16, petal_draw: 16 }, { petal_n: 2, petal_draw: 2 },
  { petal_n: 1000, petal_draw: 24 },
];
