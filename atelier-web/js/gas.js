// Svara (web): coloured gas clouds behind the mandala, a slow fluid that breathes with the sound.
// The solver is adapted from WebGL-Fluid-Simulation by Pavel Dobryakov (MIT licence, see js/vendor/LICENSES.txt),
// ported to WebGL2 and retuned to be calm: low force, little swirl, long-lingering colour.
// It shares the plate's WebGL2 context; the backdrop shader samples the dye texture directly.

const VS = `#version 300 es
precision highp float;
uniform vec2 texelSize;
out vec2 vUv, vL, vR, vT, vB;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);
  vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv, vL, vR, vT, vB;
out vec4 o;
`;
const FS = {
  clear: HEAD + `uniform sampler2D uTexture; uniform float value;
void main() { o = value * texture(uTexture, vUv); }`,
  splat: HEAD + `uniform sampler2D uTarget; uniform float aspectRatio, radius, cap; uniform vec3 color; uniform vec2 point;
void main() {
  vec2 p = vUv - point; p.x *= aspectRatio;
  vec3 s = exp(-dot(p, p) / radius) * color;
  o = vec4(min(texture(uTarget, vUv).xyz + s, vec3(cap)), 1.0);
}`,
  advect: HEAD + `uniform sampler2D uVelocity, uSource; uniform vec2 texelSize; uniform float dt, dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * texelSize;
  o = texture(uSource, coord) / (1.0 + dissipation * dt);
}`,
  divergence: HEAD + `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x, R = texture(uVelocity, vR).x, T = texture(uVelocity, vT).y, B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x; if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  curl: HEAD + `uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y, R = texture(uVelocity, vR).y, T = texture(uVelocity, vT).x, B = texture(uVelocity, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
  vorticity: HEAD + `uniform sampler2D uVelocity, uCurl; uniform float curl, dt;
void main() {
  float L = texture(uCurl, vL).x, R = texture(uCurl, vR).x, T = texture(uCurl, vT).x, B = texture(uCurl, vB).x, C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001; force *= curl * C; force.y *= -1.0;
  vec2 v = texture(uVelocity, vUv).xy + force * dt;
  o = vec4(clamp(v, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: HEAD + `uniform sampler2D uPressure, uDivergence;
void main() {
  float L = texture(uPressure, vL).x, R = texture(uPressure, vR).x, T = texture(uPressure, vT).x, B = texture(uPressure, vB).x;
  o = vec4((L + R + B + T - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: HEAD + `uniform sampler2D uPressure, uVelocity;
void main() {
  float L = texture(uPressure, vL).x, R = texture(uPressure, vR).x, T = texture(uPressure, vT).x, B = texture(uPressure, vB).x;
  vec2 v = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  o = vec4(v, 0.0, 1.0);
}`,
};

// The gas is breathed out evenly all round the plate's rim and from the background figure's own lines, not puffed in blobs.
// Every frame the emitter relaxes the dye toward a target colour on those places (so the density can never pile up into a slab)
// and gives the air there a gentle outward push and a little turbulence. The sound decides how much, how fast and in which
// colour: each sounding note stains its own stretch of the rim (its pitch class always the same place), and the fluid
// carries the stains out and winds them together.
const EMIT = `
uniform sampler2D uTarget, uLines;
uniform float aspectRatio, dt, time, rate, push, kick, lineRate, turb, sink, bandW, ringOff, level, bass, bright, hue, sat, shape, lineOn;
uniform vec2 centre, ringR;
uniform float pcE[12], pcH[12];
vec3 hsv3(float h, float s, float v) { vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
float hn(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }
void emitter(out float m, out float mv, out vec3 c, out float boost, out vec2 p) {
  p = (vUv - centre) * vec2(aspectRatio, 1.0);
  vec2 q = p / ringR;
  float rn = shape < 0.5 ? max(abs(q.x), abs(q.y)) : length(q);
  float dist = (rn - 1.0) * 0.5 * (ringR.x + ringR.y);
  float a = atan(q.y, q.x);
  float nz = 0.45 + 1.20 * pow(0.5 + 0.5 * sin(a * 7.0 + time * 0.23 + 1.9 * sin(a * 4.0 - time * 0.13)), 1.3) * (0.75 + 0.25 * sin(a * 2.0 + time * 0.07));
  float x = (dist - ringOff) / bandW, xv = (dist - ringOff) / (bandW * 2.4);
  m = exp(-x * x) * nz; mv = exp(-xv * xv);
  float hh = hue + 0.26 * sin(a * 2.0 + time * 0.11) + 0.14 * sin(a * 3.0 - time * 0.08 + dist * 6.0) + 0.60 * dist;
  c = hsv3(hh, sat, 1.0);
  float wsum = 0.0; vec3 nc = vec3(0.0);
  for (int i = 0; i < 12; i++) {
    float ang = mod(float(i) * 7.0, 12.0) / 12.0 * 6.2832 - 1.5708;
    float da = abs(mod(a - ang + 3.1416, 6.2832) - 3.1416);
    float w = pcE[i] * exp(-da * da / 0.20);
    wsum += w; nc += w * hsv3(pcH[i], sat, 1.0);
  }
  c = mix(c, nc / max(wsum, 1e-4), clamp(wsum * 1.4, 0.0, 0.85));
  c = mix(c, c * vec3(0.75, 0.45, 1.0), clamp(bass * 0.8, 0.0, 0.7));      // bass runs the colour deep and violet
  boost = 1.0 + 1.3 * wsum;
}
`;
FS.emitDye = HEAD + EMIT + `
void main() {
  float m, mv, boost; vec3 c; vec2 p;
  emitter(m, mv, c, boost, p);
  vec3 dye = texture(uTarget, vUv).rgb;
  float lv = (0.55 + 0.9 * level) * (1.0 + 0.7 * kick);                  // a beat breathes out a little more
  dye += max(vec3(0.0), c * (rate * lv * m * boost) - dye) * min(1.0, 1.8 * dt);
  if (lineOn > 0.5) {                                    // the background figure breathes out too, from its own lines
    vec3 lc = texture(uLines, vUv).rgb; float ll = max(lc.r, max(lc.g, lc.b));
    vec3 lcol = mix(lc / max(ll, 1e-3), c, 0.85);
    float lt = min(ll * lineRate, 0.7);
    dye += max(vec3(0.0), lcol * (lt * rate * lv * (0.55 + 0.45 * boost)) - dye) * min(1.0, 1.4 * dt);
  }
  float outd = (length(p / ringR) - 1.0) * 0.5 * (ringR.x + ringR.y);   // how far outside the rim: the gas thins away out there, so it never floods a narrow screen
  float eg = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  dye *= 1.0 - min(1.0, dt * sink * max(smoothstep(0.22, 0.52, outd), 1.0 - smoothstep(0.02, 0.10, eg)));
  o = vec4(dye, 1.0);
}`;
// Lightweight velocity-only emitter mask (skips the 12-pitch-class color loop & 13 hsv3 calls)
const EMIT_VEL_COMMON = `
uniform sampler2D uTarget, uLines;
uniform float aspectRatio, dt, time, push, kick, lineRate, turb, bandW, ringOff, level, bass, bright, shape, lineOn;
uniform vec2 centre, ringR;
float hn(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }
`;
FS.emitVel = HEAD + EMIT_VEL_COMMON + `
uniform sampler2D uDye; uniform float post, buoy;
void main() {
  vec2 p = (vUv - centre) * vec2(aspectRatio, 1.0);
  vec2 q = p / ringR;
  float rn = shape < 0.5 ? max(abs(q.x), abs(q.y)) : length(q);
  float dist = (rn - 1.0) * 0.5 * (ringR.x + ringR.y);
  float xv = (dist - ringOff) / (bandW * 2.4);
  float mv = exp(-xv * xv);
  vec2 v = texture(uTarget, vUv).xy;
  vec3 lc = lineOn > 0.5 ? texture(uLines, vUv).rgb : vec3(0.0);
  float lm = clamp(max(lc.r, max(lc.g, lc.b)) * lineRate, 0.0, 1.0);
  if (post > 0.5) {
    vec2 dir = p / (length(p) + 1e-4);
    float spd = push * (0.45 + 0.9 * level + 1.2 * bass + 1.5 * kick);
    vec2 perp = vec2(-dir.y, dir.x);
    float sw = 2.0 * vn(vec2(atan(p.y, p.x) * 2.2 + 6.0, time * 0.12)) - 1.0;       // the drift swings clockwise and anticlockwise along the rim, so the smoke rolls into curls
    v = mix(v, dir * spd + perp * spd * 1.1 * sw, clamp(3.0 * dt * (mv + 0.5 * lm), 0.0, 0.6));
  } else {
    vec2 tp = p * (2.2 + 3.0 * bright) + time * 0.10;
    v += turb * (vec2(vn(tp), vn(tp + 17.3)) - 0.5) * (mv + 1.0 * lm) * dt;
    vec3 dd = texture(uDye, vUv).rgb;
    v.y += buoy * max(dd.r, max(dd.g, dd.b)) * 3.0 * dt;
  }
  o = vec4(v, 0.0, 1.0);
}`;

// calm tuning (Pavel's defaults are 1, 0.2, 0.8, 20, 30, 6000, 0.25)
const DYE_FADE = 0.8, VEL_FADE = 0.35, PRESSURE = 0.8, ITER = 16, SPLAT_FORCE = 900;

function hsv(h, s, v) {
  const k = (n) => (n + h * 6) % 6, f = (n) => v - v * s * Math.max(0, Math.min(k(n), 4 - k(n), 1));
  return [f(5), f(3), f(1)];
}

export class GasClouds {
  constructor(gl, vao) {
    this.gl = gl; this.vao = vao;
    this.p = {};
    for (const k of Object.keys(FS)) this.p[k] = this._program(VS, FS[k]);
    this.simW = 0; this.simH = 0; this.dyeW = 0; this.dyeH = 0;
    this.curlAmt = 10; this.time = 0;
    this._puffT = 0.6; this._ang = Math.random() * 6.283; this._onsetCool = 0;
  }

  _program(vs, fs) {
    const gl = this.gl, p = gl.createProgram(), sh = [];
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('gas shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s); sh.push(s);
    }
    gl.linkProgram(p);
    sh.forEach((s) => gl.deleteShader(s));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('gas link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }

  _fbo(w, h, ifmt, fmt, type) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('gas FBO incomplete');
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h, tx: 1 / w, ty: 1 / h };
  }
  _double(w, h, ifmt, fmt, type) {
    const a = this._fbo(w, h, ifmt, fmt, type), b = this._fbo(w, h, ifmt, fmt, type);
    return { read: a, write: b, w, h, tx: a.tx, ty: a.ty, swap() { const x = this.read; this.read = this.write; this.write = x; } };
  }
  _free(o) { if (!o) return; const gl = this.gl; for (const x of o.read ? [o.read, o.write] : [o]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }
  dispose() {
    [this.dye, this.vel, this.pres, this.div, this.curlT].forEach((o) => this._free(o));
    Object.values(this.p).forEach((pr) => this.gl.deleteProgram(pr.p));
  }

  // the simulation grid follows CSS screen size so phones actually get the lighter grid (avoiding DPR^2 thermal throttling)
  resize(W, H, dpr = 1, lowPower = false) {
    const cssMin = Math.min(W, H) / Math.max(1, dpr);
    const small = cssMin < 700;
    const base = lowPower ? 88 : small ? 104 : 160;
    const dyeBase = lowPower ? 240 : small ? 288 : 448;
    const rawA = W / Math.max(1, H);
    const a = Math.min(Math.max(rawA, 0.58), 2.05);
    const sw = a >= 1 ? Math.round(base * a) : base, sh = a >= 1 ? base : Math.round(base / a);
    const dw = a >= 1 ? Math.round(dyeBase * a) : dyeBase, dh = a >= 1 ? dyeBase : Math.round(dyeBase / a);
    if (sw === this.simW && sh === this.simH && dw === this.dyeW && dh === this.dyeH) return;
    const gl = this.gl;
    [this.dye, this.vel, this.pres, this.div, this.curlT].forEach((o) => this._free(o));
    this.simW = sw; this.simH = sh; this.dyeW = dw; this.dyeH = dh; this.aspect = rawA;
    this.dye = this._double(dw, dh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
    this.vel = this._double(sw, sh, gl.RG16F, gl.RG, gl.HALF_FLOAT);
    this.pres = this._double(sw, sh, gl.R16F, gl.RED, gl.HALF_FLOAT);
    this.div = this._fbo(sw, sh, gl.R16F, gl.RED, gl.HALF_FLOAT);
    this.curlT = this._fbo(sw, sh, gl.R16F, gl.RED, gl.HALF_FLOAT);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  get texture() { return this.dye ? this.dye.read.t : null; }

  _use(name, target, tx, ty) {
    const gl = this.gl, P = this.p[name];
    gl.useProgram(P.p);
    if (P.u.texelSize) gl.uniform2f(P.u.texelSize, tx, ty);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h);
    return P.u;
  }
  _tex(unit, t, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }
  _draw() { this.gl.drawArrays(this.gl.TRIANGLES, 0, 3); }

  // x, y in 0..1 (y up); dx, dy a gentle push; color linear rgb; r the puff's size
  splat(x, y, dx, dy, color, r) {
    const gl = this.gl;
    const rad = (r || 0.008) * (this.aspect > 1 ? this.aspect : 1);
    let u = this._use('splat', this.vel.write, this.vel.tx, this.vel.ty);
    this._tex(0, this.vel.read.t, u.uTarget);
    gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, dx * SPLAT_FORCE, dy * SPLAT_FORCE, 0); gl.uniform1f(u.radius, rad); gl.uniform1f(u.cap, 1e4);
    this._draw(); this.vel.swap();
    u = this._use('splat', this.dye.write, this.dye.tx, this.dye.ty);
    this._tex(0, this.dye.read.t, u.uTarget);
    gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, color[0], color[1], color[2]); gl.uniform1f(u.radius, rad * 1.6); gl.uniform1f(u.cap, this.cloudy ? ((this.look && this.look.cap) || 0.9) : 1e4);
    this._draw(); this.dye.swap();
  }

  /* The clouds play along. A sounding note puffs a cumulus at its own place around the mandala (its pitch class sets the
     angle; a brighter sound floats higher and makes finer, crisper lumps; a low, bassy one sinks and spreads broad and flat),
     as large as the note is firm and loud, in the colour of the note. The same note returns to the same place, so a
     repeated melody grows one cloud instead of filling the sky. Colour threads wind through each new puff from the colour of
     the last note to this one. Between notes a gentle cloud rises. Bass makes the whole sky swirl more.
     d = { hue, sat, level 0..1, onset bool, punch 0..1, bright 0..1, bass 0..1, pc 0..11 or -1, cx, cy, style } */
  feed(dt, d) {
    this.time += dt; this.cloudy = d.style > 0.5; this.inky = d.style > 1.5;
    const L = this.look = this.look || { fade: 0.03, size: 0.00026, curl: 1.0, spread: 0.11, ring: 0.30, dye: 0.20, cap: 0.6, hold: 3.0,
      rate: 0.34, push: 22.0, buoy: 6.0, band: 0.018, ringOff: 0.012, lineRate: 2.4, turb: 3.0, sink: 0.4, bend: 6.0, vfade: 0.28 };
    const targetCurl = this.inky ? L.bend * 1.75 : (this.cloudy ? L.bend : L.curl);
    this.curlAmt += ((targetCurl + 8 * (d.bass || 0)) - this.curlAmt) * Math.min(1, dt * 1.5);
    const lvl = Math.max(0, Math.min(1, d.level || 0));
    if (this.cloudy) { this._breathe(dt, d); return; }
    this._q = this._q || []; this._hist = this._hist || [];
    if (this._mass) { const dec = Math.exp(-L.fade * dt); for (let i = 0; i < this._mass.length; i++) this._mass[i] *= dec; }
    // a cumulus: a flat base of broad lobes, then rows of rounder, smaller lobes piled into a dome. It builds from the bottom
    // up over several seconds, so it grows like a real one. Each lobe is a soft ball of dye; the sky shader lights the balls.
    const cloud = (x, y, c, big, flat, fine, k) => {
      const W = L.spread * big * (1 + 0.5 * flat), span = 4.0 + 6.0 * big, rows = [6, 5, 4, 3, 2], lobes = [];
      for (let k = 0; k < 3; k++) lobes.push({ ox: (k - 1) * 0.62 * W, oy: -0.05 * W, s: 1.5 - 0.15 * Math.abs(k - 1), v: 1.1, row: 0 });
      rows.forEach((n, r) => {
        const half = (0.98 - 0.17 * r) * W, oy = (0.30 + 0.26 * r) * W * (1 - 0.35 * flat);
        for (let j = 0; j < n; j++) {
          const f = n === 1 ? 0 : (j / (n - 1)) * 2 - 1;
          lobes.push({ ox: (f * 0.85 + (Math.random() - 0.5) * 0.35) * half, oy: oy + (Math.random() - 0.5) * 0.25 * W, s: (1.15 - 0.15 * r) * (0.85 + 0.3 * Math.random()), v: 1.0 - 0.08 * r, row: r + 1 });
        }
      });
      for (const lb of lobes) {
        const px = x + lb.ox / this.aspect, py = y + lb.oy;
        const sz = L.size * lb.s * (1.2 - 0.4 * fine);
        const col = c.map(q => q * L.dye * k * lb.v * (0.9 + 0.2 * Math.random()));
        const at = this.time + lb.row * (span / 6) * (0.75 + 0.5 * Math.random());
        const out = [lb.ox / (W + 1e-4) * 0.4, 0.25 + 0.2 * lb.row];
        this._q.push({ at, f: () => this.splat(px, py, out[0] * 0.0015 / this.aspect, out[1] * 0.0015, col, sz) });
      }
    };
    // colour threads: a curl of small splats round the new puff, running from the last note's colour to this one's
    const ribbon = (x, y, h0, h1, big, strength) => {
      const n = 6, dir = Math.random() < 0.5 ? 1 : -1, a0 = Math.random() * 6.283;
      for (let k = 0; k < n; k++) {
        const t = k / (n - 1), a = a0 + dir * t * 2.4, rr = L.spread * big * (0.25 + 0.55 * t);
        const px = x + Math.cos(a) * rr / this.aspect, py = y + Math.sin(a) * rr * 0.7;
        const h = h0 + (h1 - h0) * t, c = hsv(((h % 1) + 1) % 1, 0.85, L.dye * 0.55 * (0.8 + 0.4 * strength));
        this._q.push({ at: this.time + 0.6 + t * 2.2, f: () => this.splat(px, py, -Math.sin(a) * dir * 0.008 / this.aspect, Math.cos(a) * dir * 0.008, c, L.size * 0.6 * big) });
      }
    };
    const puff = (strength, fromNote) => {
      this._n = (this._n || 0) + 1;
      const bass = d.bass || 0, bright = d.bright ?? 0.4;
      let ang;
      if (fromNote && d.pc >= 0) ang = (d.pc / 12) * 6.2832 - 1.5708;      // each pitch class has its own place on the ring
      else { this._ang = (this._ang || 0) + 2.39996; ang = this._ang; }
      const lift = fromNote ? (bright - 0.4) * 0.26 - bass * 0.14 : 0;
      const ring = fromNote && d.pc >= 0 ? L.ring + 0.14 * (((d.pc * 5) % 12) / 12) : L.ring + 0.04 + 0.16 * Math.random();
      const x = d.cx + Math.cos(ang) * ring / this.aspect, y = d.cy + Math.sin(ang) * ring + lift;
      const side = [0, 0.14, -0.14][this._n % 3];
      const hOff = (fromNote && d.pc >= 0) ? side * 0.5 + ((d.pc / 12) - 0.5) * 0.10 : side + (Math.random() - 0.5) * 0.04;
      const hue = ((d.hue + hOff) % 1 + 1) % 1;
      const c = hsv(hue, Math.min(1, 0.65 + 0.3 * (d.sat ?? 0.8)), 1);
      const big = (0.75 + 0.55 * strength) * (0.85 + 0.35 * lvl) * (1 + 0.35 * bass);
      // a place that is already full of cloud takes less new dye, so a repeated melody builds one cloud and then holds it
      const key = fromNote && d.pc >= 0 ? d.pc : 12, M = this._mass = this._mass || new Array(13).fill(0);
      const k = Math.max(0.15, Math.min(1, 1.25 - M[key] / L.hold));
      M[key] += k;
      cloud(x, y, c, big, bass * 0.9, bright, k);
      if (fromNote && d.pc >= 0) {
        const h1 = d.hue + ((d.pc / 12) - 0.5) * 0.32, prev = this._hist.length ? this._hist[this._hist.length - 1] : h1 + 0.12;
        ribbon(x, y, prev, h1, big, strength);
        this._hist.push(h1); if (this._hist.length > 3) this._hist.shift();
      }
    };
    for (let i = this._q.length - 1; i >= 0; i--) if (this._q[i].at <= this.time) { this._q[i].f(); this._q.splice(i, 1); }
    this._puffT -= dt; this._onsetCool -= dt;
    if (this._puffT <= 0) { puff(0.2 + 0.3 * lvl, false); this._puffT = 6 - 3 * lvl + Math.random() * 3; }
    if (d.onset && this._onsetCool <= 0 && (d.punch || 0.5) > 0.12) { puff(Math.max(0.2, d.punch || 0.5), true); this._onsetCool = 0.9; }
  }

  // the cursor: a passing pointer stirs the smoke (x, y 0..1 with y up; vx, vy in screen heights per second). Applied inside the next step.
  poke(x, y, vx, vy) {
    this._pk = this._pk || [];
    if (this._pk.length < 48) this._pk.push({ k: 'v', x, y, vx, vy });
  }
  // a click: a small wreath of coloured smoke puffs out of the spot, as a tone sounds
  burst(x, y, hue, strength) {
    this._pk = this._pk || [];
    if (this._pk.length < 48) this._pk.push({ k: 'b', x, y, hue, s: strength == null ? 1 : strength });
  }
  _applyPokes() {
    const q = this._pk;
    if (!q || !q.length) return;
    const gl = this.gl;
    for (const p of q) {
      if (p.k === 'v') {
        const sp = Math.hypot(p.vx, p.vy), k = sp > 0.9 ? 0.9 / sp : 1, cells = this.simH * 0.2 * k;
        const u = this._use('splat', this.vel.write, this.vel.tx, this.vel.ty);
        this._tex(0, this.vel.read.t, u.uTarget);
        gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, p.x, p.y); gl.uniform3f(u.color, p.vx * cells, p.vy * cells, 0);
        gl.uniform1f(u.radius, 0.0035 * (this.aspect > 1 ? this.aspect : 1)); gl.uniform1f(u.cap, 1e4);
        this._draw(); this.vel.swap();
      } else {
        const s = p.s;
        for (let i = 0; i < 7; i++) {
          const a = i === 0 ? 0 : (i - 1) / 6 * 6.2832 + 0.3, rr = i === 0 ? 0 : 0.05 * s, ux = Math.cos(a), uy = Math.sin(a);
          const c = hsv((((p.hue + (i === 0 ? 0 : (i - 4) * 0.025)) % 1) + 1) % 1, 0.85, 0.30 * s);
          this.splat(p.x + ux * rr / this.aspect, p.y + uy * rr, i === 0 ? 0 : ux * 0.07 * s, i === 0 ? 0 : uy * 0.07 * s, c, i === 0 ? 0.0028 : 0.0020);
        }
      }
    }
    q.length = 0;
  }

  // the sound for the breathing emitter: each note stains its own stretch of the rim and kicks the air outward there
  _breathe(dt, d) {
    const E = this._pcE = this._pcE || new Float32Array(12), H = this._pcH = this._pcH || new Float32Array(12);
    this._kick = (this._kick || 0) * Math.exp(-dt / 0.9);
    this.snd = d;
    // synaesthesia: every pitch class has its own colour and its own place round the rim, both laid out on the circle of fifths,
    // so notes that sound well together sit side by side and glow in neighbouring colours (a chord is a smooth arc of colour);
    // the tone's own colour tints the whole wheel. Each sector glows as long as its note sounds, and fades when it stops.
    const loud = Math.min(1, (d.level || 0) * 4);
    for (let i = 0; i < 12; i++) {
      H[i] = ((((i * 7) % 12) / 12 + 0.35 * d.hue) % 1 + 1) % 1;
      const c = d.chroma ? d.chroma[i] : (i === d.pc ? 1 : 0);
      const t = Math.max(0, Math.min(1, (c - 0.5) / 0.5)) * loud;
      E[i] += (t - E[i]) * Math.min(1, dt * (t > E[i] ? 7 : 1.1));
    }
    if (d.onset && (d.punch || 0.5) > 0.12) {
      const punch = d.punch || 0.5;
      this._kick = Math.max(this._kick, punch);
      if (d.pc >= 0) E[d.pc] = Math.min(1.2, Math.max(E[d.pc], 0.45 + punch));
    }
  }

  _emitSet(u, dt, d, R, L, lines) {
    const gl = this.gl;
    gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform1f(u.dt, dt); gl.uniform1f(u.time, this.time);
    gl.uniform1f(u.rate, L.rate * Math.max(0.3, Math.min(1.6, (d.amt ?? 0.7) / 0.7))); gl.uniform1f(u.push, L.push); gl.uniform1f(u.kick, this._kick || 0);
    gl.uniform1f(u.lineRate, L.lineRate); gl.uniform1f(u.turb, L.turb); gl.uniform1f(u.sink, L.sink);
    gl.uniform1f(u.bandW, L.band * (1 + 0.6 * (d.bass || 0))); gl.uniform1f(u.ringOff, L.ringOff);
    gl.uniform1f(u.level, d.level || 0); gl.uniform1f(u.bass, d.bass || 0); gl.uniform1f(u.bright, d.bright ?? 0.4);
    gl.uniform1f(u.hue, d.hue); gl.uniform1f(u.sat, Math.min(1, 0.62 + 0.3 * (d.sat ?? 0.8)));
    gl.uniform1f(u.shape, R.shape); gl.uniform1f(u.lineOn, lines ? 1 : 0);
    gl.uniform2f(u.centre, R.cx, R.cy); gl.uniform2f(u.ringR, R.rx, R.ry);
    gl.uniform1fv(u['pcE[0]'], this._pcE || new Float32Array(12)); gl.uniform1fv(u['pcH[0]'], this._pcH || new Float32Array(12));
  }

  // the dye is breathed out, and the air gets its turbulence and buoyancy (all before the pressure step)
  _emit(dt) {
    const gl = this.gl, d = this.snd, R = d && d.ring, L = this.look;
    if (!R) return;
    const lines = this.lines || null;
    let u = this._use('emitDye', this.dye.write, this.dye.tx, this.dye.ty);
    this._tex(0, this.dye.read.t, u.uTarget); this._tex(2, lines || this.dye.read.t, u.uLines);
    this._emitSet(u, dt, d, R, L, lines); this._draw(); this.dye.swap();
    u = this._use('emitVel', this.vel.write, this.vel.tx, this.vel.ty);
    this._tex(0, this.vel.read.t, u.uTarget); this._tex(2, lines || this.dye.read.t, u.uLines); this._tex(3, this.dye.read.t, u.uDye);
    this._emitSet(u, dt, d, R, L, lines); gl.uniform1f(u.post, 0); gl.uniform1f(u.buoy, this.inky ? L.buoy * 0.22 : L.buoy); this._draw(); this.vel.swap();
  }

  // after the pressure step: the outward drift off the rim and the figure
  _push(dt) {
    const gl = this.gl, d = this.snd, R = d && d.ring, L = this.look;
    if (!R) return;
    const lines = this.lines || null;
    const u = this._use('emitVel', this.vel.write, this.vel.tx, this.vel.ty);
    this._tex(0, this.vel.read.t, u.uTarget); this._tex(2, lines || this.dye.read.t, u.uLines); this._tex(3, this.dye.read.t, u.uDye);
    this._emitSet(u, dt, d, R, L, lines); gl.uniform1f(u.post, 1); gl.uniform1f(u.buoy, this.inky ? L.buoy * 0.22 : L.buoy); this._draw(); this.vel.swap();
  }

  step(dt) {
    const gl = this.gl;
    if (!this.dye) return;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.vao);
    this._applyPokes();
    if (this.cloudy) this._emit(dt);
    const V = this.vel, tx = V.tx, ty = V.ty;
    let u = this._use('curl', this.curlT, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._draw();
    u = this._use('vorticity', V.write, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._tex(1, this.curlT.t, u.uCurl);
    gl.uniform1f(u.curl, this.curlAmt); gl.uniform1f(u.dt, dt); this._draw(); V.swap();
    u = this._use('divergence', this.div, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._draw();
    u = this._use('clear', this.pres.write, tx, ty); this._tex(0, this.pres.read.t, u.uTexture); gl.uniform1f(u.value, PRESSURE); this._draw(); this.pres.swap();
    for (let i = 0; i < ITER; i++) {
      u = this._use('pressure', this.pres.write, tx, ty); this._tex(0, this.pres.read.t, u.uPressure); this._tex(1, this.div.t, u.uDivergence); this._draw(); this.pres.swap();
    }
    u = this._use('gradient', V.write, tx, ty); this._tex(0, this.pres.read.t, u.uPressure); this._tex(1, V.read.t, u.uVelocity); this._draw(); V.swap();
    if (this.cloudy) this._push(dt);
    u = this._use('advect', V.write, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._tex(1, V.read.t, u.uSource);
    gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, this.inky ? 0.19 : (this.cloudy ? ((this.look && this.look.vfade) || 0.45) : VEL_FADE)); this._draw(); V.swap();
    u = this._use('advect', this.dye.write, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._tex(1, this.dye.read.t, u.uSource);
    gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, this.inky ? 0.017 : (this.cloudy && this.look ? this.look.fade : DYE_FADE)); this._draw(); this.dye.swap();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
