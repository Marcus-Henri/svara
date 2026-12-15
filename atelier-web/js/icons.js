// Svara icon set v2: fine gold line art on a 24 x 24 grid, drawn for the ICON() wrapper in main.js.
// Rules: strokes only in currentColor (1.35, round caps and joins), everything inside 2..22, optically centred.
// Hierarchy by stroke-opacity (.55 to .7) for secondary lines; tiny solid dots (r .6 to 1.1) as the only fills.
// Plain SVG for Godot: path, circle, ellipse, line, rect only; no text, transforms, masks or CSS.
// Six to eight marks per icon, so every glyph carries the same weight on the rail at 20 to 22 px.

const n = (v) => String(Math.round(v * 100) / 100);
const D = (s, ...v) => s.reduce((a, str, i) => a + str + (i < v.length ? n(v[i]) : ''), '');
const O = (op) => ` stroke-opacity="${op}"`;
const P = (d, a = '') => `<path d="${d}"${a}/>`;
const C = (cx, cy, r, a = '') => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${a}/>`;
const DOT = (cx, cy, r = 0.85) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="currentColor" stroke="none"/>`;
const R = (x, y, w, h, rx, a = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"${a}/>`;
const pt = (r, deg, cx = 12, cy = 12) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
// a whole circle as a sub-path, so a ring of circles stays one primitive
const cp = (cx, cy, r) => D`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
// a rotated ellipse as a path (no transforms allowed)
const ellP = (cx, cy, rx, ry, rot) => {
  const a = rot * Math.PI / 180, dx = rx * Math.cos(a), dy = rx * Math.sin(a);
  return D`M${cx + dx} ${cy + dy}A${rx} ${ry} ${rot} 0 1 ${cx - dx} ${cy - dy}A${rx} ${ry} ${rot} 0 1 ${cx + dx} ${cy + dy}Z`;
};
// smooth curve through sampled points (Catmull-Rom to cubic Bezier)
const smooth = (pts, closed = false) => {
  const p = (i) => closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))];
  let d = D`M${pts[0][0]} ${pts[0][1]}`;
  const last = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < last; i++) {
    const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
    d += D`C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
  }
  return d + (closed ? 'Z' : '');
};
const poly = (pts) => pts.map((q, i) => (i ? 'L' : 'M') + D`${q[0]} ${q[1]}`).join('') + 'Z';
const star = (k, r1, r2, rot = -90, cx = 12, cy = 12) => poly(Array.from({ length: 2 * k }, (_, i) => pt(i % 2 ? r2 : r1, rot + i * 180 / k, cx, cy)));
const ngon = (k, r, rot = -90, cx = 12, cy = 12) => poly(Array.from({ length: k }, (_, i) => pt(r, rot + i * 360 / k, cx, cy)));
// crescent: tips on a vertical line at x0, outer radius h (half moon), inner radius ri; dir 1 bulges right, -1 left
const crescent = (x0, cy, h, ri, dir = 1) => {
  const s = dir > 0 ? 1 : 0;
  return D`M${x0} ${cy - h}A${h} ${h} 0 0 ${s} ${x0} ${cy + h}A${ri} ${ri} 0 0 ${1 - s} ${x0} ${cy - h}Z`;
};
// moon: disc of radius r with a bite cut by a circle of radius r2 offset by d at angle phi (degrees)
const moon = (cx, cy, r, d, r2, phi) => {
  const f = phi * Math.PI / 180, ux = Math.cos(f), uy = Math.sin(f);
  const x = (d * d + r * r - r2 * r2) / (2 * d), h = Math.sqrt(r * r - x * x);
  const p1 = [cx + x * ux - h * uy, cy + x * uy + h * ux], p2 = [cx + x * ux + h * uy, cy + x * uy - h * ux];
  const beta = Math.acos((x - d) / r2), large = (2 * Math.PI - 2 * beta) > Math.PI ? 1 : 0;
  return D`M${p1[0]} ${p1[1]}A${r} ${r} 0 1 1 ${p2[0]} ${p2[1]}A${r2} ${r2} 0 ${large} 0 ${p1[0]} ${p1[1]}Z`;
};
const drop = (x, y, r, h) => D`M${x} ${y - h}C${x + r * 0.55} ${y - h * 0.5} ${x + r} ${y - r * 0.35} ${x + r} ${y}A${r} ${r} 0 0 1 ${x - r} ${y}C${x - r} ${y - r * 0.35} ${x - r * 0.55} ${y - h * 0.5} ${x} ${y - h}Z`;
const wave = (x0, y, len, amp, n2) => { const w = len / n2; let d = D`M${x0} ${y}`; for (let i = 0; i < n2; i++) { const s = i % 2 ? amp : -amp; d += D`q${w / 2} ${s * 2} ${w} 0`; } return d; };

/* ---------- figures ---------- */
const fig = [];

// 0 Lotus: one upright petal, two opening petals, two low leaves, the water line
fig[0] = P('M12 18.6C9.2 16.4 8.6 11 12 5.4c3.4 5.6 2.8 11 0 13.2Z')
  + P('M12 18.6C8.1 18.8 5.3 15.8 5 11c3.6.5 6.1 3.2 7 7.6ZM12 18.6c3.9.2 6.7-2.8 7-7.6-3.6.5-6.1 3.2-7 7.6Z')
  + P('M10.4 18.8C7 19.6 4 18.6 2.8 16.2M13.6 18.8c3.4.8 6.4-.2 7.6-2.6', O(0.6))
  + P('M8.5 20.6h7', O(0.55));

// 1 Flower of Life: seven interlocking circles held in the double boundary of the full flower
{
  const r = 3; let inner = cp(12, 12, r);
  for (let k = 0; k < 6; k++) { const [x, y] = pt(r, -90 + k * 60); inner += cp(x, y, r); }
  fig[1] = P(inner) + C(12, 12, 2 * r + 0.1, O(0.55)) + C(12, 12, 3 * r + 0.1);
}

// 2 Metatron's Cube: hexagon, the star of two triangles, circles at every vertex and the centre
{
  const R0 = 7.8; let cs = '';
  for (let k = 0; k < 6; k++) { const [x, y] = pt(R0, -90 + k * 60); cs += cp(x, y, 1.1); }
  fig[2] = P(ngon(6, R0)) + P(ngon(3, R0) + ngon(3, R0, 90), O(0.55)) + P(cs) + C(12, 12, 1.9) + DOT(12, 12, 0.6);
}

// 3 Infinity streams: a lemniscate with a wider faint stream through the same still point
{
  const lem = (a, ys) => Array.from({ length: 32 }, (_, i) => { const t = i / 32 * Math.PI * 2, s = 1 + Math.sin(t) ** 2; return [12 + a * Math.cos(t) / s, 12 + ys * a * Math.sin(t) * Math.cos(t) / s]; });
  fig[3] = P(smooth(lem(9, 1.1), true)) + P(smooth(lem(7, 2.15), true), O(0.55)) + DOT(12, 12, 0.9);
}

// 4 Golden tunnel: three frames receding to a lit point
fig[4] = R(3.5, 3.5, 17, 17, 1.6) + R(7.3, 7.3, 9.4, 9.4, 0.9, O(0.75)) + R(10.1, 10.1, 3.8, 3.8, 0.5, O(0.6))
  + P('M4.3 4.3l3 3M19.7 4.3l-3 3M4.3 19.7l3-3M19.7 19.7l-3-3', O(0.55)) + DOT(12, 12, 0.75);

// 5 Gold filigree: a twelve-lobed lace edge, an inner ring, six beads, one centre
{
  const k = 12, Rb = 7.4; let d = '';
  for (let i = 0; i <= k; i++) {
    const [x, y] = pt(Rb, -90 + i * 360 / k);
    d += i ? D`A1.95 1.95 0 0 1 ${x} ${y}` : D`M${x} ${y}`;
  }
  let beads = '';
  for (let i = 0; i < 6; i++) { const [x, y] = pt(5.1, -90 + i * 60); beads += DOT(x, y, 0.62); }
  fig[5] = P(d + 'Z') + C(12, 12, 3, O(0.65)) + beads + DOT(12, 12, 0.9);
}

// 6 Drift: two crossing currents, each carried on by an arrow
fig[6] = P('M3.5 7.6h2.2c5.4 0 6.6 8.8 12 8.8h2.8') + P('M17.9 13.9l2.6 2.5-2.6 2.5')
  + P('M3.5 16.4h2.2c2 0 3.4-1.2 4.5-2.8M13.8 10.4c1.1-1.6 2.5-2.8 4.5-2.8h2.2M17.9 5.1l2.6 2.5-2.6 2.5', O(0.6));

// 7 Seed of Life: seven circles from one, the open rosette with its seed at the centre
{
  const r = 4.3; let d = '';
  for (let k = 0; k < 6; k++) { const [x, y] = pt(r, -90 + k * 60); d += cp(x, y, r); }
  fig[7] = P(d) + C(12, 12, r, O(0.6)) + DOT(12, 12, 0.85);
}

// 8 Vesica Piscis: two circles, each through the other's centre; the almond's axis
fig[8] = C(9, 12, 6) + C(15, 12, 6) + P('M12 6.8v10.4', O(0.55)) + DOT(9, 12, 0.75) + DOT(15, 12, 0.75);

// 9 Sri Yantra: interlocking upward and downward triangles round the bindu, in a circle
fig[9] = C(12, 12, 9.1, O(0.55)) + P('M12 3.5 19.6 16.4H4.4Z') + P('M12 20.5 4.4 7.6h15.2Z')
  + P('M12 6.2 16.5 14H7.5Z', O(0.7)) + P('M12 17.8 7.5 10h9Z', O(0.7)) + DOT(12, 12, 0.85);

// 10 Bagua and Yin Yang: the turning pair inside a ring of eight trigram marks
{
  let tri = '';
  for (let k = 0; k < 8; k++) { const a = -90 + k * 45, [x1, y1] = pt(9, a - 9.5), [x2, y2] = pt(9, a + 9.5); tri += D`M${x1} ${y1}L${x2} ${y2}`; }
  fig[10] = C(12, 12, 5.8) + P('M12 6.2a2.9 2.9 0 0 1 0 5.8 2.9 2.9 0 0 0 0 5.8') + P(tri, O(0.6)) + DOT(12, 9.1, 0.8) + DOT(12, 14.9, 0.8);
}

