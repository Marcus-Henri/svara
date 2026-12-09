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
  splat: HEAD + `uniform sampler2D uTarget; uniform float aspectRatio, radius; uniform vec3 color; uniform vec2 point;
void main() {
  vec2 p = vUv - point; p.x *= aspectRatio;
  vec3 s = exp(-dot(p, p) / radius) * color;
  o = vec4(texture(uTarget, vUv).xyz + s, 1.0);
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
    const gl = this.gl, p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('gas shader: ' + gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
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
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h, tx: 1 / w, ty: 1 / h };
  }
  _double(w, h, ifmt, fmt, type) {
    const a = this._fbo(w, h, ifmt, fmt, type), b = this._fbo(w, h, ifmt, fmt, type);
    return { read: a, write: b, w, h, tx: a.tx, ty: a.ty, swap() { const x = this.read; this.read = this.write; this.write = x; } };
  }
  _free(o) { if (!o) return; const gl = this.gl; for (const x of o.read ? [o.read, o.write] : [o]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } }

  // the simulation grid follows the screen's shape; phones get a lighter grid
  resize(W, H) {
    const small = Math.min(W, H) < 700;
    const base = small ? 96 : 128, dyeBase = small ? 320 : 448, a = W / Math.max(1, H);
    const sw = a >= 1 ? Math.round(base * a) : base, sh = a >= 1 ? base : Math.round(base / a);
    const dw = a >= 1 ? Math.round(dyeBase * a) : dyeBase, dh = a >= 1 ? dyeBase : Math.round(dyeBase / a);
    if (sw === this.simW && sh === this.simH && dw === this.dyeW && dh === this.dyeH) return;
    const gl = this.gl;
    [this.dye, this.vel, this.pres, this.div, this.curlT].forEach((o) => this._free(o));
    this.simW = sw; this.simH = sh; this.dyeW = dw; this.dyeH = dh; this.aspect = a;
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
    gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, dx * SPLAT_FORCE, dy * SPLAT_FORCE, 0); gl.uniform1f(u.radius, rad);
    this._draw(); this.vel.swap();
    u = this._use('splat', this.dye.write, this.dye.tx, this.dye.ty);
    this._tex(0, this.dye.read.t, u.uTarget);
    gl.uniform1f(u.aspectRatio, this.aspect); gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, color[0], color[1], color[2]); gl.uniform1f(u.radius, rad * 1.6);
    this._draw(); this.dye.swap();
  }

  /* The clouds listen: a soft puff every few seconds around the mandala, a brighter one when a note lands,
     more swirl when the bass swells. d = { hue, sat, level 0..1, onset bool, bass 0..1, pc 0..11 or -1, cx, cy } */
  feed(dt, d) {
    this.time += dt;
    this.curlAmt += ((16 + 24 * (d.bass || 0)) - this.curlAmt) * Math.min(1, dt * 1.5);
    const lvl = Math.max(0, Math.min(1, d.level || 0));
    const puff = (strong) => {
      this._ang += 2.39996;                                   // the golden angle: puffs never bunch on one side
      const ring = 0.26 + 0.22 * Math.random();             // around the plate, not under it
      const x = d.cx + Math.cos(this._ang) * ring / this.aspect, y = d.cy + Math.sin(this._ang) * ring;
      const tan = [-Math.sin(this._ang), Math.cos(this._ang)], out = [Math.cos(this._ang) / this.aspect, Math.sin(this._ang)];
      const sp = (strong ? 0.11 : 0.06) * (0.5 + lvl), dir = Math.random() < 0.5 ? 1 : -1;
      // colour: the jewel's hue, nudged a little toward the note that is sounding, never far
      this._n = (this._n || 0) + 1;
      const side = [0, 0.16, -0.16][this._n % 3];              // the jewel, and its two neighbours on the colour wheel
      const hOff = side + (d.pc >= 0 ? ((d.pc / 12) - 0.5) * 0.08 : (Math.random() - 0.5) * 0.04);
      const c = hsv(((d.hue + hOff) % 1 + 1) % 1, Math.min(1, 0.7 + 0.3 * (d.sat ?? 0.8)), (strong ? 0.4 : 0.26) * (0.75 + 0.5 * lvl));
      this.splat(x, y, (tan[0] * dir + out[0] * 0.4) * sp, (tan[1] * dir + out[1] * 0.4) * sp, c, strong ? 0.006 : 0.0085);
    };
    this._puffT -= dt; this._onsetCool -= dt;
    if (this._puffT <= 0) { puff(false); this._puffT = 2.4 + Math.random() * 2.6 - lvl * 0.8; }
    if (d.onset && this._onsetCool <= 0) { puff(true); this._onsetCool = 0.9; }
  }

  step(dt) {
    const gl = this.gl;
    if (!this.dye) return;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.vao);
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
    u = this._use('advect', V.write, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._tex(1, V.read.t, u.uSource);
    gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, VEL_FADE); this._draw(); V.swap();
    u = this._use('advect', this.dye.write, tx, ty); this._tex(0, V.read.t, u.uVelocity); this._tex(1, this.dye.read.t, u.uSource);
    gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, DYE_FADE); this._draw(); this.dye.swap();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
