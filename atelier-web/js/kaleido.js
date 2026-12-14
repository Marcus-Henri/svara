// Svara kaleidoscopes: slow mirrored mandalas, one for every tone. All drawn live on the graphics card; no video, no images.
// Everything moves slowly on purpose: a full turn takes about fifteen minutes and a ring takes over a minute to drift outward.

// hz null: follow the chakra tone of the chosen tuning. fold: mirrored sectors. weave/lace/petals/beads: how much of each layer.
export const KALEIDOS = [
  { id: 'root', name: 'Root Ember', chakra: 0, fold: 8, weave: 1.0, lace: 0.55, petals: 0.8, beads: 0.6, scale: 4.2, style: 26, scape: 7, vol: 0.5, col: ['#14060a', '#7d1f2b', '#e0663a', '#f2cf8a', '#1f8f86'], shape: [0.1, 1.0, 0.95, 0.0], with: 'Chamber of Dusk and a deep night hum' },
  { id: 'sacral', name: 'Sacral Tide', chakra: 1, fold: 12, weave: 0.9, lace: 0.8, petals: 0.7, beads: 0.8, scale: 5.0, style: 7, scape: 6, vol: 0.45, col: ['#160a16', '#8a3b12', '#f0933d', '#ffe0b0', '#2e4fa8'], shape: [0.07, 0.0, 0.45, 0.55], with: 'bowl swells and a gentle stream' },
  { id: 'solar', name: 'Solar Bloom', chakra: 2, fold: 10, weave: 1.0, lace: 0.5, petals: 1.0, beads: 0.7, scale: 4.6, style: 3, scape: 3, vol: 0.5, col: ['#16110a', '#8a6414', '#efc94a', '#fff3c4', '#7a3fa0'], shape: [0.22, 0.35, 0.3, 0.0], with: 'slow chords and a quiet forest' },
  { id: 'heart', name: 'Heart Lotus', chakra: 3, fold: 12, weave: 0.85, lace: 0.65, petals: 1.0, beads: 0.6, scale: 3.8, style: 21, scape: 11, vol: 0.55, col: ['#04120f', '#11634a', '#5fc98f', '#f4d4c8', '#d9618a'], shape: [0.13, 0.0, 0.25, 0.0], with: 'Mirror Plateaux and the lake at dusk' },
  { id: 'throat', name: 'Sky Voice', chakra: 4, fold: 16, weave: 0.9, lace: 0.9, petals: 0.55, beads: 0.8, scale: 5.4, style: 16, scape: 2, vol: 0.45, col: ['#050c1c', '#12467e', '#4ba3e6', '#dff1ff', '#e2a94e'], shape: [0.05, 0.75, 0.85, 0.35], with: 'Airports Drift and ocean waves' },
  { id: 'brow', name: 'Indigo Eye', chakra: 5, fold: 6, weave: 1.0, lace: 0.9, petals: 0.7, beads: 0.5, scale: 4.4, style: 25, scape: 9, vol: 0.45, col: ['#08061a', '#2f2a7a', '#7a6ae0', '#cfc6ff', '#e08a3c'], shape: [0.28, 1.0, 0.6, -0.5], with: 'Lucid Stillness and soft rain' },
  { id: 'crown', name: 'Thousand Petals', chakra: 6, fold: 24, weave: 0.8, lace: 0.7, petals: 1.0, beads: 0.9, scale: 3.4, style: 22, scape: 12, vol: 0.5, col: ['#100819', '#5a2f86', '#b48ae8', '#fdeeff', '#e9c46a'], shape: [0.06, 0.2, 0.2, 0.25], with: 'Orbital Drift and garden wind chimes' },
  { id: 'om', name: 'Om · Earth Year', hz: 136.1, fold: 9, weave: 0.7, lace: 0.5, petals: 0.9, beads: 1.0, scale: 3.2, style: 8, scape: 10, vol: 0.4, col: ['#0f0a06', '#5a3418', '#b9793a', '#ecd9b0', '#2f7a6b'], shape: [0.04, 0.5, 0.7, 0.0], with: 'a tanpura drone and brown noise' },
  { id: 'deep', name: 'Deep Well', hz: 174, fold: 7, weave: 1.0, lace: 0.8, petals: 0.5, beads: 0.5, scale: 3.6, style: 27, scape: 13, vol: 0.5, col: ['#02080c', '#0d3d4a', '#2f8f95', '#b9e6dc', '#5b52b8'], shape: [0.18, 0.0, 0.5, 0.8], with: 'Nine Quiet Rooms and crystal cave drips' },
  { id: 'moon', name: 'Moon Silver', hz: 210.42, fold: 14, weave: 0.75, lace: 0.95, petals: 0.65, beads: 0.9, scale: 4.8, style: 15, scape: 11, vol: 0.5, col: ['#060913', '#34456e', '#9db2d8', '#f4f1e6', '#8a6fc0'], shape: [0.12, 0.85, 0.4, -0.3], with: 'Piano Nocturne and the lake at dusk' },
  { id: 'moss', name: 'Moss Temple', hz: 285, fold: 5, weave: 1.0, lace: 0.6, petals: 0.9, beads: 0.7, scale: 4.0, style: 24, scape: 8, vol: 0.6, col: ['#080f09', '#2f5233', '#8fae5a', '#eadfae', '#c2673a'], shape: [0.3, 0.6, 0.55, 0.0], with: 'Arctic Stillness and a slow rainstick' },
  { id: 'rose', name: 'Rose Gold 432', hz: 432, fold: 18, weave: 0.9, lace: 0.55, petals: 0.95, beads: 0.8, scale: 4.3, style: 32, scape: 12, vol: 0.45, col: ['#140a0d', '#7a3a4c', '#d98c92', '#ffe6cf', '#3f8f9f'], shape: [0.09, 0.3, 0.75, 0.2], with: 'Gymnopédie and garden wind chimes' },
];