// 11 Triple Moon: waxing, full and waning
fig[11] = C(12, 12, 2.85) + P(crescent(3.6, 12, 4.3, 5.6, 1)) + P(crescent(20.4, 12, 4.3, 5.6, -1));

// 12 Girih star: a ten-pointed star with a counter-turned decagon inside
fig[12] = P(star(10, 9, 6.1)) + P(ngon(10, 3.9, -72), O(0.65)) + DOT(12, 12, 0.85);

// 13 Latin Cross held in a halo
fig[13] = P('M12 3.5v17M7 8.8h10') + C(12, 8.8, 3.7, O(0.55)) + P('M9.5 20.5h5', O(0.55));

// 14 Ichthys: two arcs that make a fish, with an eye
fig[14] = P('M20.5 12C16.6 5.4 8.6 5.6 3.5 16.4') + P('M20.5 12C16.6 18.6 8.6 18.4 3.5 7.6') + DOT(16.9, 10.9, 0.75);

// 15 Dove: in flight with raised wings, carrying a sprig of olive
fig[15] = P('M3 11.4c2.4 2 5.2 2.9 8.2 2.6 2.4-.2 4.1-1.1 5.6-2.4 1-.9 2.2-1.1 3.2-.4l.9.7-1.4.4c-.3 2.8-2.6 5.4-6.5 5.8-3.9.4-7.4-1.8-9.9-6.7Z')
  + P('M9.6 13.6C8.4 9.2 9.6 5.6 14 3.4c.8 4.2-.2 7.8-2.8 10.4')
  + P('M12.6 13C13 9.4 14.8 7 18.2 5.8c.1 3-1 5.6-3.2 7.4', O(0.6))
  + P('M20.2 12.6c.6 1.8.3 3.4-.8 4.8', O(0.65)) + DOT(18.6, 15.4, 0.7) + DOT(18.1, 10.9, 0.6);

// 16 Chi-Rho: rho and chi laid one on the other, in a wreath
fig[16] = C(12, 12, 9.1, O(0.5)) + P('M12 4v16.2') + P('M12 4h1.9a2.85 2.85 0 0 1 0 5.7H12') + P('M7.4 10.2l9.2 7.6M16.6 10.2l-9.2 7.6');