const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const FS = `#version 300 es
precision highp float;
out vec4 O;
uniform vec2 uRes;
uniform float uT, uGlow, uMix;
uniform vec4 uA, uB, uLayA, uLayB, uShA, uShB;   // (fold, scale, seed), (weave, lace, petals, beads), (lobes, point, facets, twist)
uniform vec3 uCA[5], uCB[5];
#define TAU 6.28318530718

vec3 ramp(vec3 C[5], float x){
  x = fract(x) * 6.0;                     // out and back through the colours, so there is never a hard seam
  if (x > 3.0) x = 6.0 - x;
  int i = int(min(floor(x), 2.0)); float f = smoothstep(0.0, 1.0, x - float(i));
  return mix(C[i], C[i + 1], f);
}
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float wedge(float a, float n){ float s = TAU / n; return abs(mod(a, s) - s * 0.5); }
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
  uv *= 1.0 - 0.012 * sin(uT / 1.9);                             // a slow breath
  vec3 col = vec3(0.0);
  if (uMix < 0.999) col += mandala(uv, uA, uLayA, uShA, uCA, px) * (1.0 - uMix);
  if (uMix > 0.001) col += mandala(uv, uB, uLayB, uShB, uCB, px) * uMix;
  float r = length(uv);
  col *= 1.0 - 0.55 * smoothstep(0.75, 2.0, r);                  // soft dark edges
  col = col * 1.45 / (1.0 + col * 0.55);
  col = max(mix(vec3(dot(col, vec3(0.3, 0.6, 0.1))), col, 1.22), 0.0);   // jewel colours, still soft
  col *= 0.96 + uGlow * 0.12;
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // no banding
  O = vec4(col, 1.0);
}`;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export class Kaleido {
  constructor(after) {
    this.on = false; this.current = null; this.from = null; this.mix = 1; this.t = Math.random() * 3000; this.glow = 0;
    const cv = document.createElement('canvas');
    cv.id = 'kaleido'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;visibility:hidden;transition:opacity 4s ease,visibility 0s linear 4s';
    after.insertAdjacentElement('afterend', cv);
    this.cv = cv; this.gl = null;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.gl = null; });
    cv.addEventListener('webglcontextrestored', () => this._init());
  }

  _init() {
    const gl = this.cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('kaleidoscope shader', gl.getShaderInfoLog(s));
      return s;
    };
    const pg = gl.createProgram();
    gl.attachShader(pg, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pg, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pg);
    if (!gl.getProgramParameter(pg, gl.LINK_STATUS)) { console.warn('kaleidoscope link', gl.getProgramInfoLog(pg)); return false; }
    gl.useProgram(pg); gl.bindVertexArray(gl.createVertexArray());
    this.u = {};
    ['uRes', 'uT', 'uGlow', 'uMix', 'uA', 'uB', 'uLayA', 'uLayB', 'uShA', 'uShB', 'uCA', 'uCB'].forEach((k) => { this.u[k] = gl.getUniformLocation(pg, k); });
    this.gl = gl;
    return true;
  }

  // k is one of KALEIDOS; returns false where the device cannot draw it
  show(k) {
    if (!this.gl && !this._init()) return false;
    if (this.current !== k) {
      this.from = this.on && this.current ? this.current : k;
      this.current = k; this.mix = this.from === k ? 1 : 0;        // one melts into the next
    }
    if (!this.on) { this.on = true; this.shownAt = performance.now(); this._last = 0; }
    clearTimeout(this._off);
    this.cv.style.transition = 'opacity 4s ease';
    this.cv.style.visibility = 'visible';
    this.frame(0.05, true);
    this.cv.style.opacity = '1';
    return true;
  }

  hide() {
    if (!this.on) return;
    this.on = false;
    this.cv.style.transition = 'opacity 4s ease,visibility 0s linear 4s';
    this.cv.style.opacity = '0'; this.cv.style.visibility = 'hidden';
  }

  // true once it fully covers what is underneath, so that need not be drawn
  get covering() { return this.on && performance.now() - this.shownAt > 4200; }

  frame(dt, force, level = 0, calm = false) {
    const gl = this.gl; if (!gl || !this.current) return;
    this._acc = (this._acc || 0) + dt;
    if (!force && this._acc < 1 / 31) return;                       // thirty frames a second is plenty for something this slow
    const step = Math.min(this._acc, 0.1); this._acc = 0;
    this.t += step * (calm ? 0.35 : 1);
    this.mix = Math.min(1, this.mix + step / 6);
    this.glow += (Math.min(1, level) - this.glow) * Math.min(1, step * 0.8);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = Math.round(this.cv.clientWidth * dpr), h = Math.round(this.cv.clientHeight * dpr);
    const shrink = Math.min(1, Math.sqrt(1700000 / Math.max(1, w * h)));
    w = Math.max(2, Math.round(w * shrink)); h = Math.max(2, Math.round(h * shrink));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    gl.viewport(0, 0, w, h);
    const u = this.u, a = this.from || this.current, b = this.current;
    const seed = (k) => (KALEIDOS.indexOf(k) * 0.173) % 1;
    gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uT, this.t); gl.uniform1f(u.uGlow, this.glow); gl.uniform1f(u.uMix, this.mix);
    gl.uniform4f(u.uA, a.fold, a.scale, seed(a), 0); gl.uniform4f(u.uB, b.fold, b.scale, seed(b), 0);
    gl.uniform4f(u.uLayA, a.weave, a.lace, a.petals, a.beads); gl.uniform4f(u.uLayB, b.weave, b.lace, b.petals, b.beads);
    gl.uniform4fv(u.uShA, a.shape); gl.uniform4fv(u.uShB, b.shape);
    gl.uniform3fv(u.uCA, a.col.flatMap(rgb)); gl.uniform3fv(u.uCB, b.col.flatMap(rgb));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