// 17 Triquetra: three vesica lenses woven from one line, round a circle
{
  const r = 7.85, ri = r / Math.sqrt(3), ro = r * (1 / (2 * Math.sqrt(3)) + Math.sqrt(3) / 2);
  // centre the true bounding box vertically
  const lensPts = (cy) => { const out = []; for (let k = 0; k < 3; k++) { const a = -90 + k * 120; out.push(pt(ri, a + 180, 12, cy), pt(ro, a, 12, cy)); } return out; };
  const centres = (cy) => [0, 1, 2].map((k) => pt(ri, -90 + k * 120 + 180 + 0, 12, cy)); // triangle vertices = circle centres
  let ymin = 1e9, ymax = -1e9; const cy0 = 12;
  const cs = centres(cy0);
  for (let i = 0; i < 3; i++) for (let s = 0; s < 720; s++) {
    const t = s / 720 * Math.PI * 2, x = cs[i][0] + r * Math.cos(t), y = cs[i][1] + r * Math.sin(t);
    const inside = cs.some((c, j) => j !== i && Math.hypot(x - c[0], y - c[1]) <= r + 1e-6);
    if (inside) { ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
  }
  const cy = cy0 + (12 - (ymin + ymax) / 2);
  const L = lensPts(cy); let d = '';
  for (let k = 0; k < 3; k++) { const [a, b] = [L[2 * k], L[2 * k + 1]]; d += D`M${a[0]} ${a[1]}A${r} ${r} 0 0 1 ${b[0]} ${b[1]}A${r} ${r} 0 0 1 ${a[0]} ${a[1]}`; }
  fig[17] = P(d) + C(12, cy, 5.2, O(0.6));
}

// 18 Gothic rose window: twelve lancets round a flower of stone
{
  let spokes = '', lobes = '';
  for (let k = 0; k < 12; k++) { const a = -90 + k * 30, [x1, y1] = pt(2.3, a), [x2, y2] = pt(9, a); spokes += D`M${x1} ${y1}L${x2} ${y2}`; }
  for (let k = 0; k <= 12; k++) { const [x, y] = pt(5.6, -90 + k * 30); lobes += k ? D`A1.6 1.6 0 0 1 ${x} ${y}` : D`M${x} ${y}`; }
  fig[18] = C(12, 12, 9) + P(spokes, O(0.5)) + P(lobes + 'Z') + C(12, 12, 2.3);
}

// 19 Event Horizon: the dark centre, a tilted disk passing in front, the lensed ring above
{
  const rx = 9.3, ry = 2.4, rot = -13 * Math.PI / 180, hole = 3.4;
  const ep = (t) => { const x = rx * Math.cos(t), y = ry * Math.sin(t); return [12 + x * Math.cos(rot) - y * Math.sin(rot), 12.3 + x * Math.sin(rot) + y * Math.cos(rot)]; };
  const front = Array.from({ length: 25 }, (_, i) => ep(i / 24 * Math.PI));
  const back = Array.from({ length: 49 }, (_, i) => ep(Math.PI + i / 48 * Math.PI));
  const segs = []; let cur = [];
  for (const q of back) { if (Math.hypot(q[0] - 12, q[1] - 12) < hole + 1.15) { if (cur.length > 1) segs.push(cur); cur = []; } else cur.push(q); }
  if (cur.length > 1) segs.push(cur);
  const [a1x, a1y] = pt(5.3, 208), [a2x, a2y] = pt(5.3, 332);
  fig[19] = C(12, 12, hole) + P(smooth(front)) + P(segs.map((s) => smooth(s)).join(''), O(0.7))
    + P(D`M${a1x} ${a1y}A5.3 5.3 0 0 1 ${a2x} ${a2y}`, O(0.55));
}

// 20 Spiral Galaxy: two logarithmic arms from a bright core
{
  const arm = (off) => { const b = Math.log(8.8 / 2) / (1.55 * Math.PI); return Array.from({ length: 22 }, (_, i) => { const t = i / 21 * 1.55 * Math.PI, r = 2 * Math.exp(b * t); return pt(r, off + t * 180 / Math.PI); }); };
  fig[20] = P(smooth(arm(-30))) + P(smooth(arm(150)), O(0.7)) + C(12, 12, 1.9, O(0.6)) + DOT(12, 12, 1) + DOT(18.6, 5.6, 0.6) + DOT(5.2, 18.6, 0.6);
}

// 21 Rain City: towers through a round window, rain slanting down
fig[21] = C(12, 12, 9.2) + P('M4.7 17.5h14.6')
  + P('M6.4 17.5v-5h2.6v5M10.2 17.5V8.6h2.8v8.9M14.2 17.5v-6.6h2.4v6.6')
  + P('M8.2 4.6l-.8 2.6M16.4 5.4l-.8 2.6M6.4 9l-.6 1.9M19 9.8l-.6 1.9', O(0.6)) + DOT(11.6, 11, 0.6);

// 22 Neon Horizon: a banded sun going down, a grid of light running out to meet it
{
  const vy = 12.5, by = 20.5, gy = 14.6, f = (gy - vy) / (by - vy);
  let grid = '';
  for (const X of [3.6, 9.2, 14.8, 20.4]) grid += D`M${12 + (X - 12) * f} ${gy}L${X} ${by}`;
  const xs = (y) => { const g = (y - vy) / (by - vy); return [12 + (3.6 - 12) * g, 12 + (20.4 - 12) * g]; };
  for (const y of [16.6, 19]) { const [a, b] = xs(y); grid += D`M${a} ${y}H${b}`; }
  fig[22] = P('M6.8 12.5a5.2 5.2 0 0 1 10.4 0') + P(D`M${12 - 4.2} 9.4H${12 + 4.2}M${12 - 5} 11.1H${12 + 5}`, O(0.6))
    + P('M3 12.5h18') + P(grid, O(0.55));
}

// 23 Orbital Station: a great wheel above the curve of a world
fig[23] = P(ellP(12, 9.4, 8.8, 3.1, 0)) + C(12, 9.4, 1.4) + P('M3.2 9.4h7.4M13.4 9.4h7.4M12 6.3V8M12 10.8v1.7', O(0.65))
  + P('M3 20.6Q12 14.6 21 20.6', O(0.55)) + DOT(19.4, 3.8, 0.6) + DOT(5.2, 14.4, 0.6);

// 24 Hyperspace: stars drawn out into lines, towards a single point of light
{
  let main = '', faint = '';
  for (let k = 0; k < 8; k++) { const a = -90 + k * 45, [x1, y1] = pt(4, a), [x2, y2] = pt(9.2, a); main += D`M${x1} ${y1}L${x2} ${y2}`; }
  for (let k = 0; k < 8; k++) { const a = -67.5 + k * 45, [x1, y1] = pt(5.6, a), [x2, y2] = pt(8.2, a); faint += D`M${x1} ${y1}L${x2} ${y2}`; }
  fig[24] = P(main) + P(faint, O(0.55)) + C(12, 12, 2, O(0.6)) + DOT(12, 12, 0.9);
}

// 25 Night Runway: converging twilight runway rails, centerline dashes, and a distant approaching craft
fig[25] = P('M3 10.6h18', O(0.55)) + P('M9.4 10.6 4.2 20.4M14.6 10.6 19.8 20.4')
  + P('M12 12.2v1.6M12 15.2v2M12 18.6v1.8', O(0.75))
  + P('M9.2 6.6h5.6M12 4.6v2.6', O(0.85)) + DOT(12, 6.6, 0.75) + DOT(6.8, 15.6, 0.6) + DOT(17.2, 15.6, 0.6);

// 26 Midnight Skyline: sleek towers over a calm harbour reflection, a tiny distant craft in the sky
fig[26] = P('M3 15.2h18') + P('M4.6 15.2v-5.6h2.8v5.6M8.6 15.2V6.4h3v8.8M12.8 15.2V8.4h2.8v6.8M16.8 15.2v-4.2h2.6v4.2')
  + P('M10.1 6.4V4.2', O(0.7)) + P('M5.4 17.8h13.2M7.6 20h8.8', O(0.55)) + DOT(17.8, 5.4, 0.75);

// 27 2049 Rain: sloped megastructure canyon, sweeping searchlight shafts, and fine slanted rain
fig[27] = P('M3 20.2 5.4 5.4h3.2l1 14.8M21 20.2 18.6 5.4h-3.2l-1 14.8')
  + P('M3 20.2h18', O(0.6)) + P('M12 20.2 8.2 7.2M12 20.2 16 7.8', O(0.55))
  + P('M11.6 4.4l-.6 2.2M14.2 6.2l-.6 2.2', O(0.7)) + DOT(12, 11.4, 0.7);

// 28 Midnight Lighthouse: headland lighthouse sweeping a beam over calm moonlit sea
fig[28] = P('M6.8 16.4 7.8 8.4h2.2l1 8Z') + P('M7.4 8.4 8.9 5.8 10.4 8.4') + P('M10.4 7.6 20.6 5.2M10.4 8.6 20.4 10.8', O(0.65))
  + P('M3 16.4h18') + P(wave(3.4, 19.4, 17.2, 0.9, 4), O(0.65)) + DOT(8.9, 7.4, 0.8);

// 29 Alpine Cabin: twilight mountain peak, tiny glowing cabin window, falling snow over frozen lake
fig[29] = P('M3 15.8 9.2 7.2l4.4 5.6 2.6-3.2L21 15.8') + P('M3 15.8h18', O(0.6))
  + R(14.4, 13.4, 2.8, 2.4, 0.4) + P('M6 18.6h12M8.4 20.6h7.2', O(0.55))
  + DOT(5.8, 5.4, 0.7) + DOT(12.8, 4.6, 0.65) + DOT(18.2, 6.4, 0.7) + DOT(7.4, 11.8, 0.6);

// 30 Rain on Glass: penthouse window frame, soft out-of-focus bokeh circles and sliding raindrops
fig[30] = R(3.6, 3.6, 16.8, 16.8, 2.2) + C(8.8, 13.4, 2.6, O(0.55)) + C(15.2, 14.8, 2.1, O(0.55))
  + P(drop(9.6, 9.6, 1.35, 3.2)) + P(drop(15.2, 10.4, 1.15, 2.8), O(0.8)) + DOT(12.2, 6.8, 0.65);

// 31 Night Train: cabin window looking out at rolling moonlit hills and undulating telephone wires
fig[31] = R(3.2, 4.4, 17.6, 15.2, 2.4) + P('M3.2 14.8c4-3.2 8.2-3 12-.4 2 1.4 3.8 1.4 5.6.2', O(0.7))
  + P('M3.2 11.2Q12 13.8 20.8 11.2', O(0.55)) + P(moon(7.6, 8, 2, 1, 1.8, -140), O(0.8)) + DOT(15.6, 16.8, 0.7);

// 32 Cloud Sea: curved high-altitude horizon rim above a softly billowing sea of clouds under stars
fig[32] = P('M3 13.2Q12 10.4 21 13.2') + P('M3.6 17.4c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 9.6-.4', O(0.75))
  + P('M6 20c2.4-1.4 4.8-1.4 7.2 0s3.4 1.2 5.2 0', O(0.55)) + DOT(7.2, 6.2, 0.75) + DOT(12, 4.8, 0.85) + DOT(17.4, 6.8, 0.7);

// 33 Kyoto Courtyard: stone toro lantern beside bamboo stalks and widening koi-pond ripples
fig[33] = P('M5.4 3.6v16.8M8.2 4.8v15.6', O(0.7)) + P('M5.4 9.2h2.8M5.4 14.4h2.8', O(0.55))
  + P('M13.6 8.2 16.4 5.8 19.2 8.2Z') + R(14.8, 8.2, 3.2, 3.2, 0.4) + P('M16.4 11.4v5.2M14.2 16.6h4.4')
  + P(ellP(14.4, 19.2, 5.4, 1.5, 0), O(0.6)) + DOT(16.4, 9.8, 0.75);

// 34 Orbital Cupola: hexagonal ISS observation frame looking out at curved Earth limb and stars
fig[34] = P(ngon(6, 9, -90)) + P(ngon(6, 4.6, -90), O(0.65))
  + P('M4.6 15.8Q12 11.8 19.4 15.8', O(0.8)) + DOT(12, 6.4, 0.7) + DOT(17.8, 6.8, 0.65);

// 35 Mist Forest: tall pine silhouettes rising out of drifting woodland mist under a crescent moon
fig[35] = P('M8.2 4.6 4.4 12.2h2.2L3.6 18h9.2l-3-5.8h2.2Z') + P('M15.8 7.6 12.8 14h1.8l-2 4h6.4l-2-4h1.8Z', O(0.7))
  + P('M3 18h18M4.6 20.6c4.2-1.2 10.6 1.2 14.8 0', O(0.55)) + P(moon(17.8, 5.8, 2.2, 1.1, 1.9, -140), O(0.8));

// 36 Desert Highway: endless nocturnal highway converging to a distant mesa horizon under stars
fig[36] = P('M3 11.4h4.4l1.4-2.2h3.4l1.4 2.2H21', O(0.65)) + P('M10.4 11.4 3.6 20.4M13.6 11.4 20.4 20.4')
  + P('M12 12.8v1.6M12 15.6v1.8M12 18.8v1.6', O(0.8)) + DOT(6.2, 5.4, 0.7) + DOT(17.4, 5.2, 0.85) + DOT(12.2, 4.4, 0.65);

// 37 Library in the Rain: arched leaded-glass study window with raindrops & glowing banker's lamp beside shelves
fig[37] = P('M6 20V10a6 6 0 0 1 12 0v10') + P('M12 4v16M6 10h12M6 15h12', O(0.55))
  + P('M3.2 20h17.6') + DOT(8.8, 12.6, 0.7) + DOT(15.2, 17.2, 0.7);

// 38 Venetian Canal: arched stone bridge over rippling canal water with gliding gondola and crescent moon
fig[38] = P('M3 13.8h18M6.6 13.8a5.4 5.4 0 0 1 10.8 0') + P('M5.2 17.4c3.8 1.5 9.8 1.5 13.6 0M17.6 17.6l1.4-1.6', O(0.85))
  + P('M3.8 20c4.8-.9 11.6.9 16.4 0', O(0.55)) + P(moon(18.2, 6.2, 2.0, 1.0, 1.7, -140), O(0.8)) + DOT(11.6, 16.6, 0.65);

// 39 Abyssal Observatory: riveted brass bathysphere porthole framing a bioluminescent jellyfish in deep water
fig[39] = C(12, 12, 8.8) + C(12, 12, 6.6, O(0.55)) + P('M8.8 11.4a3.2 3.2 0 0 1 6.4 0Z', O(0.85))
  + P('M10 11.8c-.4 1.8.4 3.2 0 4.8M12 11.8v5.2M14 11.8c.4 1.8-.4 3.2 0 4.8', O(0.65))
  + DOT(12, 4.3, 0.55) + DOT(19.7, 12, 0.55) + DOT(12, 19.7, 0.55) + DOT(4.3, 12, 0.55);

// 40 Sahara Nomad: wind-sculpted twilight dunes beneath the Milky Way arch and distant camp lantern
fig[40] = P('M2.8 17.6c4.2-3.6 8.4-3.6 12.8-1 2.2 1.3 4.2 1.2 5.6.2')
  + P('M2.8 20.2c4.4-1.8 9.2-1.8 18.4.4', O(0.65))
  + P('M4.2 9.4Q12 3.6 19.8 8.4', O(0.5)) + DOT(7.8, 6.4, 0.65) + DOT(12.2, 5.1, 0.75) + DOT(16.6, 6.8, 0.65) + DOT(15.6, 14.4, 0.8);

// 41 Shinkansen Sakura: distant Fuji above an arched mountain viaduct bridge with drifting cherry blossoms
fig[41] = P('M6.8 11.6 11.2 5.6h1.6l4.4 6', O(0.65)) + P('M3 14.4h18M4.6 18.6a3.4 3.4 0 0 1 6.8 0M12.6 18.6a3.4 3.4 0 0 1 6.8 0')
  + P('M7.8 13.2h8.4', O(0.85)) + DOT(5.8, 7.6, 0.7) + DOT(18.2, 7.2, 0.75) + DOT(15.4, 9.6, 0.6);

// 42 Mediterranean Superyacht: stern teak rail & wake looking toward a sunlit island coast and swells
fig[42] = P('M3 11.8c3.2-2.8 6.4-2.8 9.4-.4 2.4-1.4 5.4-1.2 8.6.4', O(0.7))
  + P('M3.2 15.6h17.6M5 15.6 3.6 20M19 15.6l1.4 4.4') + P('M9.4 15.6 7.8 20M14.6 15.6l1.6 4.4', O(0.55))
  + DOT(17.2, 6.4, 0.9);

// 43 Aegean Grand Schooner: classic two-masted luxury schooner under two main sails and sweeping jib
fig[43] = P('M4.2 17.6h15.6l-2 2.4H6.2Z') + P('M9.2 17.6V5.2l5 9.8H9.2')
  + P('M14.6 17.6V7.4l4.2 7.6h-4.2', O(0.85)) + P('M9.2 7.2 4.6 15.6h4.6', O(0.75))
  + P('M3 20.6c4.5-1 13.5 1 18 0', O(0.55));

/* ---------- rail ---------- */
const gallery = R(4, 4, 6.8, 6.8, 1.6) + R(13.2, 4, 6.8, 6.8, 1.6) + R(4, 13.2, 6.8, 6.8, 1.6) + R(13.2, 13.2, 6.8, 6.8, 1.6, O(0.6))
  + DOT(16.6, 16.6, 0.8);
const music = P(ellP(7.4, 17.2, 2.35, 1.65, -22)) + P(ellP(16.2, 15.4, 2.35, 1.65, -22))
  + P('M9.6 16.5V5.9M18.4 14.7V4.1') + P('M9.6 5.9l8.8-1.8') + P('M9.6 8.6l8.8-1.8', O(0.55));
const scenes = C(12, 7.6, 2.9) + P(wave(3.2, 14, 17.6, 1.1, 4)) + P(wave(5.4, 18.4, 13.2, 1, 3), O(0.6))
  + P('M5.6 7.6h1.8M16.6 7.6h1.8', O(0.6));
// plates: same anatomy, round and square: rim, nodal ring, four diagonal nodal lines, the centre bolt
const nodal45 = (r1, r2) => [45, 135, 225, 315].map((a) => { const [x1, y1] = pt(r1, a), [x2, y2] = pt(r2, a); return D`M${x1} ${y1}L${x2} ${y2}`; }).join('');
const plateRound = C(12, 12, 8.8) + C(12, 12, 4.6, O(0.65)) + P(nodal45(4.6, 8.8), O(0.65)) + DOT(12, 12, 0.95);
const plateSquare = R(3.6, 3.6, 16.8, 16.8, 2) + C(12, 12, 4.6, O(0.65)) + P(nodal45(4.6, 10.9), O(0.65)) + DOT(12, 12, 0.95);

/* ---------- sound scenes (order of SCENES) ---------- */
const scene = [
  // Sand & Rain: a dune, rain slanting down, grains of sand
  P('M2.8 17.2c3.2-3.4 6.6-3.8 10-1.6 2.6 1.7 5.2 2.1 8.4.6') + P('M8.4 4.4l-.9 2.9M13 5.6l-.9 2.9M17.6 4.4l-.9 2.9M10.6 9.6l-.6 1.9', O(0.6))
    + DOT(7.6, 20.2, 0.7) + DOT(12.4, 20.6, 0.7) + DOT(17, 20.4, 0.7),
  // Midnight Chimes: three tubes on a bar, under a crescent moon
  P('M4 4.6h11.4') + P('M6.4 4.6v2.4M9.7 4.6V6M13 4.6v3', O(0.6)) + R(5.5, 7, 1.8, 8.8, 0.9) + R(8.8, 6, 1.8, 12, 0.9) + R(12.1, 7.6, 1.8, 6.6, 0.9)
    + P(moon(18.2, 12.2, 2.9, 1.6, 2.6, -40)),
  // Crystal Lull: a cut crystal with its facets and a glint
  P('M8 5.4h8l3.6 4.4L12 19.8 4.4 9.8Z') + P('M4.4 9.8h15.2M8 5.4l2 4.4 2 10 2-10 2-4.4', O(0.6)) + DOT(18.8, 4.2, 0.7),
  // Water Garden: a drop falling into widening ripples
  P(drop(12, 7.2, 1.7, 4.1)) + P(ellP(12, 15.6, 3, 1.15, 0)) + P(ellP(12, 15.6, 6, 2.45, 0), O(0.7)) + P(ellP(12, 15.6, 9, 3.8, 0), O(0.55)),
  // Temple Dawn: a columned temple with the first sun above its roof
  P('M4.6 10.2 12 5.6l7.4 4.6Z') + P('M7.2 12v5.6M10.4 12v5.6M13.6 12v5.6M16.8 12v5.6', O(0.7)) + P('M3.6 19.6h16.8')
    + P('M5.6 21.2h12.8', O(0.55)) + C(18.6, 4.6, 1.5, O(0.65)),
  // Handpan Fireside: a flame with its heart, embers below
  P('M12 3.4c1.2 3.4 5.3 5.6 5.3 10.4a5.3 5.3 0 0 1-10.6 0c0-2.4 1.2-4 2.4-5 .2 1.8 1 2.6 1.8 3C10.5 8.6 11 6 12 3.4Z')
    + P('M12 11c1.1 1.7 2.1 2.7 2.1 4.2a2.1 2.1 0 0 1-4.2 0c0-1.5 1-2.5 2.1-4.2Z', O(0.65)) + P('M8.6 21h6.8', O(0.55)),
  // Moonlit Garden: a crescent moon, two stars, a sprig rising
  P(moon(10.4, 9.6, 6, 3.6, 5.2, -35)) + DOT(18.4, 5.2, 0.7) + DOT(20, 10, 0.6)
    + P('M18.6 20.8c0-2.4-.2-4-.8-5.6M18.4 18.4c-1.7 0-2.9-.8-3.3-2.3 1.7 0 2.9.8 3.3 2.3ZM18 16.4c.4-1.5 1.5-2.3 3-2.3-.4 1.5-1.5 2.3-3 2.3Z', O(0.7)),
  // Rain on Glass: a pane with drops running down it
  R(4, 4, 16, 16, 2.2) + P(drop(9.4, 11.2, 1.45, 3.4)) + P(drop(14.8, 15.4, 1.45, 3.4)) + P('M9.4 14.4v2.6M14.8 7.2v3.4', O(0.55)) + DOT(16.4, 7.2, 0.6),
  // Ocean Lullaby: swells under a crescent moon
  P(moon(12, 6.6, 2.9, 1.5, 2.6, -45)) + P(wave(3, 14, 18, 1.25, 4)) + P(wave(3, 18.6, 18, 1.25, 4), O(0.6)),
  // Forest Morning: two pines, the morning sun between them, the ground
  P('M8.6 4.2l4.2 6h-1.7l3.2 5.4H2.9l3.2-5.4H4.4Z') + P('M8.6 15.6v3.6') + P('M17 9.6l3 4.2h-1.1l2 3.2h-7.8l2-3.2H14Z', O(0.65))
    + C(17.6, 5.2, 1.6, O(0.65)) + P('M3 19.6h18', O(0.55)),
  // Winter Hearth: a six-armed snowflake
  P('M12 3.2v17.6M4.38 7.6l15.24 8.8M19.62 7.6 4.38 16.4') + P([0, 60, 120, 180, 240, 300].map((a) => {
    const [cx, cy] = pt(6.1, -90 + a), [l1, l2] = pt(8.1, -90 + a - 22), [r1, r2] = pt(8.1, -90 + a + 22); return D`M${l1} ${l2}L${cx} ${cy}L${r1} ${r2}`;
  }).join(''), O(0.65)) + C(12, 12, 1.6),
  // Thunder Lullaby: a cloud, a bolt falling from it, two lines of rain
  P('M7.2 13.6h9.6a3.4 3.4 0 0 0 .3-6.8 5 5 0 0 0-9.5-1A3.9 3.9 0 0 0 7.2 13.6Z') + P('M12.8 13.6l-2.4 3.6h3.2l-2.4 3.8')
    + P('M7.6 16.2l-.7 2.2M17 16.2l-.7 2.2', O(0.55)),
  // Mountain Stream: two peaks, the morning sun, a stream winding down
  P('M2.8 15.4 8.6 7l3.4 4.8 2.6-3.6 6.6 7.2') + C(17.6, 4.6, 1.3, O(0.65))
    + P('M9.4 21c1.4-1.5 3.8-1.3 4.8-2.7.6-.9.1-1.7 1.4-2.5', O(0.6)),
  // Rainy Night Piano: a keyboard under two falling drops
  R(3.6, 12, 16.8, 8.2, 1.4) + P('M7.8 16.4v3.8M12 16.4v3.8M16.2 16.4v3.8', O(0.6))
    + R(6.9, 12, 1.8, 4.4, 0.4) + R(11.1, 12, 1.8, 4.4, 0.4) + R(15.3, 12, 1.8, 4.4, 0.4)
    + P(drop(8.6, 7.4, 1.1, 2.6)) + P(drop(15.4, 6.2, 1.1, 2.6), O(0.6)),
  // Starlit Bowls: a singing bowl under a small star and two points of light
  P('M4 13h16a8 8 0 0 1-16 0Z') + P('M6.6 13c1.4 1 3.3 1.5 5.4 1.5s4-.5 5.4-1.5', O(0.55))
    + P(star(4, 2.4, 0.8, -90, 8.4, 6)) + DOT(15.2, 4.6, 0.7) + DOT(18.6, 8, 0.6),
  // Desert Dusk: the sun low on the horizon, dunes in front
  P('M7.4 13.2a4.6 4.6 0 0 1 9.2 0') + P('M3.4 13.2h17.2', O(0.45))
    + P('M2.8 18.4c3-3.2 6.4-3.4 9.4-1.3 2.6 1.8 5.6 2.1 9-.4') + P('M6 21.2c2.4-1.4 4.6-1.3 7 0', O(0.55)),
  // Quiet Cloister: two arches on a floor, a candle point above
  P('M4.4 19.6v-8a3.8 3.8 0 0 1 7.6 0v8M12 19.6v-8a3.8 3.8 0 0 1 7.6 0v8') + P('M3 19.6h18')
    + P('M6.8 19.6v-6.2M17.2 19.6v-6.2', O(0.5)) + DOT(12, 4.4, 0.85),
  // Morning Tide: the sun rising over two swells
  P('M7 12.2a5 5 0 0 1 10 0') + P('M12 3.8v1.8M5.8 6.4l1.2 1.2M18.2 6.4 17 7.6', O(0.6))
    + P(wave(3, 15.6, 18, 1.1, 4)) + P(wave(3, 19.4, 18, 1.1, 4), O(0.6)),
  // Airports Lounge: a tall concourse arch framing a quiet horizon and drifting vapour
  P('M5.4 20V10.4a6.6 6.6 0 0 1 13.2 0V20') + P('M3 20h18')
    + P('M5.4 15.2h13.2', O(0.55)) + P('M8.2 10.6c1.4-1.2 2.8-1.2 4.2 0s2.6 1.2 3.8 0', O(0.7)) + DOT(12, 6.8, 0.7),
  // Midnight Harbour: glass towers above shimmering water ripples
  P('M4.8 14.8v-5.2h2.8v5.2M8.8 14.8V6.2h3.2v8.6M13.2 14.8V8.8h2.8v6M17.2 14.8v-4h2v4')
    + P(wave(3, 17.2, 18, 0.9, 4), O(0.7)) + P(wave(5.4, 20, 13.2, 0.8, 3), O(0.55)) + DOT(10.4, 4.4, 0.7),
  // Tears in Rain: a tall ziggurat monolith lit by a sweeping beam in slanting rain
  P('M7.6 20 9.6 6.4h4.8l2 13.6Z') + P('M3 20h18', O(0.55))
    + P('M4.6 5.2l-1 3M19.8 5.8l-1 3M5.4 11.4l-.8 2.4M18.6 12l-.8 2.4', O(0.65))
    + P('M12 20 17.8 4.4', O(0.55)) + DOT(12, 10.6, 0.75),
  // Midnight Lighthouse: coastal beam parting mist over dark waves
  P('M6.8 16.4 7.8 8.4h2.2l1 8Z') + P('M10.4 7.6 20.6 5.2M10.4 8.6 20.4 10.8', O(0.65))
    + P(wave(3.4, 19.2, 17.2, 0.9, 4), O(0.65)) + DOT(8.9, 7.4, 0.8),
  // Alpine Cabin: snowy mountain silhouette, warm window and falling snow
  P('M3 16 9.4 7.4l4.2 5.2 2.4-3L21 16') + R(14.4, 13.6, 2.8, 2.4, 0.4)
    + P('M5.4 19h13.2', O(0.55)) + DOT(6.4, 5.4, 0.7) + DOT(13.2, 4.8, 0.65) + DOT(18.2, 6.6, 0.7),
  // Penthouse Rain: soft bokeh lights behind sliding raindrops on glass
  R(3.6, 3.6, 16.8, 16.8, 2.2) + C(8.8, 13.6, 2.5, O(0.55)) + C(15.2, 14.8, 2, O(0.55))
    + P(drop(9.6, 9.6, 1.35, 3.2)) + P(drop(15.2, 10.4, 1.15, 2.8), O(0.8)),
  // Night Train: sleeper cabin window gazing out at moonlit hills and wires
  R(3.2, 4.4, 17.6, 15.2, 2.4) + P('M3.2 14.8c4-3.2 8.2-3 12-.4 2 1.4 3.8 1.4 5.6.2', O(0.7))
    + P('M3.2 11.2Q12 13.8 20.8 11.2', O(0.55)) + DOT(7.6, 8, 0.85),
  // Cloud Sea 35,000 ft: curved twilight horizon above rolling moonlit clouds
  P('M3 13.2Q12 10.4 21 13.2') + P('M3.6 17.4c2.4-2.2 4.8-2.2 7.2 0s4.8 2.2 9.6-.4', O(0.75))
    + DOT(7.2, 6.2, 0.75) + DOT(12, 4.8, 0.85) + DOT(17.4, 6.8, 0.7),
  // Kyoto Rain: bamboo stalks, glowing stone lantern, and widening pond ripples
  P('M5.4 3.6v16.8M8.2 4.8v15.6', O(0.7)) + P('M13.6 8.2 16.4 5.8 19.2 8.2Z')
    + R(14.8, 8.2, 3.2, 3.2, 0.4) + P('M16.4 11.4v5.2')
    + P(ellP(14.4, 19.2, 5.4, 1.5, 0), O(0.6)) + DOT(16.4, 9.8, 0.75),
  // Orbital Cupola: hexagonal cupola frame gazing down at Earth's curved sapphire limb
  P(ngon(6, 9, -90)) + P(ngon(6, 4.6, -90), O(0.65))
    + P('M4.6 15.8Q12 11.8 19.4 15.8', O(0.8)) + DOT(12, 6.4, 0.7) + DOT(17.8, 6.8, 0.65),
  // Lucid Stillness: overlapping quiet dream rings drifting in dark still water
  C(9.8, 12, 5.4) + C(14.4, 12, 5.4, O(0.65)) + DOT(12, 12, 0.85) + DOT(18.6, 5.8, 0.65),
  // Chamber of Dusk: tall arched chamber nave with slow harmonic strings
  P('M5.2 20V10.4a6.8 6.8 0 0 1 13.6 0V20M3.4 20h17.2') + P('M9.4 7.4v12.6M12 5.6v14.4M14.6 7.4v12.6', O(0.6)),
  // Nine Quiet Rooms: minimalist 3x3 architectural postcard window grid
  R(4, 4, 16, 16, 2) + P('M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16', O(0.6)) + DOT(12, 12, 0.85),
  // Black Forest Mist: layered pine silhouettes rising from silver woodland mist
  P('M8.2 4.6 4.4 12.2h2.2L3.6 18h9.2l-3-5.8h2.2Z') + P('M15.8 7.6 12.8 14h1.8l-2 4h6.4l-2-4h1.8Z', O(0.7))
    + P('M3 20.2c4.8-1.4 13.2 1.4 18 0', O(0.6)),
  // Midnight Highway: open desert road converging to mesas beneath stars
  P('M3 11.4h4.4l1.4-2.2h3.4l1.4 2.2H21', O(0.65)) + P('M10.4 11.4 3.6 20.4M13.6 11.4 20.4 20.4')
    + P('M12 13v1.6M12 16v2', O(0.8)) + DOT(17.4, 5.4, 0.8),
  // Danny Boy · Emerald Glen: Celtic harp & misty valley glen
  P('M6 19.6V5.6c3.4-1.8 6.8 2 11.8-.4L8.8 19.6Z') + P('M8.8 6v13.2M11.4 6.6v9M14 6.6v5', O(0.6)) + P('M3 20.4h18', O(0.5)),
  // Winter Carillon · Silent Night: winter star over delicate hanging carillon bells
  P(star(4, 3.2, 1.0, -90, 12, 6.2)) + P('M6 12.4h12M8.4 12.4v4.2M12 12.4v5.6M15.6 12.4v4.2', O(0.75)) + DOT(8.4, 17.6, 0.9) + DOT(12, 19, 1.0) + DOT(15.6, 17.6, 0.9),
  // Gymnopédie · Soft Rain: quiet Paris felt piano keys beneath gentle rain droplets
  R(3.6, 12.2, 16.8, 7.8, 1.4) + P('M7.8 12.2v7.8M12 12.2v7.8M16.2 12.2v7.8', O(0.55)) + P('M6.3 12.2v4.2M10.5 12.2v4.2M14.7 12.2v4.2')
    + P(drop(8.4, 7.4, 1.1, 2.5)) + P(drop(15.6, 6.4, 1.1, 2.5), O(0.65)),
  // Clair de Lune · Moonlight: luminous crescent moon over harp ripples
  P(moon(12, 7.2, 3.4, 1.7, 3.0, -145)) + P('M4.4 16.2c3.2-1.8 6.4-1.8 9.6 0s4.2 1.4 5.6 0', O(0.7))
    + P('M6.6 19.6c2.6-1.2 5.4-1.2 10.8 0', O(0.55)) + DOT(18.2, 6.4, 0.7),
  // Shenandoah · Open Sky: wide winding river beneath distant open hills & cello bow arc
  P('M3 10.8c4-3.4 8-3.4 12-.4 2 1.4 4 1.2 6 0', O(0.65)) + P('M5.4 20.4c2.8-3.4 8.6-3.4 13.2-6.8')
    + P('M9.6 20.4c2.4-2.2 6.8-2.4 10.4-5', O(0.55)) + DOT(16.6, 5.2, 0.75),
  // Sakura · Kyoto Courtyard: five-petal cherry blossom over serene water ripples
  Array.from({ length: 5 }, (_, k) => { const a = -90 + k * 72; const [x, y] = pt(4.4, a, 12, 11.2); return P(ellP(x, y, 2.7, 1.85, a)); }).join('') + C(12, 11.2, 1.35, O(0.75)) + P('M4.6 20.4h14.8', O(0.55)),
];

/* ---------- music styles (order of STYLES) ---------- */
const style = [];
// 0 Off: the pure drone, one held tone
style[0] = C(12, 12, 3.8) + P('M3.4 12h4.4M16.2 12h4.4', O(0.6)) + DOT(12, 12, 0.95);
// 1 Arpeggio Garden: a small harp with its strings, a leaf at the crown
style[1] = P('M6 20.5V5.6c3.6-2 7.2 2.2 12.6-.4L9 20.5Z') + P('M9 5.8v14.4M11.6 6.4v9.8M14.2 6.6v5.6M16.6 6v2.3', O(0.6))
  + P('M18.6 5.2c1.4-.9 1.9-2 1.6-3.2-1.3.1-2.1 1-1.6 3.2Z', O(0.7)) + DOT(6, 20.5, 0.7);
// 2 Rain of Notes: notes falling with the rain
style[2] = P(ellP(7.6, 16.6, 2.2, 1.55, -22)) + P('M9.65 15.95V6.4c1.4.6 2.9 1.6 3.3 3.2') + P(ellP(15.6, 19, 1.9, 1.35, -22)) + P('M17.35 18.45V11.6')
  + P('M15.8 4.2l-.8 2.6M19.8 6.6l-.8 2.6M4.6 6.2l-.7 2.2', O(0.55));
// 3 Chord Pads: three stacked note heads on one stem, held in a soft swell
style[3] = P(ellP(10.3, 8, 1.95, 1.3, -20) + ellP(10.3, 12, 1.95, 1.3, -20) + ellP(10.3, 16, 1.95, 1.3, -20)) + P('M12.15 15.4V3.8')
  + P('M15.2 18.4c2-3.8 2-9.2 0-13', O(0.7)) + P('M18.2 20c2.8-5 2.8-11.4 0-16.4', O(0.55));
// 4 Melody Drift: a line of melody that wanders, three notes on it
style[4] = P('M3 15.6C5.6 15.6 6.4 8.6 9.6 8.6s3.6 7.8 6.8 7.8S19.6 11.4 21 10.4') + P('M3 19.6C7 19.6 9 17.8 12 17.8s5.2 1.6 9 1.4', O(0.55))
  + DOT(9.6, 8.6, 1) + DOT(16.4, 16.4, 1) + DOT(21, 10.4, 0.7);
// 5 Euclidean Pulse: a handpan seen from above, five tone fields spread evenly over eight steps
{
  const on = [1, 0, 1, 1, 0, 1, 1, 0]; let fields = '', rests = '';
  on.forEach((b, k) => { const [x, y] = pt(5.8, -90 + k * 45); if (b) fields += cp(x, y, 1.4); else rests += DOT(x, y, 0.6); });
  style[5] = C(12, 12, 8.8) + C(12, 12, 2.3) + P(fields) + rests;
}
// 6 Wind Chimes: tubes hung from a disc, the sail turning in the breeze
style[6] = P('M12 2.6v2.6', O(0.6)) + P(ellP(12, 6.4, 6.2, 1.25, 0)) + P('M7.4 7.4V14.2M10.4 7.7V17.6M13.6 7.7V16.2M16.6 7.4V12.8')
  + P('M12 7.8v9.4M12 17.2l1.1 1.5-1.1 1.5-1.1-1.5Z', O(0.6))
  + P('M3.4 19.8c2-.8 4-.6 5.6.4M15.4 20.4c1.6-1 3.6-1.2 5.4-.4', O(0.55));
// 7 Bowl Swells: a singing bowl, its sound rising in swells
style[7] = P('M4 11.2C4.4 16.8 7.6 19.6 12 19.6s7.6-2.8 8-8.4') + P(ellP(12, 11.2, 8, 1.6, 0)) + P('M9.2 20.8h5.6', O(0.55))
  + P('M9 7.2c1.8-1.4 4.2-1.4 6 0', O(0.7)) + P('M6.8 4.6c3-2.4 7.4-2.4 10.4 0', O(0.55));
// 8 Tanpura Drone: the round gourd and the long neck, pegs at the head
{
  const ang = -46 * Math.PI / 180, ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux;
  const g = [8.6, 15.6], gr = 4.4, s0 = gr - 0.6, s1 = 15.4, w = 1.05;
  const a = [g[0] + ux * s0 + nx * w, g[1] + uy * s0 + ny * w], b = [g[0] + ux * s1 + nx * w, g[1] + uy * s1 + ny * w];
  const c = [g[0] + ux * s1 - nx * w, g[1] + uy * s1 - ny * w], e = [g[0] + ux * s0 - nx * w, g[1] + uy * s0 - ny * w];
  let pegs = '';
  for (const s of [12.4, 14.2]) { const p1 = [g[0] + ux * s + nx * w, g[1] + uy * s + ny * w], p2 = [p1[0] + nx * 1.5, p1[1] + ny * 1.5]; pegs += D`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`; }
  const br1 = [g[0] - ux * 1.6 + nx * 1.6, g[1] - uy * 1.6 + ny * 1.6], br2 = [g[0] - ux * 1.6 - nx * 1.6, g[1] - uy * 1.6 - ny * 1.6];
  style[8] = C(g[0], g[1], gr) + P(D`M${a[0]} ${a[1]}L${b[0]} ${b[1]}L${c[0]} ${c[1]}L${e[0]} ${e[1]}`) + P(pegs, O(0.65))
    + P(D`M${br1[0]} ${br1[1]}L${br2[0]} ${br2[1]}`, O(0.65)) + DOT(g[0] + ux * 1.4, g[1] + uy * 1.4, 0.7);
}
// 9 Lullaby Box: a music box with its crank, a star above
style[9] = R(4.6, 11, 12.6, 8.6, 1.6) + P('M4.6 11l1.6-3.6h12.6L17.2 11') + P('M17.2 15.4h2.6v-2.6', O(0.65)) + DOT(19.8, 12.2, 0.85)
  + C(10.9, 15.3, 1.5, O(0.65)) + DOT(11.4, 4, 0.8);
// 10 Gamelan Dream: a gong hung in its carved frame
style[10] = P('M2.8 4.4c.5.8 1.1 1.2 1.9 1.2h14.6c.8 0 1.4-.4 1.9-1.2') + P('M4.7 5.6v14.9M19.3 5.6v14.9') + C(12, 13.4, 4.6)
  + C(12, 13.4, 1.5, O(0.7)) + P('M10.2 5.6l.6 3.4M13.8 5.6l-.6 3.4', O(0.6)) + P('M3 20.5h3.4M17.6 20.5H21', O(0.6));
// 11 Gregorian Chant: square neumes on a four-line staff
{
  const sq = (x, y, s = 2.2) => `<rect x="${n(x - s / 2)}" y="${n(y - s / 2)}" width="${n(s)}" height="${n(s)}" fill="currentColor" stroke="none"/>`;
  style[11] = P('M3 6.75h18M3 10.25h18M3 13.75h18M3 17.25h18', O(0.55)) + sq(6.6, 15.5) + sq(11.6, 12) + sq(11.6, 8.5)
    + P('M12.7 8.5V12') + sq(17.2, 10.25) + P('M18.3 10.25v4.6', O(0.7));
}
// 12 Raga Dawn: the sun rising, an ornamented phrase gliding above it
style[12] = P('M3 17.6h18') + P('M6.6 17.6a5.4 5.4 0 0 1 10.8 0') + P('M10 20.4h4', O(0.55))
  + P('M3.6 8.4c2.4-3 4.2-3 5.6-.6s3 2.6 5.2-.4 4.2-2.6 6 0', O(0.65)) + DOT(20.4, 7.4, 0.75);
// 13 Nile Evening: a ney flute with its finger holes, under an evening moon
{
  const a0 = [5, 20], a1 = [19.6, 5.4], dx = a1[0] - a0[0], dy = a1[1] - a0[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * 1.15, ny = ux * 1.15;
  let holes = '';
  for (const f of [0.38, 0.5, 0.62]) holes += DOT(a0[0] + dx * f, a0[1] + dy * f, 0.62);
  style[13] = P(D`M${a0[0] + nx} ${a0[1] + ny}L${a1[0] + nx} ${a1[1] + ny}A1.15 1.15 0 0 0 ${a1[0] - nx} ${a1[1] - ny}L${a0[0] - nx} ${a0[1] - ny}A1.15 1.15 0 0 0 ${a0[0] + nx} ${a0[1] + ny}Z`)
    + holes + P(moon(7, 7.4, 3.2, 1.7, 2.8, -45), O(0.7)) + P('M13.2 20.4h7.4', O(0.55));
}
// 14 Neon Nocturne: a night skyline with a lit spire, the moon above
style[14] = P('M3 20.4h18') + P('M4.2 20.4v-6h3v6M8.6 20.4V10.2h3.2v10.2M13.2 20.4v-8h2.6v8M17.2 20.4v-4.6h2.6v4.6') + P('M10.2 10.2V6.4', O(0.7))
  + DOT(10.2, 5.4, 0.7) + P(moon(17.4, 6.4, 2.7, 1.4, 2.4, -150), O(0.7)) + DOT(14.5, 14.8, 0.6);
// 15 Piano Nocturne: a short keyboard under a crescent moon
style[15] = R(3.4, 11, 17.2, 9, 1.4) + P('M7.7 11v9M12 11v9M16.3 11v9', O(0.6)) + P('M6 11v4.6M10.2 11v4.6M13.8 11v4.6M18 11v4.6')
  + P(moon(15.6, 5.6, 2.8, 1.4, 2.4, -150), O(0.7)) + DOT(8.4, 5.4, 0.6);
// 16 Airports Drift: two asynchronous tape loops turning on offset centres
style[16] = C(8.6, 11.4, 5.2) + C(15.6, 13, 4.4, O(0.75)) + C(8.6, 11.4, 1.5, O(0.65)) + C(15.6, 13, 1.3, O(0.65))
  + P('M4.2 18.8c4.4 1.6 11.2 1.6 15.6 0', O(0.55)) + DOT(8.6, 6.2, 0.75) + DOT(19.9, 13, 0.7);
// 17 Harbour Nocturne: quiet keys suspended above calm harbour ripples
style[17] = R(4.2, 6.2, 15.6, 7.6, 1.3) + P('M8.1 6.2v7.6M12 6.2v7.6M15.9 6.2v7.6', O(0.6)) + P('M6.6 6.2v4M10.4 6.2v4M14 6.2v4M17.4 6.2v4')
  + P(wave(3.4, 17, 17.2, 0.9, 4), O(0.7)) + P(wave(6, 20, 12, 0.8, 3), O(0.55));
// 18 Tears in Rain: a sweeping analog brass wave behind slanted midnight rain
style[18] = P('M3 14.4c3-5.2 6-5.2 9 0s6 5.2 9 0') + P('M3 17.6c3-3 6-3 9 0s6 3 9 0', O(0.55))
  + P('M7.6 4.4l-1.2 3.8M12.6 3.8l-1.2 3.8M17.6 4.8l-1.2 3.8', O(0.7)) + DOT(12, 14.4, 0.8);
// 19 Winter Hearth: quiet piano keys beneath drifting winter snow
style[19] = R(4.2, 11.4, 15.6, 8.2, 1.3) + P('M8.1 11.4v8.2M12 11.4v8.2M15.9 11.4v8.2', O(0.6)) + P('M6.6 11.4v4.2M10.4 11.4v4.2M14 11.4v4.2M17.4 11.4v4.2')
  + DOT(6.8, 5.4, 0.75) + DOT(12, 4.4, 0.8) + DOT(17.2, 6, 0.75) + DOT(9.6, 8.2, 0.6) + DOT(14.8, 8.4, 0.6);
// 20 Night Train: two parallel rails gliding toward a distant moonlit horizon
style[20] = P('M3 10h18', O(0.55)) + P('M9.2 10 4.2 20.2M14.8 10 19.8 20.2')
  + P('M7.4 13.6h9.2M6 16.6h12M4.8 19.4h14.4', O(0.6)) + P(moon(12, 5.6, 2.2, 1.1, 1.9, -140), O(0.8));
// 21 Mirror Plateaux: still piano keys mirrored in a glass horizon
style[21] = P('M3 12h18') + P('M6 12V6.4h3V12M10.5 12V5h3V12M15 12V7.4h3V12')
  + P('M6 12v4.6h3V12M10.5 12v6h3V12M15 12v3.6h3V12', O(0.55));
// 22 Orbital Drift: vast harmonic orbital rings around a luminous planet core
style[22] = C(12, 12, 3.2) + P(ellP(12, 12, 9.2, 3.2, -24), O(0.8)) + P(ellP(12, 12, 7.2, 2.4, 26), O(0.55)) + DOT(18.6, 7.6, 0.75);
// 23 Velvet Decay: warm analog tape reel softening into luminous dust
style[23] = C(12, 12, 8.2) + C(12, 12, 2.6, O(0.75)) + P('M12 4.4v3M12 16.6v3M4.4 12h3M16.6 12h3', O(0.6))
  + DOT(18.8, 5.2, 0.7) + DOT(20.2, 8.2, 0.55) + DOT(5.2, 18.8, 0.65);
// 24 Arctic Stillness: frostbound crystalline horizon with aurora ribbon above
style[24] = P('M3 16.4 8.2 10.6l3.8 4.4 3.4-3.8L21 16.4') + P('M4 7.4c3-2.6 5.6-2.4 8 0s5 2.4 8-.4', O(0.7))
  + P('M4.6 19.6h14.8', O(0.55)) + DOT(12, 4.4, 0.75);
// 25 Lucid Stillness: overlapping slow harmonic breath circles
style[25] = C(9.6, 12, 5.2) + C(14.4, 12, 5.2, O(0.65)) + DOT(12, 12, 0.85) + DOT(12, 5.2, 0.65);
// 26 Chamber of Dusk: arched chamber dome with sustained strings
style[26] = P('M5.2 20V10.4a6.8 6.8 0 0 1 13.6 0V20M3.4 20h17.2') + P('M9.4 7.4v12.6M12 5.6v14.4M14.6 7.4v12.6', O(0.6));
// 27 Nine Quiet Rooms: delicate nine-pane Japanese postcard frame
style[27] = R(4, 4, 16, 16, 2) + P('M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16', O(0.6)) + DOT(12, 12, 0.85);
// 28 Black Forest Mist: pine silhouette above a quiet woodland pulse
style[28] = P('M12 3.8 6.6 13.4h2.8L5.4 18.6h13.2l-4-5.2h2.8Z') + P('M4 20.6c4.5-1.2 11.5 1.2 16 0', O(0.65)) + DOT(18.2, 6.2, 0.65);
// 29 Midnight Highway: desert road vanishing into a starlit horizon
style[29] = P('M3 10.6h18', O(0.55)) + P('M10.2 10.6 3.8 20.4M13.8 10.6 20.2 20.4') + P('M12 12.6v1.8M12 16v2.2', O(0.75)) + DOT(17.2, 5.6, 0.75);
// 30 Danny Boy: Irish harp arch over emerald valley
style[30] = P('M6 19.6V5.6c3.4-1.8 6.8 2 11.8-.4L8.8 19.6Z') + P('M8.8 6v13.2M11.4 6.6v9M14 6.6v5', O(0.6));
// 31 Winter Carillon: star over three hanging winter bells
style[31] = P(star(4, 3.0, 0.9, -90, 12, 6.2)) + P('M6 12.4h12M8.4 12.4v4.2M12 12.4v5.6M15.6 12.4v4.2', O(0.75)) + DOT(8.4, 17.6, 0.85) + DOT(12, 19, 0.95) + DOT(15.6, 17.6, 0.85);
// 32 Gymnopédie No. 1: slow 3/4 pendulum arc over quiet piano keys
style[32] = R(3.8, 12.2, 16.4, 7.6, 1.3) + P('M8 12.2v7.6M12 12.2v7.6M16 12.2v7.6', O(0.55)) + P('M6.5 12.2v4M10.5 12.2v4M14.5 12.2v4')
  + P('M6.8 8.6Q12 3.8 17.2 8.6', O(0.7)) + DOT(12, 6.2, 0.85);
// 33 Clair de Lune: crescent moon shining over luminous water ripples
style[33] = P(moon(12, 7.6, 3.6, 1.8, 3.1, -145)) + P(wave(3.6, 15.8, 16.8, 0.95, 4), O(0.75)) + P(wave(6.2, 19.4, 11.6, 0.8, 3), O(0.55));
// 34 Shenandoah: winding wide river & open fifths horizon
style[34] = P('M3 10.6c4.2-3.4 8.2-3.4 12.4-.4 2 1.4 3.8 1.2 5.6 0', O(0.65)) + P('M5.2 20.2c2.8-3.4 8.8-3.4 13.6-6.8')
  + P('M9.8 20.2c2.2-2.2 6.6-2.4 10.2-4.8', O(0.55)) + DOT(16.8, 5.4, 0.75);
// 35 Sakura Sakura: five-petal Japanese cherry blossom
style[35] = Array.from({ length: 5 }, (_, k) => { const a = -90 + k * 72; const [x, y] = pt(4.8, a, 12, 12); return P(ellP(x, y, 3.0, 2.0, a)); }).join('') + C(12, 12, 1.5, O(0.75));

// 36 Brahms Lullaby: a crescent moon and a star
style[36] = P('M15.6 4.4a7.8 7.8 0 1 0 4 12.6 6.6 6.6 0 0 1-4-12.6Z') + DOT(18.4, 6.4, 1.0);
// 37 Auld Lang Syne: two linked rings
style[37] = C(9.4, 12, 5.2) + C(14.6, 12, 5.2, O(0.7));
// 38 Ave Maria: an arch with a star in it
style[38] = P('M5.4 20.4V11a6.6 6.6 0 0 1 13.2 0v9.4') + DOT(12, 11.2, 1.3) + P('M3.6 20.4h16.8', O(0.6));
// 39 Chopin Prelude: a falling line over a slow pulse
style[39] = P('M4 8.4h9.6c2.4 0 3.4 1 3.4 3v4.6', O(0.9)) + P('M4 12.6h5M4 16.8h5', O(0.55)) + DOT(17, 18.6, 1.3);
// 40 Raindrop Prelude: a single drop
style[40] = P('M12 3.8c3.2 4 5.2 6.6 5.2 9.4a5.2 5.2 0 0 1-10.4 0c0-2.8 2-5.4 5.2-9.4Z') + P('M10.2 14.2a2 2 0 0 0 1.6 1.8', O(0.6));
// 41 Solace: a low sun over a still horizon
style[41] = P('M7.6 16a4.4 4.4 0 0 1 8.8 0') + P('M3.6 16h16.8M6 19.4h12', O(0.6)) + P('M12 5.4v2.4M5.8 8.2l1.7 1.7M18.2 8.2l-1.7 1.7', O(0.6));

// 42 Traumerei: a thought cloud, for dreaming
style[42] = P('M7 15.6h10a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6 1.1A2.9 2.9 0 0 0 7 15.6Z') + DOT(8.4, 19.2, 0.9) + DOT(5.8, 21, 0.6);
// 43 Prelude in C: a slow rising wave of broken chord, five notes over a line
style[43] = P('M4 19.6h16', O(0.55)) + DOT(6, 16.4, 0.95) + DOT(9, 12.6, 0.95) + DOT(12, 9, 0.95) + DOT(15, 12.6, 0.95) + DOT(18, 16.4, 0.95);
// 44 Gnossienne: a spiral turning inwards
style[44] = P('M12 12.2a1.4 1.4 0 0 1 1.4 1.4 3 3 0 0 1-3 3 4.6 4.6 0 0 1-4.6-4.6 6.2 6.2 0 0 1 6.2-6.2 7.8 7.8 0 0 1 7.8 7.8');
// 45 Arabesque: two flowing lines under a star
style[45] = P('M3.6 14c3-6 5.4 6 8.4 0s5.4 6 8.4 0') + P('M3.6 18.2c3-4.8 5.4 4.8 8.4 0s5.4 4.8 8.4 0', O(0.55)) + DOT(12, 6.4, 0.85);
// 46 Nocturne: a moon over a still line
style[46] = P(moon(12, 9.4, 4.2, 2, 3.6, -145)) + P('M5 19h14', O(0.55)) + DOT(18, 5.4, 0.7);
// 47 Goldberg Aria: three notes on a three-line staff
style[47] = P('M4 7h16M4 11h16M4 15h16', O(0.45)) + DOT(7.5, 15, 1.5) + DOT(12, 11, 1.5) + DOT(16.5, 7, 1.5);
// 48 Apres un reve: a hill under three stars
style[48] = P('M5 17.6h14') + P('M6.4 17.6a5.6 5.6 0 0 1 11.2 0', O(0.7)) + DOT(9, 7.5, 0.7) + DOT(15, 6, 0.9) + DOT(12, 10.2, 0.6);
// 49 Prelude in B minor: three slow descending bars over a dot
style[49] = P('M5 7.6h14M7 12h10M9.4 16.4h5.2', O(0.9)) + DOT(12, 19.8, 0.8);
// 50 Canon: the same wave sung twice, one after the other
style[50] = P('M3.4 9.6c2.6-3.4 5-3.4 7.6 0s5 3.4 7.6 0') + P('M6.4 16c2.6-3.4 5-3.4 7.6 0s5 3.4 7.6 0', O(0.7));

// 51 Moonlight Sonata: a moon over slow triplet ripples
style[51] = P(moon(12, 8.4, 4, 1.9, 3.4, -145)) + P('M4 16c2.6-2 5-2 7.5 0s5 2 8.5 0', O(0.7)) + P('M6 19.6c2.2-1.4 4.2-1.4 6 0s3.8 1.4 6 0', O(0.5));

// 52 Pavane: a stately arch over a step
style[52] = P('M5 17.4c0-5.4 3-8.6 7-8.6s7 3.2 7 8.6') + DOT(12, 5.4, 0.8) + P('M4 19.8h16', O(0.55));
// 53 Prelude in A: a sprig with two leaves
style[53] = P('M12 20.4V6.6') + P('M12 10.4c-3.4-.4-5-2.2-5.4-4.8 3.4.1 5.2 1.8 5.4 4.8Z') + P('M12 14.8c3.4-.4 5-2.2 5.4-4.8-3.4.1-5.2 1.8-5.4 4.8Z', O(0.8));
// 54 Gnossienne No. 3: a half-closed eye
style[54] = P('M3.8 12c3.4-4.8 12.6-4.8 16.4 0-3.8 4.8-13 4.8-16.4 0Z') + DOT(12, 12, 1.7);
// 55 Brahms Waltz: three beats under one arc
style[55] = DOT(5.8, 17, 1.2) + DOT(12, 7.4, 1.2) + DOT(18.2, 17, 1.2) + P('M5.8 17C7 8.4 17 8.4 18.2 17', O(0.5));
// 56 Morning Prayer: a low sun with short rays
style[56] = P('M4 17.6h16') + P('M7.6 17.6a4.4 4.4 0 0 1 8.8 0') + P('M12 6.8v2.4M5.8 10.2l1.7 1.7M18.2 10.2l-1.7 1.7', O(0.7));
// 57 Old French Song: a lute
style[57] = P('M8.6 20.4a4.4 4.4 0 1 1 0-8.8 4.4 4.4 0 0 1 0 8.8Z') + P('M11.8 12.6 19 4.6') + DOT(8.6, 16, 0.8);
// 58 Dolly Berceuse: a cradle
style[58] = P('M4 11.6h16c0 4.4-3.6 7-8 7s-8-2.6-8-7Z') + P('M3 21h18', O(0.55)) + DOT(9, 7.6, 0.8) + DOT(13.4, 6, 0.8);

// Soundscapes, for the Now Playing window (0 off, 4 and 5 retired)
const cloud = 'M7.2 15.6h9.6a3.4 3.4 0 0 0 .4-6.8 5 5 0 0 0-9.6 1A2.9 2.9 0 0 0 7.2 15.6Z';
const scape = [];
scape[1] = P(cloud) + P('M12.6 15.6l-1.7 2.9h2.4l-1.5 2.9');
scape[2] = P('M3 10.5c2-2.6 4-2.6 6 0s4 2.6 6 0 4-2.6 6 0') + P('M3 15.5c2-2.6 4-2.6 6 0s4 2.6 6 0 4-2.6 6 0', O(0.65)) + DOT(18, 5.6, 0.7);
scape[12] = P('M4 5h16') + P('M7.5 5v8M12 5v12M16.5 5v7') + DOT(7.5, 14.6) + DOT(12, 18.6) + DOT(16.5, 13.6);
scape[13] = P('M3 20a9 14 0 0 1 18 0') + P('M12 9.5c1.6 2.2 2.4 3.6 2.4 4.8a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.6 2.4-4.8Z') + P('M8 20h8', O(0.6));
scape[3] = P('M12 3.6 6.8 11.4h3L6.2 17.2h11.6L14.2 11.4h3Z') + P('M12 17.2v3.4') + P('M3.6 20.6h16.8', O(0.55));
scape[6] = P('M3.4 6.4c4.4 0 4.2 4.2 8.6 4.2s4.2 4.2 8.6 4.2') + P('M3.4 11.6c4.4 0 4.2 4.2 8.6 4.2s4.2 4.2 8.6 4.2', O(0.65)) + DOT(6.6, 17.8, 0.7);
scape[7] = P(moon(12, 8.2, 4.2, 2, 3.6, -140)) + P('M3 18c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0 3-1.6 4.5 0 3-1.6 4.5 0', O(0.65));
scape[8] = P('M4.2 17.8 16.6 3.6M6.6 19.9 19 5.7') + P('M4.2 17.8l2.4 2.1M16.6 3.6l2.4 2.1') + DOT(9.4, 14.6, 0.75) + DOT(11.6, 12, 0.75) + DOT(13.8, 9.5, 0.75)
  + P('M2.8 9.6a9.4 9.4 0 0 1 3.6-5.2', O(0.55)) + P('M21.2 14.4a9.4 9.4 0 0 1-3.6 5.2', O(0.55));
scape[9] = P(cloud) + P('M8.6 18l-.9 2.4M12.2 18l-.9 2.4M15.8 18l-.9 2.4', O(0.7));
scape[10] = P('M3 12c3-3.6 6 3.6 9 0s6 3.6 9 0') + P('M3 16.6c3-2.2 6 2.2 9 0s6 2.2 9 0', O(0.6)) + P('M3 7.4c3-2.2 6 2.2 9 0s6 2.2 9 0', O(0.6));

// Lake at dusk: a low sun, a bird over still water
scape[11] = P('M7.6 8.4q2.2-2.8 4.4 0q2.2-2.8 4.4 0') + P('M3 14.4c2-1.8 4-1.8 6 0s4 1.8 6 0 4-1.8 6 0') + P('M5.4 18.8c1.6-1.4 3.2-1.4 4.8 0s3.2 1.4 4.8 0 2.6-1.1 3.6-.6', O(0.6));
scene[39] = P('M7.4 14a4.6 4.6 0 0 1 9.2 0') + P('M2.8 14h18.4') + P('M5.6 17.4h12.8', O(0.65)) + P('M9 20.4h6', O(0.45)) + P('M8.4 5.6q1.8-2.2 3.6 0q1.8-2.2 3.6 0', O(0.8));

export const ICONS = {};
fig.forEach((v, i) => { ICONS['fig' + i] = v; });
Object.assign(ICONS, { gallery, music, scenes, plateRound, plateSquare });
scene.forEach((v, i) => { ICONS['scene' + i] = v; });
style.forEach((v, i) => { ICONS['style' + i] = v; });
scape.forEach((v, i) => { if (v) ICONS['scape' + i] = v; });

// The layers of the Now Playing window: textures, effects, and the window itself
Object.assign(ICONS, {
  texRain: P('M7 5l-1.6 4M12.4 4l-1.6 4M17.8 5l-1.6 4M8.6 12l-1.6 4M14 11l-1.6 4', O(0.85)) + P('M5 19.6h14', O(0.55)) + DOT(10.6, 18.4, 0.6),
  texWind: P('M3 9h10.6a2.8 2.8 0 1 0-2.8-2.8') + P('M3 13.4h15a2.8 2.8 0 1 1-2.8 2.8') + P('M3 17.6h6.4', O(0.6)),
  texSand: P('M3.6 17.6c3-3.4 5.6-5 8.4-5s5.4 1.6 8.4 5') + DOT(8.4, 9, 0.7) + DOT(12, 6.4, 0.7) + DOT(15.6, 9, 0.7) + DOT(10.2, 4, 0.55) + DOT(13.8, 4, 0.55) + P('M3 20.4h18', O(0.55)),
  texDrops: P('M12 3.6c3 4.4 5 7.2 5 9.6a5 5 0 0 1-10 0C7 10.8 9 8 12 3.6Z') + P('M9.6 13.6a2.6 2.6 0 0 0 2.4 2.4', O(0.6)),
  breath: C(12, 12, 3.2) + C(12, 12, 6.2, O(0.7)) + C(12, 12, 9.2, O(0.55)),
  quote: C(7.8, 9.6, 2.4) + P('M10.2 9.6c0 3.4-1.7 5.6-4.6 6.8') + C(15.8, 9.6, 2.4) + P('M18.2 9.6c0 3.4-1.7 5.6-4.6 6.8') + P('M5 20h14', O(0.55)),
  // gas clouds: two soft billows curling into each other
  gas: P('M4 15.4c0-2.6 2-4.4 4.4-4.4.6-2.8 3-4.6 5.8-4.2 2.6.4 4.4 2.6 4.4 5.2 1.6.4 2.6 1.8 2.6 3.4 0 2-1.6 3.4-3.6 3.4H7.4C5.5 18.8 4 17.4 4 15.4Z')
    + P('M9.2 15c.2-1.6 1.6-2.6 3.2-2.4 1.4.2 2.2 1.4 2 2.6-.2 1-1.2 1.6-2.2 1.4', O(0.6)),
  stars: P('M12 4.2l1.4 4.4 4.4 1.4-4.4 1.4L12 15.8l-1.4-4.4L6.2 10l4.4-1.4Z') + DOT(18.4, 17.4, 0.8) + DOT(5.8, 18, 0.65) + DOT(19, 4.8, 0.6),
  sleep: P(moon(10.4, 13, 6.4, 3, 5.4, -135)) + P('M15 4.2h3.6l-3.6 3.6h3.6', O(0.7)),
  sit: P('M7 3.6h10M7 20.4h10') + P('M8 3.6c0 5 8 4.8 8 8.4s-8 3.4-8 8.4M16 3.6c0 5-8 4.8-8 8.4s8 3.4 8 8.4', O(0.7)) + DOT(12, 17.6, 0.8),
  journey: P('M12 20.6V3.6', O(0.55)) + DOT(12, 19.4, 1.05) + DOT(12, 15.2, 0.9) + DOT(12, 11, 0.9) + DOT(12, 6.8, 0.9) + C(12, 3.8, 1.4),
  tone: P('M9 3.6v6.8a3 3 0 0 0 6 0V3.6') + P('M12 13.4v7') + P('M4.4 8.4c-1 1.6-1 3.6 0 5.2M19.6 8.4c1 1.6 1 3.6 0 5.2', O(0.6)),
  nowplaying: P('M5 19.4v-6.6M9.6 19.4V5.6M14.2 19.4V9.4M18.8 19.4v-4.2') + P('M3 21h18', O(0.55)),
  mixes: P('M6.6 3.6h10.8v16.8L12 16.8l-5.4 3.6Z') + P('M10.4 8v4.8l4-2.4Z', O(0.8)),
});

// Focus (binaural beats): a headband with two ear cups, and a slow beat between them
ICONS.focus = '<path d="M5.2 13.2v-1.4a6.8 6.8 0 0 1 13.6 0v1.4"/><rect x="3.6" y="13" width="3.4" height="6" rx="1.5"/><rect x="17" y="13" width="3.4" height="6" rx="1.5"/><path d="M9.4 16c.87-1.2 1.73-1.2 2.6 0s1.73 1.2 2.6 0" stroke-opacity=".6"/><circle cx="12" cy="11.2" r=".8" fill="currentColor" stroke="none"/>';
