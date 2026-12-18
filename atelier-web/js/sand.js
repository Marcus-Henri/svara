// Svara (web): GPU sand on a Chladni plate, hypnotic backdrop, pouring physics.
// WebGL2 only. 512x512 = 262,144 grains simulated in fragment shaders (ping-pong float textures).

import { GasClouds } from './gas.js';

export const SIM = 512;
const COUNT = SIM * SIM;

/* ------------------------------------------------------------------ small matrix helpers */
const M = {
  persp(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  },
  lookAt(e, c, u) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  },
  mul(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
    return o;
  },
  inv(m) {
    const a = m, o = new Float32Array(16);
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3], a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7],
      a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11], a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10,
      b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12,
      b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30,
      b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!d) return o; d = 1 / d;
    o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d;
    o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
    o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d;
    o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
    o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d;
    o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
    o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d;
    o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
    return o;
  },
};

/* ------------------------------------------------------------------ shaders */
const FIELD_GLSL = `
const float PI = 3.14159265359;
uniform vec2 uModeA;   // square: (n, m)   circle: (m, radial order)
uniform vec2 uModeB;
uniform float uBlend;
uniform float uShape;  // 0 square, 1 circle

float besselJ(float m, float x) {
  x = abs(x);
  if (x > 11.0) {
    float mu = 4.0 * m * m;
    float chi = x - m * PI * 0.5 - PI * 0.25;
    float P = 1.0 - (mu - 1.0) * (mu - 9.0) / (2.0 * 64.0 * x * x);
    float Q = (mu - 1.0) / (8.0 * x);
    return sqrt(2.0 / (PI * x)) * (P * cos(chi) - Q * sin(chi));
  }
  float h = x * 0.5;
  float term = (m < 0.5) ? 1.0 : pow(max(h, 1e-6), m);
  float f = 1.0;
  for (int i = 2; i <= 6; i++) { if (float(i) <= m) f *= float(i); }
  term /= f;
  float sum = term;
  for (int k = 1; k < 16; k++) {
    term *= -h * h / (float(k) * (float(k) + m));
    sum += term;
  }
  return sum;
}

float fieldOne(vec2 p, vec2 md) {
  if (uShape < 0.5) {
    vec2 u = p * 0.5 + 0.5;
    return cos(md.x * PI * u.x) * cos(md.y * PI * u.y) - cos(md.y * PI * u.x) * cos(md.x * PI * u.y);
  }
  float r = length(p);
  float th = atan(p.y, p.x);
  float k = PI * (md.y + md.x * 0.5 - 0.25);
  return besselJ(md.x, k * r) * cos(md.x * th) * 2.2;
}

float field(vec2 p) {
  if (uBlend >= 0.999) return fieldOne(p, uModeB);
  if (uBlend <= 0.001) return fieldOne(p, uModeA);
  return mix(fieldOne(p, uModeA), fieldOne(p, uModeB), uBlend);
}
`;

const VS_QUAD = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS_SIM = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uS0;   // x y vx vy
uniform sampler2D uS1;   // z vz state aux
uniform float uDt, uTime, uAmp, uSimW;
uniform vec4 uShock;     // x y age strength
uniform vec4 uCursor;    // x y radius active
uniform vec2 uCursorVel;
uniform float uScatter;
uniform float uPourCmd;  // 1 on the frame the pour starts
uniform vec4 uPour;      // mode, time, duration, dropH
uniform float uSettle;
uniform float uGravity;
${FIELD_GLSL}
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 17.31)); }

vec2 hopperPos(float u, float mode, vec2 rnd) {
  if (mode < 1.5) {                       // stream: an inward spiral
    float a = u * 6.2831853 * 6.0;
    float r = 0.78 * (1.0 - 0.92 * u);
    return vec2(cos(a), sin(a)) * r + (rnd - 0.5) * 0.035;
  } else if (mode < 2.5) {                // heap: one point above the middle
    return (rnd - 0.5) * 0.10;
  }
  return (rnd - 0.5) * 1.84;              // shower: everywhere
}

void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uS0, ip, 0);
  vec4 b = texelFetch(uS1, ip, 0);
  vec2 pos = a.xy, vel = a.zw;
  float z = b.x, vz = b.y, state = b.z, aux = b.w;
  float id = float(ip.y * ${SIM} + ip.x);
  vec2 seed = vec2(id * 0.0173, uTime * 1.7 + id * 0.00031);
  vec2 rnd = hash2(seed);
  vec2 rnd2 = hash2(seed + 3.7);

  if (uScatter > 0.5) {
    vec2 q = hash2(vec2(id * 0.011, 7.7) + uTime);
    pos = (uShape < 0.5) ? (q * 2.0 - 1.0) * 0.98 : (vec2(cos(q.x * 6.2831853), sin(q.x * 6.2831853)) * sqrt(q.y)) * 0.98;
    vel = vec2(0.0); z = 0.0; vz = 0.0; state = 0.0;
  }
  if (uPourCmd > 0.5) {
    state = 1.0;                          // into the bag
    aux = hash(vec2(id * 0.0071, 3.3)) * 0.92 * uPour.z;   // release time
    z = 0.0; vz = 0.0; vel = vec2(0.0);
  }

  if (state > 0.5 && state < 1.5) {
    // in the hopper: released when the pour clock passes this grain's slot
    if (uPour.y >= aux) {
      float u = clamp(aux / max(uPour.z, 0.001), 0.0, 1.0);
      pos = hopperPos(u, uPour.x, rnd);
      z = uPour.w + rnd2.x * 0.12;
      vz = -0.15;
      vel = (rnd2 - 0.5) * 0.16;
      state = 2.0;
      aux = 0.0;
    }
  } else if (state > 1.5) {
    // airborne: gravity, drag, little flutter, inelastic bounces
    vz -= uGravity * uDt;
    vz *= exp(-0.35 * uDt);
    vel *= exp(-0.9 * uDt);
    vel += (rnd - 0.5) * 0.9 * uDt;
    pos += vel * uDt;
    z += vz * uDt;
    if (z <= 0.0) {
      z = 0.0;
      if (aux > 1.5 || -vz < 0.22) {
        state = 0.0; vz = 0.0; vel *= 0.25;
      } else {
        vz = -vz * 0.30;
        vel += (rnd2 - 0.5) * 0.55;
        aux += 1.0;
      }
    }
  } else {
    // resting on the plate: the standing wave shakes sand toward the quiet nodal lines
    float e = 0.004;
    float w  = field(pos);
    float wx = field(pos + vec2(e, 0.0)) - field(pos - vec2(e, 0.0));
    float wy = field(pos + vec2(0.0, e)) - field(pos - vec2(0.0, e));
    vec2 g = vec2(wx, wy) / (2.0 * e);
    float amp = uAmp;
    float jit = (0.012 + abs(w) * 0.42) * amp * (1.0 + uSettle * 0.6);
    vec2 push = -w * g * 0.022 * amp;
    pos += push * uDt * 60.0 * 0.5 + (rnd - 0.5) * jit * uDt * 60.0 * 0.07;
    // pile slumps outward while it settles (the heap spreads like real sand)
    if (uSettle > 0.0) {
      float rl = length(pos);
      pos += normalize(pos + 1e-4) * 0.004 * uSettle * exp(-rl * 5.0) * uDt * 60.0;
    }
    // strike shock: an expanding ring flings sand
    if (uShock.w > 0.0) {
      vec2 d = pos - uShock.xy;
      float dl = length(d);
      float ring = exp(-pow((dl - uShock.z * 1.6) * 7.0, 2.0));
      pos += normalize(d + 1e-4) * ring * uShock.w * 0.03 + (rnd - 0.5) * ring * uShock.w * 0.03;
    }
    // brush: a soft finger that drags sand
    if (uCursor.w > 0.5) {
      vec2 d = pos - uCursor.xy;
      float f = smoothstep(uCursor.z, 0.0, length(d));
      pos += uCursorVel * f * 0.9 + normalize(d + 1e-4) * f * 0.006 + (rnd - 0.5) * f * 0.01;
    }
  }

  // keep inside the plate
  if (uShape < 0.5) {
    pos = clamp(pos, vec2(-0.985), vec2(0.985));
  } else {
    float r = length(pos);
    if (r > 0.985) pos = pos / r * 0.985;
  }
  o0 = vec4(pos, vel);
  o1 = vec4(z, vz, state, aux);
}`;

const VS_GRAIN = `#version 300 es
precision highp float;
uniform sampler2D uS0;
uniform sampler2D uS1;
uniform mat4 uVP;
uniform float uPointSize;
uniform vec3 uTint;
out float vShade;
out float vAir;
void main() {
  ivec2 ip = ivec2(gl_VertexID % ${SIM}, gl_VertexID / ${SIM});
  vec4 a = texelFetch(uS0, ip, 0);
  vec4 b = texelFetch(uS1, ip, 0);
  float state = b.z;
  if (state > 0.5 && state < 1.5) { gl_Position = vec4(3.0, 3.0, 3.0, 1.0); gl_PointSize = 0.0; return; }
  vec3 wp = vec3(a.x, 0.012 + b.x * 0.9, a.y);
  vec4 cp = uVP * vec4(wp, 1.0);
  gl_Position = cp;
  float h = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453);
  vShade = 0.72 + 0.28 * h;
  vAir = state > 1.5 ? 1.0 : 0.0;
  gl_PointSize = uPointSize * (1.0 + 0.5 * h) * (state > 1.5 ? 1.25 : 1.0);
}`;

const FS_GRAIN = `#version 300 es
precision highp float;
uniform vec3 uTint;
in float vShade;
in float vAir;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.15, d);
  vec3 col = uTint * vShade * (1.0 + 0.45 * vAir) * (1.15 - d);
  o = vec4(col * a, a);
}`;

const VS_PLATE = `#version 300 es
precision highp float;
uniform mat4 uVP;
out vec2 vP;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float((gl_VertexID >> 1) & 1)) * 2.0 - 1.0;
  vec2 p = q * 1.09;
  vP = p;
  gl_Position = uVP * vec4(p.x, 0.0, p.y, 1.0);
}`;

const FS_PLATE = `#version 300 es
precision highp float;
uniform float uShape;
uniform float uBezel;
uniform vec3 uAccent;
uniform float uTime;
uniform float uGlass;
in vec2 vP;
out vec4 o;
void main() {
  float r = (uShape < 0.5) ? max(abs(vP.x), abs(vP.y)) : length(vP);
  if (r > 1.075) discard;
  vec3 gold = vec3(0.86, 0.66, 0.28);
  vec3 col;
  if (r <= 1.0) {
    float g = 0.19 - 0.05 * r;
    col = vec3(g * 0.98, g, g * 1.04);
    col += 0.018 * sin(vP.x * 90.0 + vP.y * 3.0) * 0.5 + 0.0;     // faint machining
    col += uAccent * 0.045 * (1.0 - r);
  } else if (r < 1.03) {
    col = gold * (0.55 + 0.4 * (1.0 - (r - 1.0) / 0.03));
  } else if (r < 1.045) {
    col = gold * 0.28;
  } else {
    col = gold * (0.6 - (r - 1.045) * 6.0) * (1.0 + uBezel);
  }
  col += gold * uBezel * smoothstep(0.95, 1.07, r) * 0.25;
  // glass: the empty plate lets the sacred figure show through; the gold rim stays solid
  float a = 1.0;
  if (r <= 1.0) {
    float glass = uGlass * (1.0 - smoothstep(0.93, 1.0, r) * 0.6);
    float sheen = pow(max(0.0, 1.0 - abs(vP.x * 0.8 + vP.y * 0.6 - 0.25) * 2.6), 2.0) * 0.07
                + smoothstep(0.82, 1.0, r) * 0.05;          // a soft diagonal reflection and a lit edge
    col = mix(col, vec3(0.62, 0.66, 0.74) * 0.5, glass * 0.35) + vec3(0.8, 0.85, 1.0) * sheen * glass;
    a = mix(1.0, 0.16, glass) + sheen * glass * 2.0;
  }
  o = vec4(col * a, a);
}`;

const FS_BACKDROP = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uEnergy, uBreath, uMotion, uHypno, uSat;
uniform vec3 uHsvHue;     // x = hue
uniform vec2 uCentre;
uniform vec3 uPetals;     // x = petals A, y = petals B, z = crossfade
uniform float uMandala;
uniform float uDay;
uniform float uGeoAmt, uStars, uHero, uFigSize;
uniform sampler2D uFigTex;  // active sacred figure(s) 1..24, compiled lazily per figure for instant startup
uniform float uFigW;        // active sacred figure weight (0..1)
uniform vec2 uGeoStyle;     // x = gold weight, y = neon weight
uniform vec4 uModes;      // the plate's two crossfading modes: A.xy, B.xy
uniform float uModeMix, uReson;
uniform sampler2D uGas;     // coloured gas clouds (js/gas.js), screen space
uniform float uGasAmt, uGasStyle, uGasGain, uPass, uLineLight;
uniform sampler2D uLines;   // the figure's line work, drawn small in its own pass, so the clouds can be lit by it
uniform sampler2D uHorizon; // active full-bleed Horizon World (compiled lazily per world for instant startup)
uniform float uHorizonW;    // blend weight of Horizon World (0..1)
uniform float uG800;        // weight of Cloud Sea G800 oval window mask (0..1)
uniform vec4 uHourglass;    // x = opacity (0..1), y = progress (0..1), z = style (0..3), w = flip angle (rad)
uniform sampler2D uHgFil;   // Swiss horological 24K gold engraving disc for Sandglass endcaps & caustics
uniform float uHgFilReady;
float resField(vec2 q, vec2 md) {
  vec2 u = q * 0.5 + 0.5;
  const float RPI = 3.14159265;
  return cos(md.x * RPI * u.x) * cos(md.y * RPI * u.y) - cos(md.y * RPI * u.x) * cos(md.x * RPI * u.y);
}
out vec4 o;

vec3 hsv(float h, float s, float v) {
  vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
  return v * mix(vec3(1.0), k, s);
}
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
// Sunset clouds: the dye is the cloud's body. A height field is built from it (round domes, bumped by cauliflower noise),
// the low sun lights that surface from the left, so each puff is gold and rose where it faces the sun, dusky violet in its
// shade, thin and bright at its rim, and tinted a little by the colours of the notes that made it.
float fbm2(vec2 p) { return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 - 1.9); }
vec2 ghash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(dot(ghash(i), f), dot(ghash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(ghash(i + vec2(0, 1)), f - vec2(0, 1)), dot(ghash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
// Coloured smoke: the dye is the smoke's density and its colour is the colour of the sound that made it. It is drawn the way
// smoke looks in a dark room: translucent, brightest where it is dense, with a soft glow along the edges of every wisp and curl.
// The fluid does the shaping (the curls are real), so the shader adds only a fine shimmer and a little light from the low sun.
float gdens(vec2 p) { vec3 d = texture(uGas, p).rgb; return clamp(max(d.r, max(d.g, d.b)) * uGasGain, 0.0, 2.0); }
vec4 gasCloud(vec2 suv, vec3 lineLight, out vec3 nrm) {
  float aspect = uRes.x / uRes.y, t = uTime * uMotion * 0.02, e = 4.0 / uRes.y;
  vec2 q = suv * vec2(aspect, 1.0);
  vec2 w = 0.0022 * vec2(gnoise(q * 9.0 + t), gnoise(q * 9.0 - t + 7.0)) + 0.0010 * vec2(gnoise(q * 24.0 - t * 2.0), gnoise(q * 24.0 + t * 2.0 + 3.0));
  vec2 p0 = suv + w, ex = vec2(e / aspect, 0.0), ey = vec2(0.0, e);
  vec3 c0 = texture(uGas, p0).rgb * uGasGain;
  float d0 = max(c0.r, max(c0.g, c0.b));
  vec2 g = vec2(gdens(p0 + ex) - gdens(p0 - ex), gdens(p0 + ey) - gdens(p0 - ey)) / (2.0 * e);
  vec3 N = normalize(vec3(-g * 0.05, 1.0));
  nrm = N;
  float a = 0.80 * (1.0 - exp(-pow(d0, 1.5) * 1.8));
  vec3 S = normalize(vec3(-0.6, -0.4, 0.7));
  float lit = clamp(dot(N, S), 0.0, 1.0);
  vec3 chroma = c0 / max(d0, 0.001);
  chroma = clamp(mix(vec3(dot(chroma, vec3(0.333))), chroma, 1.3), 0.0, 1.0);
  vec3 c = chroma * (0.62 + 0.30 * lit) * (0.55 + 0.60 * smoothstep(0.0, 1.0, d0)) * 1.3;
  float edge = clamp(length(g) * 0.030, 0.0, 1.0);
  c += (chroma * 0.5 + 0.5) * edge * 0.18;
  c += lineLight * 0.5 * (1.0 - smoothstep(0.0, 0.8, d0));
  return vec4(c * a, a);
}
// Colorful inky water (Suminagashi / Sumi-e): crisp marbled liquid-ink ribbons suspended in water,
// with Beer-Lambert pigment depth, delicate swirling filament edges, and a quiet wet specular sheen.
vec4 gasInk(vec2 suv, vec3 lineLight, out vec3 nrm) {
  float aspect = uRes.x / uRes.y, t = uTime * uMotion * 0.012, e = 2.6 / uRes.y;
  vec2 q = suv * vec2(aspect, 1.0);
  vec2 w = 0.0014 * vec2(gnoise(q * 11.0 + t), gnoise(q * 11.0 - t + 5.0));
  vec2 p0 = suv + w, ex = vec2(e / aspect, 0.0), ey = vec2(0.0, e);
  vec3 c0 = texture(uGas, p0).rgb * (uGasGain * 1.12);
  float d0 = max(c0.r, max(c0.g, c0.b));
  vec2 g = vec2(gdens(p0 + ex) - gdens(p0 - ex), gdens(p0 + ey) - gdens(p0 - ey)) / (2.0 * e);
  vec3 N = normalize(vec3(-g * 0.11, 1.0));
  nrm = N;
  // Marbled ribbon banding along the concentration slope (classic ink-in-water tendrils)
  float ribbon = 0.78 + 0.22 * sin(d0 * 11.0 + gnoise(q * 18.0 + t * 1.4) * 2.2);
  float a = 0.90 * (1.0 - exp(-pow(d0, 1.25) * 2.45));
  vec3 chroma = c0 / max(d0, 0.001);
  chroma = clamp(mix(vec3(dot(chroma, vec3(0.333))), chroma, 1.45), 0.0, 1.0);
  // Deep liquid pigment core + luminous wet rim along eddy boundaries
  vec3 inkBody = chroma * mix(0.28, 0.92, exp(-d0 * 0.55)) * ribbon;
  float edge = clamp(length(g) * 0.048, 0.0, 1.0);
  vec3 H = normalize(vec3(-0.35, -0.45, 1.15));
  float sheen = pow(clamp(dot(N, H), 0.0, 1.0), 18.0) * smoothstep(0.08, 0.45, d0);
  vec3 c = inkBody * 1.15 + mix(chroma, vec3(0.95, 0.88, 0.72), 0.45) * edge * 0.34 + vec3(0.92, 0.96, 1.0) * sheen * 0.24;
  c += lineLight * 0.42 * (0.35 + 0.65 * edge);
  return vec4(c * a, a);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float segd(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float glw(float d, float w) { float x = d / w; return exp(-x * x); }

// A lotus-petal ring: pointed arches, n of them, drawn as a thin glowing line.
float lotus(float n, float ang, float r, float base, float amp, float ph) {
  float p = abs(cos(n * ang * 0.5 + ph));
  float rp = base + amp * (1.0 - p);
  float dd = (r - rp) / (0.0042 + 0.0035 * (1.0 - p));
  return exp(-dd * dd);
}

// A slow field of stars in three depths, each twinkling at its own pace.
float starfield(vec2 uv, float aspect, float ph) {
  float s = 0.0;
  for (int l = 0; l < 3; l++) {
    float sc = 22.0 + 17.0 * float(l);
    vec2 g = vec2(uv.x * aspect, uv.y) * sc + vec2(ph * 0.012 * (1.0 + float(l)), float(l) * 7.3);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = h21(id + float(l) * 31.7);
    vec2 off = (vec2(h21(id + 3.1), h21(id + 7.7)) - 0.5) * 0.6;
    float tw = 0.65 + 0.35 * sin(ph * (0.8 + h) + h * 40.0);
    vec2 fo = f - off;
    s += step(0.90 - 0.02 * float(l), h) * exp(-dot(fo, fo) * 90.0) * tw * (0.55 + 0.45 * h);
  }
  return s;
}

// Fine-grained Sandglass Hour Timer (4 heirloom styles, live funnel drain, falling stream & growing lower cone)
float hgBulbR(float ay) {
  float a = clamp(ay, 0.0, 1.0);
  return 0.0068 + 0.124 * pow(sin(a * 2.52), 0.72) * smoothstep(0.0, 0.24, a) * smoothstep(1.06, 0.82, a);
}
vec3 drawHourglass(vec3 bg, vec2 uv, vec2 c_pos, float aspect, float ph, float en, float d_day, vec4 hg) {
  float op = hg.x;
  if (op < 0.002) return bg;
  vec2 p = (uv - c_pos) * vec2(aspect, 1.0);
  if (abs(hg.w) > 0.001) {
    float c = cos(hg.w), s = sin(hg.w);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }
  if (abs(p.x) > 0.24 || abs(p.y) > 0.36) return bg;
  float prog = clamp(hg.y, 0.0, 1.0);
  float rem = 1.0 - prog;
  float st = hg.z;
  vec3 frameDark = st < 0.5 ? vec3(0.24, 0.18, 0.08) : (st < 1.5 ? vec3(0.04, 0.045, 0.055) : (st < 2.5 ? vec3(0.16, 0.09, 0.06) : vec3(0.18, 0.16, 0.10)));
  vec3 frameHi   = st < 0.5 ? vec3(0.92, 0.76, 0.42) : (st < 1.5 ? vec3(0.32, 0.36, 0.44) : (st < 2.5 ? vec3(0.54, 0.36, 0.24) : vec3(0.94, 0.80, 0.46)));
  vec3 sandBase  = st < 0.5 ? vec3(0.92, 0.72, 0.30) : (st < 1.5 ? vec3(0.76, 0.82, 0.92) : (st < 2.5 ? vec3(0.94, 0.64, 0.56) : vec3(0.46, 0.82, 1.0)));
  vec3 sandHi    = st < 0.5 ? vec3(1.0, 0.92, 0.64)  : (st < 1.5 ? vec3(0.96, 0.98, 1.0)  : (st < 2.5 ? vec3(1.0, 0.88, 0.82)  : vec3(1.0, 0.90, 0.56)));
  vec3 glassTint = st < 0.5 ? vec3(0.86, 0.90, 0.96) : (st < 1.5 ? vec3(0.55, 0.66, 0.86) : (st < 2.5 ? vec3(0.96, 0.88, 0.84) : vec3(0.36, 0.66, 1.0)));

  vec3 col = bg;
  float halo = exp(-dot(p * vec2(1.4, 0.95), p * vec2(1.4, 0.95)) / 0.075);
  col = mix(col, col * 0.45 + sandBase * 0.08, halo * 0.55 * op);

  float ay = abs(p.y) / 0.256;
  float rB = hgBulbR(ay);
  float inGlass = smoothstep(rB + 0.003, rB - 0.002, abs(p.x)) * step(abs(p.y), 0.258);
  if (inGlass > 0.005) {
    vec3 gBg = mix(col, mix(vec3(0.02, 0.025, 0.04), glassTint * 0.22, d_day), 0.42);
    col = mix(col, gBg, inGlass * op);
    if (p.y < -0.002 && rem > 0.001) {
      float topLevel = mix(-0.002, -0.222, pow(rem, 0.62));
      float funnelDip = 0.024 * exp(-p.x * p.x / 0.0018) * smoothstep(0.0, 0.14, rem) * smoothstep(1.0, 0.85, rem);
      float surfY = topLevel + funnelDip + 0.0022 * sin(p.x * 75.0);
      float inTopSand = smoothstep(surfY - 0.003, surfY + 0.002, p.y) * smoothstep(rB - 0.003, rB - 0.007, abs(p.x));
      if (inTopSand > 0.01) {
        float g1 = h21(floor(p * 440.0 + vec2(0.0, -ph * 0.8)));
        float g2 = h21(floor(p * 820.0 + vec2(3.7, -ph * 1.4)));
        float cylShade = clamp(0.62 + 0.38 * cos((p.x / max(rB, 0.01)) * 1.45) - (p.y - surfY) * 1.2, 0.28, 1.15);
        float glint = step(0.86, g2) * (0.55 + 0.45 * sin(ph * 2.2 + g1 * 24.0));
        vec3 sCol = mix(sandBase * 0.82, sandHi, g1 * 0.38 + glint * 0.55) * cylShade * (0.92 + 0.16 * en);
        sCol += sandHi * exp(-pow((p.y - surfY) / 0.0055, 2.0)) * 0.35;
        col = mix(col, sCol, inTopSand * op * 0.98);
      }
    }
    float peakY = mix(0.256, 0.048, pow(prog, 0.58));
    if (p.y > 0.01 && prog > 0.001) {
      float coneY = peakY + abs(p.x) * 0.70 + 0.002 * sin(p.x * 90.0);
      float inBotSand = smoothstep(coneY - 0.003, coneY + 0.002, p.y) * smoothstep(rB - 0.003, rB - 0.007, abs(p.x));
      if (inBotSand > 0.01) {
        float g1 = h21(floor(p * 440.0));
        float g2 = h21(floor(p * 820.0 + 7.1));
        float slopeShade = clamp(0.56 + 0.42 * cos((p.x / max(rB, 0.01)) * 1.35) - (p.y - coneY) * 1.4, 0.25, 1.18);
        float glint = step(0.85, g2) * (0.55 + 0.45 * sin(ph * 1.9 + g1 * 20.0));
        vec3 sCol = mix(sandBase * 0.78, sandHi, g1 * 0.38 + glint * 0.55) * slopeShade * (0.92 + 0.16 * en);
        sCol += sandHi * exp(-pow((p.y - coneY) / 0.006, 2.0)) * exp(-p.x * p.x / 0.004) * 0.42;
        col = mix(col, sCol, inBotSand * op * 0.98);
      }
    }
    if (rem > 0.001 && prog < 0.999 && p.y > -0.006 && p.y < peakY + 0.006) {
      float streamW = 0.0025 + 0.0010 * sin(p.y * 95.0 - ph * 12.0);
      float inStream = exp(-pow(p.x / streamW, 2.0));
      float fallGrain = 0.65 + 0.65 * h21(floor(vec2(p.x * 520.0, (p.y - ph * 0.46) * 420.0)));
      col += mix(sandBase, sandHi, 0.68) * inStream * fallGrain * 1.05 * op;
      vec2 sp = p - vec2(0.0, peakY);
      float spR = length(sp);
      if (spR < 0.024) {
        float spG = h21(floor(vec2(atan(sp.y, sp.x) * 18.0, (spR - ph * 0.08) * 180.0)));
        col += sandHi * step(0.80, spG) * exp(-spR * 85.0) * 0.85 * op;
      }
    }
    float rim = exp(-pow((abs(p.x) - rB) / 0.0055, 2.0));
    float specL = exp(-pow((p.x + rB * 0.64) / (0.008 + rB * 0.08), 2.0)) * smoothstep(0.05, 0.25, ay) * smoothstep(0.98, 0.80, ay);
    float specR = exp(-pow((p.x - rB * 0.74) / 0.006, 2.0)) * smoothstep(0.08, 0.30, ay) * smoothstep(0.95, 0.78, ay);
    col += glassTint * (rim * 0.42 + specL * 0.36 + specR * 0.16) * op;
    if (uHgFilReady > 0.5) {
      float cAng = ph * 0.04;
      vec2 cp = vec2(p.x, abs(p.y) - 0.128) * 3.1;
      vec2 rcp = vec2(cos(cAng) * cp.x - sin(cAng) * cp.y, sin(cAng) * cp.x + cos(cAng) * cp.y);
      vec3 caust = texture(uHgFil, clamp(rcp * 0.5 + 0.5, 0.0, 1.0)).rgb;
      float cMask = smoothstep(0.45, 0.10, length(cp)) * smoothstep(0.10, 0.25, ay);
      col += caust * mix(frameHi, glassTint, 0.45) * cMask * 0.12 * op;
    }
  }

  float capW = st > 0.5 && st < 1.5 ? 0.132 : 0.164;
  float inCap = smoothstep(capW + 0.003, capW - 0.002, abs(p.x)) * step(0.255, abs(p.y)) * step(abs(p.y), 0.296);
  float capLip = smoothstep(capW * 0.88 + 0.003, capW * 0.88 - 0.002, abs(p.x)) * step(0.244, abs(p.y)) * step(abs(p.y), 0.258);
  float rods = 0.0;
  if (st < 0.5 || st > 1.5) {
    float rodX = st > 2.5 ? 0.148 + 0.012 * cos(p.y * 10.0) : 0.146;
    rods = smoothstep(0.0058, 0.0032, abs(abs(p.x) - rodX)) * step(abs(p.y), 0.260);
    if (st > 2.5) {
      rods = max(rods, exp(-pow((length(p * vec2(1.0, 0.62)) - 0.154) / 0.0042, 2.0)) * 0.9);
    }
  }
  float frameM = clamp(max(max(inCap, capLip), rods), 0.0, 1.0);
  if (frameM > 0.01) {
    float metShade = clamp(0.45 + 0.55 * cos((p.x / max(capW, 0.01)) * 2.1 + 0.45), 0.08, 1.0);
    vec3 fCol = mix(frameDark, frameHi, pow(metShade, 1.35));
    if (uHgFilReady > 0.5 && inCap > 0.05) {
      vec2 filUv = vec2(0.5 + (p.x / max(capW, 0.01)) * 0.36, clamp(0.16 + ((abs(p.y) - 0.255) / 0.041) * 0.24, 0.05, 0.95));
      float filLum = dot(texture(uHgFil, filUv).rgb, vec3(0.3, 0.55, 0.15));
      fCol += frameHi * filLum * (0.48 + 0.32 * metShade);
    }
    fCol += frameHi * exp(-pow((abs(p.y) - 0.257) / 0.0028, 2.0)) * smoothstep(capW, capW * 0.85, abs(p.x)) * 0.45;
    col = mix(col, fCol, frameM * op * 0.98);
  }
  return col;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uRes.x / uRes.y;
  vec2 d = (uv - uCentre) * vec2(aspect, 1.0);
  float r = length(d);
  float ang = atan(d.y, d.x);
  float ph = uTime * uMotion;
  float en = uEnergy * (0.18 + 0.82 * uMotion);
  float tt = ph * 0.06;
  float h = uHsvHue.x;
  vec3 glow = hsv(h, uSat, 0.25);
  vec3 veil = hsv(fract(h + 0.04), uSat * 0.9, 0.30);
  vec3 edge = hsv(h, 0.65, 0.045);

  float hyp = 0.0;
  if (uHypno > 0.001) {
    float rings = pow(0.5 + 0.5 * sin(r * 22.0 - ph * 0.42 + 0.35 * sin(ang * 6.0 + ph * 0.07)), 7.0);
    float rings2 = pow(0.5 + 0.5 * sin(r * 9.0 - ph * 0.17), 4.0);
    float weave = (0.5 + 0.5 * cos(ang * 12.0 + r * 7.0 - ph * 0.09)) * (0.5 + 0.5 * sin(ang * 5.0 - r * 11.0 + ph * 0.06));
    float breathe = 0.82 + 0.18 * sin(ph * 0.45) + 0.35 * uBreath;
    hyp = (rings * 0.20 + rings2 * 0.11 + weave * 0.13) * exp(-r * 1.6) * smoothstep(0.12, 0.30, r) * breathe * uHypno;
  }

  // petal-count mandala: the lotus of the sounding chakra, crossfaded when it changes
  float rot = ph * 0.012;
  float petal = 0.0;
  if (uMandala > 0.001) {
    for (int k = 0; k < 2; k++) {
      float wgt = k == 0 ? 1.0 - uPetals.z : uPetals.z;
      if (wgt <= 0.001) continue;
      float n = k == 0 ? uPetals.x : uPetals.y;
      float a = ang + rot;
      float m = lotus(n, a, r, 0.405, 0.075, 0.0) + 0.55 * lotus(n, a, r, 0.47, 0.06, 1.5708) + 0.30 * lotus(n, a, r, 0.34, 0.035, 0.0);
      petal += m * wgt;
    }
    petal *= (0.55 + 0.30 * sin(ph * 0.33) + 0.5 * uBreath) * uMandala;
  }

  // sacred figures (1..24) & Horizon Worlds (25..32), both compiled lazily per item for <50ms startup on all GPUs
  vec2 dg = d / max(uFigSize, 0.2);
  vec2 fuv = gl_FragCoord.xy / uRes;
  float geo = (uFigW > 0.001 && uGeoAmt > 0.001) ? texture(uFigTex, fuv).r * 5.0 * uGeoAmt * (1.0 + 0.4 * uHero) : 0.0;
  float gold = uGeoStyle.x, neon = uGeoStyle.y;
  float horizonW = uHorizonW;
  vec3 horizonCol = horizonW > 0.001 ? texture(uHorizon, fuv).rgb : vec3(0.0);
  petal *= (1.0 - horizonW * 0.92);
  hyp *= (1.0 - horizonW);
  vec3 lineCol = mix(mix(veil * 1.5 + 0.05, vec3(1.0), 0.35), hsv(0.105, 0.6, 1.0), gold * 0.88);
  vec3 neonCol = mix(vec3(0.22, 0.92, 1.0), vec3(1.0, 0.30, 0.82), smoothstep(0.22, -0.3, dg.y));
  lineCol = mix(lineCol, neonCol * 1.1, neon);
  // Early exit for pass 1 (line emission FBO) before computing halo/curtain/sandLn/starfield/clouds/dayCol
  if (uPass > 0.5) { o = vec4(lineCol * geo * (0.42 + 0.55 * en) + horizonCol * horizonW * 0.65 + veil * (petal * 0.9 + hyp * 1.6) * (0.5 + 0.6 * en), 1.0); return; }

  float halo = exp(-r * r * 3.6);
  float wide = exp(-r * 1.4);
  float n1 = vnoise(vec2(uv.x * 2.2 + tt, uv.y * 1.3 - tt * 0.7));
  float n2 = vnoise(vec2(uv.x * 4.1 - tt * 1.3, uv.y * 2.4 + tt));
  float curtain = smoothstep(0.35, 0.85, n1 * 0.65 + n2 * 0.35) * (1.0 - uv.y * 0.55);

  // cymatics inside the figure: the lines glow where the standing wave is still
  float sandLn = 0.0;
  if (uReson > 0.001) {
    vec2 q = dg / 0.54;
    float f = mix(resField(q, uModes.xy), resField(q, uModes.zw), uModeMix) * (0.85 + 0.15 * sin(ph * 0.5 + uBreath));
    float nod = exp(-abs(f) * 3.4);
    float msk = smoothstep(1.1, 0.88, length(q));
    geo *= mix(1.0, 0.22 + 1.7 * nod, clamp(uReson, 0.0, 1.0) * msk);
    sandLn = pow(nod, 3.0) * msk * uReson * (0.55 + 0.9 * h21(floor(d * 380.0) + floor(ph * 1.5)));
  }
  float stars = uStars > 0.001 ? starfield(uv, aspect, ph) * uStars : 0.0;

  vec3 col = edge;
  col += veil * petal * (0.55 + 0.9 * en);
  col += veil * hyp * (1.0 + 1.4 * en);
  col += glow * (halo * (0.85 + 0.9 * en) + wide * 0.22);
  col += veil * curtain * (0.16 + 0.22 * en) * wide;
  col += glow * 0.10 * exp(-abs(uv.y - 0.78) * 9.0) * (0.6 + en);
  // gas clouds: soft-clipped so they glow but never burn out, and dimmed toward the edges
  vec3 gas = vec3(0.0);
  if (uGasAmt > 0.001) {
    vec2 suv = gl_FragCoord.xy / uRes;
    if (uGasStyle > 0.5) {
      vec3 ll = vec3(0.0);
      if (uLineLight > 0.001) {                                  // a soft blur of the small line pass: two rings of taps
        for (int k = 0; k < 8; k++) {
          float a = 0.7854 * float(k);
          vec2 dv = vec2(cos(a) / aspect, sin(a));
          ll += texture(uLines, suv + dv * 0.012).rgb * 0.7 + texture(uLines, suv + dv * 0.034).rgb * 0.5;
        }
        ll = (ll + texture(uLines, suv).rgb * 2.0) * uLineLight * 0.20;
      }
      vec3 cn; vec4 cl = uGasStyle > 1.5 ? gasInk(suv, ll, cn) : gasCloud(suv, ll, cn);
      float ga = min(uGasAmt, 1.0), edgeFade = 1.0 - 0.25 * smoothstep(0.6, 1.2, r);
      if (uGasStyle > 1.5) {
        // Deep calm midnight water bed with translucent marbled ink currents
        vec3 water = mix(vec3(0.02, 0.035, 0.06), vec3(0.04, 0.075, 0.11), 1.0 - smoothstep(0.0, 0.95, r));
        col = mix(col, water * 0.65 + col * 0.55, 0.42 * ga);
        col += ll * 0.24 * (1.0 - cl.a);
        col = col * (1.0 - cl.a * ga * 0.82 * edgeFade) + cl.rgb * uGasAmt * edgeFade;
        gas = cl.rgb * uGasAmt * 1.25;
      } else {
        vec3 sky = mix(vec3(0.07, 0.06, 0.20), vec3(0.50, 0.20, 0.30), pow(1.0 - suv.y, 2.4));
        vec2 sp = (suv - vec2(0.02, 0.10)) * vec2(aspect, 1.0);
        sky += vec3(1.0, 0.52, 0.26) * 0.55 * exp(-length(sp) * 2.4) + vec3(1.0, 0.80, 0.55) * 0.35 * exp(-length(sp) * 7.0);
        col = mix(col, sky * 0.20 + col * 0.35, 0.25 * ga);
        col += ll * 0.30 * (1.0 - cl.a);
        col = col * (1.0 - cl.a * ga * 0.88 * edgeFade) + cl.rgb * uGasAmt * edgeFade;
        gas = cl.rgb * uGasAmt;
      }
    } else {
      gas = (1.0 - exp(-texture(uGas, suv).rgb * 3.2)) * uGasAmt * 1.35;
      col *= 1.0 - 0.42 * min(uGasAmt, 1.0);
      col += gas * (1.0 - 0.25 * smoothstep(0.6, 1.2, r));
    }
  }
  col += lineCol * geo * (0.42 + 0.55 * en);
  // Blend full-bleed Horizon Worlds cleanly edge-to-edge while keeping stars & upper twilight clouds alive
  if (horizonW > 0.001) {
    float g800Mask = 1.0 - clamp(uG800, 0.0, 1.0) * smoothstep(0.78, 0.86, length(vec2((uv.x - 0.5) / 0.44, (uv.y - 0.5) / 0.43)));
    vec3 skyStars = vec3(0.85, 0.9, 1.0) * stars * (0.75 + 0.35 * en) * smoothstep(0.52, 0.14, uv.y) * (1.0 - 0.75 * uDay) * g800Mask;
    vec3 skyGas = gas * smoothstep(0.70, 0.12, uv.y) * 0.38 * (1.0 - 0.45 * uDay) * g800Mask;
    vec3 hw = horizonCol + skyStars + skyGas;
    col = mix(col, hw, horizonW);
  } else {
    col += vec3(0.85, 0.9, 1.0) * stars * (0.8 + 0.4 * en);
  }
  col += vec3(1.0, 0.8, 0.45) * sandLn * (0.10 + 0.22 * en) * (1.0 - horizonW * 0.9);
  // Subtle golden breathing ring when breath guide is active
  if (uBreath > 0.001) {
    float brR = 0.14 + 0.18 * uBreath;
    float brRing = exp(-pow((r - brR) / 0.004, 2.0)) * 0.32 * smoothstep(0.0, 0.06, uBreath);
    col += vec3(0.94, 0.83, 0.54) * brRing;
  }
  col *= 1.0 - smoothstep(0.45, 1.05, r) * 0.55 * (1.0 - horizonW * 0.78);
  // daylight: warm washi paper with Sumi-e ink-in-water Beer-Lambert absorption (only computed when uDay > 0.001)
  if (uDay > 0.001) {
    vec3 paper = vec3(0.955, 0.925, 0.855);
    vec3 tint = hsv(h, 0.50, 0.96);
    vec3 dayCol = mix(paper, tint, 0.20 * halo + 0.12 * wide);
    dayCol -= (vec3(1.0) - hsv(h, 0.55, 0.52)) * (petal * (0.20 + 0.25 * en) + hyp * 0.75) * 0.6;
    dayCol -= (vec3(1.0) - hsv(h, 0.55, 0.52)) * (geo * 0.34 + sandLn * 0.07);
    dayCol *= 1.0 - smoothstep(0.55, 1.1, r) * 0.10;
    float gl2 = max(gas.r, max(gas.g, gas.b));
    if (gl2 > 0.0005) {
      vec3 inkTint = gas / gl2;
      float inkDepth = uGasStyle > 1.5 ? 2.1 : 1.4;
      vec3 absorb = exp(-clamp(gl2 * inkDepth, 0.0, 2.0) * (vec3(0.76) - inkTint * 0.48));
      dayCol *= mix(vec3(1.0), absorb, uGasStyle > 1.5 ? 0.94 : 0.85);
    }
    if (uBreath > 0.001) {
      float brR = 0.14 + 0.18 * uBreath;
      dayCol -= vec3(0.18, 0.24, 0.32) * exp(-pow((r - brR) / 0.004, 2.0)) * 0.28 * smoothstep(0.0, 0.06, uBreath);
    }
    col = mix(col, dayCol, uDay * (1.0 - horizonW));
  }
  if (uHourglass.x > 0.002) {
    col = drawHourglass(col, uv, uCentre, aspect, ph, en, uDay, uHourglass);
  }
  col += (h21(uv * 1733.0 + fract(ph)) - 0.5) * 0.012;
  o = vec4(clamp(col, vec3(0.0), vec3(1.0)), 1.0);
}`;

/* ------------------------------------------------------------------ lazy per-figure sacred shaders (1..24) */
const FIG_HDR = `#version 300 es
precision highp float;
uniform vec2 uRes, uCentre;
uniform float uTime, uEnergy, uBreath, uMotion, uFigSize, uWeight;
out vec4 o;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float segd(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float glw(float d, float w) { float x = d / w; return exp(-x * x); }
float lotus(float n, float ang, float r, float base, float amp, float ph) {
  float p = abs(cos(n * ang * 0.5 + ph));
  float rp = base + amp * (1.0 - p);
  float dd = (r - rp) / (0.0042 + 0.0035 * (1.0 - p));
  return exp(-dd * dd);
}
float boxSd(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float orEll(vec2 p, vec2 c, vec2 ab, float a) {
  vec2 u = vec2(cos(a), sin(a)); vec2 v = p - c;
  vec2 q = vec2(dot(v, u), dot(v, vec2(-u.y, u.x)));
  return (length(q / ab) - 1.0) * min(ab.x, ab.y);
}
float slantRing(vec2 p, float rr, float k) {
  vec2 q = vec2(p.x, p.y / k);
  float rq = length(q);
  return abs(rq - rr) * rq / max(length(vec2(q.x, q.y / k)), 1e-4);
}
`;
const figFrag = (body, call) => FIG_HDR + body + `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uRes.x / uRes.y;
  vec2 dg = (uv - uCentre) * vec2(aspect, 1.0) / max(uFigSize, 0.2);
  float ph = uTime * uMotion;
  float en = uEnergy * (0.18 + 0.82 * uMotion);
  float g = ${call};
  o = vec4(clamp(g * uWeight * 0.20, 0.0, 1.0), 0.0, 0.0, 1.0);
}`;
const isGoldFigJs = (f) => (f > 3.5 && f < 5.5) || (f > 8.5 && f < 9.5) || (f > 11.5 && f < 13.5) || (f > 15.5 && f < 16.5);
const isNeonFigJs = (f) => f > 18.5 && f < 24.5;
const FIG_SRC = {
  1: [`float flowerOfLife(vec2 d, float ph, float en, float br) {
  float R = 0.13 * (1.0 + 0.03 * sin(ph * 0.4) + 0.05 * br);
  vec2 p = rot2(ph * 0.012) * d;
  float grow = 0.675 + 0.325 * sin(ph * 0.05);
  float g = 0.0;
  for (int j = -3; j <= 3; j++) {
    for (int i = -3; i <= 3; i++) {
      int hd = max(max(abs(i), abs(j)), abs(i + j));
      if (hd > 3) continue;
      vec2 c = R * vec2(float(i) + 0.5 * float(j), 0.8660254 * float(j));
      float wgt = hd == 3 ? smoothstep(0.30, 0.95, grow) : 1.0;
      float wave = 0.62 + 0.38 * sin(ph * 0.33 - float(hd) * 1.15);
      g += glw(abs(length(p - c) - R), 0.0032 + 0.0012 * en) * wgt * wave;
      float dir = mod(float(i * 3 + j * 5), 2.0) < 1.0 ? 1.0 : -1.0;
      float ba = ph * 0.22 * dir + float(i * 7 + j * 3);
      vec2 bp = c + R * vec2(cos(ba), sin(ba));
      vec2 db = p - bp;
      g += 0.9 * exp(-dot(db, db) / 0.00005) * wgt;
    }
  }
  float r = length(p);
  g += 0.9 * glw(r - 4.0 * R, 0.0032) + 0.5 * glw(r - 4.12 * R, 0.0024);
  g += 0.35 * exp(-r * r / (R * R * 0.6)) * (0.6 + 0.4 * sin(ph * 0.5));
  return g;
}`, 'flowerOfLife(dg, ph, en, uBreath)'],
  2: [`float metatron(vec2 d, float ph, float en, float br) {
  float R = 0.15 * (1.0 + 0.025 * sin(ph * 0.37) + 0.04 * br);
  vec2 p = rot2(-ph * 0.018) * d;
  vec2 P[13];
  P[0] = vec2(0.0);
  for (int k = 0; k < 6; k++) {
    float a = 1.0471976 * float(k) + 0.5235988;
    vec2 u = vec2(cos(a), sin(a));
    P[1 + k] = R * u; P[7 + k] = 2.0 * R * u;
  }
  float dm = 1e3, nodes = 0.0;
  for (int i = 0; i < 13; i++) {
    for (int j = i + 1; j < 13; j++) dm = min(dm, segd(p, P[i], P[j]));
    vec2 q = p - P[i];
    nodes += glw(abs(length(q) - 0.5 * R), 0.003) + 0.8 * exp(-dot(q, q) / 0.00006);
  }
  float r = length(p), ang = atan(p.y, p.x);
  float sweep = 0.6 + 0.4 * sin(ang * 3.0 - ph * 0.4);
  float g = glw(dm, 0.0030) * 1.2 * sweep + nodes * 0.9;
  g += 0.9 * glw(r - 3.45 * R, 0.0032) + 0.28 * exp(-pow((r - 3.45 * R) / 0.05, 2.0));
  return g;
}`, 'metatron(dg, ph, en, uBreath)'],
  3: [`float infinityStreams(vec2 d, float ph, float en) {
  float g = 0.0;
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    vec2 p = rot2(0.035 * sin(ph * 0.11 + fk * 1.7)) * d;
    p.y *= 0.62 * (1.0 + 0.16 * sin(ph * 0.09 + fk * 1.3) + 0.03 * fk);
    float a = 0.46 * (1.0 + 0.035 * (fk - 2.5)) * (1.0 + 0.02 * sin(ph * 0.4));
    float r2 = dot(p, p);
    float f = r2 * r2 - 2.0 * a * a * (p.x * p.x - p.y * p.y);
    vec2 gr = vec2(4.0 * p.x * (r2 - a * a), 4.0 * p.y * (r2 + a * a));
    float dist = abs(f) / max(length(gr), 0.05);
    float t = atan(p.y, abs(p.x));
    float flow = pow(0.5 + 0.5 * sin(t * 8.0 - ph * 0.4 + fk * 1.1), 3.0);
    g += glw(dist, 0.0042) * (0.35 + 0.8 * flow) * (0.65 + 0.4 * en) + glw(dist, 0.03) * 0.06;
  }
  return g * 0.55;
}`, 'infinityStreams(dg, ph, en)'],
  4: [`float tunnelGrid(vec2 d, float ph, float en) {
  float s = max(max(abs(d.x), abs(d.y)), 0.02);
  float z = 0.16 / s;
  float cz = z * 1.6 - ph * 0.035;
  float lz = 0.5 - abs(fract(cz) - 0.5);
  float ringD = lz * s * s / 0.256;
  float u = abs(d.x) > abs(d.y) ? d.y / d.x : d.x / d.y;
  float cu = u * 10.0 + 5.0;
  float lu = 0.5 - abs(fract(cu) - 0.5);
  float rayD = lu * s / 10.0;
  float fade = smoothstep(0.03, 0.18, s) * exp(-s * 0.9);
  float g = (glw(ringD, 0.0042) * 0.9 + glw(rayD, 0.0026) * 0.32) * fade;
  float hsh = h21(vec2(floor(cz), floor(cu)));
  float pulse = 0.5 + 0.5 * sin(ph * 1.1 + hsh * 6.2832);
  g += exp(-(ringD * ringD + rayD * rayD) / 0.00007) * step(0.55, hsh) * pulse * (0.7 + en) * 1.4 * fade;
  g += 0.5 * exp(-s * s * 60.0);
  return g;
}`, 'tunnelGrid(dg, ph, en)'],
  5: [`float filigree(vec2 d, float ph, float en) {
  vec2 p = d * 3.4;
  float r = length(p);
  float a = atan(p.y, p.x) + ph * 0.006;
  float seg = 0.5235988;
  a = abs(mod(a, seg) - 0.5 * seg);
  vec2 z = r * vec2(cos(a), sin(a));
  vec2 c = vec2(0.86 + 0.04 * sin(ph * 0.05), 0.62 + 0.03 * cos(ph * 0.04));
  float trap = 1e3;
  for (int i = 0; i < 6; i++) {
    z = abs(z) / max(dot(z, z), 0.2) - c;
    trap = min(trap, abs(length(z) - 0.55 - 0.06 * float(i)));
  }
  float g = exp(-trap * 14.0) * smoothstep(0.0, 0.25, r) * exp(-r * 0.22);
  float glit = step(0.985, h21(floor(d * 330.0) + floor(ph * 2.0)));
  return g * (0.8 + glit * 2.4);
}`, 'filigree(dg, ph, en)'],
  7: [`float seedOfLife(vec2 d, float ph, float en, float br) {
  float R = 0.16 * (1.0 + 0.03 * sin(ph * 0.4) + 0.05 * br);
  vec2 p = rot2(ph * 0.014) * d;
  float g = 0.0;
  for (int k = 0; k < 7; k++) {
    vec2 c = vec2(0.0);
    if (k > 0) { float a = 1.0471976 * float(k - 1); c = R * vec2(cos(a), sin(a)); }
    float wave = 0.62 + 0.38 * sin(ph * 0.35 - float(k) * 0.9);
    g += glw(abs(length(p - c) - R), 0.0034 + 0.0012 * en) * wave;
    float dir = mod(float(k), 2.0) < 1.0 ? 1.0 : -1.0;
    float ba = ph * 0.26 * dir + float(k) * 1.3;
    vec2 db = p - (c + R * vec2(cos(ba), sin(ba)));
    g += 0.9 * exp(-dot(db, db) / 0.00005);
  }
  float r = length(p);
  g += 0.9 * glw(r - 2.0 * R, 0.0034) + 0.4 * glw(r - 2.09 * R, 0.0024);
  for (int k = 0; k < 6; k++) {                        // where the circles meet
    float a = 1.0471976 * float(k) + 0.5235988;
    vec2 q = p - R * 1.7320508 * vec2(cos(a), sin(a));
    g += 0.7 * exp(-dot(q, q) / 0.00007) * (0.6 + 0.4 * sin(ph * 0.5 + float(k)));
  }
  g += 0.35 * exp(-r * r / (R * R * 0.5)) * (0.6 + 0.4 * sin(ph * 0.5));
  return g;
}`, 'seedOfLife(dg, ph, en, uBreath)'],
  8: [`float vesicaPiscis(vec2 d, float ph, float en, float br) {
  float R = 0.2 * (1.0 + 0.03 * sin(ph * 0.4) + 0.05 * br);
  vec2 p = rot2(0.05 * sin(ph * 0.03)) * d;
  float s = 0.5 * R * (1.0 + 0.05 * sin(ph * 0.17));
  float h = sqrt(max(R * R - s * s, 0.0));
  vec2 c1 = vec2(-s, 0.0), c2 = vec2(s, 0.0);
  float l1 = length(p - c1), l2 = length(p - c2);
  float in1 = smoothstep(R + 0.006, R - 0.006, l1), in2 = smoothstep(R + 0.006, R - 0.006, l2);
  float g = glw(l1 - R, 0.0036 + 0.001 * en) * (0.55 + 1.0 * in2) + glw(l2 - R, 0.0036 + 0.001 * en) * (0.55 + 1.0 * in1);
  g += 0.24 * in1 * in2 * (0.7 + 0.3 * sin(ph * 0.5));                       // light in the almond
  g += 0.55 * glw(segd(p, vec2(0.0, -h), vec2(0.0, h)), 0.0024);             // the axis
  g += 0.35 * glw(segd(p, c1, c2), 0.0022);
  float unf = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(ph * 0.05));           // the next vesica slowly unfolds
  for (int k = 0; k < 2; k++) {
    vec2 c = vec2(0.0, k == 0 ? -h : h);
    g += glw(abs(length(p - c) - R), 0.0030) * 0.75 * unf;
  }
  for (int k = 0; k < 2; k++) {                        // beads travelling the two circles
    float dir = k == 0 ? 1.0 : -1.0;
    float ba = ph * 0.24 * dir + float(k) * 3.14159;
    vec2 db = p - ((k == 0 ? c1 : c2) + R * vec2(cos(ba), sin(ba)));
    g += 0.9 * exp(-dot(db, db) / 0.00005);
  }
  vec2 t1 = p - vec2(0.0, -h), t2 = p - vec2(0.0, h);
  g += 0.9 * (exp(-dot(t1, t1) / 0.00007) + exp(-dot(t2, t2) / 0.00007));
  return g;
}`, 'vesicaPiscis(dg, ph, en, uBreath)'],
  9: [`float triEdge(vec2 p, float apexY, float baseY, float hw) {
  vec2 A = vec2(0.0, apexY), B = vec2(-hw, baseY), C = vec2(hw, baseY);
  return min(segd(p, A, B), min(segd(p, B, C), segd(p, C, A)));
}
float sriYantra(vec2 d, float ph, float en, float br) {
  float Rs = 0.27 * (1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br);
  vec2 p = d / Rs;
  float r = length(p), ang = atan(p.y, p.x);
  float w = 0.0036 / Rs + 0.001 * en;
  float g = 0.0;
  // apex and base heights (up = positive here, flipped to the screen below)
  vec2 T[9];
  T[0] = vec2(0.72, -0.60); T[1] = vec2(0.54, -0.46); T[2] = vec2(0.30, -0.36); T[3] = vec2(0.10, -0.14);
  T[4] = vec2(-0.78, 0.62); T[5] = vec2(-0.64, 0.42); T[6] = vec2(-0.46, 0.30); T[7] = vec2(-0.30, 0.16); T[8] = vec2(-0.20, 0.04);
  for (int i = 0; i < 9; i++) {
    float apex = -T[i].x, base = -T[i].y;
    float hw = abs(apex - base) * 0.58;
    float e = triEdge(p, apex, base, hw);
    float wv = 0.6 + 0.4 * sin(ph * 0.4 - float(i) * 0.8);
    g += glw(e, w) * wv * 0.9;
  }
  g += 0.9 * glw(r - 1.06, w) + 0.4 * glw(r - 1.09, w * 0.8);
  float rr = r * Rs;
  g += 0.75 * lotus(8.0, ang + ph * 0.01, rr, 1.12 * Rs, 0.16 * Rs, 0.0);
  g += 0.60 * lotus(16.0, ang - ph * 0.01, rr, 1.30 * Rs, 0.14 * Rs, 1.5708);
  float sq = max(abs(p.x), abs(p.y));
  g += 0.9 * glw(sq - 1.56, w) + 0.55 * glw(sq - 1.62, w * 0.8);
  vec2 q = p - vec2(0.0, -0.02);
  g += 1.6 * exp(-dot(q, q) / 0.0016) * (0.7 + 0.3 * sin(ph * 0.6));            // the bindu
  g += 0.25 * exp(-r * r * 3.0) * (0.6 + 0.4 * sin(ph * 0.5));
  return g;
}`, 'sriYantra(dg, ph, en, uBreath)'],
  10: [`float baguaYinYang(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.025 * sin(ph * 0.37) + 0.04 * br;
  float Rt = 0.115 * S, h = 0.5 * Rt;
  vec2 p = rot2(ph * 0.05) * d;                         // the taijitu turns slowly
  float g = 0.0;
  float r = length(p);
  vec2 ca = vec2(0.0, -h), cb = vec2(0.0, h);
  float la = length(p - ca), lb = length(p - cb);
  float wA = smoothstep(-0.004, 0.004, p.x);
  g += 1.1 * glw(r - Rt, 0.0036) + 0.8 * glw(la - h, 0.0032) * wA + 0.8 * glw(lb - h, 0.0032) * (1.0 - wA);
  float inBig = smoothstep(Rt + 0.004, Rt - 0.004, r);
  float inA = smoothstep(h + 0.004, h - 0.004, la), inB = smoothstep(h + 0.004, h - 0.004, lb);
  float yin = max((1.0 - wA) * (1.0 - inB), inA) * inBig;
  g += 0.24 * yin * (0.8 + 0.2 * sin(ph * 0.5));
  vec2 qa = p - ca;
  g += 0.9 * exp(-dot(qa, qa) / 0.00022);                // the seed of yang in yin
  g += 0.85 * glw(length(p - cb) - 0.02 * S, 0.0030);     // and of yin in yang
  // the eight trigrams, in the Earlier Heaven order, clockwise from the top
  vec2 q = rot2(-ph * 0.012) * d;
  float rq = length(q);
  float a = atan(q.x, -q.y);
  float t = mod(a + 0.3926991, 6.2831853);
  float k = floor(t / 0.7853982);
  float da = t - k * 0.7853982 - 0.3926991;
  float lx = rq * cos(da), ly = rq * sin(da);
  float code = 7.0;
  if (k > 0.5) code = 6.0;
  if (k > 1.5) code = 2.0;
  if (k > 2.5) code = 4.0;
  if (k > 3.5) code = 0.0;
  if (k > 4.5) code = 1.0;
  if (k > 5.5) code = 5.0;
  if (k > 6.5) code = 3.0;
  float wv = 0.6 + 0.4 * sin(ph * 0.4 - k * 0.785);
  for (int j = 0; j < 3; j++) {
    float bit = mod(floor(code / exp2(float(j))), 2.0);
    float rj = 0.215 + 0.032 * float(j);
    float dx = abs(lx - rj) - 0.008;
    float dy = bit > 0.5 ? abs(ly) - 0.055 : abs(abs(ly) - 0.0345) - 0.0205;
    float dd = length(max(vec2(dx, dy), 0.0)) + min(max(dx, dy), 0.0);
    g += (smoothstep(0.003, -0.001, dd) * 0.6 + glw(max(dd, 0.0), 0.006) * 0.45) * wv;
  }
  g += 0.9 * exp(-((lx - 0.355) * (lx - 0.355) + ly * ly) / 0.00006) * wv;
  g += 0.7 * glw(rq - 0.19, 0.003) + 0.9 * glw(rq - 0.32, 0.0034) + 0.35 * glw(rq - 0.335, 0.0024);
  return g;
}`, 'baguaYinYang(dg, ph, en, uBreath)'],
  11: [`float crescent(vec2 p, vec2 c, float R, float off, float dir) {
  vec2 c2 = c + vec2(dir * off, 0.0);
  float R2 = R * 0.86;
  float l1 = length(p - c), l2 = length(p - c2);
  float outside = smoothstep(R2 - 0.004, R2 + 0.004, l2);
  float inside = smoothstep(R + 0.004, R - 0.004, l1);
  float g = glw(l1 - R, 0.0034) * outside + glw(l2 - R2, 0.0034) * inside;
  g += 0.30 * outside * inside;
  return g;
}
float tripleMoon(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  float Rm = 0.075 * S;
  vec2 p = d;
  float off = Rm * (0.55 + 0.1 * sin(ph * 0.12));
  float g = crescent(p, vec2(-0.2 * S, 0.0), Rm, off, -1.0) * (0.75 + 0.25 * sin(ph * 0.3));
  g += crescent(p, vec2(0.2 * S, 0.0), Rm, off, 1.0) * (0.75 + 0.25 * sin(ph * 0.3 + 3.14));
  float r = length(p), ang = atan(p.y, p.x);
  g += 1.1 * glw(r - Rm, 0.0036) + 0.30 * smoothstep(Rm + 0.004, Rm - 0.004, r) * (0.8 + 0.2 * sin(ph * 0.35));
  g += 0.9 * exp(-r * r / (Rm * Rm * 5.0)) * 0.25 * (0.7 + 0.3 * sin(ph * 0.35));
  g += 0.5 * glw(r - 1.45 * Rm, 0.0028) * (0.5 + 0.5 * sin(ang * 24.0 + ph * 0.3));
  float ba = ph * 0.2;
  vec2 db = p - Rm * vec2(cos(ba), sin(ba));
  g += 0.9 * exp(-dot(db, db) / 0.00005);
  g += 0.9 * glw(r - 0.33 * S, 0.0034) + 0.35 * glw(r - 0.345 * S, 0.0024);
  vec2 q = p - vec2(0.0, -0.33 * S);
  g += 0.9 * exp(-dot(q, q) / 0.00008) * (0.6 + 0.4 * sin(ph * 0.5));
  q = p - vec2(0.0, 0.33 * S);
  g += 0.9 * exp(-dot(q, q) / 0.00008) * (0.6 + 0.4 * sin(ph * 0.5 + 3.14));
  return g;
}`, 'tripleMoon(dg, ph, en, uBreath)'],
  12: [`float girihStar(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = rot2(ph * 0.008) * d;
  float r = length(p);
  float g = 0.0;
  for (int L = 0; L < 4; L++) {
    float fl = float(L);
    float R = (0.095 + 0.075 * fl) * S;
    float rot = 0.3141593 * mod(fl, 2.0);
    bool step3 = L == 0 || L == 2;
    vec2 cs = step3 ? vec2(-0.3090170, 0.9510565) : vec2(-0.8090170, 0.5877853);   // 108 or 144 degrees
    vec2 v = R * vec2(cos(rot), sin(rot));
    float dm = 1e3, nodes = 0.0;
    for (int k = 0; k < 10; k++) {
      vec2 wv2 = vec2(v.x * cs.x - v.y * cs.y, v.x * cs.y + v.y * cs.x);
      dm = min(dm, segd(p, v, wv2));
      vec2 qv = p - v;
      nodes += exp(-dot(qv, qv) / 0.00006);
      v = vec2(v.x * 0.8090170 - v.y * 0.5877853, v.x * 0.5877853 + v.y * 0.8090170);   // on to the next point, 36 degrees round
    }
    float wave = 0.6 + 0.4 * sin(ph * 0.35 - fl * 1.0);
    g += (glw(dm, 0.0030) * 0.9 + nodes * 0.7) * wave * (1.0 - 0.1 * fl);
    g += 0.28 * glw(r - R, 0.0026);
  }
  g += 0.9 * glw(r - 0.40 * S, 0.0034) + 0.4 * glw(r - 0.415 * S, 0.0024);
  g += 0.35 * exp(-r * r / 0.006) * (0.6 + 0.4 * sin(ph * 0.5));
  return g;
}`, 'girihStar(dg, ph, en, uBreath)'],
  13: [`float latinCross(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = d / S;
  float w = 0.026, jy = -0.09;
  vec2 V[12];
  V[0] = vec2(-w, -0.34); V[1] = vec2(w, -0.34); V[2] = vec2(w, jy - w); V[3] = vec2(0.2, jy - w); V[4] = vec2(0.2, jy + w); V[5] = vec2(w, jy + w);
  V[6] = vec2(w, 0.34); V[7] = vec2(-w, 0.34); V[8] = vec2(-w, jy + w); V[9] = vec2(-0.2, jy + w); V[10] = vec2(-0.2, jy - w); V[11] = vec2(-w, jy - w);
  float dm = 1e3;
  for (int i = 0; i < 12; i++) dm = min(dm, segd(p, V[i], i == 11 ? V[0] : V[i + 1]));
  float sd = min(boxSd(p, vec2(w, 0.34)), boxSd(p - vec2(0.0, jy), vec2(0.2, w)));
  float g = glw(dm, 0.0036 + 0.001 * en) * 1.15;
  g += 0.30 * smoothstep(0.004, -0.004, sd) * (0.75 + 0.25 * sin(ph * 0.4));
  vec2 J = p - vec2(0.0, jy);
  float r = length(J), ang = atan(J.y, J.x);
  float rays = pow(0.5 + 0.5 * sin(ang * 24.0 + ph * 0.12), 8.0);
  g += rays * exp(-r * 6.0) * 0.6 * (0.7 + 0.3 * sin(ph * 0.3)) * smoothstep(0.04, 0.10, r);
  g += 0.9 * exp(-dot(J, J) / 0.0006);
  float yb = mix(-0.34, 0.34, fract(ph * 0.03));
  g += 0.9 * exp(-(p.y - yb) * (p.y - yb) / 0.0004) * smoothstep(w * 2.2, w * 0.8, abs(p.x));
  float xb = mix(-0.2, 0.2, fract(ph * 0.04 + 0.5));
  g += 0.9 * exp(-(p.x - xb) * (p.x - xb) / 0.0004) * smoothstep(w * 2.2, w * 0.8, abs(p.y - jy));
  float rp = length(p);
  g += 0.7 * glw(rp - 0.43, 0.0034) + 0.3 * glw(rp - 0.445, 0.0024);
  for (int k = 0; k < 2; k++) {
    float ba = ph * 0.15 + float(k) * 3.14159;
    vec2 db = p - 0.43 * vec2(cos(ba), sin(ba));
    g += 0.9 * exp(-dot(db, db) / 0.00006);
  }
  return g;
}`, 'latinCross(dg, ph, en, uBreath)'],
  14: [`float ichthys(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = d / S + vec2(0.04, 0.0);
  float hl = 0.24, R = 0.27;
  float h = sqrt(R * R - hl * hl);
  vec2 cu = vec2(0.0, h), cl = vec2(0.0, -h);
  float lu = length(p - cu), ll = length(p - cl);
  float upper = glw(lu - R, 0.0036 + 0.001 * en) * smoothstep(0.004, -0.004, p.y);
  float lower = glw(ll - R, 0.0036 + 0.001 * en) * smoothstep(-0.004, 0.004, p.y);
  float g = (upper + lower) * 1.15;
  float in1 = smoothstep(R + 0.004, R - 0.004, lu), in2 = smoothstep(R + 0.004, R - 0.004, ll);
  g += 0.26 * in1 * in2 * (0.75 + 0.25 * sin(ph * 0.4));
  vec2 L = vec2(-hl, 0.0);
  g += glw(segd(p, L, vec2(-hl - 0.13, -0.115)), 0.0036) * 1.1 + glw(segd(p, L, vec2(-hl - 0.13, 0.115)), 0.0036) * 1.1;
  for (int k = 0; k < 3; k++) {
    float rr = fract(ph * 0.035 + float(k) / 3.0) * 0.42;
    g += 0.4 * glw(length(p) - 0.05 - rr, 0.004) * (1.0 - rr / 0.42);
  }
  float bx = hl * cos(ph * 0.2);
  float by = sqrt(max(R * R - bx * bx, 0.0)) - h;
  vec2 d1 = p - vec2(bx, -by), d2 = p - vec2(-bx, by);
  g += 0.9 * (exp(-dot(d1, d1) / 0.00006) + exp(-dot(d2, d2) / 0.00006));
  vec2 dn = p - vec2(hl, 0.0), dt = p - L;
  g += 0.9 * (exp(-dot(dn, dn) / 0.00008) + exp(-dot(dt, dt) / 0.00008));
  return g;
}`, 'ichthys(dg, ph, en, uBreath)'],
  15: [`float dove(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = d / S + vec2(0.01, -0.02);
  float fl = 0.12 * sin(ph * 0.5);
  float sd = 1e3, lines = 0.0;
  float body = orEll(p, vec2(-0.02, 0.06), vec2(0.165, 0.06), -0.2);
  float head = length(p - vec2(0.145, -0.012)) - 0.038;
  float beak = segd(p, vec2(0.175, -0.012), vec2(0.21, 0.004)) - 0.008;
  sd = min(min(body, head), beak);
  lines += glw(abs(body), 0.003) * 0.3;
  // tail
  for (int k = 0; k < 3; k++) {
    float a = 3.14159 + 0.02 + 0.2 * float(k) - 0.1 + 0.05 * fl;
    vec2 u = vec2(cos(a), sin(a));
    float fe = orEll(p, vec2(-0.17, 0.085) + u * 0.095, vec2(0.105, 0.024), a);
    sd = min(sd, fe); lines += glw(abs(fe), 0.003) * 0.4;
  }
  // near wing
  float wl[6]; wl[0] = 0.30; wl[1] = 0.34; wl[2] = 0.37; wl[3] = 0.38; wl[4] = 0.34; wl[5] = 0.27;
  for (int k = 0; k < 6; k++) {
    float a = -2.75 + 0.26 * float(k) + fl;
    vec2 u = vec2(cos(a), sin(a));
    float L = wl[k];
    float fe = orEll(p, vec2(0.03, 0.0) + u * L * 0.5, vec2(L * 0.5, 0.036), a);
    sd = min(sd, fe); lines += glw(abs(fe), 0.003) * 0.4;
  }
  // far wing, dimmer, behind
  for (int k = 0; k < 4; k++) {
    float a = -3.0 + 0.2 * float(k) - 0.5 * fl;
    vec2 u = vec2(cos(a), sin(a));
    float L = 0.3 + 0.02 * float(k);
    float fe = orEll(p, vec2(-0.03, 0.0) + u * L * 0.5, vec2(L * 0.5, 0.03), a);
    lines += glw(abs(fe), 0.003) * 0.28;
  }
  // olive branch
  vec2 b0 = vec2(0.208, 0.004), b1 = vec2(0.33, 0.065);
  lines += glw(segd(p, b0, b1), 0.003) * 0.7;
  for (int k = 0; k < 4; k++) {
    float s = 0.25 + 0.2 * float(k);
    vec2 c = mix(b0, b1, s);
    float side = mod(float(k), 2.0) < 1.0 ? -1.0 : 1.0;
    float la = 0.46 + side * 0.9;
    float lf = orEll(p, c + vec2(cos(la), sin(la)) * 0.02, vec2(0.024, 0.009), la);
    lines += glw(abs(lf), 0.003) * 0.7 + 0.15 * smoothstep(0.003, -0.003, lf);
  }
  float g = glw(sd, 0.0042 + 0.001 * en) * 1.15 + 0.22 * smoothstep(0.004, -0.004, sd) * (0.75 + 0.25 * sin(ph * 0.4)) + lines;
  vec2 hc = p - vec2(0.145, -0.012);
  g += 0.5 * exp(-dot(hc, hc) / 0.0009) * (0.6 + 0.4 * sin(ph * 0.5));
  float r = length(p), ang = atan(p.y, p.x);
  g += 0.5 * glw(r - 0.42, 0.0034) + 0.22 * glw(r - 0.435, 0.0024);
  g += pow(0.5 + 0.5 * sin(ang * 16.0 - ph * 0.1), 10.0) * smoothstep(0.30, 0.34, r) * exp(-(r - 0.30) * 7.0) * 0.5;
  return g;
}`, 'dove(dg, ph, en, uBreath)'],
  16: [`float chiRho(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = d / S;
  float w = 0.0036 + 0.001 * en;
  float g = glw(segd(p, vec2(0.0, -0.31), vec2(0.0, 0.31)), w) * 1.1;
  g += glw(segd(p, vec2(-0.2, -0.2), vec2(0.2, 0.2)), w) + glw(segd(p, vec2(0.2, -0.2), vec2(-0.2, 0.2)), w);
  vec2 c = vec2(0.0, -0.215);
  g += 1.1 * glw(abs(length(p - c) - 0.085), w) * smoothstep(-0.004, 0.004, p.x);
  vec2 qa = p - vec2(-0.155, 0.0);
  g += 0.9 * glw(abs(length(qa) - 0.02), 0.0028) + 0.9 * glw(segd(p, vec2(-0.135, -0.02), vec2(-0.135, 0.02)), 0.0028);
  for (int k = 0; k < 2; k++) {
    vec2 qo = p - vec2(0.138 + (k == 0 ? 0.0 : 0.034), 0.0);
    g += 0.9 * glw(abs(length(qo) - 0.017), 0.0028) * smoothstep(0.003, -0.003, qo.y);
  }
  g += 0.9 * glw(segd(p, vec2(0.12, 0.0), vec2(0.127, 0.0)), 0.003);
  float r = length(p), ang = atan(p.y, p.x);
  g += 0.9 * glw(r - 0.36, 0.0034) + 0.35 * glw(r - 0.375, 0.0024);
  float a = mod(ang, 0.2617994) - 0.1308997;
  vec2 q = vec2(r * cos(a) - 0.40, r * sin(a));
  g += 0.7 * exp(-dot(q, q) / 0.00004) * (0.6 + 0.4 * sin(ph * 0.4 + ang * 3.0));
  g += 0.9 * exp(-dot(p, p) / 0.0008) * (0.7 + 0.3 * sin(ph * 0.5));
  g += pow(0.5 + 0.5 * sin(ang * 16.0 + ph * 0.1), 8.0) * exp(-r * 5.0) * 0.4 * smoothstep(0.03, 0.09, r);
  return g;
}`, 'chiRho(dg, ph, en, uBreath)'],
  17: [`vec2 trefoil(float tt) { return vec2(sin(tt) + 2.0 * sin(2.0 * tt), -(cos(tt) - 2.0 * cos(2.0 * tt))); }
float triquetra(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  float sc = 0.108 * S;
  vec2 p = (rot2(ph * 0.01) * d) / sc;
  float dm = 1e3;
  vec2 a = trefoil(0.0);
  for (int i = 1; i <= 72; i++) {
    vec2 b = trefoil(6.2831853 * float(i) / 72.0);
    float tm = 6.2831853 * (float(i) - 0.5) / 72.0;
    float gap = 1.0;
    for (int k = 0; k < 3; k++) {
      float dt = abs(mod(tm - 0.271 - float(k) * 2.0943951 + 3.14159265, 6.2831853) - 3.14159265);
      gap = min(gap, smoothstep(0.05, 0.13, dt));
    }
    dm = min(dm, segd(p, a, b) + (1.0 - gap) * 0.45);
    a = b;
  }
  float w = (0.0036 + 0.001 * en) / sc;
  float g = glw(dm, w) * 1.7;
  float r = length(p);
  g += 0.8 * glw(r - 1.5, w) + 0.45 * glw(r - 3.4, w * 0.8);
  for (int k = 0; k < 2; k++) {
    vec2 bp = trefoil(ph * 0.2 + float(k) * 3.14159);
    vec2 db = p - bp;
    g += 0.9 * exp(-dot(db, db) / (0.00006 / (sc * sc)));
  }
  g += 0.25 * exp(-r * r * 0.5) * (0.6 + 0.4 * sin(ph * 0.5));
  return g;
}`, 'triquetra(dg, ph, en, uBreath)'],
  18: [`float roseWindow(vec2 d, float ph, float en, float br) {
  float S = 1.0 + 0.02 * sin(ph * 0.4) + 0.04 * br;
  vec2 p = (rot2(ph * 0.006) * d) / S;
  float r = length(p), ang = atan(p.y, p.x);
  float seg = 0.5235988;
  float sec = floor(ang / seg);
  float a = abs(mod(ang, seg) - 0.5 * seg);
  vec2 z = r * vec2(cos(a), sin(a));
  float wv = 0.6 + 0.4 * sin(ph * 0.35 - r * 18.0);
  float g = (glw(r - 0.04, 0.003) + glw(r - 0.125, 0.0032) + glw(r - 0.285, 0.0032) + 0.9 * glw(r - 0.345, 0.0034) + 0.9 * glw(r - 0.372, 0.0034) + 0.4 * glw(r - 0.385, 0.0024)) * (0.7 + 0.3 * wv);
  float sb = r * sin(0.5 * seg - a);
  g += glw(sb, 0.0028) * smoothstep(0.125, 0.14, r) * (1.0 - smoothstep(0.28, 0.29, r)) * 0.9;
  vec2 lc = vec2(0.205, -0.03);
  float Rl = 0.0762;
  float ll = length(z - lc);
  g += glw(abs(ll - Rl), 0.003) * 1.0;
  vec2 ec = z - vec2(0.205, 0.0);
  g += 0.9 * glw(length(ec) - 0.022, 0.0028) + 0.8 * exp(-dot(ec, ec) / 0.00003) * (0.6 + 0.4 * sin(ph * 0.3 + sec));
  g += smoothstep(Rl + 0.003, Rl - 0.003, ll) * (0.07 + 0.10 * (0.5 + 0.5 * sin(ph * 0.3 + sec * 1.3)));
  vec2 oc = z - vec2(0.315, 0.0);
  g += 0.9 * glw(length(oc) - 0.017, 0.0026);
  g += 0.8 * lotus(12.0, ang, r, 0.045, 0.04, 0.0) * smoothstep(0.02, 0.05, r);
  g += 0.8 * exp(-r * r / 0.0007) * (0.7 + 0.3 * sin(ph * 0.5));
  return g;
}`, 'roseWindow(dg, ph, en, uBreath)'],
  19: [`float eventHorizon(vec2 d, float ph, float en, float br) {
  float R = 0.1 * (1.0 + 0.04 * br);
  vec2 p = rot2(0.16) * d;
  float r = length(p);
  float g = 0.0;
  g += 1.4 * glw(r - R * 1.2, 0.0032) + 0.3 * exp(-pow((r - R * 1.2) / 0.025, 2.0));
  float behind = step(p.y, 0.0) * (1.0 - smoothstep(R * 1.05, R * 1.22, r));
  vec2 q = vec2(p.x, p.y / 0.2);
  float aq = atan(q.y, q.x);
  float dop = 0.55 - 0.45 * cos(aq);
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    float rr = R * (1.75 + 0.42 * fk);
    float sp = 0.55 / (1.0 + 0.35 * fk);
    float knot = pow(0.5 + 0.5 * sin(aq * (5.0 + fk) - ph * sp + fk * 1.9), 5.0);
    g += glw(slantRing(p, rr, 0.2), 0.0024) * (0.32 + 0.9 * knot) * dop * (1.0 - 0.1 * fk) * (1.0 - behind);
  }
  float up = smoothstep(0.0, -R * 0.6, p.y);
  float an = atan(p.y, p.x);
  float arcK = 0.5 + 0.5 * sin(an * 6.0 + ph * 0.45);
  g += (glw(r - R * 1.62, 0.003) * 0.9 + glw(r - R * 2.0, 0.0028) * 0.45) * up * (0.5 + 0.6 * arcK);
  g += glw(r - R * 1.4, 0.0026) * 0.35 * smoothstep(0.0, R * 0.6, p.y);
  g -= 0.55 * (1.0 - smoothstep(R * 0.95, R * 1.12, r));
  return g;
}`, 'eventHorizon(dg, ph, en, uBreath)'],
  20: [`float spiralGalaxy(vec2 d, float ph, float en, float br) {
  vec2 p = rot2(-0.4) * d;
  p.y /= 0.56;
  p = rot2(ph * 0.008) * p;
  float sc = 0.46 * (1.0 + 0.04 * br);
  float rr = length(p) / sc;
  float a = atan(p.y, p.x);
  float th = 2.0 * (a - 2.2 * log(max(rr, 0.03)));
  float c = 0.5 + 0.5 * cos(th);
  float fall = exp(-rr * 1.5) * smoothstep(0.04, 0.2, rr) * (1.0 - smoothstep(0.85, 1.05, rr));
  float g = (pow(c, 16.0) * 1.1 + pow(c, 3.0) * 0.22) * fall * 2.2;
  vec2 cell = floor(p * 170.0);
  float hs = h21(cell);
  vec2 fo = fract(p * 170.0) - 0.5;
  g += step(0.93, hs) * exp(-dot(fo, fo) * 30.0) * pow(c, 2.0) * smoothstep(1.0, 0.3, rr) * (0.6 + 0.4 * sin(ph * (0.6 + hs) + hs * 30.0)) * 1.4;
  g += 1.1 * exp(-rr * rr / 0.006) + 0.35 * exp(-rr * rr / 0.05);
  g += 0.5 * glw(slantRing(rot2(-0.4) * d, sc * 1.0, 0.56), 0.0025) * 0.4;
  return g;
}`, 'spiralGalaxy(dg, ph, en, uBreath)'],
  21: [`float rainCity(vec2 d, float ph, float en, float br) {
  vec2 p = d / 0.95;
  float R = 0.47;
  float inside = smoothstep(R, R - 0.03, length(p));
  float base = 0.27;
  float g = glw(length(p) - R, 0.0032) * 1.1;
  // the far skyline
  float cw2 = 0.031;
  float c2 = floor(p.x / cw2);
  float h2 = h21(vec2(c2, 1.3));
  float top2 = base - (0.16 + 0.26 * h2) * (1.0 - 0.55 * smoothstep(0.1, 0.45, abs(p.x)));
  float sd2 = boxSd(p - vec2((c2 + 0.5) * cw2, (top2 + base) * 0.5), vec2(cw2 * 0.42, (base - top2) * 0.5));
  // the near towers
  float cw = 0.047;
  float ci = floor(p.x / cw);
  float hs = h21(vec2(ci, 3.7));
  float mid = 1.0 - smoothstep(0.0, 0.42, abs((ci + 0.5) * cw));
  float top = base - (0.06 + 0.30 * hs * (0.4 + 0.6 * mid));
  float inset = 0.06 + 0.12 * h21(vec2(ci, 9.1));
  vec2 bc = vec2((ci + 0.5) * cw, (top + base) * 0.5);
  vec2 bh = vec2((0.5 - inset) * cw, (base - top) * 0.5);
  float sd = boxSd(p - bc, bh);
  float front = step(sd, 0.0);
  g += glw(sd, 0.0021) * 0.95 * step(p.y, base - 0.002);
  g += glw(sd2, 0.0018) * 0.32 * (1.0 - front) * step(p.y, base - 0.002) * step(0.0, sd2 + 0.004);
  // lit windows
  vec2 wq = (p - vec2(bc.x - bh.x, top)) / vec2(0.0078, 0.0125);
  vec2 wc = floor(wq), wf = fract(wq) - 0.5;
  float lit = step(0.7, h21(wc + vec2(ci * 13.0, floor(ph * 0.04 + h21(wc + ci) * 9.0))));
  float win = exp(-(wf.x * wf.x * 30.0 + wf.y * wf.y * 22.0));
  g += front * step(sd, -0.004) * lit * win * 0.5;
  // a beacon on the tallest towers
  float spire = step(0.8, hs) * step(0.3, mid);
  g += spire * (glw(segd(p, vec2(bc.x, top), vec2(bc.x, top - 0.05)), 0.0017) * 0.8 + exp(-dot(p - vec2(bc.x, top - 0.052), p - vec2(bc.x, top - 0.052)) / 0.00003) * (0.5 + 0.5 * sin(ph * 0.5 + ci)));
  // the street and its haze
  g += glw(p.y - base, 0.0028) * 0.9 + exp(-pow((p.y - base) / 0.05, 2.0)) * 0.12;
  g += exp(-pow((p.y - base - 0.06) / 0.05, 2.0)) * 0.05 * step(base, p.y);
  // the moon, behind everything
  vec2 mc = vec2(0.17, -0.2);
  float behindTowers = step(0.0, sd) * step(0.0, sd2);
  g += (glw(length(p - mc) - 0.075, 0.003) * 0.7 + exp(-dot(p - mc, p - mc) / 0.004) * 0.15) * behindTowers;
  // rain: thin slanted streaks falling at different speeds
  vec2 rp = rot2(-0.12) * p;
  float col = floor(rp.x * 110.0);
  float rh = h21(vec2(col, 7.7));
  float fy = fract(rp.y * 2.6 - ph * 0.35 * (0.7 + rh) + rh * 13.0);   // minus: the streaks move down the screen (y points down)
  float xd = (fract(rp.x * 110.0) - 0.5) / 110.0;
  g += glw(xd, 0.0009) * smoothstep(0.82, 1.0, fy) * step(0.55, rh) * 0.4;
  return g * inside + glw(length(p) - R, 0.0032) * (1.0 - inside);
}`, 'rainCity(dg, ph, en, uBreath)'],
  22: [`float neonHorizon(vec2 d, float ph, float en, float br) {
  vec2 p = d / 0.95;
  float R = 0.47;
  float inside = smoothstep(R, R - 0.03, length(p));
  float hz = 0.07;
  float g = 0.0;
  float ridge = hz - (0.05 * abs(sin(p.x * 8.0 + 1.3)) + 0.028 * abs(sin(p.x * 21.0 + 0.4))) * smoothstep(0.06, 0.24, abs(p.x));
  vec2 sc = vec2(0.0, hz - 0.12);
  float sr = 0.19 * (1.0 + 0.03 * br);
  float sd = length(p - sc) - sr;
  float yy = clamp((p.y - (sc.y - sr)) / (2.0 * sr), 0.0, 1.0);
  float gap = smoothstep(0.42, 1.0, yy) * 0.62;
  float cut = step(gap, fract(p.y * 30.0 - ph * 0.04));
  float sky = step(p.y, ridge);
  g += (glw(sd, 0.0035) * 1.1 + step(sd, 0.0) * (0.22 + 0.2 * (1.0 - yy))) * cut * sky;
  g += exp(-pow(max(sd, 0.0) / 0.05, 2.0)) * 0.18 * sky;
  g += glw(p.y - ridge, 0.0024) * 0.9 * step(p.y, hz + 0.001) * smoothstep(0.06, 0.12, abs(p.x));
  g += glw(p.y - hz, 0.003) * 1.2;
  float dy = p.y - hz;
  if (dy > 0.002) {
    float S = 0.06;
    float z = S / dy;
    float fz = fract(z * 0.9 + ph * 0.06);
    float hd = min(fz, 1.0 - fz) / 0.9 * dy * dy / S;
    float u = p.x * S / dy / 0.05;
    float fu = fract(u);
    float vd = min(fu, 1.0 - fu) * 0.05 * dy / S;
    float fade = smoothstep(0.0, 0.035, dy);
    g += (glw(hd, 0.0024) + glw(vd, 0.0022)) * fade * 0.85;
  }
  return g * inside + glw(length(p) - R, 0.0032) * 1.1;
}`, 'neonHorizon(dg, ph, en, uBreath)'],
  23: [`float orbitalStation(vec2 d, float ph, float en, float br) {
  vec2 p = rot2(0.22) * d;
  float k = 0.34;
  float Rr = 0.34 * (1.0 + 0.03 * br);
  float g = glw(slantRing(p, Rr, k), 0.0034) * 1.1 + glw(slantRing(p, Rr * 0.92, k), 0.0026) * 0.8 + glw(slantRing(p, Rr * 1.05, k), 0.0022) * 0.4;
  g += glw(slantRing(p, 0.075, k), 0.0024) * 0.8;
  float rot = ph * 0.045;
  for (int i = 0; i < 4; i++) {
    float a = rot + float(i) * 1.5707963;
    vec2 e = vec2(cos(a), sin(a) * k) * Rr * 0.92;
    g += glw(segd(p, vec2(0.0), e), 0.0026) * 1.0;
  }
  for (int j = 0; j < 18; j++) {
    float a = rot + float(j) * 0.3490659 + 0.17;
    vec2 e = vec2(cos(a), sin(a) * k) * Rr * 0.96;
    vec2 de = p - e;
    g += 1.3 * exp(-dot(de, de) / 0.00004) * (0.55 + 0.45 * sin(a * 3.0 + ph * 0.2)) * (0.6 + 0.4 * sin(a));
  }
  g += glw(length(p) - 0.036, 0.0025) * 1.1 + 0.5 * exp(-dot(p, p) / 0.0004);
  g += glw(segd(p, vec2(0.0, -0.11), vec2(0.0, 0.11)), 0.002) * 0.55;
  vec2 pc = vec2(-0.12, 0.98);
  float pr = 0.66;
  float pl = length(d - pc) - pr;
  float fadeP = 1.0 - smoothstep(0.42, 0.52, length(d));
  g += (glw(pl, 0.0035) * 1.0 + exp(-pow(max(pl, 0.0) / 0.035, 2.0)) * 0.22 + step(pl, 0.0) * 0.05) * fadeP;
  return g;
}`, 'orbitalStation(dg, ph, en, uBreath)'],
  24: [`float hyperspace(vec2 d, float ph, float en, float br) {
  float r = length(d), a = atan(d.y, d.x);
  float g = 0.0;
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    float n = 96.0 + fl * 34.0;
    float x = a / 6.2831853 * n + fl * 0.5;
    float ai = floor(x);
    float h = h21(vec2(ai, fl * 5.3));
    float dist = abs(fract(x) - 0.5) / n * 6.2831853 * r;
    float s = fract(ph * 0.05 * (0.6 + h) + h * 9.0);
    float head = 0.04 + s * s * 0.48;
    float tail = 0.015 + 0.16 * s;
    float along = smoothstep(head - tail, head, r) * (1.0 - smoothstep(head, head + 0.004, r));
    g += glw(dist, 0.0016 + 0.0022 * s) * along * step(0.4, h) * (0.35 + 1.0 * s);
  }
  g += 0.7 * exp(-r * r / 0.0015) + 0.3 * glw(r - 0.045, 0.012);
  return g * (1.0 - smoothstep(0.43, 0.5, r));
}`, 'hyperspace(dg, ph, en, uBreath)'],
};

/* ------------------------------------------------------------------ lazy per-world Horizon shaders (25..32) */
/* Sky traffic: the sky holds one traveller at a time. Santa, the satellite train, the Starship and the scene's own craft
   take turns, with a quiet stretch between them. Now and then a shooting star joins one, so two is the most that ever move.
   ph is the animation clock in seconds; ev is [christmas, newYear, satellites, starship]; shower is the meteor shower strength. */
const SKY_GAP = 14;                                   // seconds of empty sky between travellers
const SKY_SECS = { local: 46, santa: 38, starlink: 52, starship: 66 };
const SKY_ROUND = ['santa', 'local', 'starlink', 'santa', 'local', 'starship', 'local'];
export function skyTurn(ph, ev, shower = 0) {
  const on = { local: true, santa: ev[0] > 0.01, starlink: ev[2] > 0.01, starship: ev[3] > 0.01 };
  const round = SKY_ROUND.filter((a) => on[a]);
  const roundSecs = round.reduce((n, a) => n + SKY_SECS[a] + SKY_GAP, 0);
  const t = Math.max(0, ph), rounds = Math.floor(t / roundSecs);
  let rest = t - rounds * roundSecs, i = 0, localsBefore = 0;
  while (i < round.length - 1 && rest >= SKY_SECS[round[i]] + SKY_GAP) {
    rest -= SKY_SECS[round[i]] + SKY_GAP; if (round[i] === 'local') localsBefore++; i++;
  }
  const act = round[i], secs = SKY_SECS[act], turn = rounds * round.length + i;
  const localN = rounds * round.filter((a) => a === 'local').length + localsBefore;
  const out = { local: -1, santa: -1, starlink: -1, starship: -1, star: -1, starSeed: 0, localN };
  const quiet = rest >= secs;
  if (!quiet) out[act] = rest / secs;
  // a shooting star: in every other quiet stretch, and alongside one traveller in three (more often during a meteor shower)
  const meteor = shower > 0.3;
  const starAt = quiet ? (meteor || turn % 2 === 0 ? secs + SKY_GAP * 0.45 : -1) : (turn % (meteor ? 2 : 3) === 1 ? secs * 0.55 : -1);
  if (starAt >= 0 && rest >= starAt && rest < starAt + 1.4) { out.star = (rest - starAt) / 1.4; out.starSeed = turn * 2 + (quiet ? 1 : 0); }
  return out;
}

const HORIZON_HDR = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime, uEnergy, uBreath, uMotion, uDay;
uniform vec4 uAstro; // x=moonPhase[0..1], y=dayCoVis[0..1], z=sunOff, w=moonOff
uniform vec4 uAstro2; // x=yearFrac[0..1], y=meteorAmt[0..1], z=fullMoonHalo[0..1], w=solsticeTint
uniform sampler2D uGeisha;
uniform float uGeishaReady;
uniform sampler2D uGeisha2;
uniform float uGeishaReady2;
uniform sampler2D uAtelierA;
uniform float uAtelierAReady;
uniform sampler2D uAtelierB;
uniform float uAtelierBReady;
// The SVARA mark: a faint luminous signature that rises in a few worlds now and then (position and strength per world: HORIZON_MARK)
uniform sampler2D uMark;
uniform float uMarkReady, uMarkEnv;
uniform vec4 uMarkPos;   // x,y = centre in uv, z = width as a share of the screen width, w = strength (0 = none)
uniform vec3 uMarkTint;
uniform vec4 uWeather; // x=rain[0..1], y=wind[0..1], z=ocean[0..1], w=scenePulse[0..1]
uniform float uStarHover;
uniform vec4 uEvent; // x=xmas, y=newYear (2.0 = Midnight Finale), z=starlink, w=starship
// Sky traffic (see skyTurn): one traveller at a time. Progress 0..1 while it is that one's turn, -1 otherwise.
uniform vec4 uSky;  // x=the scene's own craft, y=Santa, z=satellite train, w=Starship
uniform vec4 uSky2; // x=shooting star progress, y=its seed, z=which of the scene's craft is next
// Progress of the scene's craft number k of n; 0 (so, faded out) when it is not its turn
float localTurn(float k, float n) { return (uSky.x >= 0.0 && abs(mod(uSky2.z, n) - k) < 0.5) ? uSky.x : 0.0; }
uniform vec4 uWishTap; // x,y=tap uv, z=age sec, w=1 custom Hanabi / 2 chimney ember puff
out vec4 o;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm2(vec2 p) { return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 - 1.9); }
mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float glw(float d, float w) { float x = d / w; return exp(-x * x); }
// Living SVARA Geisha Hologram sampler: slow head-turn to look at you & smile + graceful fan waft + Spinner wake ripple!
vec3 sampleLivingGeisha(vec2 huv, float ph, float pulse, float spDist, float wakeOn, out float fanMask, out vec2 outUv) {
  float hu = huv.x, hv = huv.y;
  fanMask = smoothstep(0.51, 0.62, hv) * smoothstep(0.98, 0.85, hv) * smoothstep(0.02, 0.15, hu) * smoothstep(0.97, 0.80, hu);
  vec2 gUv = huv;
  // Graceful, unmistakably visible slow fan movement (+/-6.6 deg) pivoting on the wooden hinge (0.42, 0.85)
  float fanAng = 0.115 * (sin(ph * 0.56) + 0.22 * sin(ph * 1.12));
  vec2 pivot = vec2(0.42, 0.85);
  gUv = pivot + rot2(fanAng * fanMask) * (gUv - pivot);
  gUv.y += 0.0075 * cos(ph * 0.56) * fanMask;
  // Weightless holographic float + volumetric disturbance ripple when a Blade Runner Spinner flies through her light!
  gUv.x += 0.0028 * sin(ph * 0.28 + hv * 2.4);
  gUv.y += 0.0040 * cos(ph * 0.22);
  if (wakeOn > 0.01 && spDist < 0.16) {
    gUv.x += sin(spDist * 135.0 - ph * 11.0) * exp(-spDist * 18.0) * 0.020 * wakeOn;
    gUv.y += cos(spDist * 110.0 - ph * 9.0) * exp(-spDist * 20.0) * 0.008 * wakeOn;
  }
  outUv = clamp(gUv, 0.002, 0.998);
  // Slow ~22 s cycle: serene side gaze -> slowly turns head to look at you & smile -> holds warm gaze -> turns gently back
  float turnCyc = fract(ph / 22.0 + 0.16);
  float gazeW = clamp(smoothstep(0.24, 0.44, turnCyc) * smoothstep(0.92, 0.72, turnCyc) + pulse * 0.85, 0.0, 1.0);
  float headM = smoothstep(0.56, 0.32, hv);
  vec2 uvA = clamp(outUv + vec2(-0.012 * gazeW * headM, 0.0), 0.002, 0.998);
  vec2 uvB = clamp(outUv + vec2( 0.012 * (1.0 - gazeW) * headM, 0.0), 0.002, 0.998);
  vec3 pA = texture(uGeisha, uvA).rgb;
  vec3 pB = uGeishaReady2 > 0.5 ? texture(uGeisha2, uvB).rgb : pA;
  vec3 portrait = mix(pA, pB, gazeW * uGeishaReady2);
  // Subtle slow-motion eye-blink (~once every 18 s)
  float bCyc = fract(ph / 18.0);
  float blinkAmt = smoothstep(0.955, 0.975, bCyc) * smoothstep(0.998, 0.978, bCyc);
  if (blinkAmt > 0.001 && uGeishaReady > 0.5) {
    vec2 eL = mix(vec2(0.365, 0.342), vec2(0.400, 0.336), gazeW);
    vec2 eR = mix(vec2(0.465, 0.338), vec2(0.548, 0.328), gazeW);
    float eyeL = exp(-dot((huv - eL) * vec2(1.0, 2.8), (huv - eL) * vec2(1.0, 2.8)) / 0.0012);
    float eyeR = exp(-dot((huv - eR) * vec2(1.0, 2.8), (huv - eR) * vec2(1.0, 2.8)) / 0.0015);
    portrait = mix(portrait, vec3(0.76, 0.70, 0.64), clamp(eyeL + eyeR, 0.0, 1.0) * blinkAmt * 0.60);
  }
  return portrait;
}
// Astronomically lit 3D lunar sphere matching Earth's real live moon phase (uAstro.x: 0=New, 0.25=1st Qtr, 0.5=Full, 0.75=Last Qtr)
vec3 realMoon(vec2 d, float rad, float phase, float dayAmt) {
  float r = length(d) / rad;
  float illum = 0.5 - 0.5 * cos(phase * 6.2831853);
  vec3 outCol = vec3(0.0);
  float halo = (exp(-r * 2.1) * 0.34 + exp(-r * 0.72) * 0.13) * (0.14 + 0.86 * illum) * (1.0 - 0.85 * dayAmt);
  outCol += vec3(0.76, 0.85, 0.98) * halo;
  if (r < 1.05) {
    float edge = smoothstep(1.04, 0.93, r);
    vec2 p = d / rad;
    float nz = sqrt(max(0.0, 1.0 - dot(p, p)));
    vec3 N = normalize(vec3(p.x, -p.y, nz));
    float ang = phase * 6.2831853;
    vec3 L = normalize(vec3(sin(ang), 0.16, -cos(ang)));
    float ndl = dot(N, L);
    float lit = smoothstep(-0.04, 0.15, ndl);
    float maria = 0.74 + 0.26 * fbm2(p * 3.4 + vec2(1.4, 2.7));
    float earthshine = (0.048 + 0.042 * (1.0 - illum)) * (1.0 - dayAmt);
    float limb = smoothstep(0.72, 0.98, r) * 0.055 * (1.0 - illum) * (1.0 - dayAmt);
    vec3 nightM = vec3(0.95, 0.96, 1.0) * (lit * maria * 1.22 + earthshine * maria + limb);
    vec3 dayM = vec3(0.98, 0.97, 0.94) * lit * maria * 0.56;
    outCol += mix(nightM, dayM, dayAmt) * edge;
  }
  return outCol;
}
// Holiday Pack (Christmas Santa & Rudolph, New Year's slow golden Hanabi fireworks)
// + SpaceX Sky (Starlink "String of Pearls" satellite train & Starship twilight gravity-turn launch)
vec3 specialSkyEvents(vec2 uv, float aspect, float ph, float dayAmt, vec4 ev) {
  vec3 outCol = vec3(0.0);
  float nightVis = 1.0 - smoothstep(0.30, 0.72, dayAmt);
  if (nightVis < 0.01) return outCol;

  // 1) CHRISTMAS PACK: Silhouetted Santa sleigh & 8 reindeer led by Rudolph's warm ruby nose across the moonlit sky!
  if (ev.x > 0.01 && uSky.y >= 0.0 && uv.y < 0.56) {
    float cyc = uSky.y; // calm 38 s glide across the sky
    float fade = smoothstep(0.0, 0.07, cyc) * smoothstep(1.0, 0.90, cyc);
    float sx = mix(1.06, -0.14, cyc);     // flying right-to-left across the upper sky
    float sy = 0.21 + 0.030 * sin(cyc * 6.28318) - 0.022 * cyc;
    vec2 dp = (uv - vec2(sx, sy)) * vec2(aspect, 1.0) * 0.78;
    // Warm golden stardust ribbon trailing gently behind the sleigh runners
    if (dp.x > 0.0 && dp.x < 0.26) {
      float trailY = dp.y - 0.008 * sin(dp.x * 38.0 - ph * 3.0);
      float dust = exp(-pow(trailY / (0.0045 + dp.x * 0.028), 2.0)) * exp(-dp.x * 9.5);
      float sparkle = smoothstep(0.52, 0.95, h21(floor(vec2(dp.x * 180.0 - ph * 12.0, trailY * 220.0))));
      outCol += vec3(1.0, 0.86, 0.48) * dust * (0.38 + 0.72 * sparkle) * fade * ev.x * nightVis;
    }
    // Delicate illuminated sleigh hull + curved runners (at dp.x ~ +0.025..+0.068)
    float sleighBody = exp(-pow((dp.x - 0.044) / 0.019, 2.0)) * exp(-pow((dp.y + 0.002) / 0.0072, 2.0));
    float santaCap = exp(-dot(dp - vec2(0.046, -0.012), dp - vec2(0.046, -0.012)) / 0.000034);
    float runner = exp(-pow((dp.x - 0.044) / 0.025, 2.0)) * exp(-pow((dp.y - 0.0065) / 0.0020, 2.0));
    outCol += (vec3(1.0, 0.84, 0.50) * (sleighBody * 0.95 + runner * 1.2) + vec3(0.98, 0.24, 0.20) * santaCap * 1.3) * fade * ev.x * nightVis;
    // 5 pairs of tiny leaping reindeer silhouettes + faint golden harness line
    float reinLine = exp(-pow((dp.y + 0.001) / 0.0014, 2.0)) * smoothstep(-0.080, -0.068, dp.x) * smoothstep(0.034, 0.022, dp.x);
    outCol += vec3(1.0, 0.86, 0.54) * reinLine * 0.42 * fade * ev.x * nightVis;
    for (int r = 0; r < 5; r++) {
      float fr = float(r);
      float rx = 0.010 - fr * 0.020;
      float gallop = 0.0032 * sin(ph * 4.5 + fr * 1.25);
      vec2 dr = dp - vec2(rx, -0.002 + gallop);
      float deer = exp(-pow(dr.x / 0.0068, 2.0)) * exp(-pow(dr.y / 0.0036, 2.0));
      float head = exp(-dot(dr - vec2(-0.0052, -0.0044), dr - vec2(-0.0052, -0.0044)) / 0.000013);
      outCol += vec3(0.96, 0.88, 0.72) * (deer * 0.95 + head * 1.0) * fade * ev.x * nightVis;
    }
    // RUDOLPH'S LUMINOUS RUBY-RED NOSE leading the team at (-0.079, -0.006)
    float rGal = 0.0032 * sin(ph * 4.5 + 5.0);
    vec2 dRud = dp - vec2(-0.079, -0.006 + rGal);
    float rudCore = exp(-dot(dRud, dRud) / 0.000018) * 2.1;
    float rudHalo = exp(-dot(dRud, dRud) / 0.00032) * 0.82 * (0.82 + 0.18 * sin(ph * 2.2));
    outCol += vec3(1.0, 0.20, 0.16) * (rudCore + rudHalo) * fade * ev.x * nightVis;
  }

  // 2) NEW YEAR'S PACK: Quiet Luxury slow-motion Japanese Hanabi weeping-willow golden fireworks!
  // Doubles from 3 to 6 blooms automatically during the Midnight New Year's Finale (ev.y > 1.5).
  if (ev.y > 0.01 && uv.y < 0.62) {
    float nyStr = min(ev.y, 1.0);
    for (int b = 0; b < 6; b++) {
      if (b >= 3 && ev.y < 1.5) break;
      float fb = float(b);
      float period = 7.4 + fb * 1.9;
      float slot = floor(ph / period + fb * 0.29);
      float lt = fract(ph / period + fb * 0.29); // 0..1 life of one calm weeping-willow burst
      if (lt < 0.88) {
        float hx = h21(vec2(slot, 13.7 + fb * 5.1));
        float hy = h21(vec2(slot, 27.3 + fb * 3.7));
        vec2 ctr = vec2(0.14 + hx * 0.72, 0.12 + hy * 0.28);
        vec2 dp = (uv - ctr) * vec2(aspect, 1.0);
        // Gentle slow-motion gravity droop on the weeping golden filaments
        float grow = 1.0 - exp(-lt * 4.2);
        float droop = lt * lt * 0.048;
        dp.y -= droop;
        float r = length(dp);
        float maxR = (0.075 + 0.045 * h21(vec2(slot, 41.2))) * grow;
        float ang = atan(dp.y, dp.x);
        float rays = 18.0 + floor(h21(vec2(slot, 55.1)) * 8.0);
        float spoke = pow(0.5 + 0.5 * cos(ang * rays), 16.0);
        float ring = exp(-pow((r - maxR) / (0.008 + lt * 0.012), 2.0));
        float tail = smoothstep(maxR, maxR * 0.25, r) * exp(-(maxR - r) * 26.0) * step(r, maxR + 0.006);
        float env = smoothstep(0.0, 0.08, lt) * pow(max(0.0, 1.0 - lt / 0.88), 1.75);
        float flashCore = exp(-r * r / 0.0005) * exp(-lt * 8.5) * 0.85;
        vec3 fwCol = mod(fb, 3.0) < 0.5 ? vec3(1.0, 0.84, 0.48) : (mod(fb, 3.0) < 1.5 ? vec3(1.0, 0.70, 0.62) : vec3(0.68, 0.86, 1.0));
        outCol += fwCol * ((ring * 1.15 + tail * 0.65) * spoke + flashCore) * env * 0.92 * nyStr * nightVis;
      }
    }
  }
  // 2b) INTERACTIVE WISH HANABI: tapping the sky in New Year's mode blooms a quiet custom firework right where you touched!
  if (uWishTap.w > 0.5 && uWishTap.w < 1.5 && uWishTap.z > 0.0 && uWishTap.z < 4.6) {
    float lt = uWishTap.z / 4.6;
    vec2 dp = (uv - uWishTap.xy) * vec2(aspect, 1.0);
    float grow = 1.0 - exp(-lt * 4.5);
    dp.y -= lt * lt * 0.052;
    float r = length(dp);
    float maxR = 0.115 * grow;
    float ang = atan(dp.y, dp.x);
    float spoke = pow(0.5 + 0.5 * cos(ang * 22.0), 16.0);
    float ring = exp(-pow((r - maxR) / (0.008 + lt * 0.013), 2.0));
    float tail = smoothstep(maxR, maxR * 0.22, r) * exp(-(maxR - r) * 24.0) * step(r, maxR + 0.006);
    float env = smoothstep(0.0, 0.06, lt) * pow(max(0.0, 1.0 - lt), 1.7);
    float core = exp(-r * r / 0.0006) * exp(-lt * 8.0) * 1.05;
    vec3 wCol = mix(vec3(1.0, 0.86, 0.48), vec3(1.0, 0.74, 0.68), smoothstep(0.2, 0.8, lt));
    outCol += wCol * ((ring * 1.25 + tail * 0.72) * spoke + core) * env * 1.15 * nightVis;
  }

  // 3) STARLINK "STRING OF PEARLS" SATELLITE TRAIN (14 evenly spaced tiny luminous satellites gliding silently in orbit!)
  if (ev.z > 0.01 && uSky.z >= 0.0 && uv.y < 0.58) {
    float cyc = uSky.z; // smooth 52 s orbital pass
    float passFade = smoothstep(0.0, 0.08, cyc) * smoothstep(1.0, 0.86, cyc);
    // Crisp diagonal orbital inclination rising gently from lower-left toward upper-right
    vec2 p0 = vec2(-0.18, 0.42);
    vec2 p1 = vec2(1.18, 0.08);
    vec2 dir = normalize(p1 - p0);
    float trainHead = mix(-0.12, 1.35, cyc);
    for (int s = 0; s < 14; s++) {
      float fs = float(s);
      float along = trainHead - fs * 0.024;
      if (along > 0.0 && along < 1.35) {
        vec2 satPos = p0 + dir * along;
        // Fade gently into Earth's shadow near the upper-right sky edge (just like real Starlink!)
        float shadow = smoothstep(1.12, 0.78, satPos.x) * smoothstep(-0.04, 0.12, satPos.x);
        vec2 ds = (uv - satPos) * vec2(aspect, 1.0);
        float core = exp(-dot(ds, ds) / 0.0000075);
        float halo = exp(-dot(ds, ds) / 0.000060) * 0.38;
        float glint = 0.82 + 0.18 * sin(ph * 1.6 + fs * 0.9);
        outCol += vec3(0.95, 0.97, 1.0) * (core * 1.45 + halo) * shadow * glint * passFade * ev.z * nightVis;
      }
    }
  }

  // 4) SPACEX STARSHIP ORBITAL ASCENT & TWILIGHT EXHAUST "JELLYFISH" PLUME!
  if (ev.w > 0.01 && uSky.w >= 0.0 && uv.y < 0.72) {
    float cyc = uSky.w; // majestic 66 s gravity-turn climb
    if (cyc < 0.86) {
      float u = cyc / 0.86;
      float fade = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.85, u);
      // Graceful coastal launch pad curving smoothly eastward along a true orbital gravity-turn trajectory
      float rx = 0.22 + pow(u, 1.72) * 0.56;
      float ry = 0.62 - pow(u, 0.78) * 0.46;
      // Tangent along ascent curve
      float rx2 = 0.22 + pow(min(u + 0.02, 1.0), 1.72) * 0.56;
      float ry2 = 0.62 - pow(min(u + 0.02, 1.0), 0.78) * 0.46;
      vec2 vel = normalize(vec2((rx2 - rx) * aspect, ry2 - ry));
      vec2 dp = (uv - vec2(rx, ry)) * vec2(aspect, 1.0);
      float along = dot(dp, -vel); // positive behind the rocket nozzle
      float perp = abs(dp.x * vel.y - dp.y * vel.x);

      // Luminous stainless-steel Starship hull & warm methalox Raptor engine core
      float engine = exp(-dot(dp, dp) / 0.000030) * 2.0 + exp(-dot(dp, dp) / 0.00028) * 0.65;
      outCol += vec3(1.0, 0.86, 0.54) * engine * fade * ev.w * nightVis;

      // Golden-white exhaust contrail & smooth upper-atmosphere "twilight jellyfish" nebula (zero hard cutoff!)
      if (along > 0.0 && along < 0.58) {
        float aFade = smoothstep(0.0, 0.016, along) * smoothstep(0.58, 0.18, along);
        float plumeW = 0.0028 + along * (0.042 + 0.14 * smoothstep(0.26, 0.88, u));
        float plume = exp(-pow(perp / plumeW, 2.0)) * exp(-along * (9.2 - 3.8 * u)) * aFade;
        // Iconic upper-atmosphere expanding sapphire-pearl "twilight jellyfish" exhaust nebula (soft teardrop taper)
        float jellyAmt = smoothstep(0.22, 0.74, u);
        float jW = 0.014 + pow(along, 0.82) * 0.26;
        float jelly = exp(-pow(perp / jW, 2.0)) * exp(-along * 5.6) * smoothstep(0.0, 0.04, along) * smoothstep(0.56, 0.16, along) * jellyAmt;
        vec3 pCol = mix(vec3(1.0, 0.74, 0.36), vec3(0.76, 0.88, 1.0), clamp(along * 4.2 + jellyAmt * 0.45, 0.0, 1.0));
        outCol += (pCol * plume * 0.95 + vec3(0.56, 0.80, 1.0) * jelly * 0.48) * fade * ev.w * nightVis;
      }
      // STAGE SEPARATION "HOT-STAGING" PULSE: iconic concentric sapphire-gold ring expanding at u ~ 0.45!
      if (u > 0.41 && u < 0.53) {
        float hsU = (u - 0.41) / 0.12;
        float hsR = length(dp);
        float ringR = hsU * 0.062;
        float ringW = 0.0035 + hsU * 0.004;
        float hsRing = exp(-pow((hsR - ringR) / ringW, 2.0)) * smoothstep(0.0, 0.15, hsU) * smoothstep(1.0, 0.25, hsU);
        float hsCore = exp(-hsR * hsR / 0.00028) * exp(-hsU * 4.5);
        outCol += mix(vec3(0.42, 0.82, 1.0), vec3(1.0, 0.86, 0.52), 0.45) * (hsRing * 1.15 + hsCore * 0.95) * fade * ev.w * nightVis;
      }
      // Subtle horizon coastal launchpad liftoff glow during first 24% of ascent
      if (u < 0.26) {
        vec2 padD = (uv - vec2(0.22, 0.63)) * vec2(aspect, 1.0);
        float padGlow = exp(-dot(padD, padD) / 0.0050) * (1.0 - u / 0.26);
        outCol += vec3(1.0, 0.66, 0.28) * padGlow * 0.72 * ev.w * nightVis;
      }
    }
    // 4b) SUPER HEAVY BOOSTER CATCH / PROPULSIVE LANDING ARC (returns smoothly back to the coastal pad!)
    if (cyc > 0.44 && cyc < 0.96) {
      float bU = (cyc - 0.44) / 0.52; // 0 = high altitude after hot-staging -> 1 = Mechazilla catch at pad (0.22, 0.625)
      float bFade = smoothstep(0.0, 0.08, bU) * smoothstep(1.0, 0.94, bU);
      // Separation start point (u ~ 0.45 on ascent curve -> x~0.36, y~0.37) gliding back down to pad (0.22, 0.625)
      float bx = mix(0.36, 0.22, pow(bU, 0.88)) + 0.025 * sin(bU * 3.14159);
      float by = mix(0.37, 0.625, pow(bU, 1.18));
      vec2 bdp = (uv - vec2(bx, by)) * vec2(aspect, 1.0);
      // Crisp sunlit stainless booster pinpoint gliding downward
      float bPin = exp(-dot(bdp, bdp) / 0.000012) * 1.35;
      outCol += vec3(0.92, 0.95, 1.0) * bPin * bFade * ev.w * nightVis;
      // Brief ~4-second warm amber Raptor propulsive landing-burn flare right before tower catch (bU in 0.76..0.98)!
      if (bU > 0.74) {
        float burn = smoothstep(0.74, 0.82, bU) * smoothstep(0.99, 0.92, bU);
        float flame = exp(-pow(bdp.x / 0.0038, 2.0)) * exp(-pow((bdp.y - 0.012) / 0.014, 2.0)) * step(-0.002, bdp.y);
        float burnCore = exp(-dot(bdp, bdp) / 0.000085) * 1.5;
        vec2 padD = (uv - vec2(0.22, 0.63)) * vec2(aspect, 1.0);
        float padCatch = exp(-dot(padD, padD) / 0.0038) * 0.78;
        outCol += vec3(1.0, 0.72, 0.30) * (flame * 1.45 + burnCore + padCatch) * burn * ev.w * nightVis;
      }
    }
  }
  return outCol;
}

// Renders Earth's real live Moon at night, and BOTH the warm Sun + pale translucent Moon in daylight whenever astronomically co-visible
vec3 celestialSky(vec2 uv, float aspect, float dayAmt, vec2 moonUv, vec2 sunUv, float moonRad, float strength) {
  float phase = uAstro.x;
  float dayCoVis = uAstro.y;
  vec2 mp = (uv - moonUv) * vec2(aspect, 1.0);
  float moonVis = mix(1.0, dayCoVis * 0.88, dayAmt);
  vec3 c = realMoon(mp, moonRad, phase, dayAmt) * moonVis * strength;
  // Soft warm daytime / golden-hour Sun (appears in Day mode, or softly near horizon when Sun & Moon share twilight)
  if (dayAmt > 0.005) {
    vec2 sp = (uv - sunUv) * vec2(aspect, 1.0);
    float sd = length(sp);
    float sunDisk = smoothstep(0.032, 0.025, sd);
    float sunHalo = exp(-sd * 6.5) * 0.42 + exp(-sd * 2.0) * 0.18;
    c += (vec3(1.0, 0.97, 0.88) * sunDisk * 0.92 + vec3(1.0, 0.86, 0.62) * sunHalo) * dayAmt * strength;
  }
  c += specialSkyEvents(uv, aspect, uTime * uMotion, dayAmt, uEvent) * strength;
  return c;
}

// Subtle real seasonal night-sky constellation based on current time of year (uAstro2.x = dayOfYear / 365.25)
// Winter (Dec-Feb): Orion + Taurus; Spring (Mar-May): Leo; Summer (Jun-Aug): Cygnus; Autumn (Sep-Nov): Cassiopeia & Capricorn
vec3 seasonalConstellation(vec2 uv, float aspect, float dayAmt, float ph, float yearFrac) {
  if (dayAmt > 0.65 || uv.y > 0.48) return vec3(0.0);
  vec2 p = vec2((uv.x - 0.56) * aspect, uv.y - 0.21);
  // Pick 6 star coordinates & 5 subtle connective segments for the active season
  vec2 S[6];
  int season = yearFrac < 0.17 || yearFrac >= 0.90 ? 0 : (yearFrac < 0.42 ? 1 : (yearFrac < 0.68 ? 2 : 3));
  if (season == 0) {
    // Winter (Dec-Feb): Orion (Betelgeuse, Bellatrix, 3 Belt stars, Rigel)
    S[0] = vec2(-0.085, -0.072); S[1] = vec2( 0.055, -0.062);
    S[2] = vec2(-0.032,  0.005); S[3] = vec2( 0.002,  0.000);
    S[4] = vec2( 0.036, -0.006); S[5] = vec2( 0.088,  0.082);
  } else if (season == 1) {
    // Spring (Mar-May): Leo (Regulus, Sickle curve, Denebola)
    S[0] = vec2(-0.095,  0.045); S[1] = vec2(-0.078, -0.012);
    S[2] = vec2(-0.045, -0.065); S[3] = vec2( 0.015, -0.042);
    S[4] = vec2( 0.045,  0.025); S[5] = vec2( 0.115,  0.012);
  } else if (season == 2) {
    // Summer (Jun-Aug): Cygnus the Swan (Northern Cross: Deneb, Sadr, Albireo, Gienah, Fawaris)
    S[0] = vec2(-0.095, -0.065); S[1] = vec2(-0.005, -0.005);
    S[2] = vec2( 0.095,  0.065); S[3] = vec2(-0.075,  0.058);
    S[4] = vec2( 0.068, -0.068); S[5] = vec2(-0.042, -0.032);
  } else {
    // Autumn (Sep-Nov): Cassiopeia iconic W + Capricornus guide star
    S[0] = vec2(-0.110, -0.028); S[1] = vec2(-0.055,  0.034);
    S[2] = vec2( 0.000, -0.016); S[3] = vec2( 0.055,  0.038);
    S[4] = vec2( 0.110, -0.032); S[5] = vec2( 0.035, -0.072);
  }
  float gStar = 0.0, gLine = 0.0;
  for (int i = 0; i < 6; i++) {
    vec2 d = p - S[i];
    float tw = 0.72 + 0.28 * sin(ph * (0.9 + 0.25 * float(i)) + float(i) * 4.1);
    gStar += (exp(-dot(d, d) / 0.000010) * 1.1 + exp(-dot(d, d) / 0.00009) * 0.22) * tw;
  }
  // Hair-thin quiet-luxury constellation lines connecting the main stars
  for (int i = 0; i < 5; i++) {
    vec2 a = S[i], b = S[i + 1];
    vec2 pa = p - a, ba = b - a;
    float hh = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    float ld = length(pa - ba * hh);
    gLine += exp(-pow(ld / 0.0014, 2.0));
  }
  float vis = (1.0 - smoothstep(0.0, 0.55, dayAmt));
  return (vec3(0.92, 0.95, 1.0) * gStar * 0.52 + vec3(0.84, 0.76, 0.54) * gLine * 0.085) * vis;
}

// Rare real-calendar meteor showers (Geminids Dec 10-16, Perseids Aug 9-15, Lyrids, Quadrantids) + calm occasional stray meteor
vec3 shootingStar(vec2 uv, float aspect, float ph, float dayAmt, float showerAmt) {
  if (dayAmt > 0.45 || uv.y > 0.52 || uSky2.x < 0.0) return vec3(0.0);
  float u = uSky2.x;       // brief 1.4 s serene glide, timed by the sky traffic
  float cyc = uSky2.y;
  float h1 = h21(vec2(cyc, 3.7)), h2 = h21(vec2(cyc, 9.1));
  vec2 startP = vec2(0.18 + 0.64 * h1, 0.06 + 0.14 * h2);
  vec2 dir = normalize(vec2(h1 > 0.5 ? -0.82 : 0.82, 0.46 + 0.16 * h2));
  vec2 head = startP + dir * (u * 0.24);
  vec2 d = (uv - head) * vec2(aspect, 1.0);
  float along = dot(d, -dir);
  float perp = abs(d.x * dir.y - d.y * dir.x);
  float tailLen = 0.065 * sin(u * 3.14159);
  float streak = exp(-pow(perp / 0.0014, 2.0)) * smoothstep(tailLen, 0.0, along) * step(0.0, along);
  float tip = exp(-dot(d, d) / 0.000014);
  float env = sin(u * 3.14159) * (1.0 - dayAmt * 2.0);
  return mix(vec3(0.90, 0.95, 1.0), vec3(1.0, 0.88, 0.66), 0.35) * (streak * 0.72 + tip * 1.1) * env;
}
`;
const horizonFrag = (body, fn) => HORIZON_HDR + body + `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.y = 1.0 - uv.y;
  float aspect = uRes.x / uRes.y;
  float ph = uTime * uMotion;
  float en = uEnergy * (0.18 + 0.82 * uMotion);
  vec3 wc = ${fn}(uv, aspect, ph, en, uBreath, uDay);
  if (uMarkReady > 0.5 && uMarkEnv > 0.002 && uMarkPos.w > 0.0) {
    vec2 q = vec2((uv.x - uMarkPos.x) / uMarkPos.z + 0.5, (uv.y - uMarkPos.y) / (uMarkPos.z * aspect * 0.3125) + 0.5);
    if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
      float mk = texture(uMark, q).r;
      float shimmer = 0.86 + 0.14 * sin(ph * 0.9 + uv.x * 9.0) + 0.05 * sin(uv.y * 420.0 - ph * 1.6);
      wc += uMarkTint * mk * uMarkPos.w * uMarkEnv * shimmer;
    }
  }
  o = vec4(clamp(wc, vec3(0.0), vec3(1.0)), 1.0);
}`;
// Where the mark rises, and how: [x, y, width, strength, r, g, b]. Faint on purpose: it is a signature, not an advert.
const HORIZON_MARK = {
  25: [0.74, 0.21, 0.26, 0.55, 0.45, 0.85, 1.0],     // Night Runway: a glowing sign above the tower
  28: [0.27, 0.31, 0.28, 0.42, 1.0, 0.86, 0.55],     // Midnight Lighthouse: drawn on the cloud by the beam
  30: [0.50, 0.60, 0.34, 0.34, 0.80, 0.90, 1.0],     // Rain on Glass: written in the fog on the pane
  32: [0.50, 0.42, 0.26, 0.38, 0.95, 0.95, 1.0]      // Cloud Sea: written in a contrail
};
const HORIZON_SRC = {
  25: [`vec3 nightRunway(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float hz = 0.48;
  float vpX = 0.44;
  vec3 skyNight = mix(vec3(0.014, 0.021, 0.046), vec3(0.052, 0.080, 0.142), pow(clamp(uv.y / hz, 0.0, 1.0), 1.65));
  vec3 skyDay = mix(vec3(0.56, 0.62, 0.72), vec3(0.88, 0.79, 0.70), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
  vec3 col = mix(skyNight, skyDay, day);
  // Subtle horizon atmospheric mist & distant mountain/city skyline
  float hBand = exp(-abs(uv.y - hz) * 15.0);
  col += mix(vec3(0.24, 0.17, 0.10), vec3(0.42, 0.34, 0.25), day) * hBand * (0.55 + 0.25 * en);
  float ridge = hz - (0.026 * abs(sin(uv.x * 7.2 + 0.9)) + 0.014 * abs(sin(uv.x * 19.0 + 2.1)) + 0.007 * vnoise(vec2(uv.x * 26.0, 1.4)));
  float atcX = 0.74;

  if (uv.y < hz) {
    float mtn = smoothstep(ridge - 0.004, ridge + 0.003, uv.y);
    col = mix(col, mix(vec3(0.018, 0.024, 0.042), vec3(0.32, 0.34, 0.40), day), mtn * 0.92);
    // Distant city bokeh lights hugging the far horizon
    vec2 cg = vec2(uv.x * aspect * 95.0, (hz - uv.y) * 260.0);
    vec2 ci = floor(cg), cf = fract(cg) - 0.5;
    float ch = h21(ci + 4.2);
    float clit = step(0.68, ch) * smoothstep(0.030, 0.003, hz - uv.y);
    float ctw = 0.72 + 0.28 * sin(ph * (0.4 + ch) + ch * 25.0);
    vec3 cCol = mix(vec3(1.0, 0.76, 0.40), vec3(0.60, 0.84, 1.0), step(0.88, ch));
    col += cCol * exp(-dot(cf, cf) * 22.0) * clit * ctw * (0.42 - 0.22 * day);
    // Live real-phase Moon (and daytime Sun+Moon co-visibility) visible through the departure lounge window
    col += celestialSky(uv, aspect, day, vec2(clamp(0.34 + uAstro.w * 0.25, 0.24, 0.56), 0.22), vec2(clamp(0.62 + uAstro.z * 0.22, 0.46, 0.78), 0.21), 0.028, 0.92);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x) + shootingStar(uv, aspect, ph, day, uAstro2.y);

    // Distant terminal concourse wing & warm departure-gate ribbon around the ATC tower base
    float termIn = smoothstep(0.16, 0.145, abs(uv.x - (atcX + 0.01))) * step(hz - 0.030, uv.y);
    if (termIn > 0.01) {
      col = mix(col, mix(vec3(0.020, 0.028, 0.046), vec3(0.34, 0.37, 0.43), day), termIn * 0.95);
      float gateStrip = exp(-pow((uv.y - (hz - 0.013)) / 0.0042, 2.0)) * (0.55 + 0.45 * smoothstep(0.15, 0.45, abs(fract(uv.x * 58.0) - 0.5)));
      col += vec3(1.0, 0.80, 0.44) * gateStrip * termIn * (0.72 + 0.18 * en) * (1.0 - 0.42 * day);
      // Warm apron floodlight glow pools along the terminal roofline
      float flood = pow(0.5 + 0.5 * sin(uv.x * 65.0), 10.0) * exp(-pow((uv.y - (hz - 0.030)) / 0.006, 2.0));
      col += vec3(0.82, 0.92, 1.0) * flood * termIn * 0.42 * (1.0 - 0.5 * day);
    }

    // Iconic Air Traffic Control (ATC) tower rising cleanly in the background (right-of-center)
    float tx = (uv.x - atcX) * aspect;
    float th = hz - uv.y; // height above horizon
    // Tapered concrete/steel shaft (0.0 .. 0.142) with subtle lit stairwell slit
    float shaftHW = mix(0.0155, 0.0098, clamp(th / 0.142, 0.0, 1.0));
    float inShaft = smoothstep(shaftHW + 0.0018, shaftHW - 0.0012, abs(tx)) * step(0.0, th) * step(th, 0.144);
    if (inShaft > 0.01) {
      vec3 shCol = mix(vec3(0.024, 0.034, 0.056), vec3(0.52, 0.55, 0.60), day);
      float rimL = exp(-pow((tx + shaftHW * 0.85) / 0.0032, 2.0));
      shCol += mix(vec3(0.38, 0.56, 0.80), vec3(0.95, 0.92, 0.86), day) * rimL * 0.35;
      // Warm vertical stairwell strip & subtle mid-level service band
      float stair = exp(-pow((tx - 0.0015) / 0.0018, 2.0)) * smoothstep(0.025, 0.035, th) * smoothstep(0.132, 0.122, th);
      float band = exp(-pow((th - 0.122) / 0.004, 2.0));
      shCol += vec3(1.0, 0.78, 0.42) * (stair * 0.28 + band * 0.45) * (1.0 - 0.45 * day);
      col = mix(col, shCol, inShaft);
    }
    // Flared octagonal ATC control cab (0.142 .. 0.194) with sloped panoramic glass
    float cabU = clamp((th - 0.142) / 0.044, 0.0, 1.0);
    float cabHW = mix(0.014, 0.032, pow(cabU, 0.82));
    float inCabBody = smoothstep(cabHW + 0.0018, cabHW - 0.0012, abs(tx)) * step(0.140, th) * step(th, 0.188);
    if (inCabBody > 0.01) {
      vec3 cabCol = mix(vec3(0.022, 0.030, 0.048), vec3(0.46, 0.49, 0.54), day);
      // Warm amber-teal illuminated control-room glass band (0.155 .. 0.183)
      float inGlass = smoothstep(0.153, 0.157, th) * smoothstep(0.185, 0.181, th) * smoothstep(cabHW - 0.002, cabHW - 0.0045, abs(tx));
      // Vertical angled window mullions inside the ATC cab
      float cabMullion = exp(-pow(abs(tx) / 0.0016, 2.0)) + exp(-pow((abs(tx) - cabHW * 0.48) / 0.0015, 2.0));
      vec3 glassGlow = mix(vec3(1.0, 0.80, 0.44), vec3(0.48, 0.88, 0.96), 0.28 + 0.14 * sin(ph * 0.18 + tx * 25.0));
      cabCol = mix(cabCol, glassGlow * (0.92 + 0.22 * en), inGlass * (1.0 - clamp(cabMullion, 0.0, 0.82)));
      col = mix(col, cabCol, inCabBody);
    }
    // Sleek overhanging roof deck (0.186 .. 0.196) & small radar dome
    float inRoof = smoothstep(0.0365, 0.0335, abs(tx)) * step(0.186, th) * step(th, 0.197);
    col = mix(col, mix(vec3(0.018, 0.024, 0.038), vec3(0.42, 0.45, 0.50), day), inRoof);
    float domeD = length(vec2(tx - 0.012, (th - 0.200) * 1.15));
    float inDome = smoothstep(0.0085, 0.0065, domeD) * step(0.196, th);
    col = mix(col, mix(vec3(0.08, 0.10, 0.15), vec3(0.84, 0.84, 0.86), day), inDome);
    // Slender comms/radar antenna mast + calm alternating aviation beacon (warm-white / soft emerald)
    float inMast = exp(-pow((tx + 0.004) / 0.0013, 2.0)) * step(0.196, th) * step(th, 0.242);
    col = mix(col, mix(vec3(0.24, 0.30, 0.42), vec3(0.32, 0.35, 0.40), day), inMast * 0.85);
    // Soft ambient glow halo around the illuminated ATC cab
    vec2 dCab = vec2(tx, th - 0.170);
    col += vec3(1.0, 0.78, 0.42) * exp(-dot(dCab * vec2(0.8, 1.4), dCab * vec2(0.8, 1.4)) / 0.0022) * (0.24 + 0.10 * en) * (1.0 - 0.55 * day);
    // Calm rotating airport beacon right above the roof (gentle 9 s alternating warm-white / soft-emerald sweep)
    vec2 dBcn = vec2(tx + 0.004, th - 0.208);
    float bPhase = ph * 0.70;
    float bWhite = pow(max(0.0, sin(bPhase)), 4.0);
    float bGreen = pow(max(0.0, -sin(bPhase)), 4.0);
    float bCore = exp(-dot(dBcn, dBcn) / 0.000018);
    float bHalo = exp(-dot(dBcn, dBcn) / 0.00028) * 0.38;
    col += (vec3(1.0, 0.94, 0.78) * bWhite + vec3(0.30, 0.95, 0.68) * bGreen) * (bCore * 1.4 + bHalo) * (1.0 - 0.55 * day);
    // Quiet crimson obstruction dot at the antenna mast tip
    vec2 dTip = vec2(tx + 0.004, th - 0.242);
    float tipGlow = exp(-dot(dTip, dTip) / 0.000014) * (0.55 + 0.45 * sin(ph * 1.3));
    col += vec3(1.0, 0.30, 0.24) * tipGlow * (1.0 - 0.5 * day);
  } else {
    // Wet tarmac & apron perspective plane viewed obliquely from an elevated airport lounge
    float dy = max(uv.y - hz, 0.0025);
    float z = 0.14 / dy;
    float wx = (uv.x - vpX) * aspect * z;
    float distFade = smoothstep(0.002, 0.045, dy) * exp(-z * 0.042);
    vec3 tarmacN = mix(vec3(0.018, 0.024, 0.038), vec3(0.032, 0.045, 0.068), exp(-abs(wx + 0.18) * 1.3) * 0.65);
    vec3 tarmacD = mix(vec3(0.28, 0.31, 0.37), vec3(0.40, 0.44, 0.50), exp(-abs(wx + 0.18) * 1.1) * 0.55);
    col = mix(tarmacN, tarmacD, day);
    // Slight wet micro-sheen texture
    float wetN = vnoise(vec2(wx * 5.0, z * 0.65));
    col += mix(vec3(0.05, 0.07, 0.11), vec3(0.14, 0.13, 0.12), day) * wetN * 0.35 * distFade;
    // Runway centers and half-widths (shifted subtly for elevated lounge window view)
    float rx1 = -0.22, rw1 = 0.26;
    float rx2 =  0.56, rw2 = 0.20;
    // Paved strips & subtle shoulders
    float on1 = smoothstep(rw1 + 0.05, rw1 - 0.02, abs(wx - rx1));
    float on2 = smoothstep(rw2 + 0.05, rw2 - 0.02, abs(wx - rx2));
    col = mix(col, mix(vec3(0.026, 0.036, 0.056), vec3(0.24, 0.27, 0.32), day), max(on1, on2) * 0.55 * distFade);
    // Warm amber runway edge lights (4 parallel rails) + wet vertical reflection streaks
    float pz = fract(z * 1.35) - 0.5;
    float lampZ = exp(-pz * pz * 42.0);
    float reflZ = 0.22 + 0.78 * exp(-pz * pz * 7.5);
    float e1 = exp(-pow((abs(wx - rx1) - rw1) / 0.024, 2.0));
    float e2 = exp(-pow((abs(wx - rx2) - rw2) / 0.024, 2.0));
    vec3 amber = vec3(1.0, 0.72, 0.30);
    col += amber * (e1 + e2 * 0.85) * (lampZ * 1.25 + reflZ * 0.30) * distFade * (1.0 - 0.35 * day);
    // Centerline crisp white lamps + audio-reactive sequenced approach ripple ("the rabbit")
    float c1 = exp(-pow((wx - rx1) / 0.015, 2.0));
    float c2 = exp(-pow((wx - rx2) / 0.015, 2.0));
    float dash = smoothstep(0.08, 0.38, abs(fract(z * 0.68) - 0.5));
    float rabbit = pow(0.5 + 0.5 * sin(z * 0.55 + ph * 1.65), 10.0) * (0.28 + 1.05 * en);
    vec3 ice = vec3(0.86, 0.94, 1.0);
    col += ice * c1 * ((1.0 - dash) * 0.32 + lampZ * 0.70 + rabbit * 1.35) * distFade;
    col += ice * c2 * ((1.0 - dash) * 0.24 + lampZ * 0.52) * distFade;
    // Soft emerald threshold bars near approach end
    float thZ = exp(-pow((z - 1.55) / 0.09, 2.0));
    col += vec3(0.24, 0.92, 0.68) * thZ * (on1 * 0.95 + on2 * 0.65) * (0.55 + 0.35 * en) * distFade;
    // Sapphire-blue taxiway lamps flanking the foreground apron & outer strips
    float txL = exp(-pow((wx - (rx1 - rw1 - 0.28)) / 0.028, 2.0));
    float txR = exp(-pow((wx - (rx2 + rw2 + 0.26)) / 0.028, 2.0));
    float txM = exp(-pow((wx - 0.18) / 0.028, 2.0));
    float tpz = fract(z * 0.95 + 0.3) - 0.5;
    float tLamp = exp(-tpz * tpz * 32.0);
    col += vec3(0.24, 0.62, 1.0) * (txL + txR + txM * 0.7) * (tLamp * 0.95 + 0.16) * distFade * (1.0 - 0.4 * day);
    // Wet-apron vertical shimmer reflection of the distant ATC tower cab & terminal gates
    float atcRefX = (uv.x - atcX) * aspect;
    float atcRef = exp(-pow(atcRefX / (0.028 + dy * 0.12), 2.0)) * exp(-dy * 4.2) * (0.65 + 0.35 * wetN);
    col += vec3(1.0, 0.78, 0.42) * atcRef * (0.28 + 0.12 * en) * (1.0 - 0.5 * day);
  }

  // Aircraft A: Slow Landing on Left/Center Runway. Landing and takeoff share one calm turn of the sky: the landing comes first, the takeoff follows.
  float rwTurn = localTurn(0.0, 1.0);
  {
    float u = rwTurn;
    float rx1 = -0.22;
    float fadeA = smoothstep(0.0, 0.10, u) * smoothstep(1.0, 0.84, u);
    float zA = mix(12.5, 0.58, pow(u, 1.35));
    float altA = u < 0.54 ? 0.155 * pow(1.0 - u / 0.54, 1.45) : 0.0;
    float dyA = 0.14 / zA;
    vec2 pA = vec2(vpX + rx1 / (aspect * zA), hz + dyA - altA);
    vec2 da = (uv - pA) * vec2(aspect, 1.0);
    float sc = clamp(0.014 / (0.35 + zA * 0.18), 0.003, 0.045);
    float nose = exp(-dot(da, da) / (sc * sc * 0.55)) * 1.45;
    float haloA = exp(-dot(da, da) / (sc * sc * 9.0)) * 0.42;
    float wing = exp(-pow(da.y / (sc * 0.18), 2.0)) * smoothstep(sc * 2.2, sc * 0.4, abs(da.x)) * 0.55;
    float navBreath = 0.62 + 0.38 * sin(ph * 1.9);
    float navL = exp(-dot(da - vec2(-sc * 1.9, 0.0), da - vec2(-sc * 1.9, 0.0)) / (sc * sc * 0.14)) * navBreath;
    float navR = exp(-dot(da - vec2(sc * 1.9, 0.0), da - vec2(sc * 1.9, 0.0)) / (sc * sc * 0.14)) * navBreath;
    col += (vec3(1.0, 0.94, 0.82) * (nose + wing * 0.45) + vec3(0.75, 0.88, 1.0) * haloA + vec3(1.0, 0.30, 0.25) * navL * 0.85 + vec3(0.28, 0.95, 0.55) * navR * 0.85) * fadeA;
    if (uv.y < hz) {
    col += celestialSky(uv, aspect, day, vec2(clamp(0.32 + uAstro.w * 0.26, 0.18, 0.52), 0.21), vec2(clamp(0.72 + uAstro.z * 0.22, 0.56, 0.86), 0.22), 0.032, 0.95);
  }
  if (uv.y >= hz) {
      float touch = smoothstep(0.32, 0.56, u);
      vec2 grA = vec2(pA.x, hz + dyA);
      vec2 dgA = (uv - grA) * vec2(aspect, 1.0);
      float cone = exp(-pow(dgA.x / (sc * (1.2 + max(dgA.y, 0.0) * 14.0)), 2.0)) * smoothstep(-0.01, 0.015, dgA.y) * exp(-max(dgA.y, 0.0) * 11.0);
      col += vec3(0.88, 0.92, 1.0) * cone * touch * fadeA * 0.52;
    }
  }
  // Aircraft B: Slow Takeoff on Right Parallel Runway climbing gracefully past the ATC tower (37 s prime cycle)
  {
    float v = clamp((rwTurn - 0.2) / 0.8, 0.0, 1.0);
    float rx2 = 0.56;
    float fadeB = smoothstep(0.0, 0.08, v) * smoothstep(1.0, 0.82, v);
    float zB = mix(0.95, 11.5, pow(v, 1.4));
    float climb = v > 0.38 ? 0.28 * pow((v - 0.38) / 0.62, 1.55) : 0.0;
    float driftX = v > 0.38 ? 0.08 * pow((v - 0.38) / 0.62, 1.3) : 0.0;
    float dyB = 0.14 / zB;
    vec2 pB = vec2(vpX + rx2 / (aspect * zB) + driftX, hz + dyB - climb);
    vec2 db = (uv - pB) * vec2(aspect, 1.0);
    float scB = clamp(0.012 / (0.4 + zB * 0.20), 0.0028, 0.036);
    float coreB = exp(-dot(db, db) / (scB * scB * 0.50)) * 1.25;
    float haloB = exp(-dot(db, db) / (scB * scB * 8.0)) * 0.38;
    float navB = 0.62 + 0.38 * sin(ph * 1.6 + 1.8);
    float redB = exp(-dot(db - vec2(-scB * 1.7, 0.0), db - vec2(-scB * 1.7, 0.0)) / (scB * scB * 0.16)) * navB;
    float grnB = exp(-dot(db - vec2(scB * 1.7, 0.0), db - vec2(scB * 1.7, 0.0)) / (scB * scB * 0.16)) * navB;
    col += (vec3(1.0, 0.86, 0.62) * coreB + vec3(1.0, 0.72, 0.38) * haloB + vec3(1.0, 0.32, 0.25) * redB * 0.75 + vec3(0.30, 0.92, 0.58) * grnB * 0.75) * fadeB;
    if (uv.y >= hz && v < 0.55) {
      vec2 grB = vec2(pB.x, hz + dyB);
      vec2 dgB = (uv - grB) * vec2(aspect, 1.0);
      float poolB = exp(-dot(dgB * vec2(1.0, 2.2), dgB * vec2(1.0, 2.2)) / (scB * scB * 4.5)) * (1.0 - smoothstep(0.36, 0.55, v));
      col += vec3(1.0, 0.80, 0.48) * poolB * fadeB * 0.45;
    }
  }

  // ---- Airport Departure Lounge floor-to-ceiling glass window POV ----
  // Soft diagonal lounge-glass reflection sheen & subtle interior warm ceiling downlights reflected in the upper glass
  float glassSheen = exp(-pow((uv.x * 0.65 - uv.y + 0.22) / 0.18, 2.0)) * 0.024 + exp(-pow((uv.x * 0.65 - uv.y - 0.18) / 0.11, 2.0)) * 0.015;
  col += mix(vec3(0.76, 0.84, 0.96), vec3(1.0, 0.95, 0.88), 0.35) * glassSheen;
  for (int l = 0; l < 3; l++) {
    vec2 lp = vec2(0.32 + float(l) * 0.23, 0.068);
    vec2 dl = (uv - lp) * vec2(aspect, 1.8);
    col += vec3(1.0, 0.84, 0.56) * exp(-dot(dl, dl) / 0.0014) * 0.095 * (1.0 - 0.65 * day);
  }
  // Two sleek dark anodized architectural vertical mullions framing the panoramic departure lounge window
  float m1 = smoothstep(0.0075, 0.0042, abs(uv.x - 0.19));
  float m2 = smoothstep(0.0075, 0.0042, abs(uv.x - 0.85));
  float mEdge = exp(-pow((uv.x - 0.196) / 0.0016, 2.0)) + exp(-pow((uv.x - 0.844) / 0.0016, 2.0));
  // Subtle upper horizontal transom bar & low dark lounge window sill
  float transom = smoothstep(0.0065, 0.0032, abs(uv.y - 0.115));
  float sill = smoothstep(0.932, 0.942, uv.y);
  float sillRim = exp(-pow((uv.y - 0.935) / 0.0026, 2.0));
  vec3 frameCol = mix(vec3(0.016, 0.019, 0.026), vec3(0.14, 0.15, 0.18), day);
  float frameMask = clamp(max(max(m1, m2), max(transom * 0.88, sill)), 0.0, 1.0);
  col = mix(col, frameCol, frameMask * 0.94);
  // Warm interior champagne light grazing the inner mullion edges & brushed sill ledge
  col += vec3(0.95, 0.80, 0.54) * (mEdge * 0.14 + sillRim * 0.20) * (1.0 - 0.4 * day);
  return col;
}`, 'nightRunway'],
  26: [`// Helper for 26 Midnight Skyline: World-Capitals Future Metropolis above wl (also called mirrored for harbour reflection)
// Recognizable silhouettes: Eiffel Tower (Paris), The Shard (London), Empire State (NYC), Taipei 101,
// Burj Khalifa (Dubai), Petronas Twin Towers (KL), Marina Bay Sands (Singapore), Sydney Opera House, Tokyo Skytree,
// plus Mount Fuji & coastal mountains, elevated waterfront monorail trains, and illuminated bay fountains.
vec3 skylineSample(vec2 uv, float aspect, float wl, float ph, float en, float day) {
  vec3 c = vec3(0.0);
  float h = wl - uv.y; // height above waterline (>0 above water)
  if (h < -0.008) return c;
  vec3 glassDark = mix(vec3(0.016, 0.025, 0.048), vec3(0.24, 0.29, 0.37), day);
  vec3 glassLit  = mix(vec3(0.040, 0.064, 0.112), vec3(0.46, 0.52, 0.60), day);
  vec3 goldW = vec3(1.0, 0.82, 0.48);
  vec3 iceW  = vec3(0.58, 0.88, 1.0);
  float nightMul = 1.0 - 0.50 * day;

  // 1. Background Mountains: snow-dusted Mount Fuji peak + layered coastal ridges
  float fujiDx = (uv.x - 0.41) * aspect;
  float fujiH = 0.225 * exp(-pow(abs(fujiDx) * 2.55, 1.48)) - 0.014 * exp(-fujiDx * fujiDx * 140.0);
  float ridgeFar = 0.072 + 0.042 * sin(uv.x * 6.2 + 0.8) + 0.024 * cos(uv.x * 13.5 - 1.2) + 0.010 * vnoise(vec2(uv.x * 22.0, 1.7));
  float mtnH = max(fujiH, ridgeFar);
  if (h < mtnH) {
    float mEdge = smoothstep(mtnH, mtnH - 0.005, h);
    vec3 mCol = mix(vec3(0.018, 0.028, 0.056), vec3(0.36, 0.42, 0.52), day);
    // Subtle moonlit snowcap on the upper third of the Fuji cone
    float snow = smoothstep(0.145, 0.185, h) * step(ridgeFar + 0.01, fujiH) * smoothstep(0.06, 0.0, abs(fujiDx) - (0.22 - h) * 0.65);
    mCol += mix(vec3(0.30, 0.42, 0.62), vec3(0.52, 0.52, 0.54), day) * snow * 0.72;
    c = mix(c, mCol, mEdge * 0.92);
  }

  // 2. Low connecting urban fabric (subtle mid-ground city blocks tucked low so landmarks dominate)
  {
    float bw = 0.036;
    float id = floor(uv.x / bw);
    float hb = h21(vec2(id, 4.7));
    float bh = 0.032 + 0.068 * hb * (0.65 + 0.35 * sin(uv.x * 4.5 + 0.5));
    float lx = fract(uv.x / bw);
    if (lx > 0.12 && lx < 0.88 && h > 0.0 && h < bh) {
      c = mix(vec3(0.014, 0.022, 0.042), vec3(0.30, 0.34, 0.42), day);
      vec2 wg = vec2((lx - 0.12) * 14.0, h * 155.0);
      float wh = h21(floor(wg) + vec2(id * 17.0, 2.3));
      vec2 wf = fract(wg) - 0.5;
      float wake = smoothstep(0.30, 0.75, sin(ph * (0.09 + 0.12 * wh) + wh * 40.0));
      float win = exp(-(wf.x * wf.x * 26.0 + wf.y * wf.y * 22.0)) * step(0.48, wh) * wake;
      c += mix(goldW, iceW, step(0.76, wh)) * win * 0.42 * nightMul;
    }
  }

  // 3. Eiffel Tower (Paris) — x = 0.115, height 0.255
  {
    float dx = (uv.x - 0.115) * aspect;
    float H = 0.255;
    float u = h / H;
    if (u > 0.0 && u < 1.04 && abs(dx) < 0.07) {
      float outerW = 0.0038 + 0.050 * pow(max(1.0 - u, 0.0), 2.35);
      float inOuter = smoothstep(outerW + 0.0018, outerW - 0.0012, abs(dx)) * step(u, 0.96);
      // Hollow arched legs below deck 1 (u < 0.25) and hollow interior diamond between decks
      float archH = 0.19 * sqrt(max(1.0 - pow(dx / 0.028, 2.0), 0.0));
      float hollowBase = step(h, archH * H) * step(abs(dx), 0.027);
      float inLeg = inOuter * (1.0 - hollowBase * 0.92);
      float deck1 = smoothstep(0.011, 0.004, abs(u - 0.24)) * smoothstep(0.036, 0.031, abs(dx));
      float deck2 = smoothstep(0.010, 0.004, abs(u - 0.48)) * smoothstep(0.021, 0.017, abs(dx));
      float spire = exp(-pow(dx / 0.0016, 2.0)) * step(0.92, u) * step(u, 1.03);
      float towerM = clamp(max(max(inLeg, max(deck1, deck2)), spire), 0.0, 1.0);
      if (towerM > 0.02) {
        float lattice = 0.55 + 0.45 * abs(sin(dx * 320.0 + h * 260.0) * sin(dx * 320.0 - h * 260.0));
        vec3 eCol = mix(vec3(0.05, 0.04, 0.04), vec3(0.32, 0.30, 0.28), day);
        eCol += goldW * (0.34 * lattice + 0.48 * max(deck1, deck2) + 0.18 * en) * nightMul;
        c = mix(c, eCol, towerM * 0.94);
      }
      // Gentle golden beacon at the summit
      float topG = exp(-dot(vec2(dx, h - H * 0.98), vec2(dx, h - H * 0.98)) / 0.000045) * (0.65 + 0.35 * sin(ph * 1.1));
      c += goldW * topG * 0.9 * nightMul;
    }
  }

  // 4. The Shard (London) — x = 0.215, height 0.265
  {
    float dx = (uv.x - 0.215) * aspect;
    float H = 0.265;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.04) {
      float hw = 0.030 * (1.0 - u * 0.89);
      // Iconic split-crystal glass shards near the pinnacle
      float notch = step(0.86, u) * step(abs(dx), 0.0022);
      float m = smoothstep(hw + 0.0015, hw - 0.0012, abs(dx)) * (1.0 - notch);
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, glassLit, u * 0.85);
        float rib = exp(-pow((abs(dx) - hw * 0.92) / 0.0018, 2.0)) + exp(-pow((dx - hw * 0.25) / 0.0016, 2.0)) * 0.5;
        float floors = pow(0.5 + 0.5 * sin(h * 340.0), 8.0) * step(0.10, u) * step(u, 0.88);
        bCol += iceW * rib * 0.38 + mix(goldW, iceW, 0.55) * floors * (0.28 + 0.18 * en) * nightMul;
        c = mix(c, bCol, m);
      }
    }
  }

  // 5. Empire State Building (New York) — x = 0.315, height 0.300
  {
    float dx = (uv.x - 0.315) * aspect;
    float H = 0.300;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.05) {
      float hw = u < 0.16 ? 0.036 : (u < 0.64 ? 0.022 : (u < 0.74 ? 0.014 : (u < 0.82 ? 0.0085 : 0.0018)));
      float m = smoothstep(hw + 0.0015, hw - 0.0010, abs(dx));
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, glassLit, u * 0.7);
        vec2 wg = vec2(dx * 210.0, h * 195.0);
        float wh = h21(floor(wg) + 7.1);
        vec2 wf = fract(wg) - 0.5;
        float win = exp(-(wf.x * wf.x * 22.0 + wf.y * wf.y * 20.0)) * step(0.42, wh) * step(u, 0.74);
        float crown = smoothstep(0.68, 0.82, u) * step(u, 0.84) * (0.72 + 0.25 * en);
        bCol += goldW * (win * 0.58 + crown * 0.52) * nightMul;
        c = mix(c, bCol, m);
      }
      float tip = exp(-dot(vec2(dx, h - H), vec2(dx, h - H)) / 0.000018) * (0.55 + 0.45 * sin(ph * 1.3 + 1.0));
      c += vec3(1.0, 0.34, 0.28) * tip * nightMul;
    }
  }

  // 6. Taipei 101 (Taipei) — x = 0.415, height 0.315 (stacked flared pagoda-bamboo tiers)
  {
    float dx = (uv.x - 0.415) * aspect;
    float H = 0.315;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.045) {
      float tierU = clamp((u - 0.14) / 0.66, 0.0, 0.999);
      float seg = fract(tierU * 7.0);
      float hw = u < 0.14 ? mix(0.028, 0.021, u / 0.14)
               : (u < 0.80 ? (0.0155 + 0.0068 * seg) * (1.0 - tierU * 0.14)
               : (u < 0.88 ? 0.010 : 0.0019));
      float m = smoothstep(hw + 0.0014, hw - 0.0010, abs(dx));
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, glassLit, u * 0.75);
        // Illuminated golden pagoda eaves at the top of each flared segment
        float eave = step(0.14, u) * step(u, 0.80) * smoothstep(0.80, 0.98, seg);
        float centerCoin = exp(-pow(dx / 0.004, 2.0)) * step(0.14, u) * step(u, 0.80) * smoothstep(0.35, 0.55, seg) * smoothstep(0.75, 0.55, seg);
        bCol += mix(goldW, vec3(0.45, 0.95, 0.78), 0.25) * (eave * 0.48 + centerCoin * 0.25) * (0.85 + 0.25 * en) * nightMul;
        c = mix(c, bCol, m);
      }
    }
  }

  // 7. Burj Khalifa (Dubai) — x = 0.520, height 0.415 (towering futuristic spiraling mega-spire!)
  {
    float dx = (uv.x - 0.520) * aspect;
    float H = 0.415;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.065) {
      // Asymmetrical spiraling setback steps on left and right wings
      float wL = u < 0.14 ? 0.044 : (u < 0.28 ? 0.032 : (u < 0.44 ? 0.022 : (u < 0.60 ? 0.014 : (u < 0.74 ? 0.0085 : (u < 0.86 ? 0.0045 : 0.0016)))));
      float wR = u < 0.10 ? 0.046 : (u < 0.22 ? 0.035 : (u < 0.36 ? 0.025 : (u < 0.52 ? 0.017 : (u < 0.68 ? 0.0105 : (u < 0.80 ? 0.0055 : 0.0016)))));
      float m = smoothstep(-wL - 0.0015, -wL + 0.0012, dx) * smoothstep(wR + 0.0015, wR - 0.0012, dx);
      if (m > 0.02) {
        vec3 bCol = mix(vec3(0.018, 0.030, 0.058), vec3(0.055, 0.090, 0.148), u * 0.9);
        bCol = mix(bCol, vec3(0.48, 0.54, 0.62), day);
        // Sleek silver-cyan vertical glass flutes & horizontal setback sparkle bands
        float flute = pow(0.5 + 0.5 * cos(dx * 420.0), 6.0);
        float band = pow(0.5 + 0.5 * sin(u * 44.0), 14.0);
        float audioWave = 0.22 * en * exp(-pow(u - fract(ph * 0.08), 2.0) * 28.0);
        bCol += iceW * (flute * 0.22 + band * 0.34 + audioWave) * nightMul + goldW * band * 0.18 * nightMul;
        c = mix(c, bCol, m);
      }
      float starTip = exp(-dot(vec2(dx, h - H), vec2(dx, h - H)) / 0.000028) * (0.65 + 0.35 * sin(ph * 1.2));
      c += vec3(0.92, 0.96, 1.0) * starTip * 1.1 * nightMul;
    }
  }

  // 8. Petronas Twin Towers (Kuala Lumpur) — x = 0.635, height 0.285 with iconic mid-height skybridge
  {
    float dx = (uv.x - 0.635) * aspect;
    float H = 0.285;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.075) {
      float sep = 0.030;
      float dt = min(abs(dx + sep), abs(dx - sep));
      float hw = u < 0.56 ? 0.0155 : (u < 0.72 ? 0.0115 : (u < 0.83 ? 0.0070 : 0.0017));
      float inTwins = smoothstep(hw + 0.0014, hw - 0.0010, dt);
      // Iconic double-decker horizontal skybridge + V-struts at u = 0.44
      float bridge = smoothstep(0.010, 0.004, abs(u - 0.44)) * smoothstep(sep, sep - 0.003, abs(dx));
      float strut = smoothstep(0.0022, 0.0008, abs(abs(dx) - (0.44 - u) * 0.42)) * step(0.37, u) * step(u, 0.44) * step(abs(dx), sep);
      float m = clamp(max(inTwins, max(bridge, strut * 0.75)), 0.0, 1.0);
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, glassLit, u * 0.85);
        float rings = pow(0.5 + 0.5 * sin(h * 270.0), 6.0) * step(u, 0.82);
        bCol += mix(iceW, goldW, 0.35) * (rings * 0.36 + bridge * 0.65 + 0.14 * en) * nightMul;
        c = mix(c, bCol, m);
      }
    }
  }

  // 9. Marina Bay Sands (Singapore) — x = 0.765, height 0.215 (3 sloped towers + boat SkyPark deck)
  {
    float dx = (uv.x - 0.765) * aspect;
    float H = 0.215;
    float u = h / H;
    if (u > 0.0 && u < 1.08 && abs(dx) < 0.13) {
      // Three distinct towers spaced across dx = -0.050, 0.0, +0.050
      float dt = min(abs(dx + 0.050), min(abs(dx), abs(dx - 0.050)));
      float legBend = 0.004 * pow(1.0 - clamp(u, 0.0, 1.0), 2.0);
      float inT = smoothstep(0.0145 + legBend, 0.0125 + legBend, dt) * step(u, 0.90);
      // Sweeping cantilevered boat-shaped SkyPark deck spanning all 3 towers (with upward-curved prow on left)
      float prowLift = smoothstep(-0.04, -0.105, dx) * 0.045;
      float deckBot = 0.88 + prowLift * 0.7;
      float deckTop = 0.97 + prowLift;
      float inDeck = smoothstep(0.108, 0.100, abs(dx + 0.008)) * smoothstep(deckBot - 0.01, deckBot + 0.01, u) * smoothstep(deckTop + 0.01, deckTop - 0.01, u);
      float m = clamp(max(inT, inDeck), 0.0, 1.0);
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, glassLit, u * 0.8);
        vec2 wg = vec2(dx * 220.0, h * 180.0);
        float wh = h21(floor(wg) + 13.4);
        vec2 wf = fract(wg) - 0.5;
        float win = exp(-(wf.x * wf.x * 20.0 + wf.y * wf.y * 18.0)) * step(0.45, wh) * inT;
        float rimGlow = smoothstep(0.014, 0.002, abs(u - deckTop)) * inDeck;
        bCol += goldW * (win * 0.55 + rimGlow * 0.95 + inDeck * 0.24) * (0.85 + 0.25 * en) * nightMul;
        c = mix(c, bCol, m);
      }
    }
  }

  // 10. Tokyo Skytree / Oriental Pearl (Tokyo / Shanghai) — x = 0.935, height 0.305
  {
    float dx = (uv.x - 0.935) * aspect;
    float H = 0.305;
    float u = h / H;
    if (u > 0.0 && u < 1.0 && abs(dx) < 0.045) {
      float hw = 0.0022 + 0.015 * pow(max(1.0 - u, 0.0), 2.1);
      float inSpire = smoothstep(hw + 0.0014, hw - 0.0010, abs(dx));
      float pod1 = smoothstep(0.0135, 0.0110, length(vec2(dx, (h - H * 0.44) * 1.15)));
      float pod2 = smoothstep(0.0095, 0.0075, length(vec2(dx, (h - H * 0.72) * 1.15)));
      float m = clamp(max(inSpire, max(pod1, pod2)), 0.0, 1.0);
      if (m > 0.02) {
        vec3 bCol = mix(glassDark, vec3(0.06, 0.10, 0.16), u);
        bCol = mix(bCol, vec3(0.55, 0.58, 0.64), day);
        bCol += iceW * (pod1 * 0.62 + pod2 * 0.72 + inSpire * 0.18) * (0.85 + 0.25 * en) * nightMul;
        c = mix(c, bCol, m);
      }
    }
  }

  // 11. Sydney Opera House (Sydney) — waterfront foreground right at x = 0.875, height 0.108
  {
    float dx = (uv.x - 0.875) * aspect;
    if (h > 0.0 && h < 0.12 && abs(dx) < 0.12) {
      // Three overlapping sculpted billowing sail shells leaning gently right
      float s1 = smoothstep(0.002, -0.002, h - 0.098 * pow(max(0.0, 1.0 - pow((dx + 0.022 - h * 0.22) / 0.042, 2.0)), 0.65)) * step(-0.042, dx + 0.022 - h * 0.22) * step(dx + 0.022 - h * 0.22, 0.030);
      float s2 = smoothstep(0.002, -0.002, h - 0.078 * pow(max(0.0, 1.0 - pow((dx - 0.016 - h * 0.22) / 0.036, 2.0)), 0.65)) * step(-0.036, dx - 0.016 - h * 0.22) * step(dx - 0.016 - h * 0.22, 0.026);
      float s3 = smoothstep(0.002, -0.002, h - 0.056 * pow(max(0.0, 1.0 - pow((dx - 0.050 - h * 0.20) / 0.028, 2.0)), 0.65)) * step(-0.028, dx - 0.050 - h * 0.20) * step(dx - 0.050 - h * 0.20, 0.022);
      float sail = clamp(max(s1, max(s2, s3)), 0.0, 1.0);
      if (sail > 0.02) {
        vec3 sCol = mix(vec3(0.28, 0.25, 0.22), vec3(0.88, 0.86, 0.82), day);
        // Warm theatrical golden uplight along the curving sail ribs
        float uplight = exp(-h * 14.0) * 0.85 + 0.25;
        sCol += goldW * uplight * (0.48 + 0.20 * en) * nightMul;
        c = mix(c, sCol, sail * 0.96);
      }
    }
  }

  // 12. Elevated Waterfront Futuristic Monorail (closer to ground level: h = 0.024) + two gliding trains
  {
    float trackH = 0.024;
    // Sleek elevated concrete/steel guideway beam & slim piers
    float beam = smoothstep(0.0046, 0.0022, abs(h - trackH));
    float pier = smoothstep(0.0032, 0.0014, abs((fract(uv.x * 15.0) - 0.5) / 15.0)) * step(0.0, h) * step(h, trackH);
    if (beam > 0.02 || pier > 0.02) {
      c = mix(c, mix(vec3(0.020, 0.026, 0.040), vec3(0.32, 0.35, 0.40), day), clamp(max(beam, pier * 0.85), 0.0, 1.0));
      // Delicate illuminated under-rail light strip
      float railGlow = exp(-pow((h - (trackH - 0.0035)) / 0.0018, 2.0));
      c += mix(iceW, goldW, 0.45) * railGlow * 0.28 * nightMul;
    }
    // Two ultra-smooth aerodynamic monorail trains gliding in opposite directions (29 s & 41 s cycles)
    for (int t = 0; t < 2; t++) {
      float ft = float(t);
      float dir = ft < 0.5 ? 1.0 : -1.0;
      float pos = ft < 0.5 ? mix(-0.14, 1.14, fract(ph * 0.034 + 0.15)) : mix(1.14, -0.14, fract(ph * 0.024 + 0.62));
      float dtx = uv.x - pos;
      float carL = ft < 0.5 ? 0.056 : 0.044;
      float trY = trackH + 0.0075;
      float taper = smoothstep(carL, carL - 0.012, abs(dtx));
      float inTrain = step(abs(dtx), carL) * smoothstep(0.0068 * taper + 0.0015, 0.0042 * taper, abs(h - trY));
      if (inTrain > 0.02) {
        vec3 trCol = mix(vec3(0.08, 0.11, 0.17), vec3(0.76, 0.78, 0.82), day);
        // Continuous glowing warm-gold panoramic passenger window ribbon (segmented into 4 sleek cars)
        float winSeg = smoothstep(0.08, 0.24, abs(fract(dtx * 68.0) - 0.5));
        float winBand = smoothstep(0.0034, 0.0012, abs(h - (trY + 0.0012))) * smoothstep(carL - 0.005, carL - 0.014, abs(dtx));
        trCol += goldW * winBand * winSeg * (1.05 + 0.25 * en) * nightMul;
        c = mix(c, trCol, inTrain);
      }
      // Subtle pale-cyan leading headlight & ruby tail light
      float headX = pos + dir * carL;
      float tailX = pos - dir * carL;
      vec2 dHd = vec2((uv.x - headX) * aspect, h - trY);
      vec2 dTl = vec2((uv.x - tailX) * aspect, h - trY);
      c += iceW * exp(-dot(dHd * vec2(0.7, 1.8), dHd * vec2(0.7, 1.8)) / 0.00018) * 0.65 * nightMul;
      c += vec3(1.0, 0.34, 0.28) * exp(-dot(dTl, dTl) / 0.00005) * 0.65 * nightMul;
    }
  }

  // 13. Graceful Illuminated Waterfront Fountains (audio-reactive water features at x = 0.47 & x = 0.76)
  for (int f = 0; f < 2; f++) {
    float fx = f == 0 ? 0.470 : 0.765;
    float dx = (uv.x - fx) * aspect;
    float fhMax = (0.044 + 0.018 * sin(ph * (0.45 + 0.15 * float(f)) + float(f) * 2.1) + 0.022 * en);
    if (h > 0.0 && h < fhMax + 0.015 && abs(dx) < 0.055) {
      float plume = exp(-pow(dx / (0.0045 + h * 0.32), 2.0)) * smoothstep(fhMax, fhMax * 0.18, h);
      float arcL = exp(-pow((abs(dx) - h * 0.58) / 0.0042, 2.0)) * smoothstep(fhMax * 0.78, fhMax * 0.12, h);
      float mist = (plume * 0.65 + arcL * 0.42) * (0.75 + 0.25 * vnoise(vec2(dx * 85.0, h * 95.0 - ph * 2.4)));
      c += mix(vec3(0.84, 0.92, 1.0), goldW, 0.48) * mist * (0.55 + 0.30 * en) * (1.0 - 0.35 * day);
    }
  }

  return c;
}

// 26 Midnight Skyline: World-Capitals Future Metropolis over shimmering harbour water,
// iconic landmarks from Paris, London, NYC, Taipei, Dubai, KL, Singapore, Sydney & Tokyo,
// Mount Fuji & coastal mountains behind, elevated waterfront monorail, fountains, and a distant aircraft.
vec3 midnightSkyline(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float wl = 0.67;
  vec3 skyN = mix(vec3(0.011, 0.017, 0.040), vec3(0.052, 0.084, 0.160), pow(clamp(uv.y / wl, 0.0, 1.0), 1.6));
  vec3 skyD = mix(vec3(0.54, 0.63, 0.77), vec3(0.92, 0.84, 0.74), pow(clamp(uv.y / wl, 0.0, 1.0), 1.4));
  vec3 col = mix(skyN, skyD, day);
  // Warm metropolitan horizon aura behind the mountains & towers
  col += mix(vec3(0.22, 0.15, 0.09), vec3(0.36, 0.28, 0.20), day) * exp(-pow((uv.y - wl) / 0.16, 2.0)) * (0.62 + 0.24 * en);

  if (uv.y < wl) {
    // Distant airplane gliding silently across the upper starry sky (41 s cycle)
    float ap = localTurn(0.0, 1.0);
    float apFade = smoothstep(0.0, 0.08, ap) * smoothstep(1.0, 0.90, ap);
    vec2 apPos = vec2(mix(0.06, 0.94, ap), mix(0.14, 0.24, ap));
    vec2 dap = (uv - apPos) * vec2(aspect, 1.0);
    float apCore = exp(-dot(dap, dap) / 0.000018);
    float apHalo = exp(-dot(dap, dap) / 0.00018) * 0.35;
    float apNav = exp(-dot(dap - vec2(-0.007, 0.001), dap - vec2(-0.007, 0.001)) / 0.000008) * (0.5 + 0.5 * sin(ph * 1.8));
    float apTrail = exp(-pow(dap.y / 0.0022, 2.0)) * smoothstep(-0.055, 0.0, dap.x) * step(dap.x, 0.0) * 0.18;
    col += (vec3(1.0, 0.92, 0.78) * (apCore + apHalo) + vec3(1.0, 0.30, 0.24) * apNav * 0.8 + vec3(0.75, 0.84, 0.96) * apTrail) * apFade;
    col += celestialSky(uv, aspect, day, vec2(clamp(0.27 + uAstro.w * 0.22, 0.18, 0.45), 0.22), vec2(clamp(0.72 + uAstro.z * 0.22, 0.56, 0.86), 0.20), 0.030, 0.95);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x) + shootingStar(uv, aspect, ph, day, uAstro2.y);
    vec3 skyBld = skylineSample(uv, aspect, wl, ph, en, day);
    float bMask = smoothstep(0.004, 0.022, max(skyBld.r, max(skyBld.g, skyBld.b)));
    col = mix(col, skyBld, bMask);
  } else {
    // Calm dark harbour water with organic horizontal ripples reflecting the world-capitals skyline, monorail & fountains
    float dy = uv.y - wl;
    float wn = vnoise(vec2(uv.x * aspect * 14.0, dy * 38.0 - ph * 0.35));
    float ripX = (sin(dy * 135.0 - ph * 1.45 + wn * 4.5) * 0.0038 + sin(dy * 240.0 + ph * 0.85) * 0.0014) * (0.30 + dy * 2.8) * (1.0 + 0.30 * en);
    vec2 ruv = vec2(uv.x + ripX / aspect, wl - dy * 1.15);
    vec3 refl = skylineSample(ruv, aspect, wl, ph, en, day);
    vec3 waterBase = mix(vec3(0.011, 0.019, 0.038), vec3(0.30, 0.37, 0.46), day);
    float waterFade = exp(-dy * 2.2);
    col = mix(waterBase, refl * 0.78 + waterBase * 0.32, waterFade);
    // Soft horizontal moonlit ripple crests (natural water texture, no diagonal stripes)
    float crest = pow(clamp(0.5 + 0.5 * sin(dy * 145.0 - ph * 1.2 + wn * 5.2), 0.0, 1.0), 8.0) * exp(-dy * 4.2);
    col += mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.84, 0.54), 0.55) * crest * (0.12 + 0.10 * en) * (1.0 - 0.45 * day);
  }
  // Quiet golden waterfront promenade edge right along wl
  float blvd = exp(-pow((uv.y - wl) / 0.0048, 2.0));
  col += vec3(1.0, 0.80, 0.46) * blvd * 0.34 * (1.0 - 0.42 * day);
  return col;
}`, 'midnightSkyline'],
  27: [`vec3 neoRainCity(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float st = 0.76;
  float cx = (uv.x - 0.5) * aspect;
  // Deep brooding Ridley Scott noir atmosphere (warm amber-haze Blade Runner 2049 dust in Day mode)
  vec3 fogN = mix(vec3(0.008, 0.015, 0.028), vec3(0.036, 0.068, 0.098), pow(clamp(uv.y / st, 0.0, 1.0), 1.4));
  vec3 fogD = mix(vec3(0.42, 0.36, 0.24), vec3(0.66, 0.54, 0.34), pow(clamp(uv.y / st, 0.0, 1.0), 1.25));
  vec3 col = mix(fogN, fogD, day);

  // Subtle warm amber & deep teal atmospheric glow behind the distant Tyrell pyramids
  float skyGlow = exp(-pow((cx + 0.05) / 0.52, 2.0)) * exp(-pow((uv.y - 0.48) / 0.32, 2.0));
  col += mix(vec3(0.11, 0.20, 0.26), vec3(0.32, 0.23, 0.12), 0.42 + 0.28 * sin(ph * 0.09)) * skyGlow * (0.78 + 0.30 * en);

  if (uv.y < st) {
    col += celestialSky(uv, aspect, day, vec2(clamp(0.24 + uAstro.w * 0.16, 0.14, 0.38), 0.15), vec2(clamp(0.24 + uAstro.z * 0.16, 0.14, 0.38), 0.18), 0.025, 0.36);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
  }

  // Distant Neon Off-World Advertising Blimp drifting high above the far skyline (~92 s cycle)
  // Casts a sweeping pale-gold volumetric spotlight cone down through the rain toward the Tyrell Pyramid
  float blimpBeamMask = 0.0;
  {
    float bu90 = localTurn(0.0, 3.0);
    float bFade = smoothstep(0.0, 0.10, bu90) * smoothstep(1.0, 0.88, bu90);
    float blX = mix(-0.74, 0.18, bu90);
    float blY = 0.138 + 0.011 * sin(ph * 0.13);
    vec2 db = vec2(cx - blX, uv.y - blY);
    float hull = smoothstep(1.0, 0.70, length(vec2(db.x / 0.078, db.y / 0.020)));
    float gond = smoothstep(0.026, 0.020, abs(db.x)) * smoothstep(0.008, 0.004, abs(db.y - 0.019));
    float dirMask = clamp(max(hull, gond), 0.0, 1.0);
    col = mix(col, vec3(0.010, 0.015, 0.024), dirMask * 0.88 * bFade * step(uv.y, st));
    // Warm off-world neon advertising billboard band along the dirigible belly + tail/nose marker strobes
    float strip = exp(-pow(db.x / 0.048, 2.0)) * exp(-pow((db.y - 0.006) / 0.0055, 2.0));
    float stripScan = 0.78 + 0.22 * sin(db.x * 190.0 - ph * 2.2);
    col += mix(vec3(1.0, 0.76, 0.38), vec3(0.38, 0.90, 1.0), 0.28 + 0.22 * sin(ph * 0.35)) * strip * stripScan * 0.92 * bFade * (1.0 - 0.45 * day);
    float navL = exp(-dot(db - vec2(-0.072, 0.0), db - vec2(-0.072, 0.0)) / 0.000018) * (0.55 + 0.45 * sin(ph * 1.8));
    float navR = exp(-dot(db - vec2( 0.072, 0.0), db - vec2( 0.072, 0.0)) / 0.000018) * (0.55 + 0.45 * cos(ph * 1.8));
    col += (vec3(1.0, 0.28, 0.22) * navL + vec3(0.32, 0.92, 1.0) * navR) * bFade;
    // Primary sweeping pale-gold volumetric searchlight cone slicing down toward the Tyrell Pyramid!
    vec2 aimTarget = vec2(-0.07 + 0.14 * sin(ph * 0.16), 0.46);
    vec2 bOrig = vec2(blX + 0.012, blY + 0.020);
    vec2 bDir = normalize(aimTarget - bOrig);
    vec2 relB = vec2(cx, uv.y) - bOrig;
    float alongB = dot(relB, bDir);
    float perpB = abs(relB.x * bDir.y - relB.y * bDir.x);
    float mainCone = exp(-pow(perpB / (0.009 + max(alongB, 0.0) * 0.155), 2.0)) * smoothstep(0.0, 0.032, alongB) * exp(-alongB * 2.25);
    float mainCore = exp(-pow(perpB / (0.003 + max(alongB, 0.0) * 0.055), 2.0)) * smoothstep(0.0, 0.025, alongB) * exp(-alongB * 3.1);
    blimpBeamMask = clamp(mainCone * bFade, 0.0, 1.0);
    col += vec3(1.0, 0.88, 0.62) * (mainCone * 0.24 + mainCore * 0.18) * bFade * (1.0 - 0.52 * day) * step(uv.y, st);
    // Secondary narrower amber stabilizer beam sweeping lazily beneath the aft hull
    vec2 bOrig2 = vec2(blX - 0.028, blY + 0.018);
    float ang2 = -0.32 + 0.22 * sin(ph * 0.24 + 1.8);
    vec2 bDir2 = vec2(sin(ang2), cos(ang2));
    vec2 rel2 = vec2(cx, uv.y) - bOrig2;
    float along2 = dot(rel2, bDir2);
    float perp2 = abs(rel2.x * bDir2.y - rel2.y * bDir2.x);
    float cone2 = exp(-pow(perp2 / (0.006 + max(along2, 0.0) * 0.11), 2.0)) * smoothstep(0.0, 0.03, along2) * exp(-along2 * 3.8);
    col += vec3(1.0, 0.82, 0.50) * cone2 * 0.16 * bFade * (1.0 - 0.52 * day) * step(uv.y, st);
  }

  // Two slow volumetric searchlights sweeping lazily behind the skyline
  for (int s = 0; s < 2; s++) {
    float fs = float(s);
    vec2 orig = vec2(fs < 0.5 ? -0.44 : 0.14, st + 0.05);
    float ang = (fs < 0.5 ? -0.24 : 0.22) + 0.20 * sin(ph * (0.12 + 0.04 * fs) + fs * 2.1);
    vec2 dir = vec2(sin(ang), -cos(ang));
    vec2 rel = vec2(cx, uv.y) - orig;
    float along = dot(rel, dir);
    float perp = abs(rel.x * dir.y - rel.y * dir.x);
    float beam = exp(-pow(perp / (0.020 + max(along, 0.0) * 0.15), 2.0)) * smoothstep(0.0, 0.12, along) * exp(-along * 1.25);
    vec3 bCol = fs < 0.5 ? vec3(0.30, 0.80, 0.95) : vec3(1.0, 0.74, 0.42);
    col += bCol * beam * (0.16 + 0.10 * en) * (1.0 - 0.5 * day);
  }

  // =========================================================================
  // PLANE 1 (DISTANT BACKGROUND): Monumental Tyrell Pyramids + Diverse Distant Spires
  // =========================================================================
  if (uv.y < st) {
    // 1A. Distant varied silhouette towers (needle spire, stepped ziggurat, twin domes, slanted monoliths)
    vec3 distCol = mix(vec3(0.022, 0.036, 0.056), vec3(0.38, 0.33, 0.26), day);
    // Far-left tapered needle spire (cx ~ -0.62)
    float spW = mix(0.008, 0.052, clamp((uv.y - 0.24) / 0.52, 0.0, 1.0));
    float inSpire = smoothstep(spW + 0.003, spW - 0.002, abs(cx + 0.62)) * step(0.24, uv.y);
    float inAnt = smoothstep(0.0028, 0.001, abs(cx + 0.62)) * step(0.15, uv.y) * step(uv.y, 0.25);
    col = mix(col, distCol, clamp(max(inSpire, inAnt), 0.0, 1.0) * 0.76);
    // Red aviation strobe atop far-left needle spire
    col += vec3(1.0, 0.28, 0.24) * exp(-dot(vec2(cx + 0.62, uv.y - 0.15), vec2(cx + 0.62, uv.y - 0.15)) / 0.00004) * (0.55 + 0.45 * sin(ph * 1.4));

    // Distant stepped art-deco monolith left-of-center (cx ~ -0.40)
    float d2W = uv.y < 0.36 ? 0.024 : (uv.y < 0.46 ? 0.044 : 0.064);
    float inD2 = smoothstep(d2W + 0.003, d2W - 0.002, abs(cx + 0.40)) * step(0.29, uv.y);
    col = mix(col, distCol * 1.05, inD2 * 0.75);

    // Distant curved-crown twin towers on center-right (cx ~ +0.34, +0.48)
    float inD3 = smoothstep(0.042, 0.038, abs(cx - 0.34)) * step(0.34 + 0.03 * abs(cx - 0.34) * 14.0, uv.y);
    float inD4 = smoothstep(0.056, 0.050, abs(cx - 0.52)) * step(0.27, uv.y);
    col = mix(col, distCol * 0.96, clamp(max(inD3, inD4), 0.0, 1.0) * 0.72);

    // 1B. THE ICONIC MONUMENTAL TYRELL STEPPED PYRAMID (Center-Left Hero Silhouette!)
    float px = cx + 0.07;
    float pTop = 0.225;
    float pyH = max(uv.y - pTop, 0.0);
    // Truncated pyramid width widening majestically down to the horizon with subtle stepped setbacks
    float pHalf = 0.145 + pyH * 0.62 + 0.008 * floor(pyH * 28.0);
    float inPyr = smoothstep(pHalf + 0.003, pHalf - 0.003, abs(px)) * smoothstep(pTop - 0.003, pTop + 0.003, uv.y);
    if (inPyr > 0.01) {
      // Dramatic warm-lit right-hand sloped facade vs brooding dark left face (echoing the Tyrell pyramid still!)
      float facet = smoothstep(-0.04, 0.12, px - pyH * 0.12);
      vec3 pDark = mix(vec3(0.018, 0.024, 0.038), vec3(0.24, 0.21, 0.17), day);
      vec3 pLit  = mix(vec3(0.042, 0.046, 0.058), vec3(0.46, 0.39, 0.29), day);
      vec3 pCol = mix(pDark, pLit, facet * 0.75);
      // Iconic horizontal stepped Mayan-futurist ribs & diagonal sloping buttress lines
      float stepRib = smoothstep(0.75, 0.96, sin(pyH * 145.0));
      float buttress = exp(-pow((abs(px) - (0.048 + pyH * 0.28)) / 0.009, 2.0)) + exp(-pow((abs(px) - (0.115 + pyH * 0.50)) / 0.008, 2.0));
      pCol += mix(vec3(0.26, 0.22, 0.16), vec3(0.55, 0.48, 0.36), day) * (stepRib * 0.18 + buttress * 0.26);
      // Rim catch-light along the truncated summit ridge & sloping shoulders
      float rimTop = exp(-pow((uv.y - pTop) / 0.007, 2.0)) * 0.55;
      float rimSlope = exp(-pow((pHalf - abs(px)) / 0.010, 2.0)) * 0.60;
      pCol += vec3(1.0, 0.80, 0.48) * (rimTop + rimSlope) * (0.45 + 0.18 * en) * (1.0 - 0.3 * day);
      // Thousands of tiny amber & pale-cyan recessed pyramid windows
      vec2 pg = vec2(px * 135.0, pyH * 175.0);
      float pwh = h21(floor(pg) + vec2(3.3, 9.1));
      vec2 pwf = fract(pg) - 0.5;
      float pwin = exp(-(pwf.x * pwf.x * 24.0 + pwf.y * pwf.y * 18.0)) * step(0.52, pwh) * (0.55 + 0.45 * sin(ph * 0.14 + pwh * 40.0));
      pCol += mix(vec3(1.0, 0.78, 0.42), vec3(0.48, 0.88, 1.0), step(0.80, pwh)) * pwin * 0.62 * (1.0 - 0.42 * day);
      // Slanted warm-gold exterior elevator light-threads gliding peacefully up & down the Tyrell Pyramid buttresses
      for (int elv = 0; elv < 4; elv++) {
        float fe = float(elv);
        float side = elv < 2 ? -1.0 : 1.0;
        float railOff = (elv == 0 || elv == 2) ? 0.048 : 0.115;
        float railSlope = (elv == 0 || elv == 2) ? 0.28 : 0.50;
        float railX = side * (railOff + pyH * railSlope);
        float elT = fract(ph * (0.022 + fe * 0.006) + fe * 0.29);
        float elU = (elv == 1 || elv == 3) ? (1.0 - elT) : elT;
        float elY = mix(0.04, 0.49, elU);
        float dRail = abs(px - railX);
        float dCar = abs(pyH - elY);
        float carGlow = exp(-pow(dRail / 0.0042, 2.0)) * exp(-pow(dCar / 0.011, 2.0));
        float carTrail = exp(-pow(dRail / 0.0024, 2.0)) * exp(-pow((pyH - elY) / 0.055, 2.0)) * 0.24;
        pCol += vec3(1.0, 0.86, 0.50) * (carGlow * 1.25 + carTrail) * (1.0 - 0.42 * day);
      }
      col = mix(col, pCol, inPyr * 0.94);
    }

    // Vertical elevator light-threads gliding along distant & mid-ground megatowers + subtle backlit rooftop steam vents
    {
      for (int te = 0; te < 3; te++) {
        float ft = float(te);
        float tx = te == 0 ? -0.40 : (te == 1 ? 0.34 : 0.52);
        float ty0 = te == 0 ? 0.31 : (te == 1 ? 0.36 : 0.29);
        float eu = fract(ph * (0.026 + ft * 0.008) + ft * 0.37);
        if (te == 1) eu = 1.0 - eu;
        float ey = mix(ty0, st - 0.03, eu);
        float ev = exp(-pow((cx - tx) / 0.0032, 2.0)) * exp(-pow((uv.y - ey) / 0.010, 2.0));
        float et = exp(-pow((cx - tx) / 0.0018, 2.0)) * exp(-pow((uv.y - ey) / 0.048, 2.0)) * 0.22;
        col += vec3(1.0, 0.82, 0.46) * (ev * 0.95 + et) * (1.0 - 0.45 * day);
      }
      // Three quiet backlit rooftop steam vents curling slowly upward into the rainy golden mist
      for (int sv = 0; sv < 3; sv++) {
        float fs = float(sv);
        vec2 vOrig = sv == 0 ? vec2(-0.48, 0.37) : (sv == 1 ? vec2(-0.24, 0.49) : vec2(0.32, 0.60));
        float rise = vOrig.y - uv.y;
        if (rise > 0.0 && rise < 0.16) {
          float drift = 0.018 * sin(rise * 26.0 - ph * 0.55 + fs * 2.1) + rise * 0.18;
          float sx = (cx - vOrig.x) - drift;
          float w = 0.010 + rise * 0.24;
          float nSt = fbm2(vec2(sx * 24.0 + fs * 3.1, rise * 18.0 + ph * 0.42));
          float plume = exp(-pow(sx / w, 2.0)) * smoothstep(0.0, 0.022, rise) * smoothstep(0.16, 0.03, rise) * smoothstep(0.28, 0.78, nSt);
          vec3 sTint = sv == 0 ? vec3(0.38, 0.78, 0.92) : vec3(0.82, 0.72, 0.52);
          col += sTint * plume * 0.20 * (1.0 - 0.45 * day);
        }
      }
    }

    // Atmospheric mist veil separating Distant Background from Mid-Ground skyline!
    float mist1 = exp(-pow((uv.y - 0.62) / 0.18, 2.0)) * (0.35 + 0.35 * fbm2(vec2(cx * 2.5 + ph * 0.02, uv.y * 4.0)));
    col = mix(col, mix(vec3(0.042, 0.078, 0.108), vec3(0.58, 0.48, 0.32), day), mist1 * 0.42);

    // =========================================================================
    // PLANE 2 (MID-GROUND): Varied Futuristic Silhouettes (Sloped Buttress, Cylindrical Silo, Cantilevered Wedge)
    // =========================================================================
    // 2A. Mid-left dark cylindrical tower with cyan rings & antennas (cx ~ -0.49)
    float inCyl = smoothstep(0.068, 0.062, abs(cx + 0.49)) * step(0.37, uv.y);
    if (inCyl > 0.01) {
      float cylShade = sqrt(max(0.0, 1.0 - pow((cx + 0.49) / 0.068, 2.0)));
      vec3 cBody = mix(vec3(0.012, 0.022, 0.036), vec3(0.24, 0.22, 0.20), day) * (0.55 + 0.65 * cylShade);
      float cRing = exp(-pow((uv.y - 0.44) / 0.005, 2.0)) + exp(-pow((uv.y - 0.56) / 0.004, 2.0));
      cBody += vec3(0.32, 0.88, 1.0) * cRing * 0.55 * (1.0 - 0.45 * day);
      col = mix(col, cBody, inCyl * 0.92);
    }
    // Iconic pale-cyan illuminated emblem on mid-left tower
    vec2 cySign = vec2(cx + 0.49, uv.y - 0.50);
    float inCy = smoothstep(0.032, 0.024, abs(cySign.x)) * smoothstep(0.020, 0.014, abs(cySign.y));
    col += vec3(0.45, 0.92, 0.98) * (inCy * (0.78 + 0.22 * sin(uv.y * 250.0)) * 0.82 + exp(-dot(cySign, cySign) / 0.0022) * 0.20) * (1.0 - 0.45 * day);

    // 2B. Mid-right brutalist cantilevered wedge tower (supporting the SVARA hologram emitter below!)
    // Slants dramatically outward like the right-side structure in the Tyrell pyramid reference still!
    float wedgeL = 0.25 + (st - uv.y) * 0.16;
    float wedgeR = 0.56 - (st - uv.y) * 0.08;
    float inWedge = smoothstep(wedgeL - 0.004, wedgeL + 0.004, cx) * smoothstep(wedgeR + 0.004, wedgeR - 0.004, cx) * step(0.60, uv.y);
    if (inWedge > 0.01) {
      vec3 wBody = mix(vec3(0.014, 0.020, 0.032), vec3(0.22, 0.20, 0.18), day);
      vec2 wg = vec2(cx * 115.0, uv.y * 155.0);
      float wwh = h21(floor(wg) + vec2(7.2, 1.9));
      vec2 wwf = fract(wg) - 0.5;
      float wwin = exp(-(wwf.x * wwf.x * 24.0 + wwf.y * wwf.y * 18.0)) * step(0.56, wwh);
      wBody += vec3(1.0, 0.80, 0.44) * wwin * 0.55 * (1.0 - 0.45 * day);
      col = mix(col, wBody, inWedge * 0.95);
    }

    // 2C. Mid-center-left lower gothic-ribbed sloped foreground pyramid wing (echoing Photo 2's ribbed front face!)
    float fgX = cx + 0.24;
    float fgTop = 0.49;
    float fgSlantL = -0.15 - (uv.y - fgTop) * 0.14;
    float fgSlantR =  0.14 - (uv.y - fgTop) * 0.12;
    float inRibPyr = smoothstep(fgSlantL - 0.003, fgSlantL + 0.003, fgX) * smoothstep(fgSlantR + 0.003, fgSlantR - 0.003, fgX) * step(fgTop, uv.y);
    if (inRibPyr > 0.01) {
      vec3 rbCol = mix(vec3(0.012, 0.018, 0.028), vec3(0.18, 0.17, 0.16), day);
      // Vertical Gothic-industrial exterior rib columns + interior glowing micro-windows (just like Photo 2!)
      float ribCols = smoothstep(0.62, 0.92, sin((fgX + (uv.y - fgTop) * 0.13) * 145.0));
      vec2 rg = vec2((fgX + (uv.y - fgTop) * 0.13) * 130.0, uv.y * 180.0);
      float rwh = h21(floor(rg) + vec2(4.1, 8.7));
      vec2 rwf = fract(rg) - 0.5;
      float rwin = exp(-(rwf.x * rwf.x * 26.0 + rwf.y * rwf.y * 18.0)) * step(0.46, rwh) * (1.0 - ribCols * 0.85);
      rbCol += mix(vec3(0.82, 0.95, 1.0), vec3(1.0, 0.82, 0.46), step(0.68, rwh)) * rwin * 0.72 * (1.0 - 0.42 * day);
      rbCol += vec3(0.24, 0.26, 0.28) * ribCols * 0.14;
      col = mix(col, rbCol, inRibPyr * 0.96);
    }

    // Second soft atmospheric haze band separating Mid-Ground from Foreground framing towers
    float mist2 = exp(-pow((uv.y - 0.72) / 0.11, 2.0)) * (0.4 + 0.4 * fbm2(vec2(cx * 3.0 - ph * 0.035, uv.y * 5.0)));
    col = mix(col, mix(vec3(0.032, 0.060, 0.088), vec3(0.52, 0.44, 0.30), day), mist2 * 0.36);

    // =========================================================================
    // PLANE 3 (FOREGROUND FRAMING): Closest Sloped Monolith Edges (Far Left & Far Right)
    // =========================================================================
    // Far-left closest sloped tower with rooftop antennas & warm catch-light
    float flEdge = -0.58 - (st - uv.y) * 0.14;
    float inFL = step(cx, flEdge) * step(0.36, uv.y);
    if (inFL > 0.5) {
      vec3 flCol = mix(vec3(0.008, 0.012, 0.020), vec3(0.14, 0.13, 0.13), day);
      flCol += vec3(1.0, 0.80, 0.48) * exp(-abs(cx - flEdge) * 42.0) * 0.32 * (1.0 - 0.45 * day);
      vec2 fg1 = vec2(cx * 115.0, uv.y * 170.0);
      float fh1 = h21(floor(fg1));
      vec2 ff1 = fract(fg1) - 0.5;
      float fw1 = exp(-(ff1.x * ff1.x * 26.0 + ff1.y * ff1.y * 18.0)) * step(0.50, fh1);
      flCol += mix(vec3(1.0, 0.80, 0.44), vec3(0.92, 0.94, 0.96), step(0.75, fh1)) * fw1 * 0.62 * (1.0 - 0.45 * day);
      col = flCol;
    }
    // Far-right closest angled cantilever roof (echoing the slanted right wing in Photo 2!) + distant neon kanban
    float frEdge = 0.62 + (st - uv.y) * 0.22;
    float inFR = step(frEdge, cx) * step(0.34, uv.y);
    if (inFR > 0.5) {
      vec3 frCol = mix(vec3(0.007, 0.010, 0.017), vec3(0.14, 0.13, 0.13), day);
      frCol += vec3(0.38, 0.86, 1.0) * exp(-abs(cx - frEdge) * 40.0) * 0.28 * (1.0 - 0.45 * day);
      vec2 fg2 = vec2(cx * 110.0, uv.y * 165.0);
      float fh2 = h21(floor(fg2) + vec2(5.1, 2.3));
      vec2 ff2 = fract(fg2) - 0.5;
      float fw2 = exp(-(ff2.x * ff2.x * 26.0 + ff2.y * ff2.y * 18.0)) * step(0.54, fh2);
      frCol += vec3(0.95, 0.84, 0.58) * fw2 * 0.55 * (1.0 - 0.45 * day);
      col = frCol;
    }
  }

  // =========================================================================
  // FLOATING TRANSLUCENT SKY HOLOGRAM: SVARA स्वर Geisha (Zero opaque box!)
  // Projected upward from the mid-right rooftop emitter — smaller, airy, ethereal,
  // completely clear of the central Tyrell pyramid & top quotes!
  // =========================================================================
  {
    // Her home is to the right of the pyramid (x = 0.385). A portrait screen is too narrow for that, so she slides in
    // until all of her is on screen. hcx is the x coordinate in her own frame; landscape is unchanged.
    float holoX = min(0.385, max(aspect * 0.5 - 0.150, 0.0));
    float hcx = cx - holoX + 0.385;
    float hx0 = 0.245;
    float hx1 = 0.525;
    float hy0 = 0.215;
    float hy1 = 0.615;
    float hu = (hcx - hx0) / (hx1 - hx0);
    float hv = (uv.y - hy0) / (hy1 - hy0);
    // Interactive "Gaze Follows Your Tap": tapping near her triggers an ~9 s serene turn-and-smile + cyan-gold fan dust cascade
    float gazeTap = (uWishTap.w > 19.5 && uWishTap.z < 10.5)
      ? smoothstep(0.0, 0.75, uWishTap.z) * smoothstep(10.5, 6.2, uWishTap.z) : 0.0;
    float tapCx = (uWishTap.x - 0.5) * aspect;
    float gazeBias = clamp((tapCx - holoX) * 0.018, -0.008, 0.008) * gazeTap;

    // Subtle upward conical holographic projector beam rising from the rooftop below (y = 0.63 -> 0.56)
    vec2 emit = vec2(0.385, 0.625);
    vec2 relE = vec2(hcx - emit.x, emit.y - uv.y);
    float holoBeamField = 0.0;
    if (relE.y > 0.0 && relE.y < 0.42) {
      float coneW = 0.018 + relE.y * 0.48;
      holoBeamField = exp(-pow(relE.x / coneW, 2.0)) * smoothstep(0.42, 0.04, relE.y) * smoothstep(0.0, 0.025, relE.y);
    }
    if (relE.y > 0.0 && relE.y < 0.28) {
      float coneW = 0.018 + relE.y * 0.52;
      float beam = exp(-pow(relE.x / coneW, 2.0)) * smoothstep(0.28, 0.02, relE.y) * smoothstep(0.0, 0.025, relE.y);
      float bScan = 0.78 + 0.22 * sin(uv.y * 190.0 - ph * 1.6);
      col += mix(vec3(0.32, 0.84, 0.98), vec3(1.0, 0.82, 0.48), 0.42) * beam * bScan * (0.20 + 0.08 * en + 0.14 * max(uWeather.w, gazeTap)) * (1.0 - 0.55 * day);
    }
    // Glowing projector emitter lens on the wedge rooftop
    col += vec3(0.55, 0.92, 1.0) * exp(-dot(vec2(hcx - emit.x, uv.y - emit.y), vec2(hcx - emit.x, uv.y - emit.y)) / 0.00018) * 0.85 * (1.0 - 0.5 * day);

    // Ambient holographic sky halo around her silhouette
    vec2 hSpill = vec2((hcx - 0.385) * 1.4, (uv.y - 0.415) * 1.1);
    col += mix(vec3(0.30, 0.72, 0.92), vec3(1.0, 0.82, 0.48), 0.55) * exp(-dot(hSpill, hSpill) / 0.042) * (0.14 + 0.10 * en + 0.16 * uWeather.w) * (1.0 - 0.55 * day);

  // Compute Hero Spinner #1 path first so on alternating passes it flies STRAIGHT THROUGH the translucent Geisha hologram!
  float u1 = localTurn(1.0, 3.0);
  float spFade1 = smoothstep(0.0, 0.09, u1) * smoothstep(1.0, 0.90, u1);
  float passThru = mod(floor(uSky2.z / 3.0), 2.0) < 0.5 ? 1.0 : 0.0;
  float sx1 = mix(-0.54, 0.74, u1);
  float sy1 = mix(0.38, 0.43, u1) + 0.008 * sin(ph * 0.65);
  float spDist1 = length(vec2(cx - sx1, uv.y - sy1));
  if (passThru > 0.5) {
    vec2 dp = vec2(cx - sx1, uv.y - sy1);
    vec2 rp = rot2(0.14) * dp;
    float hull = smoothstep(0.032, 0.024, abs(rp.x)) * smoothstep(0.011, 0.006, abs(rp.y));
    float podL = exp(-dot(rp - vec2(-0.022, 0.005), rp - vec2(-0.022, 0.005)) / 0.00012);
    float podR = exp(-dot(rp - vec2( 0.024, 0.004), rp - vec2( 0.024, 0.004)) / 0.00012);
    col = mix(col, vec3(0.016, 0.022, 0.034), clamp(hull * 0.95, 0.0, 1.0) * spFade1 * step(uv.y, st));
    float belly = exp(-pow(rp.x / 0.018, 2.0)) * exp(-pow((rp.y - 0.006) / 0.005, 2.0)) * 1.45;
    float beacon = exp(-dot(rp - vec2(0.004, -0.010), rp - vec2(0.004, -0.010)) / 0.000042) * (0.65 + 0.35 * sin(ph * 1.4));
    float fwd = max(rp.x - 0.018, 0.0);
    float cone = exp(-pow((rp.y - 0.003) / (0.005 + fwd * 0.18), 2.0)) * smoothstep(0.0, 0.016, fwd) * exp(-fwd * 6.0);
    col += (vec3(0.95, 0.97, 1.0) * (belly + (podL + podR) * 0.88) + vec3(0.32, 0.82, 1.0) * cone * 0.45 + vec3(1.0, 0.30, 0.24) * beacon * 1.65) * spFade1 * step(uv.y, st);
  }

    if (hu >= 0.0 && hu <= 1.0 && hv >= 0.0 && hv <= 1.0) {
      float fanW = 0.0;
      vec2 gUv = vec2(hu, hv);
      float wakeOn = passThru * spFade1;
      float gPulse = clamp(max(uWeather.w, gazeTap), 0.0, 1.0);
      vec2 tapShifted = vec2(clamp(hu - gazeBias * smoothstep(0.60, 0.28, hv), 0.002, 0.998), hv);
      vec3 portrait = sampleLivingGeisha(tapShifted, ph, gPulse, spDist1, wakeOn, fanW, gUv);

      // TRUE Luma-Keyed Translucent Hologram! Pure black background dissolves 100% into the rainy sky!
      float luma = dot(portrait, vec3(0.299, 0.587, 0.114));
      float holoAlpha = smoothstep(0.032, 0.22, luma) * uGeishaReady;
      // Soft radial & bottom mist dissolve so there is NEVER a rectangular border
      float softFade = smoothstep(0.0, 0.08, hu) * smoothstep(1.0, 0.90, hu) * smoothstep(0.0, 0.07, hv) * smoothstep(1.0, 0.80, hv);
      // Delicate holographic scanlines + subtle iridescent cyan-champagne shimmer
      float scan = 0.68 + 0.32 * sin(hv * 260.0 - ph * 1.3);
      float wave = 0.90 + 0.10 * sin(hv * 16.0 - ph * 0.55);
      // Slight chromatic hologram fringe (warm gold core + whisper of pale cyan rim)
      vec3 pShift = texture(uGeisha, clamp(gUv + vec2(0.004, 0.0), 0.002, 0.998)).rgb;
      vec3 holoCol = portrait * vec3(1.08, 1.00, 0.92) + vec3(0.18, 0.68, 0.92) * max(pShift - portrait, vec3(0.0)) * 0.65;
      // Crisp luminous golden aura on the SVARA / स्वर fan
      holoCol *= (1.0 + fanW * (0.18 + 0.16 * en + 0.40 * uWeather.w));
      holoCol += vec3(1.0, 0.84, 0.46) * fanW * (0.06 * en + 0.22 * uWeather.w);

      // Volumetric interference wake ring & dispersion shimmer right where the Spinner slices through the hologram!
      float pierceRing = 0.0;
      float partHole = 1.0;
      if (wakeOn > 0.01 && spDist1 < 0.15) {
        pierceRing = exp(-pow((spDist1 - 0.040) / 0.016, 2.0)) * wakeOn;
        partHole = 1.0 - 0.42 * exp(-spDist1 * spDist1 / 0.0012) * wakeOn;
        holoCol += mix(vec3(0.32, 0.92, 1.0), vec3(1.0, 0.78, 0.46), 0.45) * pierceRing * 1.35;
      }

      // Additive + translucent holographic composite so Spinner headlights & sky shine right through her projected light!
      float vis = holoAlpha * softFade * partHole * (0.74 + 0.16 * en + 0.06 * br) * (1.0 - 0.35 * day);
      float bgKeep = mix(0.42, 0.78, wakeOn * exp(-spDist1 * 8.0));
      col = mix(col, col * bgKeep + holoCol * scan * wave * 1.18, clamp(vis, 0.0, 0.90));
    }

    // HERO GLIDING SPINNER CRAFT (Alternates between flying IN FRONT vs. THROUGH the SVARA Hologram!)
    if (passThru < 0.5) {
      vec2 dp = vec2(cx - sx1, uv.y - sy1);
      vec2 rp = rot2(0.14) * dp;
      float hull = smoothstep(0.032, 0.024, abs(rp.x)) * smoothstep(0.011, 0.006, abs(rp.y));
      float podL = exp(-dot(rp - vec2(-0.022, 0.005), rp - vec2(-0.022, 0.005)) / 0.00012);
      float podR = exp(-dot(rp - vec2( 0.024, 0.004), rp - vec2( 0.024, 0.004)) / 0.00012);
      col = mix(col, vec3(0.016, 0.022, 0.034), clamp(hull * 0.95, 0.0, 1.0) * spFade1 * step(uv.y, st));
      float belly = exp(-pow(rp.x / 0.018, 2.0)) * exp(-pow((rp.y - 0.006) / 0.005, 2.0)) * 1.40;
      float beacon = exp(-dot(rp - vec2(0.004, -0.010), rp - vec2(0.004, -0.010)) / 0.000042) * (0.65 + 0.35 * sin(ph * 1.4));
      float fwd = max(rp.x - 0.018, 0.0);
      float cone = exp(-pow((rp.y - 0.003) / (0.005 + fwd * 0.18), 2.0)) * smoothstep(0.0, 0.016, fwd) * exp(-fwd * 6.0);
      col += (vec3(0.95, 0.97, 1.0) * (belly + (podL + podR) * 0.85) + vec3(0.32, 0.82, 1.0) * cone * 0.40 + vec3(1.0, 0.30, 0.24) * beacon * 1.65) * spFade1 * step(uv.y, st);
    }

    float u2 = localTurn(2.0, 3.0);
    float spFade2 = smoothstep(0.0, 0.12, u2) * smoothstep(1.0, 0.88, u2);
    float sx2 = mix(0.24, -0.54, u2);
    float sy2 = mix(0.22, 0.27, u2);
    vec2 dp2 = vec2(cx - sx2, uv.y - sy2);
    float head2 = exp(-dot(dp2, dp2) / 0.000032) * 1.15;
    float tail2 = exp(-pow(dp2.y / 0.0028, 2.0)) * smoothstep(0.08, 0.0, dp2.x) * step(0.0, dp2.x) * 0.55;
    col += (vec3(1.0, 0.94, 0.82) * head2 + vec3(1.0, 0.34, 0.28) * tail2) * spFade2 * step(uv.y, st);

    // Interactive Cyan-Gold Holographic Dust cascading softly from her SVARA fan down into the wet mirror street!
    float dustPower = clamp(gazeTap * 1.15 + uWeather.w * 0.55 + en * 0.22, 0.0, 1.25);
    if (dustPower > 0.04 && cx > 0.18 && cx < 0.58 && uv.y > 0.46) {
      float tAge = uWishTap.w > 19.5 ? uWishTap.z : ph;
      for (int dm = 0; dm < 18; dm++) {
        float fm = float(dm);
        float h1 = h21(vec2(fm, 17.3));
        float h2 = h21(vec2(fm, 43.9));
        float dropP = fract(tAge * (0.14 + 0.08 * h2) + h1);
        float dx0 = 0.385 + (h1 - 0.5) * 0.17 + 0.022 * sin(ph * 1.1 + fm * 1.9 + dropP * 5.0);
        float dy0 = mix(0.50, 0.94, dropP);
        // Below street horizon (uv.y >= st), soften horizontally into wet mirror ripple reflection
        float isRef = step(st, dy0);
        vec2 dpD = vec2((cx - dx0) * (1.0 - 0.35 * isRef), uv.y - dy0);
        float mote = exp(-dot(dpD, dpD) / mix(0.000018, 0.000048, isRef));
        float mEnv = smoothstep(0.0, 0.12, dropP) * smoothstep(1.0, 0.72, dropP) * (0.55 + 0.45 * sin(ph * 3.5 + fm * 4.1));
        vec3 mCol = mix(vec3(0.36, 0.92, 1.0), vec3(1.0, 0.84, 0.46), fract(fm * 0.37));
        col += mCol * mote * mEnv * dustPower * (1.0 - 0.45 * day);
      }
    }
  }

  // Slow-drifting volumetric rain-mist bank passing gently across the lower canyon
  if (uv.y < st + 0.02) {
    float mistBand = smoothstep(0.50, 0.73, uv.y) * smoothstep(st + 0.02, st - 0.05, uv.y);
    float mTex = smoothstep(0.34, 0.82, fbm2(vec2(cx * 2.4 - ph * 0.055, uv.y * 5.2 + 1.3)));
    vec3 mistTint = mix(vec3(0.10, 0.19, 0.26), vec3(0.52, 0.44, 0.30), smoothstep(-0.10, 0.46, cx));
    col = mix(col, col + mistTint * (0.22 + 0.10 * en), mistBand * mTex * 0.48 * (1.0 - 0.45 * day));
  }

  // Wet mirror canyon street reflection below st
  if (uv.y >= st) {
    float dy = uv.y - st;
    vec3 stBase = mix(vec3(0.010, 0.016, 0.026), vec3(0.24, 0.22, 0.20), day);
    float rip = sin(dy * 125.0 - ph * 1.45 + vnoise(vec2(cx * 18.0, dy * 30.0)) * 4.0) * 0.018;
    float rx = cx + rip * (0.4 + dy * 3.0);
    float rCyan = exp(-pow((rx + 0.48) / 0.15, 2.0));
    float rPyr = exp(-pow((rx + 0.07) / 0.24, 2.0));
    float rHolo = exp(-pow((rx - 0.38) / 0.18, 2.0));
    float stFade = exp(-dy * 2.4);
    float shimmer = 0.72 + 0.28 * sin(dy * 88.0 - ph * 1.7 + rx * 20.0);
    col = stBase + (vec3(0.24, 0.82, 0.96) * rCyan * 0.42 + vec3(1.0, 0.76, 0.42) * rPyr * 0.38 + vec3(0.88, 0.84, 0.62) * rHolo * 0.48) * stFade * shimmer * (0.8 + 0.38 * en) * (1.0 - 0.45 * day);
    col += vec3(0.55, 0.78, 0.90) * exp(-pow((abs(cx) - 0.28 - dy * 0.85) / 0.008, 2.0)) * 0.18 * stFade;
  }

  // Two depths of gentle slanted midnight rain — raindrops physically catch her hologram laser & blimp searchlight!
  float holoRainZone = exp(-pow((cx - 0.385) / 0.145, 2.0)) * smoothstep(0.18, 0.30, uv.y) * smoothstep(0.66, 0.54, uv.y);
  for (int l = 0; l < 2; l++) {
    float fl = float(l);
    vec2 ruv = vec2(cx + uv.y * 0.12, uv.y) * vec2(74.0 + fl * 52.0, 7.5 + fl * 4.5);
    ruv.y -= ph * (2.5 + fl * 1.4);
    vec2 rid = floor(ruv);
    vec2 rf = fract(ruv) - 0.5;
    float rh = h21(rid + fl * 31.7);
    float streak = smoothstep(0.065, 0.010, abs(rf.x)) * smoothstep(0.45, 0.0, abs(rf.y)) * step(0.83, rh);
    vec3 rainBase = mix(vec3(0.72, 0.86, 0.98), vec3(1.0, 0.88, 0.68), smoothstep(-0.05, 0.45, cx));
    // Holographic champagne-gold & cyan laser scatter when raindrops slice directly through her projection!
    vec3 holoScatter = mix(vec3(1.0, 0.86, 0.50), vec3(0.34, 0.94, 1.0), step(0.91, rh));
    vec3 rainTint = mix(rainBase, holoScatter, clamp(holoRainZone * 0.92, 0.0, 1.0));
    rainTint = mix(rainTint, vec3(1.0, 0.90, 0.64), blimpBeamMask * 0.72);
    float rainBoost = 1.0 + holoRainZone * (1.65 + 0.55 * uWeather.w) + blimpBeamMask * 1.15;
    col += rainTint * streak * (0.11 + 0.14 * uWeather.x - fl * 0.035) * rainBoost * (1.0 - 0.45 * day);
  }
  return col;
}`, 'neoRainCity'],
  28: [`vec3 midnightLighthouse(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float hz = 0.50;
  float cx = (uv.x - 0.5) * aspect;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  vec2 moonUv = vec2(clamp(0.34 + uAstro.w * 0.22, 0.22, 0.50), 0.22);
  vec2 sunUv  = vec2(clamp(0.68 + uAstro.z * 0.20, 0.52, 0.82), 0.21);
  // Deep marine midnight indigo sky with a faint warm twilight horizon band
  vec3 skyN = mix(vec3(0.009, 0.016, 0.038), vec3(0.036, 0.068, 0.128), pow(clamp(uv.y / hz, 0.0, 1.0), 1.55));
  vec3 skyD = mix(vec3(0.46, 0.60, 0.78), vec3(0.90, 0.84, 0.74), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
  vec3 col = mix(skyN, skyD, day);
  // Soft coastal dusk/sea mist glow along the horizon
  col += mix(vec3(0.14, 0.20, 0.30), vec3(0.42, 0.38, 0.32), day) * exp(-abs(uv.y - hz) * 14.0) * (0.55 + 0.20 * en);
  col += vec3(0.34, 0.21, 0.13) * exp(-abs(uv.y - hz) * 18.0) * exp(-pow((uv.x - 0.82) / 0.36, 2.0)) * 0.45 * (1.0 - 0.5 * day);

  // Lighthouse anchor on rugged rocky headland at x = 0.73 (clear of left panel, sweeping open sea to the left)
  float lhX = 0.73;
  float lhx = (uv.x - lhX) * aspect;
  // Rugged coastal cliff promontory jutting out from the right shore
  float cliffSlope = smoothstep(-0.22, -0.02, lhx) * smoothstep(0.42, 0.08, lhx);
  float cliffTop = hz - (0.088 * cliffSlope + 0.014 * fbm2(vec2(lhx * 16.0, 2.4)) * cliffSlope);
  float lhBaseY = hz - 0.086;
  float lhH = 0.175;
  vec2 lampUv = vec2(lhX, lhBaseY - lhH - 0.012);
  vec2 dLamp = (uv - lampUv) * vec2(aspect, 1.0);

  // Slow majestic Fresnel beam rotation (sweeps far across the left sea, pauses softly toward viewer, sweeps right)
  float bAng = ph * 0.24;
  float sweepX = -cos(bAng); // predominantly piercing left across the open ocean, swinging smoothly to right
  float towardViewer = pow(max(0.0, sin(bAng)), 5.0);

  if (uv.y < hz) {
    // Subtle diagonal Milky Way stardust veil arching softly behind the lighthouse (brightest on New/Crescent moon nights!)
    vec2 mwP = rot2(-0.52) * vec2(cx - 0.14, uv.y - 0.22);
    float mwBand = exp(-mwP.x * mwP.x * 28.0) * smoothstep(0.0, 0.22, hz - uv.y);
    float mwDust = fbm2(mwP * vec2(8.5, 5.2) + vec2(2.1, 0.8));
    vec3 mwCol = mix(vec3(0.10, 0.18, 0.34), vec3(0.24, 0.18, 0.36), mwDust);
    col += mwCol * mwBand * (0.45 + 0.55 * mwDust) * (0.42 - 0.20 * illum) * (1.0 - day);

    // Real astronomical Moon (and Sun+Moon co-visibility in Day mode)
    col += celestialSky(uv, aspect, day, moonUv, sunUv, 0.036, 1.0) + seasonalConstellation(uv, aspect, day, ph, uAstro2.x) + shootingStar(uv, aspect, ph, day, uAstro2.y);

    // Piercing volumetric lighthouse searchlight beam cutting far across the dark night sky & mist!
    {
      float dirSign = sweepX >= 0.0 ? 1.0 : -1.0;
      float stretch = 0.35 + 0.65 * abs(sweepX);
      vec2 bDir = normalize(vec2(dirSign * (0.94 + 0.06 * stretch), -0.075 + 0.04 * sin(bAng)));
      float along = dot(dLamp, bDir);
      float perp = abs(dLamp.x * bDir.y - dLamp.y * bDir.x);
      // Razor-crisp collimated Fresnel core + softer outer atmospheric mist cone piercing edge-to-edge
      float coreW = 0.0045 + max(along, 0.0) * 0.072;
      float hazeW = 0.0110 + max(along, 0.0) * 0.145;
      float beamCore = exp(-pow(perp / coreW, 2.0)) * smoothstep(0.0, 0.025, along) * exp(-along * (0.85 / stretch));
      float beamHaze = exp(-pow(perp / hazeW, 2.0)) * smoothstep(0.0, 0.045, along) * exp(-along * (0.72 / stretch));
      // Subtle opposing secondary facet back-beam
      float backAlong = dot(dLamp, -bDir);
      float backBeam = exp(-pow(perp / (0.008 + max(backAlong, 0.0) * 0.11), 2.0)) * smoothstep(0.0, 0.03, backAlong) * exp(-backAlong * 2.4) * 0.38;
      vec3 bCol = mix(vec3(0.86, 0.94, 1.0), vec3(1.0, 0.88, 0.60), 0.42);
      col += bCol * (beamCore * 0.58 + beamHaze * 0.24 + backBeam * 0.26) * (0.88 + 0.24 * en) * (1.0 - 0.62 * day);
    }

    // Rugged rocky headland cliff
    float inCliff = smoothstep(cliffTop - 0.003, cliffTop + 0.003, uv.y) * step(0.01, cliffSlope);
    if (inCliff > 0.01) {
      float rockTex = fbm2(vec2(lhx * 38.0, (uv.y - cliffTop) * 48.0));
      vec3 rockCol = mix(vec3(0.018, 0.022, 0.032), vec3(0.055, 0.050, 0.046), rockTex);
      rockCol = mix(rockCol, vec3(0.28, 0.29, 0.32), day);
      // Warm golden light spilling onto the cliff rock beneath the lighthouse & keeper's cottage
      float cliffLit = exp(-pow((lhx - 0.015) / 0.11, 2.0)) * exp(-max(uv.y - cliffTop, 0.0) * 20.0);
      rockCol += vec3(0.95, 0.72, 0.38) * cliffLit * (0.28 + 0.16 * rockTex) * (1.0 - 0.5 * day);
      col = mix(col, rockCol, inCliff * 0.98);
    }

    // Cozy keeper's cottage beside the lighthouse base (right of tower) with warm lit windows
    {
      vec2 cp = vec2(lhx - 0.044, uv.y - (lhBaseY - 0.018));
      float inWall = smoothstep(0.030, 0.027, abs(cp.x)) * smoothstep(0.020, 0.017, abs(cp.y));
      float inRoof = step(abs(cp.x), 0.034) * step(cp.y, -0.016) * step(-0.036 + abs(cp.x) * 0.58, cp.y);
      if (inWall > 0.01 || inRoof > 0.01) {
        vec3 cCol = mix(vec3(0.036, 0.042, 0.055), vec3(0.84, 0.82, 0.78), day);
        if (inRoof > 0.01) cCol = mix(vec3(0.018, 0.022, 0.030), vec3(0.28, 0.25, 0.24), day);
        float w1 = smoothstep(0.0055, 0.0035, abs(cp.x + 0.010)) * smoothstep(0.007, 0.0045, abs(cp.y + 0.001));
        float w2 = smoothstep(0.0055, 0.0035, abs(cp.x - 0.011)) * smoothstep(0.007, 0.0045, abs(cp.y + 0.001));
        cCol += vec3(1.0, 0.78, 0.38) * max(w1, w2) * 1.35 * (1.0 - 0.4 * day);
        col = mix(col, cCol, clamp(max(inWall, inRoof), 0.0, 1.0));
      }
    }

    // Classic tapered whitewashed stone lighthouse tower + warm doorway + gallery railing + Fresnel lantern
    {
      float th = lhBaseY - uv.y;
      float tw = mix(0.0195, 0.0115, clamp(th / lhH, 0.0, 1.0));
      float inTower = smoothstep(tw + 0.0015, tw - 0.0012, abs(lhx)) * step(-0.006, th) * step(th, lhH);
      if (inTower > 0.01) {
        float shade = smoothstep(-tw, tw, lhx);
        vec3 stoneN = mix(vec3(0.085, 0.098, 0.125), vec3(0.024, 0.030, 0.044), shade * 0.85);
        vec3 stoneD = mix(vec3(0.92, 0.90, 0.86), vec3(0.66, 0.65, 0.63), shade * 0.75);
        vec3 tCol = mix(stoneN, stoneD, day);
        // Subtle warm lantern down-wash near top of shaft
        tCol += vec3(1.0, 0.82, 0.48) * exp(-max(lhH - th, 0.0) * 28.0) * 0.28 * (1.0 - 0.5 * day);
        // Warm glowing arched doorway at base & tiny keeper's window midway up
        float door = smoothstep(0.0048, 0.0032, abs(lhx)) * step(0.0, th) * smoothstep(0.024, 0.019, th);
        float winMid = smoothstep(0.0032, 0.0020, abs(lhx)) * smoothstep(0.0055, 0.0035, abs(th - lhH * 0.52));
        tCol += vec3(1.0, 0.74, 0.32) * (door * 1.45 + winMid * 1.05) * (1.0 - 0.4 * day);
        col = mix(col, tCol, inTower);
      }
      // Dark iron gallery balcony deck right beneath lantern room
      float gallery = smoothstep(0.0185, 0.0160, abs(lhx)) * smoothstep(0.0055, 0.0030, abs(th - lhH));
      col = mix(col, vec3(0.018, 0.022, 0.032), gallery);
      // Glowing Fresnel glass lantern room + dark domed cupola cap
      float inLantern = smoothstep(0.0115, 0.0092, abs(lhx)) * step(lhH + 0.003, th) * step(th, lhH + 0.022);
      float inDome = smoothstep(0.0135, 0.0110, length(vec2(lhx, (th - (lhH + 0.022)) * 1.1))) * step(lhH + 0.021, th);
      col = mix(col, mix(vec3(0.022, 0.026, 0.036), vec3(0.26, 0.24, 0.24), day), inDome);
      float lanternBloom = (exp(-dot(dLamp, dLamp) / 0.00014) * 1.6 + exp(-dot(dLamp, dLamp) / 0.0014) * 0.48 + towardViewer * exp(-length(dLamp) * 8.5) * 0.85) * (1.0 + uWeather.w * 0.75);
      col += mix(vec3(1.0, 0.90, 0.64), vec3(0.95, 0.98, 1.0), 0.35) * (inLantern * 1.35 + lanternBloom) * (1.0 - 0.45 * day);
    }
  } else {
    // ---- Visibly moving, alive dark ocean water with rolling swells, surf foam, reflections & ships ----
    float dy = max(uv.y - hz, 0.0022);
    float z = 0.19 / dy;
    float wx = cx * z;
    // Multi-layered moving ocean swells traveling steadily shoreward + organic surface chop
    float sw1 = sin(z * 2.2 - ph * 1.35 + vnoise(vec2(wx * 0.45 + ph * 0.14, z * 0.32 - ph * 0.22)) * 4.2);
    float sw2 = sin(z * 4.8 - ph * 1.95 - wx * 0.85 + vnoise(vec2(wx * 1.2 - ph * 0.18, z * 0.65)) * 2.6);
    float chop = vnoise(vec2(wx * 3.8 + ph * 0.35, z * 1.9 - ph * 0.75)) - 0.5;
    float waveH = sw1 * 0.55 + sw2 * 0.32 + chop * 0.45;
    float crest = pow(clamp(0.5 + 0.5 * waveH, 0.0, 1.0), 4.0);
    float fineGlint = pow(clamp(0.5 + 0.5 * sin(wx * 7.5 + z * 4.5 - ph * 1.7 + chop * 4.0), 0.0, 1.0), 9.0);

    // Rich deep marine indigo-teal water shading showing moving wave troughs & lit crests
    vec3 troughN = vec3(0.008, 0.017, 0.036);
    vec3 crestN  = vec3(0.028, 0.062, 0.112);
    vec3 seaN = mix(troughN, crestN, clamp(crest * 0.72 + exp(-dy * 3.5) * 0.35, 0.0, 1.0));
    vec3 seaD = mix(vec3(0.18, 0.32, 0.45), vec3(0.46, 0.58, 0.68), clamp(crest * 0.65 + exp(-dy * 2.5) * 0.40, 0.0, 1.0));
    col = mix(seaN, seaD, day);
    // Subtle pale moonlit/sky sheen across every moving wave crest so the ocean clearly reads as alive & rolling
    col += mix(vec3(0.22, 0.34, 0.52), vec3(0.75, 0.82, 0.88), day) * (crest * (0.16 + 0.22 * uWeather.z) + fineGlint * (0.10 + 0.16 * uWeather.z)) * smoothstep(0.003, 0.04, dy);

    // Live lunar-phase moonlight path (subtle silver thread on crescent nights, broad luminous highway toward Full Moon!)
    float moonCx = (moonUv.x - 0.5) * aspect;
    float pathW = (0.045 + dy * 0.22) * (1.0 + 0.38 * en + 0.12 * br);
    float moonPath = exp(-pow((cx - moonCx) / pathW, 2.0));
    float moonWater = (0.14 + 0.86 * illum) * (1.0 - 0.82 * day);
    col += mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.94, 0.78), 0.25) * moonPath * (crest * 0.65 + fineGlint * 0.52 + 0.08) * moonWater * smoothstep(0.002, 0.025, dy);
    // Warm sun shimmer on water in Day mode
    if (day > 0.01) {
      float sunCx = (sunUv.x - 0.5) * aspect;
      float sunPath = exp(-pow((cx - sunCx) / (0.055 + dy * 0.26), 2.0));
      col += vec3(1.0, 0.92, 0.72) * sunPath * (crest * 0.55 + fineGlint * 0.65) * day * 0.65;
    }

    // Warm golden lighthouse & doorway reflection dancing on the moving water directly below the headland (like Photo 2!)
    float lhWaterRef = exp(-pow(lhx / (0.045 + dy * 0.16), 2.0)) * exp(-dy * 2.4) * (0.45 + 0.75 * crest + 0.35 * fineGlint);
    col += vec3(1.0, 0.76, 0.36) * lhWaterRef * (0.58 + 0.20 * en) * (1.0 - 0.45 * day);

    // Sweeping lighthouse searchlight reflection skimming across the moving dark ocean waves
    float sweepRefX = (lhX - 0.5) * aspect + sweepX * (0.38 + dy * 1.15);
    float lhBeamRef = exp(-pow((cx - sweepRefX) / (0.10 + dy * 0.32), 2.0)) * (0.32 + 0.68 * crest) * exp(-dy * 2.0);
    col += vec3(0.92, 0.92, 0.78) * lhBeamRef * (0.28 + 0.18 * en) * (1.0 - 0.55 * day);

    // Crashing white-silver surf & sea foam curling around the base of the rocky headland & foreground rocks
    float surfBand = exp(-pow((dy - 0.045 * smoothstep(-0.26, 0.05, lhx)) / 0.028, 2.0)) * smoothstep(-0.32, -0.04, lhx) * smoothstep(0.42, 0.06, lhx);
    float foamPulse = 0.55 + 0.45 * sin(ph * 1.15 - lhx * 12.0 + vnoise(vec2(lhx * 22.0, dy * 35.0 - ph * 0.5)) * 4.0);
    float foamTex = smoothstep(0.32, 0.78, fbm2(vec2(lhx * 26.0 + ph * 0.15, dy * 42.0 - ph * 0.45)));
    col += mix(vec3(0.62, 0.74, 0.88), vec3(0.94, 0.96, 0.98), day) * surfBand * foamPulse * foamTex * (0.44 + 0.48 * uWeather.z);

    // Rocky headland submerged cliff foot extending slightly into the surf + dark foreground sea rock (lower-left)
    float footY = hz + 0.052 * smoothstep(-0.20, 0.04, lhx) * smoothstep(0.40, 0.08, lhx) + 0.012 * vnoise(vec2(lhx * 22.0, 4.1)) * smoothstep(-0.22, 0.0, lhx);
    float inFoot = smoothstep(footY + 0.004, footY - 0.004, uv.y) * smoothstep(-0.22, -0.14, lhx) * smoothstep(0.42, 0.30, lhx);
    col = mix(col, mix(vec3(0.012, 0.016, 0.024), vec3(0.22, 0.24, 0.28), day), inFoot * 0.94);

    // ---- Two maritime ships cruising calmly across the moving sea with distinctive RED (port) & GREEN (starboard) nav lights! ----
    for (int s = 0; s < 2; s++) {
      float fs = float(s);
      float dir = fs < 0.5 ? 1.0 : -1.0; // Ship 0: mid-distance left->right (53s); Ship 1: closer right->left (67s)
      float u = fract(ph * (fs < 0.5 ? 0.019 : 0.015) + (fs < 0.5 ? 0.28 : 0.64));
      float sx = fs < 0.5 ? mix(-0.78, 0.35, u) : mix(0.48, -0.82, u);
      float sy = hz + (fs < 0.5 ? 0.115 : 0.235) + 0.0022 * sin(ph * 1.4 + fs * 3.0); // gentle ocean bobbing
      float sc = fs < 0.5 ? 0.026 : 0.044;
      vec2 ds = vec2(cx - sx, uv.y - sy);
      // Dark ship hull + wheelhouse bridge + slender mast silhouette
      float inHull = smoothstep(sc, sc * 0.85, abs(ds.x)) * step(-sc * 0.14, ds.y) * smoothstep(sc * 0.10, sc * 0.02, ds.y);
      float inCab  = smoothstep(sc * 0.36, sc * 0.28, abs(ds.x + dir * sc * 0.18)) * step(-sc * 0.34, ds.y) * step(ds.y, -sc * 0.10);
      float inMast = exp(-pow((ds.x - dir * sc * 0.12) / (sc * 0.032), 2.0)) * step(-sc * 0.62, ds.y) * step(ds.y, -sc * 0.12);
      float shipMask = clamp(max(max(inHull, inCab), inMast * 0.85), 0.0, 1.0);
      col = mix(col, mix(vec3(0.010, 0.014, 0.024), vec3(0.18, 0.20, 0.24), day), shipMask * 0.96);

      // Pale V-wake trailing smoothly behind the vessel on the moving dark water
      float behind = -ds.x * dir;
      if (behind > 0.0 && behind < sc * 5.2 && abs(ds.y) < sc * 0.65) {
        float wakeSpread = 0.003 + behind * 0.12;
        float wakeLine = exp(-pow((abs(ds.y) - wakeSpread * 0.72) / (0.0028 + behind * 0.025), 2.0)) * exp(-behind / (sc * 2.6));
        col += mix(vec3(0.42, 0.62, 0.82), vec3(0.86, 0.90, 0.94), day) * wakeLine * 0.38;
      }

      // Distinctive maritime navigation lights: crisp RED (port), crisp GREEN (starboard), warm WHITE masthead/cabin
      vec2 pWhite = vec2(dir * sc * 0.12, -sc * 0.58);
      vec2 pCab   = vec2(-dir * sc * 0.18, -sc * 0.24);
      vec2 pRed   = vec2(-dir * sc * 0.62, -sc * 0.16);
      vec2 pGreen = vec2( dir * sc * 0.68, -sc * 0.16);
      float lr = sc * 0.10;
      float wDot = exp(-dot(ds - pWhite, ds - pWhite) / (lr * lr * 0.75)) * 1.4 + exp(-dot(ds - pCab, ds - pCab) / (lr * lr * 1.1)) * 1.0;
      float rDot = exp(-dot(ds - pRed,   ds - pRed)   / (lr * lr * 0.95)) * 1.7 + exp(-dot(ds - pRed,   ds - pRed)   / (lr * lr * 7.5)) * 0.42;
      float gDot = exp(-dot(ds - pGreen, ds - pGreen) / (lr * lr * 0.95)) * 1.7 + exp(-dot(ds - pGreen, ds - pGreen) / (lr * lr * 7.5)) * 0.42;
      col += (vec3(1.0, 0.92, 0.72) * wDot + vec3(1.0, 0.20, 0.16) * rDot + vec3(0.18, 1.0, 0.48) * gDot) * (1.0 - 0.55 * day);

      // Shimmering vertical Red, Green & Warm-White reflections dancing on the moving waves below each ship!
      if (ds.y > 0.0 && ds.y < 0.16) {
        float wRip = 0.45 + 0.55 * sin(ds.y * 165.0 - ph * 2.2 + wx * 4.0);
        float wDecay = exp(-ds.y * 18.0) * wRip;
        float rRef = exp(-pow((ds.x - pRed.x) / (lr * 1.8 + ds.y * 0.12), 2.0)) * wDecay;
        float gRef = exp(-pow((ds.x - pGreen.x) / (lr * 1.8 + ds.y * 0.12), 2.0)) * wDecay;
        float wRef = exp(-pow((ds.x - pCab.x) / (lr * 2.0 + ds.y * 0.14), 2.0)) * wDecay;
        col += (vec3(1.0, 0.22, 0.18) * rRef * 0.65 + vec3(0.18, 0.98, 0.50) * gRef * 0.65 + vec3(1.0, 0.88, 0.60) * wRef * 0.42) * (1.0 - 0.55 * day);
      }
    }

    // Quiet foreground dark sea rock silhouette in the lower-left corner (depth framing like Photo 1 & Photo 7)
    float fgRockH = 0.94 - 0.068 * exp(-pow((uv.x - 0.16) / 0.12, 2.0)) - 0.022 * fbm2(vec2(uv.x * 24.0, 6.3)) * exp(-pow((uv.x - 0.16) / 0.15, 2.0));
    float inFgRock = smoothstep(fgRockH - 0.004, fgRockH + 0.004, uv.y) * smoothstep(0.32, 0.22, uv.x);
    col = mix(col, mix(vec3(0.010, 0.013, 0.020), vec3(0.18, 0.20, 0.23), day), inFgRock * 0.95);
  }
  return col;
}`, 'midnightLighthouse'],
  29: [`vec3 alpineCabin(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float lk = 0.72;
  float cx = (uv.x - 0.5) * aspect;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  // Crisp Swiss-Alpine blue-hour twilight sky warming subtly toward the horizon
  vec3 skyN = mix(vec3(0.012, 0.024, 0.062), vec3(0.065, 0.115, 0.215), pow(clamp(uv.y / lk, 0.0, 1.0), 1.45));
  vec3 skyD = mix(vec3(0.46, 0.62, 0.82), vec3(0.92, 0.86, 0.78), pow(clamp(uv.y / lk, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, day);
  col += mix(vec3(0.14, 0.12, 0.18), vec3(0.32, 0.24, 0.18), day) * exp(-pow((uv.y - lk + 0.12) / 0.18, 2.0)) * 0.48;

  // Sweeping Alpine ski mountain (center-left to center) + flanking dramatic snow peaks
  float skiMtn = lk - (0.405 * exp(-pow((uv.x - 0.56) / 0.29, 2.0))
                     + 0.185 * exp(-pow((uv.x - 0.22) / 0.24, 2.0))
                     + 0.340 * exp(-pow((uv.x - 0.86) / 0.20, 2.0))
                     + 0.026 * abs(sin(uv.x * 18.0 + 0.7))
                     + 0.014 * vnoise(vec2(uv.x * 26.0, 2.1)));
  // Foreground snow-dusted pine valley slope along the lakeside
  float valleyY = lk - (0.068 + 0.032 * cos(uv.x * 6.5 - 0.6)
                      + 0.022 * abs(sin(uv.x * 58.0 + sin(uv.x * 17.0))) * smoothstep(0.06, 0.20, abs(uv.x - 0.76)) * smoothstep(0.08, 0.22, abs(uv.x - 0.38)));
  vec2 cabUv = vec2(0.765, lk - 0.048);

  if (uv.y < lk) {
    // Delicate emerald-indigo Aurora Borealis ribbon drifting quietly above the alpine peaks
    float aurWave = 0.16 + 0.035 * sin(uv.x * 5.5 + ph * 0.12) + 0.018 * cos(uv.x * 11.0 - ph * 0.08);
    float aurBand = exp(-pow((uv.y - aurWave) / 0.055, 2.0)) * smoothstep(0.0, 0.16, skiMtn - uv.y);
    float aurCurtain = 0.55 + 0.45 * sin(uv.x * 24.0 + ph * 0.22 + vnoise(vec2(uv.x * 10.0, uv.y * 8.0 - ph * 0.08)) * 4.0);
    col += mix(vec3(0.14, 0.58, 0.48), vec3(0.28, 0.36, 0.72), uv.x) * aurBand * aurCurtain * (0.18 + 0.10 * en) * (1.0 - 0.4 * illum) * (1.0 - day);

    // Real live astronomical Moon (and Sun+Moon co-visibility in Day mode)
    vec2 aMoonUv = vec2(clamp(0.28 + uAstro.w * 0.22, 0.16, 0.44), 0.20);
    col += celestialSky(uv, aspect, day, aMoonUv, vec2(clamp(0.72 + uAstro.z * 0.20, 0.56, 0.86), 0.20), 0.030, 0.96) + seasonalConstellation(uv, aspect, day, ph, uAstro2.x) + shootingStar(uv, aspect, ph, day, uAstro2.y);
    if (uAstro2.z > 0.01 && day < 0.5) { float mdH = length((uv - aMoonUv) * vec2(aspect, 1.0)); col += vec3(0.80, 0.88, 1.0) * exp(-pow((mdH - 0.12) / 0.013, 2.0)) * uAstro2.z * (1.0 - day * 2.0) * 0.16; }

    // Snow-dusted Alpine peaks & ski mountain
    float inPeak = smoothstep(skiMtn - 0.0035, skiMtn + 0.0035, uv.y);
    if (inPeak > 0.01) {
      float snowTex = fbm2(vec2(uv.x * 26.0, uv.y * 34.0));
      float snowRim = exp(-max(uv.y - skiMtn, 0.0) * 24.0);
      vec3 mtnN = mix(vec3(0.022, 0.038, 0.076), vec3(0.068, 0.105, 0.175), snowTex * 0.65 + snowRim * 0.55);
      vec3 mtnD = mix(vec3(0.48, 0.56, 0.68), vec3(0.92, 0.94, 0.98), snowRim * 0.65 + snowTex * 0.35);
      vec3 mtnCol = mix(mtnN, mtnD, day);
      mtnCol += mix(vec3(0.32, 0.46, 0.70), vec3(0.22, 0.24, 0.28), day) * snowRim * (0.45 + 0.25 * illum + 0.15 * en);
      col = mix(col, mtnCol, inPeak);

      // ---- Illuminated Night-Skiing Slope curving gracefully down the mountain face ----
      float tSlope = clamp((uv.y - 0.345) / (0.645 - 0.345), 0.0, 1.0);
      float inRunY = step(0.340, uv.y) * step(uv.y, 0.655);
      if (inRunY > 0.5) {
        float runCx = mix(0.565, 0.360, tSlope) + 0.036 * sin(tSlope * 5.2);
        float runW  = mix(0.015, 0.044, tSlope);
        float dRun  = abs(uv.x - runCx);
        float piste = exp(-pow(dRun / runW, 2.0)) * smoothstep(0.0, 0.06, tSlope) * smoothstep(1.0, 0.92, tSlope);
        vec3 pisteGlow = mix(vec3(0.36, 0.68, 1.0), vec3(1.0, 0.80, 0.48), smoothstep(0.55, 0.95, tSlope) * 0.55);
        col += pisteGlow * piste * (0.46 + 0.14 * en) * (1.0 - 0.55 * day);
        // Necklace of crisp slope floodlights curving down the edge of the ski run (like Photo 3!)
        for (int lp = 0; lp < 11; lp++) {
          float lt = (float(lp) + 0.3) / 11.0;
          float lx = mix(0.565, 0.360, lt) + 0.036 * sin(lt * 5.2) - mix(0.013, 0.036, lt);
          float ly = mix(0.345, 0.645, lt);
          vec2 dlp = (uv - vec2(lx, ly)) * vec2(aspect, 1.0);
          float lamp = exp(-dot(dlp, dlp) / 0.000018) * 1.4 + exp(-dot(dlp, dlp) / 0.00028) * 0.28;
          vec3 lCol = lt > 0.65 ? vec3(1.0, 0.82, 0.48) : vec3(0.76, 0.92, 1.0);
          col += lCol * lamp * (1.0 - 0.55 * day);
        }
        // ---- Tiny Skiers as Dots carving calm S-turns down the illuminated ski slope! ----
        for (int sk = 0; sk < 6; sk++) {
          float fsk = float(sk);
          float st = fract(ph * (0.026 + 0.007 * mod(fsk, 3.0)) + fsk * 0.173);
          float sFade = smoothstep(0.0, 0.07, st) * smoothstep(1.0, 0.90, st);
          float baseRunX = mix(0.565, 0.360, st) + 0.036 * sin(st * 5.2);
          float carveAmp = mix(0.007, 0.024, st);
          float sx = baseRunX + carveAmp * sin(st * (14.0 + 4.0 * mod(fsk, 2.0)) + fsk * 3.1);
          float sy = mix(0.352, 0.635, st);
          vec2 dsk = (uv - vec2(sx, sy)) * vec2(aspect, 1.0);
          float dotR = mix(0.0022, 0.0038, st);
          // Crisp dark skier dot silhouetted against the glowing snow + subtle warm jacket/headlamp spark
          float skierDark = smoothstep(dotR * 1.35, dotR * 0.55, length(dsk)) * sFade;
          col = mix(col, vec3(0.015, 0.022, 0.038), skierDark * 0.88);
          float skierSpark = exp(-dot(dsk - vec2(0.0, -dotR * 0.4), dsk - vec2(0.0, -dotR * 0.4)) / (dotR * dotR * 0.85)) * sFade;
          vec3 jCol = mod(fsk, 2.0) < 0.5 ? vec3(1.0, 0.84, 0.52) : vec3(0.95, 0.45, 0.40);
          col += jCol * skierSpark * 0.85;
        }
      }

      // ---- Distant Ski Lift: pylons, aerial cable & moving lift chairs going UP and DOWN the mountain! ----
      {
        vec2 botLift = vec2(0.325, 0.635);
        vec2 topLift = vec2(0.595, 0.320);
        vec2 liftVec = topLift - botLift;
        float liftLen = length(liftVec);
        vec2 liftDir = liftVec / liftLen;
        vec2 rel = uv - botLift;
        float proj = dot(rel, liftDir);
        float lt = proj / liftLen;
        if (lt > -0.02 && lt < 1.02) {
          // Gentle gravity sag between lift towers
          float sag = 0.0045 * sin(clamp(lt, 0.0, 1.0) * 12.566) * sin(clamp(lt, 0.0, 1.0) * 12.566);
          float cableY = mix(botLift.y, topLift.y, lt) + sag;
          // Two parallel aerial cables (uphill & downhill return strands)
          float dCabUp = abs(uv.y - cableY);
          float dCabDn = abs(uv.y - (cableY + 0.0065));
          float cableLine = (exp(-pow(dCabUp / 0.0010, 2.0)) + exp(-pow(dCabDn / 0.0010, 2.0)) * 0.78) * step(0.0, lt) * step(lt, 1.0);
          col = mix(col, mix(vec3(0.45, 0.62, 0.85), vec3(0.20, 0.24, 0.30), day), cableLine * 0.55);

          // 4 slender steel lift pylons along the ascent with tiny warm summit/tower beacons
          for (int p = 0; p < 4; p++) {
            float pt = (float(p) + 0.8) / 4.6;
            vec2 pTop = mix(botLift, topLift, pt);
            float inPylon = smoothstep(0.0018, 0.0007, abs(uv.x - pTop.x)) * step(pTop.y - 0.004, uv.y) * step(uv.y, pTop.y + 0.026);
            float crossArm = smoothstep(0.0065, 0.0045, abs(uv.x - pTop.x)) * smoothstep(0.0018, 0.0008, abs(uv.y - pTop.y));
            col = mix(col, vec3(0.02, 0.03, 0.05), clamp(max(inPylon, crossArm), 0.0, 1.0) * 0.90);
            vec2 dpL = (uv - vec2(pTop.x, pTop.y - 0.005)) * vec2(aspect, 1.0);
            col += vec3(1.0, 0.82, 0.46) * exp(-dot(dpL, dpL) / 0.000010) * 0.95 * (1.0 - 0.5 * day);
          }

          // Moving ski-lift chairs: 7 chairs gliding UP on upper strand, 7 chairs gliding DOWN on return strand!
          for (int ch = 0; ch < 7; ch++) {
            float fch = float(ch);
            // Uphill chair (gliding calmly from botLift -> topLift)
            float uUp = fract(fch / 7.0 + ph * 0.016);
            float sagUp = 0.0045 * sin(uUp * 12.566) * sin(uUp * 12.566);
            vec2 cUp = vec2(mix(botLift.x, topLift.x, uUp), mix(botLift.y, topLift.y, uUp) + sagUp + 0.0045);
            vec2 dUp = (uv - cUp) * vec2(aspect, 1.0);
            float chairUp = smoothstep(0.0042, 0.0022, abs(dUp.x)) * smoothstep(0.0036, 0.0016, abs(dUp.y));
            float hangUp  = smoothstep(0.0012, 0.0005, abs(dUp.x)) * step(-0.0050, dUp.y) * step(dUp.y, 0.0);
            col = mix(col, vec3(0.015, 0.022, 0.036), clamp(max(chairUp, hangUp), 0.0, 1.0) * 0.92);
            col += vec3(0.95, 0.86, 0.65) * exp(-dot(dUp, dUp) / 0.000009) * 0.55 * (1.0 - 0.45 * day);

            // Downhill return chair (gliding calmly from topLift -> botLift)
            float uDn = fract(fch / 7.0 - ph * 0.016 + 0.07);
            float sagDn = 0.0045 * sin(uDn * 12.566) * sin(uDn * 12.566);
            vec2 cDn = vec2(mix(botLift.x, topLift.x, uDn), mix(botLift.y, topLift.y, uDn) + sagDn + 0.0110);
            vec2 dDn = (uv - cDn) * vec2(aspect, 1.0);
            float chairDn = smoothstep(0.0038, 0.0019, abs(dDn.x)) * smoothstep(0.0032, 0.0014, abs(dDn.y));
            float hangDn  = smoothstep(0.0011, 0.0004, abs(dDn.x)) * step(-0.0045, dDn.y) * step(dDn.y, 0.0);
            col = mix(col, vec3(0.018, 0.025, 0.040), clamp(max(chairDn, hangDn), 0.0, 1.0) * 0.85);
            col += vec3(0.70, 0.88, 1.0) * exp(-dot(dDn, dDn) / 0.000008) * 0.42 * (1.0 - 0.45 * day);
          }
          // Glowing summit lift station house at topLift
          vec2 dSt = (uv - topLift) * vec2(aspect, 1.0);
          float inSt = smoothstep(0.014, 0.011, abs(dSt.x)) * smoothstep(0.009, 0.006, abs(dSt.y));
          col = mix(col, vec3(0.025, 0.032, 0.048), inSt * 0.92);
          col += vec3(1.0, 0.84, 0.52) * exp(-dot(dSt, dSt) / 0.00018) * 0.55 * (1.0 - 0.45 * day);
        }
      }
    }

    // Foreground snowy pine valley ridge + distant Swiss ski-resort chalets at the slope base
    float inRidge = smoothstep(valleyY - 0.003, valleyY + 0.003, uv.y);
    col = mix(col, mix(vec3(0.014, 0.024, 0.046), vec3(0.24, 0.30, 0.38), day), inRidge * 0.96);

    // Warm distant Alpine village chalets nestled at the foot of the ski run (x = 0.30..0.46)
    for (int v = 0; v < 4; v++) {
      float fv = float(v);
      vec2 vp = vec2(0.305 + fv * 0.044, lk - 0.026 - 0.008 * mod(fv, 2.0));
      vec2 dv = (uv - vp) * vec2(aspect, 1.0);
      float vWall = smoothstep(0.018, 0.015, abs(dv.x)) * smoothstep(0.012, 0.009, abs(dv.y));
      float vRoof = step(abs(dv.x), 0.021) * step(dv.y, -0.009) * step(-0.023 + abs(dv.x) * 0.68, dv.y);
      if (vWall > 0.01 || vRoof > 0.01) {
        vec3 vc = vRoof > 0.01 ? mix(vec3(0.20, 0.25, 0.34), vec3(0.90, 0.92, 0.96), day) : mix(vec3(0.03, 0.04, 0.06), vec3(0.45, 0.42, 0.38), day);
        float vw = smoothstep(0.0032, 0.0018, abs(abs(dv.x) - 0.006)) * smoothstep(0.0038, 0.0020, abs(dv.y));
        vc += vec3(1.0, 0.78, 0.40) * vw * 1.35 * (1.0 - 0.45 * day);
        col = mix(col, vc, clamp(max(vWall, vRoof), 0.0, 1.0));
      }
      col += vec3(1.0, 0.72, 0.32) * exp(-dot(dv, dv) / 0.0012) * 0.14 * (1.0 - 0.5 * day);
    }

    // Hero foreground A-Frame Alpine Timber Chalet (right-center lakeside, like Photo 1!) with chimney woodsmoke
    {
      vec2 dc = (uv - cabUv) * vec2(aspect, 1.0);
      // Curling translucent chimney woodsmoke drifting softly upward
      vec2 smP = dc - vec2(0.036, -0.068);
      if (smP.y < 0.0 && smP.y > -0.14 && abs(smP.x) < 0.06) {
        float sy = -smP.y;
        float sway = 0.014 * sin(sy * 35.0 - ph * 0.85) + sy * 0.16;
        float smW = 0.006 + sy * 0.22;
        float smoke = exp(-pow((smP.x - sway) / smW, 2.0)) * smoothstep(0.14, 0.01, sy) * (0.55 + 0.45 * fbm2(vec2(smP.x * 28.0, sy * 24.0 + ph * 0.45)));
        col += mix(vec3(0.42, 0.48, 0.58), vec3(0.88, 0.90, 0.92), day) * smoke * 0.22;
      }
      // Interactive Christmas Chimney Ember Puff: tapping the glowing chimney lifts golden embers into the snowfall!
      if (uWishTap.w > 1.5 && uWishTap.z > 0.0 && uWishTap.z < 4.2 && smP.y < 0.02 && smP.y > -0.22 && abs(smP.x) < 0.10) {
        float et = uWishTap.z / 4.2;
        float eEnv = smoothstep(0.0, 0.08, et) * pow(max(0.0, 1.0 - et), 1.5);
        for (int em = 0; em < 12; em++) {
          float fe = float(em);
          float rise = et * (0.09 + 0.08 * h21(vec2(fe, 3.1)));
          float driftX = (h21(vec2(fe, 8.4)) - 0.5) * 0.055 * et + 0.014 * sin(et * 9.0 + fe * 1.7);
          vec2 ep = smP - vec2(driftX, -rise);
          float twk = 0.65 + 0.35 * sin(ph * 6.0 + fe * 2.5);
          col += mix(vec3(1.0, 0.82, 0.38), vec3(1.0, 0.48, 0.22), h21(vec2(fe, 14.2))) * exp(-dot(ep, ep) / 0.000014) * 1.45 * twk * eEnv;
        }
      }
      float hearth = 0.88 + 0.12 * sin(ph * 1.5 + sin(ph * 3.1)) + 0.22 * en;
      // Dark stone chimney on right roof slope
      float chim = smoothstep(0.006, 0.004, abs(dc.x - 0.034)) * step(-0.068, dc.y) * step(dc.y, -0.032);
      col = mix(col, vec3(0.025, 0.028, 0.036), chim);
      // Steep A-frame chalet body & snow-covered pitched roof
      float halfW = 0.056;
      float roofY = -0.072 + abs(dc.x) * 1.08;
      float inChalet = smoothstep(halfW + 0.002, halfW - 0.002, abs(dc.x)) * step(roofY, dc.y) * step(dc.y, 0.036);
      float inSnowRoof = smoothstep(halfW + 0.010, halfW + 0.004, abs(dc.x)) * smoothstep(0.0085, 0.002, abs(dc.y - (roofY - 0.004)));
      if (inChalet > 0.01) {
        vec3 wallCol = mix(vec3(0.024, 0.028, 0.038), vec3(0.24, 0.20, 0.18), day);
        // Panoramic lower living-room glass doors + warm upper triangular gable window (like Photo 1!)
        float lowWin = smoothstep(0.036, 0.032, abs(dc.x)) * smoothstep(0.002, 0.006, dc.y) * smoothstep(0.034, 0.030, dc.y);
        float upWin  = smoothstep(0.017, 0.014, abs(dc.x)) * step(roofY + 0.012, dc.y) * smoothstep(-0.006, -0.010, dc.y);
        float mul    = exp(-pow(dc.x / 0.0022, 2.0)) + exp(-pow((abs(dc.x) - 0.018) / 0.0018, 2.0)) * lowWin;
        float winGlow = max(lowWin, upWin) * (1.0 - clamp(mul, 0.0, 0.85));
        wallCol = mix(wallCol, vec3(1.0, 0.72, 0.30) * hearth * 1.35, winGlow);
        col = mix(col, wallCol, inChalet);
      }
      col = mix(col, mix(vec3(0.45, 0.56, 0.74), vec3(0.95, 0.96, 0.98), day), inSnowRoof * 0.92);
      // Warm amber hearth light spilling onto the snowy chalet deck
      col += vec3(1.0, 0.66, 0.26) * exp(-dot(dc * vec2(0.85, 1.4), dc * vec2(0.85, 1.4)) / 0.0065) * 0.34 * hearth * (1.0 - 0.45 * day);
    }
  } else {
    // Dark frozen alpine lake reflecting the glowing chalet hearth, alpine village & illuminated ski run
    float dy = uv.y - lk;
    float iceTex = fbm2(vec2(cx * 14.0, dy * 34.0));
    vec3 iceN = mix(vec3(0.014, 0.026, 0.056), vec3(0.042, 0.070, 0.120), exp(-dy * 2.8) * (0.68 + 0.32 * iceTex));
    vec3 iceD = mix(vec3(0.50, 0.58, 0.68), vec3(0.76, 0.80, 0.86), exp(-dy * 2.2));
    col = mix(iceN, iceD, day);
    float hearth = 0.88 + 0.12 * sin(ph * 1.5) + 0.22 * en;
    // Warm chalet hearth reflection vertically across the frozen ice
    float hRef = exp(-pow(((uv.x - cabUv.x) * aspect) / (0.048 + dy * 0.18), 2.0)) * exp(-dy * 3.0) * (0.72 + 0.28 * iceTex);
    col += vec3(1.0, 0.68, 0.28) * hRef * 0.72 * hearth * (1.0 - 0.45 * day);
    // Distant alpine village & cool ice-blue ski-slope reflection on the left-center ice
    float vRef = exp(-pow(((uv.x - 0.37) * aspect) / (0.095 + dy * 0.22), 2.0)) * exp(-dy * 3.8) * (0.7 + 0.3 * iceTex);
    col += mix(vec3(0.45, 0.72, 1.0), vec3(1.0, 0.78, 0.42), 0.45) * vRef * 0.36 * (1.0 - 0.45 * day);
  }

  // Weightless snowfall drifting slowly past in 3 parallax depths
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    float sc = 11.0 + fl * 9.0;
    float spd = 0.055 + (2.0 - fl) * 0.032;
    vec2 sp = vec2(uv.x * aspect, uv.y) * sc;
    sp.y -= ph * spd * sc * 0.18;
    sp.x += sin(uv.y * (3.5 + fl) + ph * (0.28 + 0.08 * fl) + fl * 2.1) * (0.55 - 0.12 * fl);
    vec2 id = floor(sp); vec2 f = fract(sp) - 0.5;
    float h = h21(id + vec2(fl * 17.3, 4.9));
    vec2 off = (vec2(h21(id + 2.3), h21(id + 8.7)) - 0.5) * 0.62;
    float dFlake = length(f - off);
    float rad = 0.11 - fl * 0.022;
    float flake = smoothstep(rad, rad * 0.25, dFlake) * step(0.68 + fl * 0.05, h);
    vec3 fCol = mix(vec3(0.88, 0.93, 1.0), vec3(1.0, 0.90, 0.72), smoothstep(0.35, 0.05, length((uv - cabUv) * vec2(aspect, 1.0))));
    col += fCol * flake * (0.52 - fl * 0.11) * (0.85 + 0.25 * en);
  }
  return col;
}`, 'alpineCabin'],
  30: [`// Helpers for 30 Rain on Penthouse Glass:
// 2-minute Lissajous 3-plane parallax (0.55x distant harbour/mountains/Moon/planes, 1.4x near tower & bokeh, 1.0x glass)
// + 42-orb 3-focal-depth bokeh with aperture-rim brightening + true convex optical "in-drop" clarity.
vec3 penthouseBackdrop(vec2 uv, float aspect, float ph, float en, float day, float clarity) {
  // Exact non-repeating 2-minute figure-eight Lissajous drift (freezes cleanly when uMotion = 0)
  float panX = 0.16 * sin(ph * 0.055);
  float panY = 0.052 * sin(ph * 0.037);

  // PLANE 2 (0.55x parallax): Distant harbour skyline, coastal mountains, Earth's live real-phase Moon & blurred aircraft
  vec2 dUv = uv + vec2(panX * 0.55, panY * 0.55);
  float wl = 0.63;
  vec3 bgN = mix(vec3(0.010, 0.016, 0.036), vec3(0.042, 0.062, 0.115), smoothstep(0.05, 0.78, dUv.y));
  vec3 bgD = mix(vec3(0.38, 0.45, 0.54), vec3(0.62, 0.58, 0.54), smoothstep(0.05, 0.78, dUv.y));
  vec3 col = mix(bgN, bgD, day);
  // Warm golden-amber atmospheric mist over distant harbour horizon
  col += mix(vec3(0.20, 0.14, 0.08), vec3(0.28, 0.23, 0.18), day) * exp(-pow((dUv.y - wl) / 0.21, 2.0)) * 0.68;

  // The shoreline is a soft haze, not a cut: the dark land fades into the lit water over a thin band (a hard edge here showed as a seam on tall screens)
  float shore = smoothstep(wl - 0.045, wl + 0.015, dUv.y);
  if (dUv.y < wl + 0.015) {
    // Live Moon + seasonal constellation softly refracted through upper rain pane
    col += celestialSky(dUv, aspect, day, vec2(clamp(0.44 + uAstro.w * 0.22, 0.24, 0.62), 0.20), vec2(clamp(0.66 + uAstro.z * 0.20, 0.44, 0.80), 0.20), 0.034, mix(0.76, 1.0, clarity));
    // Two soft blurred aircraft gliding across the distant twilight sky (sharper inside raindrops!)
    for (int a = 0; a < 2; a++) {
      float fa = float(a);
      float ap = localTurn(fa, 2.0);
      float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
      vec2 apPos = fa < 0.5 ? vec2(mix(0.06, 0.88, ap), mix(0.24, 0.33, ap)) : vec2(mix(0.90, 0.10, ap), mix(0.18, 0.26, ap));
      vec2 dap = (dUv - apPos) * vec2(aspect, 1.0);
      float blurR = mix(0.0115, 0.0046, clarity);
      col += (vec3(1.0, 0.90, 0.72) * exp(-dot(dap, dap) / (blurR * blurR)) * mix(0.58, 0.95, clarity)
            + vec3(1.0, 0.30, 0.24) * exp(-dot(dap - vec2(-0.010, 0.0), dap - vec2(-0.010, 0.0)) / (blurR * blurR)) * 0.45 * (0.5 + 0.5 * sin(ph * 1.8 + fa * 3.0))) * apFade * (1.0 - 0.5 * day);
    }
    // Coastal mountain silhouette behind the harbour
    float mtn = wl - (0.095 + 0.050 * sin(dUv.x * 5.2 + 0.4) + 0.026 * cos(dUv.x * 11.4 - 1.0));
    float mEdge = mix(0.028, 0.009, clarity);
    float inMtn = smoothstep(mtn - mEdge, mtn + mEdge, dUv.y);
    col = mix(col, mix(vec3(0.015, 0.022, 0.044), vec3(0.32, 0.36, 0.42), day), inMtn * 0.80 * (1.0 - shore));
    // Distant misty harbour skyline towers (sharpened inside raindrops!)
    float sbw = 0.052;
    float sid = floor(dUv.x / sbw);
    float sh = h21(vec2(sid, 4.3));
    float sTop = wl - (0.04 + 0.13 * sh);
    float sEdge = mix(0.020, 0.006, clarity);
    float inSkyB = smoothstep(sTop - sEdge, sTop + sEdge, dUv.y);
    col = mix(col, mix(vec3(0.018, 0.028, 0.052), vec3(0.30, 0.34, 0.40), day), inSkyB * 0.68 * (1.0 - shore));
  }
  if (dUv.y > wl - 0.045) {
    // Shimmering harbour water reflections below wl
    float dy = max(dUv.y - wl, 0.0);
    float rip = sin(dy * 95.0 - ph * 1.1 + dUv.x * 18.0) * 0.012;
    float refBands = exp(-pow(sin((dUv.x + rip) * 19.0), 2.0) * mix(4.0, 8.0, clarity)) * exp(-dy * 3.6);
    col += mix(vec3(1.0, 0.78, 0.42), vec3(0.45, 0.76, 1.0), 0.35 + 0.35 * sin(dUv.x * 12.0)) * refBands * mix(0.24, 0.36, clarity) * (1.0 - 0.5 * day) * shore;
  }

  // Focal Depth 1 (16 tiny crisp distant harbour lights riding Plane 2 at 0.55x parallax)
  vec2 pFar = vec2((dUv.x - 0.5) * aspect, dUv.y);
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    float hx = h21(vec2(fi, 21.3));
    float hy = h21(vec2(fi, 24.7));
    float hc = h21(vec2(fi, 29.1));
    vec2 ctr = vec2((hx - 0.5) * aspect * 1.42, 0.50 + hy * 0.24);
    float rad = mix(0.014, 0.0085, clarity);
    float d = length(pFar - ctr);
    float disc = smoothstep(rad, rad * 0.45, d);
    vec3 fCol = hc < 0.55 ? vec3(1.0, 0.82, 0.48) : (hc < 0.85 ? vec3(0.46, 0.78, 1.0) : vec3(1.0, 0.48, 0.38));
    col += fCol * disc * mix(0.22, 0.42, clarity) * (0.8 + 0.2 * sin(ph * 0.4 + fi)) * (1.0 - 0.45 * day);
  }

  // PLANE 1 (1.4x parallax): Dark glass skyscraper RIGHT ACROSS THE STREET (Concept A, right edge)
  vec2 nUv = uv + vec2(panX * 1.40, panY * 1.25);
  {
    float tx = nUv.x - 0.83;
    float tEdge = mix(0.036, 0.012, clarity);
    float inTow = smoothstep(0.18 + tEdge, 0.15, abs(tx)) * smoothstep(0.03, 0.08, nUv.y);
    if (inTow > 0.01) {
      vec3 towCol = mix(vec3(0.014, 0.022, 0.040), vec3(0.26, 0.30, 0.36), day);
      float vRib = exp(-pow((abs(tx) - 0.115) / mix(0.016, 0.007, clarity), 2.0)) + exp(-pow((tx + 0.025) / mix(0.014, 0.006, clarity), 2.0)) * 0.65;
      towCol += vec3(0.24, 0.58, 0.96) * vRib * mix(0.28, 0.44, clarity) * (1.0 - 0.45 * day);
      // Warm champagne-gold illuminated office floor bands — soft through frosted glass, sharply resolved inside raindrops!
      vec2 wg = vec2((tx + 0.16) * 26.0, nUv.y * 24.0);
      vec2 wi = floor(wg), wf = fract(wg) - 0.5;
      float wh = h21(wi + 6.7);
      float softW = mix(6.5, 22.0, clarity);
      float win = exp(-(wf.x * wf.x * softW + wf.y * wf.y * (softW * 1.5))) * step(0.36, wh) * (0.65 + 0.35 * sin(ph * 0.14 + wh * 28.0));
      towCol += mix(vec3(1.0, 0.80, 0.46), vec3(0.66, 0.88, 1.0), step(0.80, wh)) * win * mix(0.52, 0.88, clarity) * (1.0 + 0.25 * en) * (1.0 - 0.48 * day);
      col = mix(col, towCol, inTow * 0.86);
    }
  }

  // Concept C: Gliding golden headlights & ruby taillights along the wet waterfront boulevard below
  {
    float stY = 0.79;
    float stBlur = mix(0.024, 0.012, clarity);
    float c1 = exp(-pow((nUv.y - stY) / stBlur, 2.0)) * exp(-pow((fract(nUv.x * 0.85 - ph * 0.036) - 0.5) / mix(0.11, 0.065, clarity), 2.0));
    float c2 = exp(-pow((nUv.y - (stY + 0.048)) / stBlur, 2.0)) * exp(-pow((fract(nUv.x * 0.72 + ph * 0.028 + 0.42) - 0.5) / mix(0.10, 0.060, clarity), 2.0));
    float c3 = exp(-pow((nUv.y - (stY + 0.022)) / stBlur, 2.0)) * exp(-pow((fract(nUv.x * 1.05 - ph * 0.044 + 0.65) - 0.5) / mix(0.09, 0.055, clarity), 2.0));
    col += (vec3(1.0, 0.92, 0.74) * (c1 * 0.44 + c3 * 0.32) + vec3(0.98, 0.30, 0.26) * c2 * 0.38) * mix(1.0, 1.32, clarity) * (1.0 - 0.5 * day);
  }

  // Focal Depth 2 (18 medium gold/sapphire/rose/amber city bokeh discs at 1.30x parallax)
  vec2 pMid = vec2(((uv.x + panX * 1.30) - 0.5) * aspect, uv.y + panY * 1.15);
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    float hx = h21(vec2(fi, 1.37));
    float hy = h21(vec2(fi, 4.91));
    float hr = h21(vec2(fi, 8.23));
    float hc = h21(vec2(fi, 12.7));
    vec2 ctr = vec2((hx - 0.5) * aspect * 1.62 + 0.015 * sin(ph * 0.09 + fi), 0.32 + hy * 0.62);
    float rad = (0.028 + hr * 0.034) * mix(1.0, 0.78, clarity);
    float d = length(pMid - ctr);
    // Soft optical aperture-rim brightening around each circular bokeh disc
    float disc = smoothstep(rad, rad * 0.78, d) * (0.58 + 0.42 * smoothstep(rad * 0.46, rad * 0.88, d));
    float breath = 0.76 + 0.24 * sin(ph * (0.24 + 0.30 * hr) + fi * 2.4) + 0.18 * en;
    vec3 bCol = hc < 0.42 ? vec3(1.0, 0.78, 0.40) : (hc < 0.68 ? vec3(0.36, 0.72, 1.0) : (hc < 0.84 ? vec3(1.0, 0.56, 0.34) : vec3(0.95, 0.52, 0.72)));
    col += bCol * disc * (0.24 + 0.14 * hr) * mix(1.0, 1.24, clarity) * breath * (1.0 - 0.45 * day);
  }

  // Focal Depth 3 (8 huge velvety foreground aperture-rim bokeh orbs at 1.48x parallax drifting gently in & out of frame!)
  vec2 pNear = vec2(((uv.x + panX * 1.48) - 0.5) * aspect, uv.y + panY * 1.35);
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    float hx = h21(vec2(fi, 41.3));
    float hy = h21(vec2(fi, 47.9));
    float hr = h21(vec2(fi, 53.1));
    float hc = h21(vec2(fi, 59.7));
    vec2 ctr = vec2((hx - 0.5) * aspect * 1.75 + 0.022 * sin(ph * 0.07 + fi * 1.7), 0.28 + hy * 0.66);
    float rad = (0.078 + hr * 0.068) * mix(1.0, 0.82, clarity);
    float d = length(pNear - ctr);
    float rim = smoothstep(rad * 0.55, rad * 0.90, d) * smoothstep(rad, rad * 0.82, d);
    float disc = smoothstep(rad, rad * 0.76, d) * 0.52 + rim * 0.58;
    float breath = 0.72 + 0.28 * sin(ph * (0.18 + 0.22 * hr) + fi * 3.1) + 0.20 * en;
    vec3 bCol = hc < 0.45 ? vec3(1.0, 0.80, 0.42) : (hc < 0.72 ? vec3(0.38, 0.74, 1.0) : (hc < 0.88 ? vec3(1.0, 0.58, 0.36) : vec3(0.96, 0.54, 0.74)));
    col += bCol * disc * (0.20 + 0.14 * hr) * breath * (1.0 - 0.45 * day);
  }

  // Frosted condensation veil outside the raindrops (lifts completely inside each convex water droplet!)
  vec3 mistVeil = mix(vec3(0.024, 0.034, 0.056), vec3(0.52, 0.50, 0.48), day);
  col = mix(mix(col, mistVeil, 0.20), col * 1.12, clarity);
  return col;
}

vec3 rainDropLayer(vec2 uv, float aspect, float ph, float cols, float speed, float seed) {
  vec2 g = vec2(uv.x * aspect * cols, uv.y * cols * 0.42);
  float colH = h21(vec2(floor(g.x), seed));
  float t = ph * speed * (0.75 + 0.5 * colH) + colH * 19.0;
  float slip = t + 0.34 * sin(t + 0.5 * sin(t));
  g.y -= slip * 0.45 + colH * 5.0;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float hc = h21(id + seed * 3.1);
  float present = step(mix(0.44, 0.12, uWeather.x), hc);
  float wig = 0.18 * sin(uv.y * 12.0 + colH * 30.0) * cos(uv.y * 6.0 + colH * 12.0);
  float dropY = 0.22 * sin(t * 0.65 + hc * 20.0);
  vec2 dp = vec2((f.x - wig * 0.6) * 0.90, (f.y - dropY) * 1.45);
  float r = length(dp);
  float cellGuard = smoothstep(0.50, 0.40, abs(f.x)) * smoothstep(0.50, 0.40, abs(f.y));
  float mainDrop = smoothstep(0.24, 0.05, r) * present * cellGuard;
  vec2 norm = -dp * mainDrop * 3.8;
  vec2 tr = vec2((f.x - wig * 0.6) * 1.05, fract(f.y * 5.0) - 0.5);
  float above = smoothstep(dropY + 0.04, dropY - 0.08, f.y) * smoothstep(-0.46, -0.04, f.y);
  float trailDrop = smoothstep(0.19, 0.04, length(tr)) * above * present * cellGuard * 0.68;
  norm += -tr * trailDrop * 1.9;
  float wetStreak = smoothstep(0.09, 0.015, abs(f.x - wig * 0.6)) * above * present * cellGuard * 0.12;
  return vec3(norm, clamp(mainDrop + trailDrop + wetStreak, 0.0, 1.0));
}

// 30 Rain on Penthouse Glass: Plane 0 (1x glass gaze drift) over Plane 1 (1.4x tower & bokeh) & Plane 2 (0.55x harbour/Moon/planes)
vec3 penthouseRain(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Subtle Plane 0 gaze shift across the large glass windowpane
  vec2 gUv = uv + vec2(0.032 * sin(ph * 0.055), 0.012 * sin(ph * 0.037));
  vec3 d1 = rainDropLayer(gUv, aspect, ph, 5.8, 0.50, 1.7);
  vec3 d2 = rainDropLayer(gUv + vec2(0.19, 0.07), aspect, ph, 10.8, 0.35, 7.3);
  vec2 mg = vec2(gUv.x * aspect, gUv.y) * 32.0;
  vec2 mi = floor(mg); vec2 mf = fract(mg) - 0.5;
  float mh = h21(mi + 11.4);
  vec2 mOff = (vec2(h21(mi + 3.1), h21(mi + 6.7)) - 0.5) * 0.42;
  vec2 md = mf - mOff;
  float mistDrop = smoothstep(0.19, 0.05, length(md)) * step(0.45, mh) * 0.55;
  vec2 totalNorm = d1.xy * 0.80 + d2.xy * 0.54 - md * mistDrop * 1.15;
  float dropMask = clamp(d1.z + d2.z * 0.78 + mistDrop * 0.60, 0.0, 1.0);
  // True convex optical lens effect: inside each raindrop the refracted skyline & lights sharpen & brighten cleanly!
  vec3 col = penthouseBackdrop(uv - totalNorm * 0.062, aspect, ph, en, day, dropMask);
  vec3 N = normalize(vec3(totalNorm * 1.35, 0.84));
  float upperShade = clamp(dot(N, normalize(vec3(-0.20, -0.78, 0.55))), 0.0, 1.0);
  float lowerSpec = pow(clamp(dot(N, normalize(vec3(0.24, 0.78, 0.58))), 0.0, 1.0), 10.0);
  float rimGlint = smoothstep(0.12, 0.55, length(totalNorm)) * dropMask;
  col *= (1.0 - upperShade * dropMask * 0.22) * (1.0 + dropMask * 0.14);
  col += mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.86, 0.62), 0.42) * (lowerSpec * 0.68 + rimGlint * (0.16 + 0.35 * uWeather.w)) * dropMask * (0.78 + 0.22 * en + 0.35 * uWeather.w);
  return col;
}`, 'penthouseRain'],
  31: [`float ntBell(float u, float c, float w) {
  float d = abs(u - c);
  d = min(d, 1.0 - d);
  return smoothstep(w, w * 0.35, d);
}
vec3 nightTrain(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float hz = 0.60;
  float cx = (uv.x - 0.5) * aspect;
  // Unhurried, deeply mesmerizing sleeper-train speed (~3.5x slower than before!)
  float scroll = ph * 0.068;
  // Endless 270-second (4.5-minute) seamless 5-chapter panoramic voyage:
  // 1) Countryside & Villages -> 2) Ocean & Lighthouse + Ships -> 3) 2049 Metropolis (Approaching -> Passing -> Receding Geisha & Pyramid) -> 4) Snow-Covered Alpine Mountains & Ski Valley -> 5) Pine Forest & Desert Mesas -> loops seamlessly!
  float jU = fract(ph / 270.0 + 0.03);
  float wCountry = ntBell(jU, 0.08, 0.14);
  float wOcean   = ntBell(jU, 0.30, 0.14);
  float wCity    = ntBell(jU, 0.54, 0.16);
  float wAlpine  = ntBell(jU, 0.78, 0.13);
  float wForest  = ntBell(jU, 0.94, 0.10);
  float nightMul = 1.0 - 0.55 * day;

  // Dynamic sky tint that gently breathes with each chapter (indigo country -> deep coastal navy -> warm 2049 amber-cyan city mist -> crisp arctic alpine blue)
  vec3 skyTopN = vec3(0.010, 0.016, 0.036);
  skyTopN = mix(skyTopN, vec3(0.014, 0.022, 0.044), wOcean);
  skyTopN = mix(skyTopN, vec3(0.026, 0.024, 0.042), wCity * 0.75);
  skyTopN = mix(skyTopN, vec3(0.009, 0.018, 0.042), wAlpine);
  vec3 skyBotN = vec3(0.048, 0.072, 0.128);
  skyBotN = mix(skyBotN, vec3(0.042, 0.078, 0.135), wOcean);
  skyBotN = mix(skyBotN, vec3(0.115, 0.084, 0.076), wCity * 0.85);
  skyBotN = mix(skyBotN, vec3(0.052, 0.092, 0.155), wAlpine);
  vec3 skyN = mix(skyTopN, skyBotN, pow(clamp(uv.y / hz, 0.0, 1.0), 1.55));
  vec3 skyD = mix(vec3(0.50, 0.63, 0.78), vec3(0.92, 0.85, 0.75), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
  vec3 col = mix(skyN, skyD, day);

  // Subtle Alpine Aurora Borealis curtains shimmering quietly during the mountain chapter
  if (wAlpine > 0.02 && uv.y < hz && day < 0.6) {
    float aWave = sin(uv.x * 7.5 + ph * 0.11) * 0.045 + sin(uv.x * 13.0 - ph * 0.08) * 0.022;
    float aBand = exp(-pow((uv.y - (0.20 + aWave)) / 0.085, 2.0)) * (0.55 + 0.45 * sin(uv.x * 22.0 + ph * 0.18));
    vec3 aurCol = mix(vec3(0.16, 0.82, 0.62), vec3(0.46, 0.34, 0.86), smoothstep(0.14, 0.28, uv.y));
    col += aurCol * aBand * 0.24 * wAlpine * (1.0 - day * 1.5) * (0.8 + 0.25 * en);
  }

  // Live astronomical Moon + Sun/Moon co-visibility + Santa & Rudolph + Gold Hanabi + Starlink Train + Starship Launch!
  col += celestialSky(uv, aspect, day, vec2(clamp(0.28 + uAstro.w * 0.20, 0.16, 0.44), 0.20), vec2(clamp(0.72 + uAstro.z * 0.20, 0.56, 0.84), 0.21), 0.030, 0.98);
  col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
  col += shootingStar(uv, aspect, ph, day, uAstro2.y);

  // TWO calm high-altitude airliners gliding silently across the night sky in opposite directions
  if (uv.y < hz - 0.08) {
    for (int ai = 0; ai < 2; ai++) {
      float fa = float(ai);
      float ap = localTurn(fa, 3.0);
      float apFade = smoothstep(0.0, 0.08, ap) * smoothstep(1.0, 0.90, ap);
      vec2 apPos = fa < 0.5
        ? vec2(mix(0.95, 0.05, ap), mix(0.15, 0.24, ap))
        : vec2(mix(0.06, 0.94, ap), mix(0.29, 0.18, ap));
      vec2 dap = (uv - apPos) * vec2(aspect, 1.0);
      float dirS = fa < 0.5 ? 1.0 : -1.0;
      float apCore = exp(-dot(dap, dap) / 0.000018);
      float apHalo = exp(-dot(dap, dap) / 0.00018) * 0.34;
      float apNav = exp(-dot(dap - vec2(0.007 * dirS, 0.001), dap - vec2(0.007 * dirS, 0.001)) / 0.000008) * (0.5 + 0.5 * sin(ph * (1.8 + fa * 0.5)));
      float tAlong = dap.x * dirS;
      float apTrail = exp(-pow(dap.y / 0.0020, 2.0)) * smoothstep(0.065, 0.0, tAlong) * step(0.0, tAlong) * 0.18;
      col += (vec3(1.0, 0.92, 0.78) * (apCore + apHalo) + (fa < 0.5 ? vec3(1.0, 0.28, 0.22) : vec3(0.24, 0.92, 0.48)) * apNav * 0.85 + vec3(0.75, 0.84, 0.96) * apTrail) * apFade;
    }
  }

  // =========================================================================
  // CHAPTER 1 & 5: MOONLIT COUNTRYSIDE, ROLLING HILLS, VILLAGES & PINE FORESTS
  // =========================================================================
  float landMask = clamp(wCountry + wForest * 1.1 + (1.0 - clamp(wOcean + wCity + wAlpine, 0.0, 1.0)) * 0.5, 0.0, 1.0);
  if (landMask > 0.01) {
    float hx = cx + scroll * 0.22;
    float hill1 = hz - (0.088 + 0.052 * sin(hx * 1.9 + 0.4) + 0.026 * cos(hx * 4.3 + 1.5)) + (1.0 - landMask) * 0.18;
    float inH1 = smoothstep(hill1 - 0.004, hill1 + 0.004, uv.y) * landMask;
    col = mix(col, mix(vec3(0.020, 0.030, 0.056), vec3(0.35, 0.41, 0.47), day), inH1);
    float vx = cx + scroll * 0.56;
    float pineJ = wForest * 0.018 * abs(sin(vx * 36.0)) * (0.5 + 0.5 * cos(vx * 17.0));
    float hill2 = hz + 0.045 - (0.042 + 0.028 * sin(vx * 3.1 + 2.1) + 0.014 * cos(vx * 7.6) + pineJ) + (1.0 - landMask) * 0.16;
    float inH2 = smoothstep(hill2 - 0.004, hill2 + 0.004, uv.y) * landMask;
    col = mix(col, mix(vec3(0.012, 0.018, 0.032), vec3(0.23, 0.28, 0.32), day), inH2);
    // Warm countryside village windows & quiet station platforms gliding past
    float sec = floor(vx * 1.1);
    float hasVil = step(0.42, h21(vec2(sec, 3.7)));
    if (hasVil > 0.5 && uv.y > hill2 - 0.008 && uv.y < hz + 0.18) {
      vec2 vg = vec2(vx * 48.0, (uv.y - hill2) * 90.0);
      vec2 vi = floor(vg), vf = fract(vg) - 0.5;
      float vh = h21(vi + vec2(sec * 11.0, 6.2));
      float vCluster = smoothstep(0.46, 0.12, abs(fract(vx * 1.1) - 0.5));
      float vWin = exp(-dot(vf, vf) * 24.0) * step(0.60, vh) * vCluster * smoothstep(0.15, 0.02, uv.y - hill2);
      col += vec3(1.0, 0.78, 0.42) * vWin * (0.95 + 0.35 * en) * nightMul * landMask;
    }
    // Distant Desert Mesas & receding highway taillights during Chapter 5 return
    if (wForest > 0.05 && uv.y > hz + 0.06 && uv.y < 0.78) {
      float tailP = fract(vx * 0.45 + 0.3);
      vec2 td = vec2((tailP - 0.5) * 1.6, (uv.y - 0.71) * 9.0);
      float tails = exp(-dot(td, td) / 0.0012) * 0.7 + exp(-dot(td - vec2(0.024, 0.0), td - vec2(0.024, 0.0)) / 0.0012) * 0.7;
      col += vec3(1.0, 0.28, 0.22) * tails * wForest * nightMul;
    }
  }

  // =========================================================================
  // CHAPTER 2: COASTAL OCEAN VIEW — PASSING THE MIDNIGHT LIGHTHOUSE & SHIPS!
  // =========================================================================
  if (wOcean > 0.01) {
    float seaHz = hz + 0.02;
    // Moonlit rolling ocean surface below seaHz
    if (uv.y > seaHz - 0.005) {
      float wd = clamp((uv.y - seaHz) / (0.82 - seaHz), 0.0, 1.0);
      float wx = cx + scroll * (0.28 + wd * 0.75);
      float swell = sin(wx * 9.0 - ph * 0.65 + wd * 18.0) * 0.5 + cos(wx * 15.0 + ph * 0.42 - wd * 26.0) * 0.5;
      vec3 seaCol = mix(vec3(0.010, 0.018, 0.038), vec3(0.022, 0.042, 0.072), 0.5 + 0.5 * swell);
      seaCol = mix(seaCol, vec3(0.22, 0.36, 0.50), day * 0.85);
      // Shimmering vertical moonpath reflection across the coastal waves
      float moonX = (clamp(0.28 + uAstro.w * 0.20, 0.16, 0.44) - 0.5) * aspect;
      float mPath = exp(-pow((cx - moonX) / (0.045 + wd * 0.16), 2.0)) * (0.55 + 0.45 * swell);
      float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
      seaCol += vec3(0.76, 0.86, 1.0) * mPath * (0.14 + 0.36 * illum) * nightMul;
      float seaEdge = smoothstep(seaHz - 0.004, seaHz + 0.005, uv.y);
      col = mix(col, seaCol, seaEdge * wOcean);
    }
    // Gliding headland with tall Midnight Lighthouse & sweeping golden Fresnel beam (passes slowly right -> left!)
    float ocP = clamp((jU - 0.18) / 0.25, 0.0, 1.0);
    float lhX = mix(0.82, -0.78, ocP);
    float lhScale = mix(0.72, 1.08, sin(ocP * 3.14159));
    // Rocky coastal headland under the lighthouse
    float headH = 0.075 * lhScale * exp(-pow((cx - lhX) / (0.18 * lhScale), 2.0));
    float inHead = smoothstep(seaHz + 0.005 - headH, seaHz + 0.009 - headH, uv.y) * smoothstep(seaHz + 0.022, seaHz + 0.006, uv.y);
    col = mix(col, mix(vec3(0.014, 0.018, 0.028), vec3(0.18, 0.20, 0.24), day), inHead * wOcean);
    // Tapered lighthouse tower & warm keeper's cottage
    float baseY = seaHz - headH * 0.72;
    float twH = 0.155 * lhScale;
    float twTop = baseY - twH;
    float twY = clamp((uv.y - twTop) / max(twH, 0.001), 0.0, 1.0);
    float twW = mix(0.0085, 0.0155, twY) * lhScale;
    float inTow = smoothstep(twW + 0.002, twW - 0.001, abs(cx - lhX)) * step(twTop, uv.y) * step(uv.y, baseY + 0.01);
    if (inTow > 0.02) {
      vec3 tCol = mix(vec3(0.06, 0.07, 0.09), vec3(0.78, 0.78, 0.80), day);
      float winDot = exp(-pow((cx - lhX) / (0.003 * lhScale), 2.0)) * (exp(-pow((twY - 0.42) / 0.04, 2.0)) + exp(-pow((twY - 0.74) / 0.04, 2.0)));
      tCol += vec3(1.0, 0.84, 0.48) * winDot * nightMul;
      col = mix(col, tCol, inTow * wOcean);
    }
    // Keeper's cottage right beside the tower with two warm lit windows
    float cotX = lhX + 0.036 * lhScale;
    float inCot = step(abs(cx - cotX), 0.024 * lhScale) * step(baseY - 0.026 * lhScale, uv.y) * step(uv.y, baseY + 0.008);
    if (inCot > 0.5) {
      vec3 cCol = mix(vec3(0.025, 0.030, 0.042), vec3(0.45, 0.46, 0.50), day);
      float cw = exp(-pow((abs(cx - cotX) - 0.009 * lhScale) / (0.0038 * lhScale), 2.0)) * exp(-pow((uv.y - (baseY - 0.012 * lhScale)) / (0.0045 * lhScale), 2.0));
      cCol += vec3(1.0, 0.82, 0.44) * cw * 1.2 * nightMul;
      col = mix(col, cCol, wOcean);
    }
    // Sweeping golden Fresnel lighthouse beam + luminous lantern core!
    vec2 lPos = vec2(lhX, twTop + 0.006 * lhScale);
    vec2 dl = vec2(cx - lPos.x, uv.y - lPos.y);
    float bAng = sin(ph * 0.42) * 0.24;
    float bDir = cos(ph * 0.42) >= 0.0 ? 1.0 : -1.0;
    vec2 bVec = normalize(vec2(bDir * cos(bAng), sin(bAng)));
    float bAlong = dot(dl, bVec);
    float bPerp = abs(dl.x * bVec.y - dl.y * bVec.x);
    if (bAlong > 0.0) {
      float bW = 0.008 * lhScale + bAlong * 0.11;
      float beam = exp(-pow(bPerp / bW, 2.0)) * exp(-bAlong * 2.1) * (0.65 + 0.35 * abs(cos(ph * 0.42)));
      col += vec3(1.0, 0.90, 0.62) * beam * 0.62 * wOcean * nightMul;
    }
    float lantern = exp(-dot(dl, dl) / (0.00018 * lhScale * lhScale)) * 1.65 + exp(-dot(dl, dl) / (0.0014 * lhScale * lhScale)) * 0.45;
    col += vec3(1.0, 0.92, 0.68) * lantern * wOcean * (0.4 + 0.6 * nightMul);
    // Warm lighthouse shimmer reflected vertically in the sea below
    if (uv.y > seaHz) {
      float lr = exp(-pow((cx - lhX) / (0.032 + (uv.y - seaHz) * 0.18), 2.0)) * exp(-(uv.y - seaHz) * 7.0);
      col += vec3(1.0, 0.84, 0.50) * lr * 0.32 * wOcean * nightMul;
    }
    // TWO coastal ships sailing smoothly on the dark sea with red (port) & green (starboard) navigation lights!
    for (int si = 0; si < 2; si++) {
      float fs = float(si);
      float shX = fs < 0.5 ? mix(0.55, -0.68, fract(ocP * 1.15 + 0.12)) : mix(-0.48, 0.64, fract(ocP * 0.95 + 0.35));
      float shY = fs < 0.5 ? seaHz + 0.068 : seaHz + 0.122;
      float scS = fs < 0.5 ? 0.85 : 1.15;
      float inHull = smoothstep(0.026 * scS, 0.018 * scS, abs(cx - shX)) * smoothstep(0.006 * scS, 0.002 * scS, abs(uv.y - shY));
      col = mix(col, vec3(0.012, 0.016, 0.026), inHull * wOcean);
      vec2 dPort = vec2(cx - (shX - 0.014 * scS), uv.y - (shY - 0.005 * scS));
      vec2 dStbd = vec2(cx - (shX + 0.014 * scS), uv.y - (shY - 0.005 * scS));
      vec2 dMast = vec2(cx - shX, uv.y - (shY - 0.013 * scS));
      float rL = exp(-dot(dPort, dPort) / 0.000018) * 1.6 + exp(-dot(dPort, dPort) / 0.00016) * 0.45;
      float gL = exp(-dot(dStbd, dStbd) / 0.000018) * 1.6 + exp(-dot(dStbd, dStbd) / 0.00016) * 0.45;
      float mL = exp(-dot(dMast, dMast) / 0.000012) * 1.25;
      // Soft vertical water reflection ribbons beneath each ship's red/green nav lights
      float refM = smoothstep(shY, shY + 0.008, uv.y) * exp(-(uv.y - shY) * 18.0) * (0.65 + 0.35 * sin(uv.y * 160.0 - ph * 2.5));
      float rRef = exp(-pow((cx - (shX - 0.014 * scS)) / 0.009, 2.0)) * refM * 0.65;
      float gRef = exp(-pow((cx - (shX + 0.014 * scS)) / 0.009, 2.0)) * refM * 0.65;
      col += (vec3(1.0, 0.22, 0.20) * (rL + rRef) + vec3(0.20, 0.98, 0.48) * (gL + gRef) + vec3(1.0, 0.94, 0.78) * mL) * wOcean * nightMul;
    }
  }

  // =========================================================================
  // CHAPTER 3: FUTURE METROPOLIS — APPROACHING -> PASSING -> RECEDING
  // TYRELL PYRAMID & FLOATING SVARA / स्वर GEISHA HOLOGRAM!
  // =========================================================================
  if (wCity > 0.01) {
    // cityP runs 0 -> 1 over the entire city chapter:
    // 0.0..0.45: approaching from the far right (small & misty -> grows larger & closer!)
    // 0.45..0.55: closest pass right outside the train window!
    // 0.55..1.00: receding gracefully into the left-hand mist (shrinks smoothly away!)
    float cityP = clamp((jU - 0.38) / 0.32, 0.0, 1.0);
    float prox = sin(cityP * 3.14159);
    float cScale = mix(0.30, 1.08, pow(max(prox, 0.0), 0.78));
    float mistAmt = mix(0.62, 0.06, pow(max(prox, 0.0), 0.70));
    float baseLine = hz + 0.14;
    // Distant background skyline silhouette scrolling gently across the horizon
    float csx = cx + scroll * 0.36;
    float bIdx = floor(csx * 16.0);
    float bh = 0.07 + 0.22 * pow(h21(vec2(bIdx, 8.3)), 1.45);
    float bTop = baseLine - bh * (0.45 + 0.55 * wCity);
    float inBgTow = step(bTop, uv.y) * step(uv.y, baseLine + 0.04) * wCity;
    if (inBgTow > 0.02) {
      vec3 bgT = mix(vec3(0.016, 0.022, 0.038), vec3(0.30, 0.34, 0.40), day);
      vec2 wg = vec2(csx * 120.0, (uv.y - bTop) * 140.0);
      vec2 wi = floor(wg), wf = fract(wg) - 0.5;
      float wh = h21(wi + bIdx * 5.3);
      float win = exp(-dot(wf, wf) * 28.0) * step(0.64, wh) * smoothstep(0.0, 0.02, uv.y - bTop);
      bgT += mix(vec3(1.0, 0.78, 0.44), vec3(0.38, 0.80, 1.0), step(0.84, wh)) * win * 0.65 * nightMul;
      col = mix(col, bgT, inBgTow * 0.90);
    }

    // MONUMENTAL STEPPED TYRELL PYRAMID — approaches from right, looms huge as we pass, shrinks into left mist!
    float pyrX = mix(0.68, -0.78, cityP);
    float pyrH = 0.34 * cScale;
    float pyrY = clamp((baseLine - uv.y) / max(pyrH, 0.001), 0.0, 1.0);
    float pyrHalfW = mix(0.24, 0.078, pyrY) * cScale;
    float dPyr = abs(cx - pyrX);
    float inPyr = smoothstep(pyrHalfW + 0.003, pyrHalfW - 0.002, dPyr) * step(baseLine - pyrH, uv.y) * step(uv.y, baseLine + 0.03);
    if (inPyr > 0.02) {
      vec3 pCol = mix(vec3(0.022, 0.024, 0.036), vec3(0.32, 0.34, 0.38), day);
      // Iconic stepped buttress ribs & golden micro-window lattice
      float rib = exp(-pow(fract((cx - pyrX) / max(0.034 * cScale, 0.002)) - 0.5, 2.0) * 60.0) * 0.25;
      vec2 pwg = vec2((cx - pyrX) / max(0.0075 * cScale, 0.001), (baseLine - uv.y) / max(0.0085 * cScale, 0.001));
      vec2 pwi = floor(pwg), pwf = fract(pwg) - 0.5;
      float pwh = h21(pwi + 14.2);
      float pWin = exp(-dot(pwf, pwf) * 26.0) * step(0.54, pwh) * (0.72 + 0.28 * sin(ph * 0.22 + pwh * 20.0));
      pCol += vec3(1.0, 0.80, 0.44) * (pWin * 0.72 + rib * 0.45) * nightMul;
      // Warm amber apex beacon glow along the flat crown
      float crown = exp(-pow((uv.y - (baseLine - pyrH)) / (0.006 * cScale), 2.0));
      pCol += vec3(1.0, 0.76, 0.38) * crown * 0.55 * nightMul;
      // Atmospheric depth mist fades the pyramid when far away, clears as we glide right past it!
      vec3 cityMist = mix(vec3(0.075, 0.068, 0.088), vec3(0.62, 0.64, 0.68), day);
      pCol = mix(pCol, cityMist, mistAmt);
      col = mix(col, pCol, inPyr * wCity);
    }

    // FLOATING TRANSLUCENT SVARA / स्वर GEISHA HOLOGRAM — starts small & distant on the right,
    // swells closer and closer as the train glides past downtown, then recedes softly into the left mist!
    float gX = pyrX + 0.31 * cScale;
    float gW = 0.27 * cScale;
    float gH = 0.37 * cScale;
    float gBot = baseLine - 0.055 * cScale;
    float gTop = gBot - gH;
    // Soft cyan-champagne upward projector cone beneath her floating figure
    vec2 emitP = vec2(gX, gBot + 0.045 * cScale);
    if (uv.y < emitP.y && uv.y > gTop) {
      float up = clamp((emitP.y - uv.y) / max(gH, 0.001), 0.0, 1.0);
      float coneW = mix(0.012, 0.14, up) * cScale;
      float cone = exp(-pow((cx - gX) / max(coneW, 0.002), 2.0)) * smoothstep(0.0, 0.15, up) * exp(-up * 2.2);
      col += mix(vec3(0.32, 0.78, 1.0), vec3(1.0, 0.84, 0.48), 0.38) * cone * 0.26 * (1.0 - mistAmt * 0.6) * wCity * nightMul;
    }
    // Futuristic Spinner craft gliding straight THROUGH the floating SVARA Geisha sky hologram!
    float spU = localTurn(2.0, 3.0);
    float spX = spU > 0.0 ? mix(0.76, -0.76, spU) : 9.0; // far off screen when it is not its turn
    float spY = gTop + gH * 0.52 + 0.018 * sin(spU * 6.283);
    vec2 dSp = vec2(cx - spX, uv.y - spY);
    float spDistT = length(dSp);
    float spHull = smoothstep(0.022, 0.016, abs(dSp.x)) * smoothstep(0.008, 0.004, abs(dSp.y));
    col = mix(col, vec3(0.016, 0.022, 0.034), spHull * 0.92 * wCity);
    float spHead = exp(-dot(dSp, dSp) / 0.000045) * 1.65;
    float spTail = exp(-pow(dSp.y / 0.0032, 2.0)) * smoothstep(0.09, 0.0, dSp.x) * step(0.0, dSp.x) * 0.55;
    col += (vec3(0.68, 0.92, 1.0) * spHead + vec3(1.0, 0.42, 0.32) * spTail) * wCity * nightMul;

    float hu = (cx - (gX - gW * 0.5)) / max(gW, 0.001);
    float hv = (uv.y - gTop) / max(gH, 0.001);
    if (hu >= 0.0 && hu <= 1.0 && hv >= 0.0 && hv <= 1.0 && uGeishaReady > 0.5) {
      float fanW = 0.0;
      vec2 gUv = vec2(hu, hv);
      vec3 port = sampleLivingGeisha(vec2(hu, hv), ph, uWeather.w, spDistT, 1.0, fanW, gUv);
      float luma = dot(port, vec3(0.299, 0.587, 0.114));
      float hAlpha = smoothstep(0.035, 0.22, luma);
      float sFade = smoothstep(0.0, 0.08, hu) * smoothstep(1.0, 0.90, hu) * smoothstep(0.0, 0.07, hv) * smoothstep(1.0, 0.80, hv);
      float scan = 0.70 + 0.30 * sin(hv * 220.0 - ph * 1.4);
      vec3 holoCol = port * vec3(1.08, 1.00, 0.92) + vec3(0.22, 0.72, 0.96) * (0.12 + 0.15 * mistAmt);
      holoCol *= (1.0 + fanW * (0.20 + 0.18 * en));
      float partH = 1.0;
      if (spDistT < 0.14) {
        float ring = exp(-pow((spDistT - 0.036) / 0.015, 2.0));
        partH = 1.0 - 0.42 * exp(-spDistT * spDistT / 0.0011);
        holoCol += mix(vec3(0.32, 0.92, 1.0), vec3(1.0, 0.80, 0.46), 0.45) * ring * 1.25;
      }
      float vis = hAlpha * sFade * partH * (0.82 - mistAmt * 0.48) * wCity * (1.0 - 0.35 * day);
      float bgKeep = mix(0.40, 0.76, exp(-spDistT * 8.0));
      col = mix(col, col * bgKeep + holoCol * scan * 1.18, clamp(vis, 0.0, 0.90));
    }
  }

  // =========================================================================
  // CHAPTER 4: SNOW-COVERED ALPINE MOUNTAINS, SKI SLOPE & GLOWING CHALET!
  // =========================================================================
  if (wAlpine > 0.01) {
    float mx = cx + scroll * 0.24;
    // Tall jagged snow-dusted peaks in the distance
    float pk1 = hz - (0.22 * abs(sin(mx * 1.65 + 0.7)) + 0.085 * abs(sin(mx * 4.1 - 0.3)) + 0.028 * abs(sin(mx * 9.5))) + (1.0 - wAlpine) * 0.24;
    float inPk1 = smoothstep(pk1 - 0.004, pk1 + 0.004, uv.y) * wAlpine;
    if (inPk1 > 0.01) {
      float snowLine = smoothstep(0.14, 0.02, uv.y - pk1);
      vec3 rockN = vec3(0.022, 0.034, 0.062);
      vec3 snowN = vec3(0.24, 0.32, 0.46);
      vec3 mtCol = mix(mix(rockN, snowN, snowLine * 0.85), mix(vec3(0.36, 0.42, 0.50), vec3(0.92, 0.95, 0.98), snowLine), day);
      col = mix(col, mtCol, inPk1);
    }
    // Mid-ground snow slope with illuminated night-skiing trail, carving skier dots & moving lift lights!
    float sxM = cx + scroll * 0.48;
    float slopeY = hz + 0.05 - (0.095 + 0.065 * sin(sxM * 1.9 + 1.4) + 0.024 * cos(sxM * 5.2)) + (1.0 - wAlpine) * 0.20;
    float inSlope = smoothstep(slopeY - 0.004, slopeY + 0.004, uv.y) * wAlpine;
    if (inSlope > 0.01) {
      vec3 slCol = mix(vec3(0.045, 0.072, 0.125), vec3(0.76, 0.82, 0.90), day);
      col = mix(col, slCol, inSlope);
    }
    // Illuminated ski-run ribbon + glowing carving skiers & ski-lift chairs sliding smoothly past!
    float alpP = clamp((jU - 0.66) / 0.24, 0.0, 1.0);
    float skiCtrX = mix(0.62, -0.64, alpP);
    float runU = clamp((cx - (skiCtrX - 0.16)) / 0.32, 0.0, 1.0);
    float runY = mix(hz - 0.10, hz + 0.07, runU) + 0.016 * sin(runU * 7.0);
    float inRun = exp(-pow((uv.y - runY) / 0.018, 2.0)) * smoothstep(0.0, 0.08, runU) * smoothstep(1.0, 0.92, runU);
    col += vec3(0.55, 0.82, 1.0) * inRun * 0.28 * wAlpine * nightMul;
    for (int sk = 0; sk < 4; sk++) {
      float fsk = float(sk);
      float sku = fract(ph * 0.048 + fsk * 0.25);
      float skx = mix(skiCtrX - 0.14, skiCtrX + 0.14, sku) + 0.012 * sin(sku * 18.0 + fsk * 2.0);
      float sky = mix(hz - 0.095, hz + 0.065, sku);
      vec2 dSk = vec2(cx - skx, uv.y - sky);
      col += vec3(1.0, 0.86, 0.56) * exp(-dot(dSk, dSk) / 0.000018) * 1.15 * wAlpine * nightMul;
    }
    // Cozy glowing A-frame Alpine Chalet nestled in the valley with curling woodsmoke
    float chX = skiCtrX + 0.22;
    float chBase = hz + 0.095;
    float roofH = 0.048 * clamp(1.0 - abs(cx - chX) / 0.042, 0.0, 1.0);
    float inCh = step(abs(cx - chX), 0.040) * step(chBase - roofH - 0.016, uv.y) * step(uv.y, chBase);
    if (inCh > 0.5) {
      vec3 chC = mix(vec3(0.020, 0.022, 0.032), vec3(0.32, 0.26, 0.22), day);
      float chWin = exp(-pow((cx - chX) / 0.014, 2.0)) * exp(-pow((uv.y - (chBase - 0.016)) / 0.011, 2.0));
      chC += vec3(1.0, 0.72, 0.30) * chWin * 1.45 * nightMul;
      col = mix(col, chC, wAlpine);
    }
    // Weightless diagonal snowflakes drifting gently past the cabin glass during the mountain chapter!
    for (int sn = 0; sn < 2; sn++) {
      float fsn = float(sn);
      vec2 sg = vec2((uv.x + ph * (0.045 + fsn * 0.025)) * (26.0 + fsn * 16.0), (uv.y - ph * (0.06 + fsn * 0.03)) * (18.0 + fsn * 10.0));
      vec2 si = floor(sg), sf = fract(sg) - 0.5;
      float sh = h21(si + fsn * 37.0);
      float flk = exp(-dot(sf, sf) * 42.0) * step(0.82 - 0.14 * uWeather.x, sh);
      col += vec3(0.92, 0.96, 1.0) * flk * (0.48 - fsn * 0.14) * wAlpine;
    }
  }

  // =========================================================================
  // FOREGROUND EMBANKMENT + SLOW TELEGRAPH POLES & TRUE SAGGING CATENARY WIRES
  // (Smoothly ducks into a low viaduct rail during Ocean & Downtown Metropolis so nothing blocks Lighthouse or Geisha!)
  // =========================================================================
  float emb = 0.81 + 0.016 * sin((cx + scroll * 1.4) * 4.5) * (1.0 - max(wOcean, wCity) * 0.8);
  col = mix(col, mix(vec3(0.008, 0.011, 0.018), vec3(0.12, 0.14, 0.17), day), smoothstep(emb - 0.006, emb + 0.006, uv.y));

  float poleVis = clamp(1.0 - max(wOcean * 0.82, wCity * 0.88), 0.10, 1.0);
  if (poleVis > 0.12) {
    float px = cx + scroll * 1.55;
    float poleFreq = 0.58;
    float poleCell = fract(px * poleFreq);
    float distToPole = min(poleCell, 1.0 - poleCell) / poleFreq;
    float poleTopY = mix(0.74, 0.37, poleVis);
    float inPole = smoothstep(0.011, 0.0045, distToPole) * step(poleTopY, uv.y);
    float arm1 = smoothstep(0.040, 0.032, distToPole) * smoothstep(0.0052, 0.0022, abs(uv.y - (poleTopY + 0.030))) * smoothstep(0.4, 0.7, poleVis);
    float arm2 = smoothstep(0.034, 0.026, distToPole) * smoothstep(0.0052, 0.0022, abs(uv.y - (poleTopY + 0.088))) * smoothstep(0.4, 0.7, poleVis);
    col = mix(col, vec3(0.010, 0.012, 0.020), clamp(max(inPole, max(arm1, arm2)), 0.0, 1.0) * 0.92 * poleVis);
    // True gravity-sagging catenary wires pinned at every pole (droop = 0 at poles, maximum downward sag mid-span!)
    float droop = 4.0 * poleCell * (1.0 - poleCell);
    float w1Y = (poleTopY + 0.030) + 0.062 * droop * poleVis;
    float w2Y = (poleTopY + 0.088) + 0.072 * droop * poleVis;
    float w1 = exp(-pow((uv.y - w1Y) / 0.0021, 2.0));
    float w2 = exp(-pow((uv.y - w2Y) / 0.0021, 2.0)) * smoothstep(0.35, 0.75, poleVis);
    col = mix(col, mix(vec3(0.16, 0.21, 0.30), vec3(0.20, 0.22, 0.26), day), clamp(w1 + w2 * 0.85, 0.0, 1.0) * 0.62 * poleVis);
  }

  // Subtle diagonal cabin glass sheen + calm sleeper-window frame
  float sheen = exp(-pow((uv.x * 0.7 - uv.y + 0.28) / 0.16, 2.0)) * 0.030;
  col += vec3(0.75, 0.82, 0.95) * sheen;
  vec2 edge = abs(uv - 0.5) * 2.0;
  float frame = smoothstep(0.89, 1.02, max(edge.x, edge.y));
  col *= (1.0 - frame * 0.58);
  return col;
}`, 'nightTrain'],
  32: [`// Minimal SDF segment & architectural TESLA solar-roof monogram for Daytime Giga Texas aerial vista
float gigaSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}
float gigaTesla(vec2 q) {
  if (abs(q.x) > 1.02 || abs(q.y) > 0.72) return 0.0;
  float d = 1e5;
  // T
  d = min(d, gigaSeg(q, vec2(-0.88, 0.48), vec2(-0.64, 0.48)));
  d = min(d, gigaSeg(q, vec2(-0.76, 0.48), vec2(-0.76, -0.48)));
  // E
  d = min(d, gigaSeg(q, vec2(-0.48, 0.48), vec2(-0.48, -0.48)));
  d = min(d, gigaSeg(q, vec2(-0.48, 0.48), vec2(-0.26, 0.48)));
  d = min(d, gigaSeg(q, vec2(-0.48, 0.02), vec2(-0.30, 0.02)));
  d = min(d, gigaSeg(q, vec2(-0.48, -0.48), vec2(-0.26, -0.48)));
  // S
  d = min(d, gigaSeg(q, vec2(-0.11, 0.48), vec2(0.11, 0.48)));
  d = min(d, gigaSeg(q, vec2(-0.11, 0.48), vec2(-0.11, 0.02)));
  d = min(d, gigaSeg(q, vec2(-0.11, 0.02), vec2(0.11, 0.02)));
  d = min(d, gigaSeg(q, vec2(0.11, 0.02), vec2(0.11, -0.48)));
  d = min(d, gigaSeg(q, vec2(-0.11, -0.48), vec2(0.11, -0.48)));
  // L
  d = min(d, gigaSeg(q, vec2(0.27, 0.48), vec2(0.27, -0.48)));
  d = min(d, gigaSeg(q, vec2(0.27, -0.48), vec2(0.49, -0.48)));
  // A
  d = min(d, gigaSeg(q, vec2(0.64, -0.48), vec2(0.76, 0.48)));
  d = min(d, gigaSeg(q, vec2(0.88, -0.48), vec2(0.76, 0.48)));
  d = min(d, gigaSeg(q, vec2(0.69, -0.06), vec2(0.83, -0.06)));
  return smoothstep(0.068, 0.026, d);
}
vec3 cloudSea(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Serene ±2.5-degree slow banking turn once every ~90 seconds over 25 seconds (rotates outside sky/clouds while cabin & wing stay steady!)
  float bankCyc = fract(ph / 90.0);
  float bankDir = mod(floor(ph / 90.0), 2.0) < 0.5 ? 1.0 : -1.0;
  float bankEnv = smoothstep(0.10, 0.24, bankCyc) * smoothstep(0.38, 0.24, bankCyc);
  float bankAng = bankEnv * 0.0436 * bankDir;
  vec2 wuv = vec2(0.5) + (rot2(bankAng) * ((uv - 0.5) * vec2(aspect, 1.0))) / vec2(aspect, 1.0);
  float cx = (wuv.x - 0.5) * aspect;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  float nightMul = 1.0 - 0.55 * day;
  // Active Parting-Cloud Vista timing (shared by both upper sky & cloud aperture: 8 Daytime/Golden-Hour vistas vs 5 Night vistas)
  float isDayVista = step(0.35, day);
  float nSlots = isDayVista > 0.5 ? 8.0 : 5.0;
  float winPer = 48.0;
  float tapOn = (uWishTap.w >= 2.5 && uWishTap.z > 0.0 && uWishTap.z < 12.0) ? 1.0 : 0.0;
  float tapEnv = tapOn > 0.5 ? smoothstep(0.0, 1.5, uWishTap.z) * smoothstep(12.0, 8.2, uWishTap.z) : 0.0;
  float winSlot = tapEnv > 0.05 ? mod(floor(uWishTap.w - 3.0 + 0.1), nSlots) : mod(floor(ph / winPer), nSlots);
  float winT = tapEnv > 0.05 ? clamp(uWishTap.z / 12.0, 0.0, 1.0) : fract(ph / winPer);
  float openEnv = tapEnv > 0.05 ? tapEnv : smoothstep(0.03, 0.42, winT) * smoothstep(0.98, 0.62, winT);
  // Gently curved high-altitude planetary horizon
  float hz = 0.54 + 0.048 * cx * cx;
  vec3 stratN = mix(vec3(0.008, 0.012, 0.030), vec3(0.048, 0.078, 0.165), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.8));
  vec3 stratD = mix(vec3(0.18, 0.40, 0.74), vec3(0.76, 0.87, 0.94), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.45));
  vec3 col = mix(stratN, stratD, day);
  float rim = exp(-abs(wuv.y - hz) * 24.0);
  float wideRim = exp(-abs(wuv.y - hz) * 6.5);
  col += mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.90, 0.72), day) * rim * (0.72 + 0.28 * en);
  col += mix(vec3(0.32, 0.18, 0.26), vec3(0.42, 0.36, 0.30), day) * wideRim * 0.42;
  // Faint turquoise atmospheric Rayleigh haze band along the curved daytime planetary horizon
  col += vec3(0.24, 0.80, 0.88) * exp(-abs(wuv.y - hz) * 14.0) * 0.26 * day;

  if (wuv.y < hz) {
    vec2 mUv = vec2(clamp(0.32 + uAstro.w * 0.26, 0.18, 0.52), 0.21);
    col += celestialSky(wuv, aspect, day, mUv, vec2(clamp(0.72 + uAstro.z * 0.22, 0.56, 0.86), 0.22), 0.032, 0.95);
    col += seasonalConstellation(wuv, aspect, day, ph, uAstro2.x);
    col += shootingStar(wuv, aspect, ph, day, uAstro2.y);
    // Soft luminous 22-degree lunar ice halo on near-Full Moon nights (cirrus ice crystals at 35,000 ft)
    if (uAstro2.z > 0.01 && day < 0.5) {
      float mDist = length((wuv - mUv) * vec2(aspect, 1.0));
      float iceRing = exp(-pow((mDist - 0.125) / 0.014, 2.0)) * uAstro2.z * (1.0 - day * 2.0);
      col += vec3(0.78, 0.86, 1.0) * iceRing * 0.16;
    }
    // Two distant high-altitude cruising airliners gliding silently above the cloud deck (with crisp sunlit white daytime contrails 5 miles off!)
    for (int ai = 0; ai < 2; ai++) {
      float fa = float(ai);
      float ap = localTurn(fa, 2.0);
      float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
      vec2 apPos = fa < 0.5
        ? vec2(mix(0.10, 0.90, ap), mix(0.36, 0.30, ap))
        : vec2(mix(0.92, 0.08, ap), mix(0.24, 0.31, ap));
      vec2 dap = (wuv - apPos) * vec2(aspect, 1.0);
      float dirS = fa < 0.5 ? -1.0 : 1.0;
      float apCore = exp(-dot(dap, dap) / 0.000016);
      float apNav = exp(-dot(dap - vec2(0.006 * dirS, 0.0), dap - vec2(0.006 * dirS, 0.0)) / 0.000008) * (0.5 + 0.5 * sin(ph * (2.0 + fa * 0.4)));
      float tAlong = dap.x * dirS;
      float trailLen = mix(0.14, 0.32, day);
      float trailW = mix(0.0026, 0.0038 + tAlong * 0.012, day);
      float contrail = exp(-pow(dap.y / trailW, 2.0)) * smoothstep(trailLen, 0.0, tAlong) * step(0.0, tAlong) * mix(0.22, 0.58, day);
      col += (vec3(1.0, 0.96, 0.88) * apCore * 1.1 + (fa < 0.5 ? vec3(1.0, 0.30, 0.24) : vec3(0.26, 0.94, 0.50)) * apNav * 0.85 * (1.0 - 0.55 * day) + mix(vec3(0.84, 0.88, 0.96), vec3(0.98, 0.99, 1.0), day) * contrail) * apFade;
    }
    // DAYTIME STARBASE VISTA (#1): Occasional sunlit Starship white launch contrail arcing gracefully past the G800 window!
    if (isDayVista > 0.5 && winSlot > 0.5 && winSlot < 1.5 && openEnv > 0.05) {
      float lu = clamp(winT * 1.15, 0.0, 1.0);
      vec2 rHead = vec2(mix(0.36, 0.62, pow(lu, 1.15)), mix(hz + 0.01, 0.16, pow(lu, 0.78)));
      float curveX = mix(0.36, 0.62, pow(clamp((hz - wuv.y) / max(hz - 0.16, 0.05), 0.0, 1.0), 1.48));
      float belowHead = smoothstep(rHead.y - 0.005, rHead.y + 0.018, wuv.y);
      float plumeW = 0.0035 + max(wuv.y - rHead.y, 0.0) * 0.032;
      float plume = exp(-pow((wuv.x - curveX) / plumeW, 2.0)) * belowHead * smoothstep(0.0, 0.12, lu) * smoothstep(1.0, 0.84, lu);
      col += vec3(0.99, 0.97, 0.94) * plume * 0.62 * openEnv * day;
      vec2 drh = (wuv - rHead) * vec2(aspect, 1.0);
      col += vec3(1.0, 0.82, 0.42) * exp(-dot(drh, drh) / 0.000035) * 1.8 * openEnv * day * smoothstep(0.95, 0.75, lu);
    }
    // DAYTIME MOUNT FUJI VISTA (#2): Iconic snow-crowned volcanic cone piercing cleanly above the sunlit cloud sea in pale indigo & morning gold!
    if (isDayVista > 0.5 && winSlot > 1.5 && winSlot < 2.5 && openEnv > 0.05) {
      float fjX = mix(0.38, 0.30, winT);
      float dx = (wuv.x - fjX) * aspect;
      float ax = abs(dx);
      if (ax < 0.34) {
        float slopeH = 0.148 * exp(-pow(ax / 0.135, 1.38));
        float craterFlat = min(slopeH, 0.134 + 0.004 * cos(dx * 95.0));
        float fjTop = hz + 0.006 - craterFlat;
        float inFuji = smoothstep(fjTop - 0.003, fjTop + 0.004, wuv.y) * smoothstep(hz + 0.012, hz - 0.015, wuv.y);
        if (inFuji > 0.01) {
          float relH = clamp((hz - wuv.y) / 0.138, 0.0, 1.0);
          float snowLine = 0.46 + 0.16 * abs(sin(dx * 72.0 + 0.8)) + 0.06 * sin(dx * 190.0);
          float isSnow = smoothstep(snowLine - 0.03, snowLine + 0.03, relH);
          float sunSide = smoothstep(-0.08, 0.08, dx);
          vec3 rockCol = mix(vec3(0.24, 0.32, 0.48), vec3(0.46, 0.50, 0.60), sunSide * 0.75);
          vec3 snowCol = mix(vec3(0.68, 0.77, 0.92), vec3(1.0, 0.96, 0.89), sunSide * 0.9);
          vec3 fjCol = mix(rockCol, snowCol, isSnow);
          // Subtle pale morning haze blending Fuji's base into the sunlit cloud horizon
          fjCol = mix(vec3(0.84, 0.90, 0.95), fjCol, smoothstep(0.0, 0.24, relH));
          col = mix(col, fjCol, inFuji * openEnv * day * 0.95);
        }
      }
    }
  }
  if (wuv.y >= hz) {
    float dy = max(wuv.y - hz, 0.004);
    float z = 0.26 / dy;
    float windBoost = 1.0 + uWeather.y * 0.45;
    vec2 cp = vec2(cx * z * 0.65, z * 0.45 + ph * 0.14 * windBoost);
    // billows: several sizes of puff, gently bent, calming toward the horizon where they would shimmer
    vec2 bq = vec2(cx * z * 3.1, z * 3.3 + ph * 0.42 * windBoost);
    bq += (vec2(vnoise(bq * 0.55), vnoise(bq * 0.55 + 5.2)) - 0.5) * 1.3;
    float billow = 0.50 * vnoise(bq) + 0.27 * vnoise(bq * 2.03 + 1.7) + 0.15 * vnoise(bq * 4.11 - 3.1) + 0.08 * vnoise(bq * 8.3 + 0.4);
    float toward = 0.62 * vnoise(bq + vec2(0.0, 0.42)) + 0.38 * vnoise((bq + vec2(0.0, 0.42)) * 2.03 + 1.7);
    float detail = smoothstep(0.012, 0.085, dy);
    float c1 = fbm2(cp * 0.75);
    float c2 = fbm2(cp * 1.55 + vec2(3.4, -ph * 0.04));
    float height = clamp(mix(c1 * 0.68 + c2 * 0.32, (billow - 0.5) * 1.55 + 0.5, detail), 0.0, 1.0);
    float cBack = fbm2((cp + vec2(0.0, 0.18)) * 0.75);
    float lit = clamp(mix((height - cBack) * 3.2, (0.62 * billow + 0.19 - toward) * 4.2, detail) + 0.45, 0.0, 1.0);
    float nearHoriz = exp(-dy * 4.8);
    vec3 valleyN = vec3(0.018, 0.028, 0.064);
    vec3 crestN = mix(vec3(0.32, 0.42, 0.62) * (0.65 + 0.35 * illum), vec3(1.0, 0.78, 0.48), nearHoriz * 0.85);
    vec3 valleyD = vec3(0.45, 0.58, 0.76);
    vec3 crestD = vec3(0.97, 0.97, 0.96);
    vec3 cloudN = mix(valleyN, crestN, smoothstep(0.24, 0.82, height) * (0.55 + 0.45 * lit));
    vec3 cloudD = mix(valleyD, crestD, smoothstep(0.20, 0.80, height) * (0.62 + 0.38 * lit));
    vec3 cloudCol = mix(cloudN, cloudD, day);
    cloudCol += mix(vec3(0.95, 0.68, 0.34), vec3(1.0, 0.93, 0.80), day) * nearHoriz * (0.35 + 0.22 * en) * smoothstep(0.35, 0.75, height);

    // DISTANT HEAT-LIGHTNING SHEET GLOW INSIDE DEEP STORM CLOUDS (when Rain/Storm ambience is active!)
    // Ultra-soft slow amber-violet internal cloud luminescence once every ~24 s — zero sharp flashes!
    if (uWeather.x > 0.04 && day < 0.75) {
      float ltSlot = floor(ph / 24.0 + 0.31);
      float ltU = fract(ph / 24.0 + 0.31);
      if (ltU < 0.22) {
        float pulse = sin((ltU / 0.22) * 3.14159);
        float softSheet = pulse * pulse * (0.72 + 0.28 * sin(ltU * 48.0));
        vec2 stormC = vec2(0.22 + 0.56 * h21(vec2(ltSlot, 19.3)), hz + 0.09 + 0.14 * h21(vec2(ltSlot, 7.1)));
        vec2 sd = (wuv - stormC) * vec2(aspect, 1.4);
        float glow = exp(-dot(sd, sd) / 0.028) * (1.0 - height * 0.45) * softSheet * uWeather.x * (1.0 - day * 0.8);
        cloudCol += mix(vec3(0.52, 0.38, 0.82), vec3(1.0, 0.72, 0.46), 0.45 + 0.35 * c2) * glow * 0.55;
      }
    }

    // =========================================================================
    // PARTING CLOUD-DECK APERTURES (Auto every 26 s OR Interactive Tap-to-Part!)
    // Daytime/Golden Hour: 8 sunlit global aerial wonders; Night: 5 nocturnal vistas
    // =========================================================================
    if (openEnv > 0.01 && wuv.y > hz + 0.03) {
      // The deck itself thins out. A broad soft patch lowers the cover, so the gaps take the shapes of the drifting
      // clouds: they go gauzy, break into puffs, open, and gather again. No outline of its own.
      vec2 winC = tapEnv > 0.05 ? vec2(uWishTap.x, clamp(uWishTap.y, hz + 0.08, 0.86)) : vec2(mix(0.46, 0.38, winT), mix(0.70, 0.78, winT));
      vec2 wd = (wuv - winC) * vec2(aspect, 1.0);
      float reach = length(vec2(wd.x / 0.58, wd.y / 0.27)) + (vnoise(bq * 0.23 + 2.0) - 0.5) * 0.9;
      float clearing = openEnv * smoothstep(1.40, 0.10, reach) * smoothstep(hz + 0.025, hz + 0.13, wuv.y);
      float density = height * 0.84 + vnoise(bq * 5.7 + vec2(-ph * 0.05, 0.0)) * 0.16;
      float thinAt = mix(0.02, 0.70, clearing);
      float holeVis = smoothstep(thinAt + 0.09, thinAt - 0.13, density) * smoothstep(0.0, 0.10, clearing);
      holeVis = clamp(holeVis + clearing * clearing * 0.16 * (1.0 - smoothstep(0.35, 0.75, density)), 0.0, 1.0);

      if (holeVis > 0.005) {
        // Slower ground-level coordinates (42% slower than cloud scroll -> true 3D altitude parallax!)
        vec2 gp = vec2(wd.x * 0.52 - (winT - 0.5) * 0.05, wd.y * 0.62 + (winT - 0.5) * 0.03);
        vec3 gCol = mix(vec3(0.012, 0.018, 0.032), vec3(0.26, 0.32, 0.38), day);

        if (isDayVista > 0.5) {
          // =====================================================================
          // 8 DAYTIME & GOLDEN-HOUR G800 PARTING-CLOUD AERIAL WONDERS
          // =====================================================================
          if (winSlot < 0.5) {
            // D0) TESLA GIGAFACTORY TEXAS (AUSTIN) — Photorealistic Nano Banana aerial plate (or procedural fallback while loading!)
            if (uAtelierAReady > 0.5) {
              vec2 m2 = abs(mod(vec2((0.25 + gp.x * 1.48 - 0.008) / 0.484, (0.50 + gp.y * 2.55 - 0.015) / 0.970), 2.0) - 1.0);
              vec2 auv = vec2(0.008, 0.015) + vec2(0.484, 0.970) * (1.0 - m2);
              gCol = texture(uAtelierA, auv).rgb * vec3(1.03, 1.01, 0.96);
            } else {
              float hills = fbm2(gp * 16.0 + vec2(1.4, 2.7));
              gCol = mix(vec3(0.34, 0.41, 0.28), vec3(0.68, 0.59, 0.44), smoothstep(0.32, 0.74, hills));
              float rivY = 0.056 + 0.022 * sin(gp.x * 16.5 + 0.7) + 0.008 * cos(gp.x * 34.0);
              float inRiv = smoothstep(0.016, 0.009, abs(gp.y - rivY));
              vec3 rivC = mix(vec3(0.11, 0.44, 0.46), vec3(0.24, 0.62, 0.60), 0.5 + 0.5 * sin(gp.x * 55.0 - ph * 0.8));
              gCol = mix(gCol, rivC, inRiv);
              vec2 rp = rot2(-0.16) * (gp - vec2(0.010, -0.014));
              float inGiga = smoothstep(0.003, -0.002, max(max(abs(rp.x) - 0.112, abs(rp.y) - 0.031), (rp.x + rp.y) - 0.126));
              if (inGiga > 0.01) {
                vec3 roofCol = vec3(0.93, 0.92, 0.89);
                float inSolar = smoothstep(0.003, -0.002, max(abs(rp.x) - 0.098, abs(rp.y) - 0.023));
                roofCol = mix(roofCol, vec3(0.13, 0.16, 0.22), inSolar * 0.92);
                gCol = mix(gCol, roofCol, inGiga);
              }
            }
          } else if (winSlot < 1.5) {
            // D1) SPACEX STARBASE (BOCA CHICA, TEXAS) — Photorealistic Nano Banana Gulf-coast aerial plate (or procedural fallback!)
            if (uAtelierAReady > 0.5) {
              vec2 m2 = abs(mod(vec2((0.75 + gp.x * 1.48 - 0.508) / 0.484, (0.50 + gp.y * 2.55 - 0.015) / 0.970), 2.0) - 1.0);
              vec2 auv = vec2(0.508, 0.015) + vec2(0.484, 0.970) * (1.0 - m2);
              gCol = texture(uAtelierA, auv).rgb * vec3(1.03, 1.01, 0.97);
              // Subtle animated sunlit Gulf surf shimmer along right coastline
              float wvS = sin(gp.y * 72.0 - ph * 1.2) * 0.5 + 0.5;
              gCol += vec3(0.06, 0.10, 0.11) * wvS * smoothstep(0.03, 0.10, gp.x);
            } else {
              float coastX = 0.042 + 0.022 * sin(gp.y * 17.0 + 0.5);
              float dSea = gp.x - coastX;
              gCol = dSea > 0.0 ? mix(vec3(0.05, 0.34, 0.48), vec3(0.24, 0.74, 0.74), exp(-dSea * 14.0)) : vec3(0.72, 0.64, 0.50);
              gCol = mix(gCol, vec3(0.96, 0.97, 0.98), clamp(exp(-pow(dSea / 0.0055, 2.0)) * 0.85, 0.0, 0.9));
            }
          } else if (winSlot < 2.5) {
            // D2) Fuji foothills and Lake Kawaguchi: wooded ridges in sun and shadow, a lake with bays, a lakeside town
            vec2 q = gp + (vec2(vnoise(gp * 14.0), vnoise(gp * 14.0 + 7.3)) - 0.5) * 0.05;
            float hill = fbm2(q * 13.0 + vec2(4.2, 1.9));
            float sunSide = fbm2((q - vec2(0.006, 0.006)) * 13.0 + vec2(4.2, 1.9));
            float shade = clamp((hill - sunSide) * 7.0 + 0.5, 0.0, 1.0);
            vec3 wood = mix(vec3(0.13, 0.22, 0.21), vec3(0.34, 0.45, 0.30), shade) * (0.82 + 0.36 * vnoise(q * 150.0));
            vec2 fg = floor(q * vec2(70.0, 90.0));
            gCol = mix(wood, mix(vec3(0.42, 0.50, 0.30), vec3(0.62, 0.56, 0.40), h21(fg)), smoothstep(0.50, 0.38, hill) * 0.75);
            vec2 lk = (q - vec2(0.03, 0.02)) * vec2(0.62, 1.35);
            float shore = length(lk) + (fbm2(q * 24.0 + 3.0) - 0.5) * 0.075;
            float inLk = smoothstep(0.075, 0.068, shore);
            float town = smoothstep(0.104, 0.084, shore) * (1.0 - inLk) * smoothstep(0.40, 0.60, vnoise(q * 30.0));
            vec2 hg = floor(q * 330.0);
            gCol = mix(gCol, mix(vec3(0.86, 0.84, 0.80), vec3(0.62, 0.36, 0.30), step(0.75, h21(hg))), town * step(0.60, h21(hg + 3.0)) * smoothstep(0.52, 0.28, length(fract(q * 330.0) - 0.5)) * 0.8);
            vec3 water = mix(vec3(0.13, 0.30, 0.47), vec3(0.42, 0.60, 0.74), 0.45 * vnoise(q * vec2(22.0, 60.0) + ph * 0.05));
            gCol = mix(gCol, water, inLk);
            gCol += vec3(0.50, 0.50, 0.46) * inLk * smoothstep(0.62, 0.86, vnoise(q * vec2(40.0, 190.0) - ph * 0.1)) * glw(lk.x + 0.02, 0.03);
            gCol += vec3(0.24, 0.24, 0.20) * smoothstep(0.005, 0.0, abs(shore - 0.072));
          } else if (winSlot < 3.5) {
            // D3) GRAND CANYON & HORSESHOE BEND — Layered terracotta canyon walls & emerald-turquoise Colorado River hairpin!
            float strat = fbm2(gp * 18.0 + vec2(2.1, 5.4));
            // Classic Horseshoe Bend loop wrapping tightly around central sandstone promontory at (0.015, 0.004)
            vec2 hb = gp - vec2(0.015, 0.004);
            float ang = atan(hb.y, hb.x);
            float rLoop = length(hb * vec2(0.92, 1.18));
            // Open arc wrapping 270 deg around the promontory + two canyon arms exiting to the left
            float dArc = abs(rLoop - 0.058) + smoothstep(0.4, 1.0, -hb.x / max(rLoop, 0.001)) * 0.06;
            float dArm1 = abs(hb.y + 0.050) + step(0.005, hb.x) * 0.12;
            float dArm2 = abs(hb.y - 0.050) + step(0.005, hb.x) * 0.12;
            float dRiver = min(dArc, min(dArm1, dArm2)) + (strat - 0.5) * 0.009;
            // Stepped canyon wall elevation descending smoothly into the deep shadowed chasm
            float wall = smoothstep(0.010, 0.034, dRiver);
            float strataBand = 0.5 + 0.5 * sin(wall * 28.0 + strat * 4.5);
            vec3 rimCol = mix(vec3(0.72, 0.40, 0.24), vec3(0.88, 0.58, 0.36), strataBand);
            vec3 chasmCol = mix(vec3(0.26, 0.12, 0.10), vec3(0.50, 0.25, 0.16), smoothstep(0.0, 0.55, hb.x + hb.y + 0.12));
            gCol = mix(chasmCol, rimCol, wall);
            // Luminous emerald-turquoise Colorado River ribbon glinting along the canyon floor
            float inColRiv = smoothstep(0.013, 0.007, dRiver);
            vec3 crCol = mix(vec3(0.08, 0.48, 0.46), vec3(0.22, 0.74, 0.66), 0.55 + 0.45 * sin(ang * 4.0 + ph * 0.5));
            gCol = mix(gCol, crCol, inColRiv);
          } else if (winSlot < 4.5) {
            // D4) MALDIVES TURQUOISE CORAL ATOLLS — Midnight-cobalt ocean, glowing aquamarine ring-atolls, ivory sandbars & overwater villas!
            float wvM = sin(gp.x * 52.0 + ph * 0.6) * 0.5 + cos(gp.y * 44.0 - ph * 0.4) * 0.5;
            gCol = mix(vec3(0.02, 0.10, 0.28), vec3(0.03, 0.15, 0.36), 0.5 + 0.5 * wvM);
            for (int at = 0; at < 2; at++) {
              vec2 ac = at == 0 ? vec2(-0.020, 0.006) : vec2(0.092, -0.024);
              float sc = at == 0 ? 1.0 : 0.58;
              vec2 ad = (gp - ac) / sc;
              float aAng = atan(ad.y, ad.x);
              float rAt = length(ad * vec2(0.86, 1.18)) + 0.010 * sin(aAng * 3.0 + float(at) * 2.1) + 0.005 * cos(aAng * 5.0);
              // Outer coral reef drop-off -> luminous aquamarine lagoon
              float reefGlow = smoothstep(0.088, 0.056, rAt);
              float lagoon = smoothstep(0.068, 0.044, rAt);
              gCol = mix(gCol, vec3(0.06, 0.48, 0.64), reefGlow * 0.82);
              gCol = mix(gCol, vec3(0.18, 0.84, 0.82), lagoon * 0.90);
              // Crisp crescent ivory coral sandbar + lush emerald palm island core
              float sandRing = exp(-pow((rAt - 0.050) / 0.0085, 2.0)) * smoothstep(-0.3, 0.6, sin(aAng * 2.0 + 0.6));
              float islCore = smoothstep(0.020, 0.010, length(ad - vec2(-0.010, 0.004)));
              gCol = mix(gCol, vec3(0.98, 0.95, 0.87), clamp(sandRing + smoothstep(0.024, 0.015, length(ad - vec2(-0.010, 0.004))), 0.0, 1.0));
              gCol = mix(gCol, vec3(0.16, 0.44, 0.22), islCore);
              // Microscopic overwater villa pier arcing gracefully into the glowing lagoon!
              if (at == 0) {
                float pierR = length(ad - vec2(0.016, -0.008));
                float pierArc = exp(-pow((pierR - 0.024) / 0.0022, 2.0)) * step(-0.2, ad.x - 0.010);
                float villas = pierArc * (0.55 + 0.45 * step(0.45, sin(atan(ad.y + 0.008, ad.x - 0.016) * 26.0)));
                gCol = mix(gCol, vec3(0.94, 0.84, 0.66), clamp(villas, 0.0, 1.0));
              }
            }
          } else if (winSlot < 5.5) {
            // D5) GOLDEN GATE BRIDGE EMERGING THROUGH PACIFIC MARINE FOG — Two Art-Deco International Orange towers & catenary cables!
            // Slow-moving river of white coastal marine fog over deep Pacific blue bay
            float fogN = fbm2(gp * 11.0 + vec2(ph * 0.035, -ph * 0.015));
            float fogN2 = fbm2(gp * 21.0 + vec2(-ph * 0.025, 2.3));
            float fogM = clamp(fogN * 0.65 + fogN2 * 0.35, 0.0, 1.0);
            gCol = mix(vec3(0.14, 0.28, 0.42), vec3(0.90, 0.91, 0.94), smoothstep(0.18, 0.62, fogM));
            // Perspective-viewed Art-Deco bridge spanning diagonally across the marine fog bank
            vec2 bp = rot2(-0.18) * (gp - vec2(0.0, 0.006));
            // Two International Orange Art-Deco suspension towers (South tower & North tower) poking cleanly above the mist!
            vec3 ggOrange = vec3(0.84, 0.25, 0.14);
            vec3 ggLit = vec3(0.96, 0.42, 0.22);
            float t1x = -0.056, t2x = 0.056;
            float cableY = -0.048 + 0.044 * (1.0 - pow(clamp(abs(bp.x) / 0.056, 0.0, 1.0), 1.85));
            if (abs(bp.x) > 0.056) {
              float outU = clamp((abs(bp.x) - 0.056) / 0.068, 0.0, 1.0);
              cableY = mix(-0.048, 0.006, pow(outU, 0.72));
            }
            // Sweeping catenary main cables + vertical suspender threads emerging above the fog
            float mainCab = exp(-pow((bp.y - cableY) / 0.0022, 2.0)) * smoothstep(0.13, 0.11, abs(bp.x));
            float deckY = 0.006;
            float deck = smoothstep(0.0036, 0.0014, abs(bp.y - deckY)) * smoothstep(0.14, 0.11, abs(bp.x)) * 0.48;
            float susp = step(cableY, bp.y) * step(bp.y, deckY) * exp(-pow((fract(bp.x * 95.0) - 0.5) * 8.0, 2.0)) * 0.32 * smoothstep(0.12, 0.10, abs(bp.x));
            gCol = mix(gCol, ggOrange, clamp(mainCab + deck + susp, 0.0, 0.90));
            for (int tw = 0; tw < 2; tw++) {
              float tx = tw == 0 ? t1x : t2x;
              float dtx = bp.x - tx;
              // Twin vertical legs + 3 horizontal Art-Deco cross-struts rising crisp above the white fog!
              float legs = (smoothstep(0.0032, 0.0014, abs(dtx - 0.0055)) + smoothstep(0.0032, 0.0014, abs(dtx + 0.0055))) * step(-0.054, bp.y) * step(bp.y, 0.022);
              float struts = step(abs(dtx), 0.0065) * (smoothstep(0.0025, 0.001, abs(bp.y + 0.048)) + smoothstep(0.0025, 0.001, abs(bp.y + 0.030)) + smoothstep(0.0025, 0.001, abs(bp.y + 0.012)));
              float tMask = clamp(legs + struts, 0.0, 1.0);
              vec3 tCol = mix(ggOrange, ggLit, smoothstep(-0.006, 0.006, -dtx));
              // Soft fog bank lapping gently across the lower tower legs
              float fogLap = smoothstep(0.004, 0.024, bp.y) * smoothstep(0.35, 0.72, fogM);
              gCol = mix(gCol, tCol, tMask * (1.0 - fogLap * 0.75));
            }
          } else if (winSlot < 6.5) {
            // D6) GREAT PYRAMIDS OF GIZA & THE NILE — Honey-gold Sahara dunes, 3 razor-crisp pyramids + long sunset shadows & emerald Nile belt!
            float dune = sin((gp.x * 46.0 + gp.y * 22.0) + fbm2(gp * 14.0) * 4.5) * 0.5 + 0.5;
            gCol = mix(vec3(0.76, 0.56, 0.34), vec3(0.92, 0.75, 0.48), dune);
            // Lush emerald Nile green belt & shimmering golden-blue Nile River along the eastern margin
            float nileEdge = 0.068 + 0.014 * sin(gp.y * 22.0 + 0.5);
            float inGreen = smoothstep(nileEdge - 0.008, nileEdge + 0.008, gp.x);
            gCol = mix(gCol, mix(vec3(0.20, 0.42, 0.22), vec3(0.32, 0.52, 0.28), fbm2(gp * 32.0)), inGreen * 0.92);
            float nileRiv = smoothstep(0.012, 0.006, abs(gp.x - (nileEdge + 0.036 + 0.008 * cos(gp.y * 28.0))));
            gCol = mix(gCol, vec3(0.18, 0.46, 0.58), nileRiv);
            // Three Great Pyramids (Khufu, Khafre, Menkaure) on their authentic diagonal Giza alignment with crisp 4-facet shading & long shadows!
            for (int py = 0; py < 3; py++) {
              vec2 pc = py == 0 ? vec2(-0.044, -0.026) : (py == 1 ? vec2(-0.002, 0.006) : vec2(0.028, 0.034));
              float ps = py == 0 ? 0.025 : (py == 1 ? 0.022 : 0.013);
              vec2 pd = rot2(0.12) * (gp - pc);
              // Long dramatic diagonal golden-hour triangular shadow stretching northeast
              float shU = clamp((pd.x - ps * 0.2) / (ps * 2.2), 0.0, 1.0);
              float shY = pd.y + shU * ps * 0.95;
              float inPSh = step(0.0, pd.x + ps * 0.4) * smoothstep(ps * (1.0 - shU), ps * (0.9 - shU), abs(shY)) * step(shU, 0.99);
              gCol *= (1.0 - inPSh * 0.44);
              // Razor-crisp 4-facet square pyramid from 35,000 ft (sunlit southwest faces vs shaded northeast faces)
              float inPyr = smoothstep(ps + 0.0018, ps - 0.0012, max(abs(pd.x), abs(pd.y)));
              if (inPyr > 0.01) {
                float faceSun = (pd.x < pd.y) ? 0.92 : 0.34;
                float faceAlt = (pd.x < -pd.y) ? 1.0 : 0.60;
                float litF = clamp(faceSun * 0.65 + faceAlt * 0.35, 0.22, 1.0);
                vec3 pCol = mix(vec3(0.42, 0.30, 0.18), vec3(0.96, 0.85, 0.62), litF);
                gCol = mix(gCol, pCol, inPyr);
              }
            }
          } else {
            // D7) ICELANDIC GLACIAL BRAIDED RIVERS — Black volcanic sand flats woven with silver, glacial turquoise & mineral ochre channels!
            float basalt = fbm2(gp * 24.0 + vec2(1.1, 3.8));
            gCol = mix(vec3(0.055, 0.060, 0.072), vec3(0.13, 0.14, 0.16), basalt);
            // Multi-scale domain-warped braided glacial channels fanning southward toward the North Atlantic
            float warp1 = fbm2(gp * 12.0 + vec2(0.0, -ph * 0.02)) * 2.6;
            float warp2 = fbm2(gp * 24.0 + vec2(3.7, -ph * 0.03)) * 1.8;
            float b1 = pow(clamp(1.0 - abs(sin(gp.x * 38.0 + warp1 + gp.y * 8.0)), 0.0, 1.0), 7.0);
            float b2 = pow(clamp(1.0 - abs(sin(gp.x * 64.0 - warp2 + gp.y * 14.0)), 0.0, 1.0), 8.0);
            float b3 = pow(clamp(1.0 - abs(sin(gp.x * 26.0 + warp1 * 0.7 - gp.y * 10.0)), 0.0, 1.0), 6.0);
            gCol = mix(gCol, vec3(0.18, 0.72, 0.76), clamp(b1 * 0.92, 0.0, 1.0));
            gCol = mix(gCol, vec3(0.80, 0.56, 0.26), clamp(b3 * 0.82 * (1.0 - b1 * 0.5), 0.0, 1.0));
            gCol = mix(gCol, vec3(0.82, 0.88, 0.94), clamp(b2 * 0.88, 0.0, 1.0));
            // White foaming North Atlantic surf along the volcanic black-sand shoreline at the bottom of the rift
            float atlY = 0.066 + 0.012 * sin(gp.x * 24.0 + 0.9);
            float inAtl = smoothstep(atlY - 0.004, atlY + 0.005, gp.y);
            float surfLine = exp(-pow((gp.y - atlY) / 0.0045, 2.0));
            gCol = mix(gCol, vec3(0.06, 0.14, 0.24), inAtl);
            gCol = mix(gCol, vec3(0.92, 0.95, 0.98), surfLine * 0.85);
          }
        } else {
          // =====================================================================
          // 5 NOCTURNAL PARTING-CLOUD AERIAL VISTAS (Night Mode)
          // =====================================================================
          if (winSlot < 0.5) {
            // 0) AERIAL 2049 METROPOLIS: Glowing city avenues, stepped Tyrell Pyramid & SVARA Geisha Hologram!
            gCol = mix(vec3(0.014, 0.018, 0.034), vec3(0.24, 0.27, 0.33), day);
            vec2 ag = gp * vec2(44.0, 62.0);
            vec2 ai = floor(ag), af = fract(ag) - 0.5;
            float ah = h21(ai + 7.1);
            float avLine = exp(-pow(af.x * 7.0, 2.0)) * 0.35 + exp(-pow(af.y * 7.0, 2.0)) * 0.35;
            float cDot = exp(-dot(af, af) * 20.0) * step(0.45, ah);
            gCol += mix(vec3(1.0, 0.78, 0.42), vec3(0.32, 0.78, 1.0), step(0.76, ah)) * (cDot * 0.75 + avLine * 0.25) * nightMul;
            // Miniature Stepped Tyrell Pyramid (left-center of the opening)
            vec2 pp = gp - vec2(-0.078, 0.012);
            float pBase = max(abs(pp.x) / 0.068, abs(pp.y) / 0.052);
            if (pBase < 1.0) {
              float tier = fract(pBase * 5.0);
              float pStep = exp(-pow((tier - 0.5) * 6.0, 2.0));
              vec3 pyrC = mix(vec3(0.025, 0.026, 0.040), vec3(0.34, 0.35, 0.38), day);
              pyrC += vec3(1.0, 0.80, 0.44) * (pStep * 0.58 + exp(-pBase * 3.8) * 0.62) * nightMul;
              gCol = mix(gCol, pyrC, smoothstep(1.0, 0.88, pBase));
            }
            // Translucent SVARA / स्वर Geisha Hologram shining up through the misty skyline (right-center!)
            vec2 hp = gp - vec2(0.068, -0.008);
            float hu = (hp.x + 0.058) / 0.116;
            float hv = (hp.y + 0.072) / 0.144;
            if (hu >= 0.0 && hu <= 1.0 && hv >= 0.0 && hv <= 1.0 && uGeishaReady > 0.5) {
              float fwC = 0.0; vec2 guC = vec2(hu, hv);
              vec3 port = sampleLivingGeisha(vec2(hu, hv), ph, uWeather.w, 1.0, 0.0, fwC, guC);
              float luma = dot(port, vec3(0.299, 0.587, 0.114));
              float hA = smoothstep(0.04, 0.22, luma) * smoothstep(0.0, 0.10, hu) * smoothstep(1.0, 0.90, hu) * smoothstep(0.0, 0.10, hv) * smoothstep(1.0, 0.82, hv);
              float scan = 0.72 + 0.28 * sin(hv * 110.0 - ph * 1.4);
              gCol = mix(gCol, gCol * 0.35 + (port * vec3(1.10, 1.02, 0.92) + vec3(0.18, 0.70, 0.95) * 0.15) * scan * 1.25, clamp(hA * 0.92, 0.0, 0.92));
            }
            // Tiny spinner light gliding across the canyon below
            vec2 sp = gp - vec2(mix(0.14, -0.14, fract(ph * 0.08 + 0.2)), -0.045);
            gCol += vec3(0.65, 0.92, 1.0) * exp(-dot(sp, sp) / 0.00003) * 1.4 * nightMul;
          } else if (winSlot < 1.5) {
            // 1) AERIAL MIDNIGHT COAST: Rolling dark ocean, sweeping golden Lighthouse Fresnel beam & red/green ships!
            float wv = sin(gp.x * 46.0 - ph * 0.8) * 0.5 + cos(gp.y * 58.0 + ph * 0.5) * 0.5;
            gCol = mix(vec3(0.009, 0.018, 0.040), vec3(0.020, 0.042, 0.075), 0.5 + 0.5 * wv);
            gCol = mix(gCol, vec3(0.20, 0.36, 0.52), day * 0.85);
            // Curved dark rocky headland in upper-right of the cloud break
            vec2 hd = gp - vec2(0.088, -0.022);
            float inLand = smoothstep(0.076, 0.052, length(hd * vec2(0.85, 1.35)) + 0.012 * sin(atan(hd.y, hd.x) * 4.0));
            gCol = mix(gCol, mix(vec3(0.018, 0.024, 0.036), vec3(0.28, 0.30, 0.28), day), inLand);
            // Lighthouse lantern + sweeping 360-deg golden Fresnel beam seen from 35,000 ft!
            vec2 lp = gp - vec2(0.074, -0.022);
            float bAng = ph * 0.55;
            vec2 bDir = vec2(cos(bAng), sin(bAng));
            float bAl = dot(lp, bDir);
            float bPr = abs(lp.x * bDir.y - lp.y * bDir.x);
            if (bAl > 0.0) {
              float beam = exp(-pow(bPr / (0.005 + bAl * 0.22), 2.0)) * exp(-bAl * 9.5);
              gCol += vec3(1.0, 0.90, 0.60) * beam * 0.95 * nightMul;
            }
            gCol += vec3(1.0, 0.94, 0.72) * (exp(-dot(lp, lp) / 0.000045) * 1.9 + exp(-dot(lp, lp) / 0.00045) * 0.55) * nightMul;
            // Two miniature ships gliding with silver V-wakes & red/green navigation lights!
            for (int si = 0; si < 2; si++) {
              float fs = float(si);
              vec2 sp = gp - (fs < 0.5 ? vec2(mix(0.04, -0.13, winT), 0.032) : vec2(mix(-0.12, 0.02, winT), -0.038));
              float wake = exp(-pow(sp.y / (0.003 + abs(sp.x) * 0.22), 2.0)) * smoothstep(0.065, 0.0, fs < 0.5 ? sp.x : -sp.x) * step(0.0, fs < 0.5 ? sp.x : -sp.x);
              gCol += vec3(0.68, 0.80, 0.95) * wake * 0.34;
              float rL = exp(-dot(sp - vec2(-0.007, 0.002), sp - vec2(-0.007, 0.002)) / 0.000018) * 1.8;
              float gL = exp(-dot(sp - vec2( 0.007, -0.002), sp - vec2( 0.007, -0.002)) / 0.000018) * 1.8;
              gCol += (vec3(1.0, 0.22, 0.20) * rL + vec3(0.20, 0.98, 0.48) * gL) * nightMul;
            }
          } else if (winSlot < 2.5) {
            // 2) AERIAL SNOW-COVERED ALPINE VALLEY, ILLUMINATED NIGHT SKI SLOPES & GLOWING CHALET!
            float ridge = fbm2(gp * 14.0 + vec2(2.3, 1.7));
            gCol = mix(mix(vec3(0.022, 0.036, 0.068), vec3(0.32, 0.44, 0.62), smoothstep(0.35, 0.78, ridge)), mix(vec3(0.55, 0.62, 0.70), vec3(0.95, 0.97, 1.0), smoothstep(0.30, 0.72, ridge)), day);
            // Winding illuminated night-skiing piste curving gracefully down the mountain slope
            float pisteX = -0.025 + 0.055 * sin(gp.y * 26.0 + 0.8);
            float inPiste = exp(-pow((gp.x - pisteX) / 0.017, 2.0)) * smoothstep(0.095, 0.055, abs(gp.y));
            gCol += vec3(0.58, 0.84, 1.0) * inPiste * 0.58 * nightMul;
            // Warm golden piste lamps & carving skier dots gliding down the run
            for (int sk = 0; sk < 4; sk++) {
              float fsk = float(sk);
              float sku = fract(ph * 0.075 + fsk * 0.25);
              float sky = mix(-0.082, 0.082, sku);
              float skx = -0.025 + 0.055 * sin(sky * 26.0 + 0.8) + 0.007 * sin(sku * 22.0 + fsk);
              vec2 dSk = gp - vec2(skx, sky);
              gCol += vec3(1.0, 0.88, 0.55) * exp(-dot(dSk, dSk) / 0.000018) * 1.65 * nightMul;
            }
            // Glowing Alpine Chalet village hearth beside a dark frozen glacial lake
            vec2 lakeD = gp - vec2(0.082, 0.026);
            float inLake = smoothstep(0.044, 0.028, length(lakeD * vec2(0.85, 1.35)));
            gCol = mix(gCol, mix(vec3(0.014, 0.026, 0.050), vec3(0.32, 0.46, 0.60), day), inLake * 0.90);
            vec2 chD = gp - vec2(0.048, -0.014);
            gCol += vec3(1.0, 0.74, 0.32) * (exp(-dot(chD, chD) / 0.000055) * 1.9 + exp(-dot(chD, chD) / 0.00065) * 0.55) * nightMul;
          } else if (winSlot < 3.5) {
            // 3) AERIAL KYOTO BAMBOO FOREST & GOLDEN KOI POND COURTYARD!
            float canopy = fbm2(gp * 26.0 + vec2(sin(ph * 0.3) * 0.15, 0.0));
            gCol = mix(mix(vec3(0.012, 0.032, 0.028), vec3(0.035, 0.088, 0.065), canopy), mix(vec3(0.14, 0.26, 0.18), vec3(0.28, 0.44, 0.30), canopy), day);
            // Serene dark mirror Koi Pond in the bamboo clearing
            vec2 pd = gp - vec2(0.012, 0.006);
            float inPond = smoothstep(0.068, 0.048, length(pd * vec2(0.82, 1.25)));
            gCol = mix(gCol, mix(vec3(0.008, 0.016, 0.022), vec3(0.16, 0.24, 0.26), day), inPond);
            // Two luminous golden koi gliding slowly in circular arcs inside the pond!
            for (int k = 0; k < 2; k++) {
              float ka = ph * (k == 0 ? 0.38 : -0.32) + float(k) * 3.14;
              vec2 kp = pd - vec2(cos(ka) * 0.032, sin(ka) * 0.018);
              gCol += (k == 0 ? vec3(1.0, 0.72, 0.28) : vec3(1.0, 0.90, 0.68)) * exp(-dot(kp, kp) / 0.000028) * 1.7 * inPond;
            }
            // Warm amber stone lantern (tōrō) courtyard glow right beside the pond
            vec2 lanD = gp - vec2(-0.062, -0.012);
            gCol += vec3(1.0, 0.78, 0.38) * (exp(-dot(lanD, lanD) / 0.00006) * 1.9 + exp(-dot(lanD, lanD) / 0.0009) * 0.55) * nightMul;
          } else {
            // 4) AERIAL NIGHT AIRPORT: Parallel glowing runway light-rows, taxiway veins & departing jet!
            gCol = mix(vec3(0.012, 0.016, 0.026), vec3(0.22, 0.24, 0.28), day);
            vec2 rp = rot2(0.26) * gp;
            float r1 = smoothstep(0.014, 0.009, abs(rp.y + 0.024)) * smoothstep(0.16, 0.12, abs(rp.x));
            float r2 = smoothstep(0.014, 0.009, abs(rp.y - 0.026)) * smoothstep(0.16, 0.12, abs(rp.x));
            gCol = mix(gCol, vec3(0.022, 0.026, 0.038), clamp(r1 + r2, 0.0, 1.0));
            float edgeLights = (exp(-pow((abs(rp.y + 0.024) - 0.011) / 0.0022, 2.0)) + exp(-pow((abs(rp.y - 0.026) - 0.011) / 0.0022, 2.0))) * step(0.55, sin(rp.x * 240.0)) * smoothstep(0.155, 0.12, abs(rp.x));
            float centerL = (exp(-pow((rp.y + 0.024) / 0.0018, 2.0)) + exp(-pow((rp.y - 0.026) / 0.0018, 2.0))) * smoothstep(0.15, 0.11, abs(rp.x));
            gCol += (vec3(1.0, 0.84, 0.46) * edgeLights * 1.15 + vec3(0.45, 0.82, 1.0) * centerL * 0.45) * nightMul;
            // Departing airliner accelerating down runway 1 + rotating green/white ATC tower beacon
            vec2 jetP = rp - vec2(mix(-0.13, 0.14, winT), -0.024);
            gCol += vec3(1.0, 0.94, 0.78) * exp(-dot(jetP, jetP) / 0.000035) * 1.9 * nightMul;
            vec2 atcP = rp - vec2(-0.01, 0.002);
            vec3 atcCol = sin(ph * 1.8) > 0.0 ? vec3(0.32, 0.98, 0.56) : vec3(1.0, 0.96, 0.88);
            gCol += atcCol * exp(-dot(atcP, atcP) / 0.000045) * (0.6 + 0.6 * abs(sin(ph * 1.8))) * nightMul;
          }
        }

        // Subtle high-altitude aerial haze over the ground below + organic wispy cloud blending
        vec3 aerialHaze = mix(vec3(0.032, 0.052, 0.095), vec3(0.66, 0.76, 0.86), day);
        gCol = mix(gCol, aerialHaze, mix(0.16, 0.12, day));
        // the clouds above throw soft shadows on the land and sea below
        gCol *= 1.0 - mix(0.14, 0.30, day) * smoothstep(0.44, 0.70, fbm2((cp + vec2(0.20, -0.15)) * 0.75));
        cloudCol = mix(cloudCol, gCol, holeVis);
      }
      // thin cloud at the edge of a gap catches the light
      cloudCol += mix(vec3(0.30, 0.42, 0.62), vec3(0.98, 0.95, 0.88), day) * holeVis * (1.0 - holeVis) * clearing * (0.20 + 0.16 * illum);
    }

    col = mix(col, cloudCol, smoothstep(0.004, 0.032, dy));
  }

  // Signature Gulfstream G800 swept supercritical wing & smoothly blended swept-back winglet!
  {
    float wx = uv.x - 0.62;
    if (wx > -0.05 && uv.y > 0.64) {
      // Sleek high-aspect-ratio G800 main wing sweeping cleanly out from lower-right cabin edge
      float leadY  = 0.875 - wx * 0.36;
      float trailY = 0.955 - wx * 0.14;
      float inWing = smoothstep(leadY - 0.0035, leadY + 0.0035, uv.y) * smoothstep(trailY + 0.005, trailY - 0.0035, uv.y) * smoothstep(-0.006, 0.014, wx);
      // Smoothly blended rearward-swept G800 canted winglet (curved transition elbow rising & sweeping back cleanly)
      float wlU = clamp((0.892 - uv.y) / 0.185, 0.0, 1.0);
      float wlCenterX = 0.618 + pow(wlU, 1.35) * 0.068;
      float wlHalfW = mix(0.022, 0.0045, pow(wlU, 0.85));
      float inWl = smoothstep(wlHalfW + 0.003, wlHalfW - 0.002, abs(uv.x - wlCenterX)) * smoothstep(0.0, 0.04, wlU) * smoothstep(1.0, 0.94, wlU);
      float wingM = clamp(max(inWing, inWl), 0.0, 1.0);
      if (wingM > 0.01) {
        // Brushed pearl-graphite G800 composite wing catching soft dawn-horizon & warm golden-hour sunlight sheen
        float shade = clamp((uv.y - leadY) / max(trailY - leadY, 0.02), 0.0, 1.0);
        vec3 wCol = mix(mix(vec3(0.055, 0.065, 0.088), vec3(0.018, 0.022, 0.036), shade), mix(vec3(0.92, 0.91, 0.90), vec3(0.64, 0.67, 0.72), shade), day);
        float leadGlint = exp(-pow((uv.y - leadY) / 0.0065, 2.0)) * inWing + exp(-pow((uv.x - (wlCenterX - wlHalfW * 0.65)) / 0.0055, 2.0)) * inWl;
        wCol += mix(vec3(0.76, 0.82, 0.96), vec3(1.0, 0.90, 0.68), 0.55 + 0.45 * day) * leadGlint * (0.42 + 0.38 * day);
        // Soft warm sunlight grazing the curved blended winglet inner face in Daytime / Live Sky
        float sunGrazeWl = exp(-pow((uv.x - (wlCenterX - wlHalfW * 0.35)) / 0.012, 2.0)) * inWl * day;
        wCol += vec3(1.0, 0.88, 0.62) * sunGrazeWl * 0.26;
        // Subtle sculpted charcoal G800 accent stripe along winglet trailing contour
        float accent = exp(-pow((uv.x - (wlCenterX + wlHalfW * 0.45)) / 0.0035, 2.0)) * inWl;
        wCol = mix(wCol, vec3(0.014, 0.016, 0.022), accent * 0.55);
        col = mix(col, wCol, wingM * 0.98);
      }
      // Calm breathing starboard emerald-green wingtip navigation light + whisper-thin aerodynamic condensation wisp
      vec2 tipPos = vec2(0.684, 0.708);
      vec2 navP = (uv - tipPos) * vec2(aspect, 1.0);
      float navBreath = 0.58 + 0.42 * sin(ph * 1.45);
      float navG = exp(-dot(navP, navP) / 0.000032) * 1.45 + exp(-dot(navP, navP) / 0.00065) * 0.36;
      col += vec3(0.22, 0.98, 0.56) * navG * navBreath * (1.0 - 0.55 * day);
      float trailA = (uv.x - tipPos.x) * aspect;
      if (trailA > 0.0 && trailA < 0.38) {
        float vortexWave = 0.0032 * sin(trailA * 38.0 - ph * 4.5) * smoothstep(0.0, 0.08, trailA);
        float wispY = (uv.y - (tipPos.y - trailA * (0.075 + bankAng * 0.6) + vortexWave));
        float bankBoost = 0.20 + 0.32 * bankEnv;
        float tipWisp = exp(-pow(wispY / (0.0018 + trailA * 0.020), 2.0)) * exp(-trailA * 6.5) * bankBoost;
        col += vec3(0.84, 0.90, 0.98) * tipWisp;
      }
    }
  }
  // Signature Gulfstream G800 Panoramic Horizontal Oval Cabin Window Frame (Nano Banana hand-stitched obsidian leather & brushed champagne-gold bezel!)
  {
    vec2 ov = vec2((uv.x - 0.5) / 0.435, (uv.y - 0.5) / 0.415);
    float rOv = length(ov);
    // Subtle high-altitude cabin-window ice crystal filigree along outer glass edge on winter nights (melts away in Day mode!)
    if (rOv > 0.80 && rOv < 0.98 && day < 0.85) {
      float frostZone = smoothstep(0.82, 0.94, rOv) * smoothstep(1.01, 0.95, rOv);
      float angF = atan(ov.y, ov.x);
      float fern = fbm2(vec2(angF * 14.0, rOv * 42.0)) * 0.65 + fbm2(vec2(angF * 34.0 + 3.1, rOv * 88.0)) * 0.35;
      float cryst = smoothstep(0.46, 0.78, fern);
      float spark = step(0.84, h21(floor(ov * 240.0))) * (0.6 + 0.4 * sin(ph * 1.4 + angF * 18.0));
      vec3 frostCol = mix(vec3(0.68, 0.86, 1.0), vec3(1.0, 0.88, 0.64), 0.35 + 0.35 * sin(angF * 3.0));
      col += frostCol * frostZone * (cryst * 0.28 + spark * 0.45) * (1.0 - day * 1.15);
    }
    if (uAtelierBReady > 0.5) {
      vec4 g800 = texture(uAtelierB, uv);
      // Warm dim luxury cabin ambient at night -> crisp golden-hour cabin light in Day mode
      vec3 cabLit = mix(vec3(0.56, 0.54, 0.52), vec3(1.06, 1.03, 0.98), day);
      // Subtle curved glass specular reflection right inside the brushed-gold lip
      float glassSpec = exp(-pow((rOv - 0.91) / 0.026, 2.0)) * smoothstep(0.2, -0.8, ov.x + ov.y) * 0.08 * (1.0 - g800.a);
      col += vec3(0.88, 0.92, 0.98) * glassSpec;
      col = mix(col, g800.rgb * cabLit, clamp(g800.a, 0.0, 1.0));
    } else {
      vec2 ov2 = vec2((uv.x - 0.5) / 0.492, (uv.y - 0.5) / 0.468);
      float rOv2 = length(ov2);
      float inBevel = smoothstep(0.952, 0.972, rOv2);
      float outWall = smoothstep(1.005, 1.032, rOv2);
      if (inBevel > 0.001) {
        float bevelLight = clamp(0.42 - ov2.y * 0.36 - ov2.x * 0.12, 0.08, 0.95);
        vec3 revealCol = mix(vec3(0.042, 0.038, 0.036), vec3(0.18, 0.16, 0.145), bevelLight);
        revealCol = mix(revealCol, mix(vec3(0.24, 0.22, 0.20), vec3(0.54, 0.50, 0.46), bevelLight), day * 0.72);
        vec3 cabinWall = mix(vec3(0.016, 0.015, 0.017), vec3(0.11, 0.10, 0.095), day * 0.65);
        col = mix(col, mix(revealCol, cabinWall, outWall), inBevel);
      }
    }
  }
  return col;
}`, 'cloudSea'],
  33: [`// Curved Japanese upturned pagoda eave roof helper (positive inside roof silhouette)
float jpRoof(vec2 p, float halfW, float roofH, float flare) {
  float ax = abs(p.x);
  if (ax > halfW || p.y < -roofH || p.y > 0.008) return 0.0;
  float u = clamp(ax / max(halfW, 0.001), 0.0, 1.0);
  // Concave swept-up curve of classical Japanese irimoya / pagoda eaves
  float topY = -roofH * pow(1.0 - u, 1.55) - flare * pow(u, 2.6);
  float botY = -flare * 0.85 * pow(u, 2.8) + 0.002;
  return smoothstep(topY - 0.002, topY + 0.002, p.y) * smoothstep(botY + 0.002, botY - 0.002, p.y);
}
vec3 kyotoCourtyard(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float pd = 0.63;
  float cx = (uv.x - 0.5) * aspect;
  float nightMul = 1.0 - 0.48 * day;
  // Deep mossy Kyoto twilight mist warming softly toward paper-lantern amber & gold leaf
  vec3 skyN = mix(vec3(0.011, 0.020, 0.032), vec3(0.048, 0.072, 0.082), pow(clamp(uv.y / pd, 0.0, 1.0), 1.5));
  vec3 skyD = mix(vec3(0.50, 0.60, 0.60), vec3(0.86, 0.84, 0.76), pow(clamp(uv.y / pd, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, day);
  // Warm amber courtyard mist hugging the hills, pavilion & bamboo grove
  col += mix(vec3(0.24, 0.16, 0.07), vec3(0.32, 0.28, 0.20), day) * exp(-pow((uv.y - pd + 0.04) / 0.20, 2.0)) * (0.58 + 0.20 * en);

  if (uv.y < pd) {
    if (uAtelierAReady > 0.5) {
      // Museum-grade Ink-and-Gold-Leaf Kyoto Sanctuary Atelier Plate (Kinkaku-ji, 5-tier Pagoda, mossy Toro lantern & bamboo)
      vec3 plateCol = texture(uAtelierA, clamp(uv, 0.001, 0.999)).rgb;
      vec3 litMod = mix(vec3(0.84, 0.85, 0.92), vec3(1.22, 1.18, 1.08), day);
      col = plateCol * litMod;
      // Live celestial sky (Earth's real Moon / Sun / constellations / meteor showers / Santa / Hanabi / Starlink) gleaming through upper Kyoto mist!
      float skyMask = smoothstep(0.42, 0.08, uv.y);
      col += celestialSky(uv, aspect, day, vec2(clamp(0.40 + uAstro.w * 0.16, 0.28, 0.52), 0.18), vec2(clamp(0.68 + uAstro.z * 0.16, 0.54, 0.80), 0.19), 0.028, 0.88) * skyMask;
      col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x) * skyMask;
      col += shootingStar(uv, aspect, ph, day, uAstro2.y) * skyMask;
      // Warm breathing gold-leaf shimmer over Kinkaku-ji (x=0.64, y=0.45) & interactive stone toro lantern pulse (x=0.905, y=0.55)!
      vec2 kpA = (uv - vec2(0.64, 0.45)) * vec2(aspect, 1.0);
      col += vec3(1.0, 0.82, 0.36) * exp(-dot(kpA, kpA) / 0.022) * (0.14 + 0.16 * en + 0.06 * sin(ph * 0.9)) * nightMul;
      vec2 ltA = (uv - vec2(0.905, 0.55)) * vec2(aspect, 1.0);
      float flameA = 0.82 + 0.18 * sin(ph * 2.1 + sin(ph * 4.3)) + 0.22 * en + 0.85 * uWeather.w;
      col += vec3(1.0, 0.74, 0.28) * (exp(-dot(ltA, ltA) / 0.00025) * 0.75 + exp(-dot(ltA, ltA) / 0.0045) * 0.38) * flameA * nightMul;
    } else {
    col += celestialSky(uv, aspect, day, vec2(clamp(0.38 + uAstro.w * 0.18, 0.26, 0.52), 0.19), vec2(clamp(0.68 + uAstro.z * 0.18, 0.54, 0.80), 0.20), 0.030, 0.92);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);

    // Distant misty Kyoto cedar hills (Higashiyama & Kinugasa ridges)
    float hillFar = pd - (0.145 + 0.055 * sin(uv.x * 3.4 + 0.5) + 0.022 * cos(uv.x * 8.2));
    col = mix(col, mix(vec3(0.016, 0.028, 0.032), vec3(0.34, 0.40, 0.38), day), smoothstep(hillFar - 0.008, hillFar + 0.006, uv.y) * 0.85);
    float gardenH = pd - (0.068 + 0.030 * sin(uv.x * 4.6 + 1.1) + 0.012 * vnoise(vec2(uv.x * 18.0, 1.4)));
    col = mix(col, mix(vec3(0.013, 0.024, 0.024), vec3(0.24, 0.30, 0.26), day), smoothstep(gardenH - 0.006, gardenH + 0.005, uv.y) * 0.94);

    // =========================================================================
    // 1) TALL 5-TIER JAPANESE PAGODA (Goju-no-to) on the misty left hillside!
    // =========================================================================
    {
      vec2 pg = (uv - vec2(0.25, pd - 0.048)) * vec2(aspect, 1.0);
      if (abs(pg.x) < 0.16 && pg.y < 0.04 && pg.y > -0.38) {
        float pMask = 0.0;
        vec3 pCol = mix(vec3(0.022, 0.022, 0.028), vec3(0.26, 0.24, 0.22), day);
        float tierY = 0.0;
        for (int t = 0; t < 5; t++) {
          float ft = float(t);
          float wWall = mix(0.050, 0.026, ft / 4.0);
          float hWall = mix(0.044, 0.030, ft / 4.0);
          float wRoof = mix(0.088, 0.048, ft / 4.0);
          float hRoof = mix(0.024, 0.017, ft / 4.0);
          // Timber core + warm amber shoji lantern band between each tier
          float inW = smoothstep(wWall + 0.002, wWall - 0.001, abs(pg.x)) * step(tierY - hWall, pg.y) * step(pg.y, tierY);
          if (inW > 0.02) {
            float shoji = smoothstep(wWall * 0.72, wWall * 0.58, abs(pg.x)) * smoothstep(hWall * 0.34, hWall * 0.20, abs(pg.y - (tierY - hWall * 0.48)));
            float mull = smoothstep(0.18, 0.35, abs(fract(pg.x * 160.0) - 0.5));
            vec3 wc = mix(vec3(0.024, 0.020, 0.022), vec3(0.28, 0.24, 0.20), day);
            wc += vec3(1.0, 0.76, 0.36) * shoji * (0.45 + 0.55 * mull) * (0.85 + 0.20 * en) * nightMul;
            pCol = mix(pCol, wc, inW);
            pMask = max(pMask, inW);
          }
          // Upturned sweeping pagoda eave roof
          float rM = jpRoof(pg - vec2(0.0, tierY - hWall), wRoof, hRoof, 0.009 - ft * 0.001);
          if (rM > 0.02) {
            vec3 rc = mix(vec3(0.018, 0.022, 0.028), vec3(0.18, 0.20, 0.22), day);
            // Soft golden moonlit rim along the top ridge of each curved roof
            float edgeG = exp(-pow((pg.y - (tierY - hWall - hRoof * 0.55)) / 0.006, 2.0)) * 0.32;
            rc += vec3(0.95, 0.78, 0.44) * edgeG * nightMul;
            pCol = mix(pCol, rc, rM);
            pMask = max(pMask, rM);
          }
          tierY -= (hWall + hRoof * 0.42);
        }
        // Ornate tall bronze Sorin spire crowning the 5th tier!
        float spireH = 0.072;
        float spireM = smoothstep(0.0038, 0.0014, abs(pg.x)) * step(tierY - spireH, pg.y) * step(pg.y, tierY + 0.005);
        float rings = exp(-pow(fract((pg.y - tierY) * 140.0) - 0.5, 2.0) * 30.0) * smoothstep(0.008, 0.004, abs(pg.x)) * step(tierY - spireH * 0.78, pg.y) * step(pg.y, tierY - 0.008);
        float finialGlow = exp(-dot(pg - vec2(0.0, tierY - spireH), pg - vec2(0.0, tierY - spireH)) / 0.00004);
        float spTot = clamp(max(spireM, rings * 0.85), 0.0, 1.0);
        if (spTot > 0.02) {
          pCol = mix(pCol, vec3(0.76, 0.62, 0.34), spTot * 0.88);
          pMask = max(pMask, spTot);
        }
        col = mix(col, pCol, pMask * 0.94);
        col += vec3(1.0, 0.84, 0.46) * finialGlow * 0.85 * nightMul;
      }
      // Smooth unbounded ambient temple lantern aura (zero rectangular edge!)
      col += vec3(1.0, 0.80, 0.42) * exp(-dot(pg - vec2(0.0, -0.11), pg - vec2(0.0, -0.11)) / 0.022) * 0.15 * nightMul;
    }

    // =========================================================================
    // 2) KINKAKU-JI (THE GOLDEN PAVILION) across the Mirror Pond (x = 0.525)!
    // =========================================================================
    {
      vec2 kp = (uv - vec2(0.525, pd)) * vec2(aspect, 1.0);
      if (abs(kp.x) < 0.24 && kp.y <= 0.008 && kp.y > -0.32) {
        // Mossy stone temple foundation & timber veranda pier right on the mirror pond
        float fnd = smoothstep(0.148, 0.140, abs(kp.x)) * step(-0.018, kp.y) * step(kp.y, 0.005);
        col = mix(col, mix(vec3(0.024, 0.028, 0.026), vec3(0.32, 0.32, 0.30), day), fnd * 0.96);

        // Tier 1 (Ground floor Shinden timber & luminous warm shoji paper screens)
        float t1 = smoothstep(0.128, 0.122, abs(kp.x)) * step(-0.068, kp.y) * step(kp.y, -0.016);
        if (t1 > 0.02) {
          vec3 c1 = mix(vec3(0.042, 0.032, 0.024), vec3(0.36, 0.30, 0.24), day);
          float sh1 = smoothstep(0.105, 0.095, abs(kp.x)) * smoothstep(0.018, 0.010, abs(kp.y + 0.042));
          float bar1 = smoothstep(0.12, 0.32, abs(fract(kp.x * 115.0) - 0.5));
          c1 += vec3(1.0, 0.78, 0.38) * sh1 * (0.40 + 0.60 * bar1) * (0.90 + 0.22 * en) * nightMul;
          col = mix(col, c1, t1 * 0.96);
        }
        // Tier 1 wide swept dark-cedar roof
        float r1 = jpRoof(kp - vec2(0.0, -0.066), 0.168, 0.028, 0.013);
        if (r1 > 0.02) {
          vec3 rc1 = mix(vec3(0.026, 0.024, 0.028), vec3(0.20, 0.20, 0.22), day);
          rc1 += vec3(0.95, 0.78, 0.42) * exp(-pow((kp.y + 0.072) / 0.006, 2.0)) * 0.28 * nightMul;
          col = mix(col, rc1, r1 * 0.98);
        }

        // Tier 2 (Radiant Gold-Leaf Pavilion Wall + glowing lacquer-framed windows!)
        float t2 = smoothstep(0.102, 0.096, abs(kp.x)) * step(-0.122, kp.y) * step(kp.y, -0.082);
        if (t2 > 0.02) {
          float gShimmer = 0.88 + 0.12 * sin(kp.x * 90.0 + ph * 0.35);
          vec3 goldLeaf = mix(vec3(0.74, 0.56, 0.20), vec3(0.96, 0.78, 0.34), gShimmer) * (0.72 + 0.28 * day + 0.16 * en);
          float pil2 = smoothstep(0.12, 0.26, abs(fract(kp.x * 78.0) - 0.5));
          goldLeaf *= (0.76 + 0.24 * pil2);
          float win2 = smoothstep(0.078, 0.070, abs(kp.x)) * smoothstep(0.013, 0.007, abs(kp.y + 0.102)) * smoothstep(0.28, 0.42, abs(fract(kp.x * 54.0) - 0.5));
          goldLeaf += vec3(1.0, 0.88, 0.52) * win2 * 0.55 * nightMul;
          col = mix(col, goldLeaf, t2 * 0.97);
        }
        // Tier 2 sweeping roof
        float r2 = jpRoof(kp - vec2(0.0, -0.120), 0.136, 0.025, 0.012);
        if (r2 > 0.02) {
          vec3 rc2 = mix(vec3(0.028, 0.024, 0.028), vec3(0.22, 0.20, 0.20), day);
          rc2 += vec3(1.0, 0.82, 0.42) * exp(-pow((kp.y + 0.126) / 0.005, 2.0)) * 0.35 * nightMul;
          col = mix(col, rc2, r2 * 0.98);
        }

        // Tier 3 (Top Golden Kukkyōchō Chamber with arched Zen kato-mado window!)
        float t3 = smoothstep(0.068, 0.062, abs(kp.x)) * step(-0.168, kp.y) * step(kp.y, -0.134);
        if (t3 > 0.02) {
          vec3 goldTop = vec3(0.92, 0.74, 0.30) * (0.78 + 0.22 * day + 0.18 * en);
          // Iconic arched Zen window centered on the 3rd floor
          vec2 aw = kp - vec2(0.0, -0.150);
          float archW = smoothstep(0.018, 0.012, length(aw * vec2(1.1, 0.85)));
          goldTop += vec3(1.0, 0.90, 0.58) * archW * 0.65 * nightMul;
          col = mix(col, goldTop, t3 * 0.97);
        }
        // Soaring pyramidal crown roof + gilded Hoo (Phoenix) finial at apex!
        float r3 = jpRoof(kp - vec2(0.0, -0.166), 0.104, 0.044, 0.011);
        if (r3 > 0.02) {
          vec3 rc3 = mix(vec3(0.030, 0.026, 0.028), vec3(0.22, 0.20, 0.20), day);
          rc3 += vec3(1.0, 0.84, 0.44) * exp(-pow((kp.y + 0.184) / 0.012, 2.0)) * 0.36 * nightMul;
          col = mix(col, rc3, r3 * 0.98);
        }
        // Gilded Phoenix (Hoo) silhouette & warm golden halo crowning Kinkaku-ji!
        vec2 phx = kp - vec2(0.0, -0.220);
        float phxBody = smoothstep(0.009, 0.004, length(phx * vec2(1.0, 1.3)));
        float phxWing = smoothstep(0.018, 0.008, abs(phx.x)) * smoothstep(0.006, 0.002, abs(phx.y + abs(phx.x) * 0.45));
        col = mix(col, vec3(1.0, 0.86, 0.42), clamp(max(phxBody, phxWing), 0.0, 1.0));
        col += vec3(1.0, 0.82, 0.40) * exp(-dot(phx, phx) / 0.00018) * 0.95 * nightMul;
      }
      // Smooth unbounded warm gold-leaf Kinkaku-ji twilight aura (zero rectangular edge!)
      col += vec3(1.0, 0.80, 0.38) * exp(-dot(kp - vec2(0.0, -0.10), kp - vec2(0.0, -0.10)) / 0.032) * 0.22 * nightMul;
    }

    // Swaying Bamboo Grove silhouettes framing ONLY the far left & far right edges so Pagoda, Golden Pavilion & Stone Lantern shine cleanly!
    for (int l = 0; l < 2; l++) {
      float fl = float(l);
      float cols = 9.0 + fl * 7.0;
      float bx = uv.x * aspect * cols;
      float bid = floor(bx);
      float bh = h21(vec2(bid, 3.1 + fl * 5.7));
      float openView = smoothstep(0.29, 0.41, abs(uv.x - 0.51));
      if (bh > 0.34 && openView > 0.05) {
        float sway = (0.04 + 0.05 * fl) * (1.0 + uWeather.y * 0.8) * sin(ph * (0.42 + 0.22 * bh) + bid * 1.9) * pow(clamp(pd - uv.y, 0.0, 1.0), 1.4);
        float stalkPos = 0.5 + (bh - 0.5) * 0.48 + sway;
        float distS = abs(fract(bx) - stalkPos) / cols;
        float thick = (0.0075 - 0.0025 * fl) * (0.75 + 0.5 * bh);
        float inStalk = smoothstep(thick, thick * 0.45, distS);
        float node = smoothstep(0.08, 0.02, abs(fract(uv.y * (11.0 + fl * 4.0) + bh * 5.0) - 0.5)) * inStalk;
        vec3 bCol = mix(vec3(0.012, 0.024, 0.020), vec3(0.18, 0.28, 0.20), day) * (0.75 + 0.25 * fl);
        bCol += vec3(0.28, 0.38, 0.24) * node * 0.35;
        col = mix(col, bCol, inStalk * openView * (0.90 - 0.28 * fl));
      }
    }

    // =========================================================================
    // 3) SCULPTED TRADITIONAL JAPANESE STONE LANTERN (Kasuga / Yukimi Toro)
    //    on a mossy boulder right beside the water's edge (x = 0.775)!
    // =========================================================================
    {
      vec2 lp = (uv - vec2(0.775, pd - 0.092)) * vec2(aspect, 1.0);
      // Mossy garden boulder at the pond waterline
      float rock = smoothstep(0.068, 0.046, length((lp - vec2(0.0, 0.095)) * vec2(0.82, 1.95)) + 0.006 * sin(lp.x * 70.0));
      col = mix(col, mix(vec3(0.020, 0.032, 0.024), vec3(0.28, 0.32, 0.26), day), rock * 0.96);
      // Carved stone base (kiso), tapered pedestal shaft (sao), lotus platform (chudai), firebox (hibukuro), wide curved umbrella roof (kasa) & lotus finial (hoju)!
      float kiso   = smoothstep(0.032, 0.027, abs(lp.x)) * step(0.066, lp.y) * step(lp.y, 0.084);
      float sao    = smoothstep(0.012 + (lp.y - 0.015) * 0.05, 0.009 + (lp.y - 0.015) * 0.05, abs(lp.x)) * step(0.014, lp.y) * step(lp.y, 0.068);
      float chudai = smoothstep(0.028 - max(lp.y - 0.006, 0.0) * 0.8, 0.024 - max(lp.y - 0.006, 0.0) * 0.8, abs(lp.x)) * step(0.004, lp.y) * step(lp.y, 0.018);
      float box    = smoothstep(0.022, 0.018, abs(lp.x)) * step(-0.026, lp.y) * step(lp.y, 0.006);
      float kasa   = jpRoof(lp - vec2(0.0, -0.024), 0.054, 0.026, 0.009);
      float hoju   = smoothstep(0.009, 0.005, length((lp - vec2(0.0, -0.056)) * vec2(1.2, 0.9)));
      float toroM  = clamp(max(max(kiso, sao), max(max(chudai, box), max(kasa, hoju))), 0.0, 1.0);
      if (toroM > 0.01) {
        float gran = 0.88 + 0.12 * vnoise(lp * 180.0);
        vec3 stone = mix(vec3(0.044, 0.048, 0.044), vec3(0.50, 0.49, 0.45), day) * gran;
        // Soft warm candlelight rim under the stone umbrella roof
        float underRim = exp(-pow((lp.y + 0.024) / 0.006, 2.0)) * smoothstep(0.048, 0.018, abs(lp.x));
        stone += vec3(1.0, 0.72, 0.30) * underRim * 0.45 * nightMul;
        col = mix(col, stone, toroM * 0.97);
      }
      // Warm breathing candlelight glow inside the carved firebox lattice (+ interactive Play-the-Room tap boost!)
      float flame = 0.84 + 0.16 * sin(ph * 2.1 + sin(ph * 4.3)) + 0.22 * en + 0.65 * uWeather.w;
      float fWin = smoothstep(0.013, 0.009, abs(lp.x)) * smoothstep(0.012, 0.008, abs(lp.y + 0.010));
      float lat = smoothstep(0.0014, 0.0024, abs(lp.x)) * smoothstep(0.0014, 0.0024, abs(lp.y + 0.010));
      col += vec3(1.0, 0.74, 0.30) * (fWin * (0.55 + 0.95 * lat) + exp(-dot(lp + vec2(0.0, 0.010), lp + vec2(0.0, 0.010)) / 0.0055) * 0.48) * flame * (1.0 - 0.42 * day);
    }
    }
  } else {
    // Black mirror koi pond reflecting Kinkaku-ji Golden Pavilion, 5-tier Pagoda, Stone Lantern & expanding raindrop ripples!
    float dy = uv.y - pd;
    vec3 pondN = mix(vec3(0.008, 0.016, 0.018), vec3(0.018, 0.032, 0.034), exp(-dy * 3.0));
    vec3 pondD = mix(vec3(0.24, 0.32, 0.30), vec3(0.42, 0.48, 0.44), exp(-dy * 2.5));
    col = mix(pondN, pondD, day);
    float ripWave = sin(dy * 95.0 - ph * 0.26 + cx * 14.0) * 0.0050 + cos(dy * 165.0 + ph * 0.18 - cx * 22.0) * 0.0016; // very slow, still water
    float flame = 0.84 + 0.05 * sin(ph * 0.5) + 0.20 * en + 0.55 * uWeather.w;
    if (uAtelierAReady > 0.5) {
      // True live rippling black-lacquer mirror reflection of the actual Kinkaku-ji Atelier plate!
      vec2 refUv = vec2(clamp(uv.x + ripWave * (1.1 + dy * 2.4), 0.002, 0.998), clamp(pd - dy * 1.15 + ripWave * 0.55, 0.04, pd - 0.006));
      vec3 refTex = texture(uAtelierA, refUv).rgb * mix(vec3(0.72, 0.70, 0.64), vec3(0.95, 0.92, 0.86), day);
      float refFade = exp(-dy * 2.8) * (0.68 + 0.06 * sin(dy * 120.0 - ph * 0.30));
      col = mix(col, col * 0.35 + refTex * 0.85, clamp(refFade, 0.0, 0.88));
      // Extra warm gold-leaf shimmer & lantern reflection column rippling across the mirror water
      float lRefA = exp(-pow(((uv.x - 0.905) * aspect + ripWave) / (0.026 + dy * 0.12), 2.0)) * exp(-dy * 3.2);
      col += vec3(1.0, 0.74, 0.28) * lRefA * 0.55 * flame * nightMul;
    } else {
      float pRefX = (uv.x - 0.525) * aspect + ripWave * 1.2;
      float pavWidth = mix(0.115, 0.042, clamp(dy / 0.24, 0.0, 1.0));
      float pavRef = exp(-pow(pRefX / max(pavWidth, 0.01), 2.0)) * exp(-dy * 4.2) * (0.76 + 0.10 * sin(dy * 130.0 - ph * 0.30));
      col += vec3(0.98, 0.76, 0.30) * pavRef * 0.58 * (0.85 + 0.20 * en) * (1.0 - 0.38 * day);
      float pgRefX = (uv.x - 0.25) * aspect + ripWave;
      float pgRef = exp(-pow(pgRefX / (0.045 + dy * 0.08), 2.0)) * exp(-dy * 5.0);
      col += vec3(0.95, 0.72, 0.32) * pgRef * 0.26 * nightMul;
      float lRefX = (uv.x - 0.775) * aspect;
      float lRef = exp(-pow((lRefX + ripWave) / (0.030 + dy * 0.13), 2.0)) * exp(-dy * 3.4);
      col += vec3(1.0, 0.72, 0.28) * lRef * 0.65 * flame * (1.0 - 0.42 * day);
    }

    // Two luminous golden-orange Koi fish gliding serenely beneath the dark pond surface
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float ka = ph * (fk < 0.5 ? 0.16 : -0.12) + fk * 3.1;
      vec2 kp = vec2((fk < 0.5 ? 0.46 : 0.62) + 0.14 * cos(ka), pd + 0.12 + 0.055 * sin(ka * 1.3));
      vec2 kDir = normalize(vec2(-0.14 * sin(ka), 0.055 * 1.3 * cos(ka * 1.3)) * (fk < 0.5 ? 1.0 : -1.0));
      vec2 dk = (uv - kp) * vec2(aspect, 1.0);
      float along = dot(dk, kDir);
      float side = dk.x * (-kDir.y) + dk.y * kDir.x + 0.004 * sin(along * 85.0 - ph * 4.5) * smoothstep(0.01, -0.04, along);
      float koiBody = exp(-(pow(along / 0.036, 2.0) + pow(side / (0.009 * smoothstep(-0.045, 0.015, along)), 2.0)));
      vec3 koiCol = fk < 0.5 ? vec3(0.95, 0.48, 0.18) : vec3(0.96, 0.78, 0.42);
      col += koiCol * koiBody * 0.46;
    }

    // Two slow, faint raindrop rings on the pond, one fading as the next begins (about 16 s each). No glints: keep it subtle.
    for (int r = 0; r < 2; r++) {
      float fr = float(r);
      float t = ph * 0.062 + fr * 0.5;
      float cyc = floor(t);
      float age = fract(t);
      vec2 rp = vec2(0.20 + 0.60 * h21(vec2(cyc, fr + 1.3)), pd + 0.05 + 0.22 * h21(vec2(cyc, fr + 5.9)));
      vec2 dr = (uv - rp) * vec2(aspect, 2.6);
      float rad = 0.012 + age * 0.10;
      float ring = exp(-pow((length(dr) - rad) / 0.0050, 2.0)) * smoothstep(0.0, 0.18, age) * pow(1.0 - age, 1.5);
      col += mix(vec3(0.30, 0.40, 0.42), vec3(0.12, 0.14, 0.14), day) * ring * 0.34;
    }
  }

  // Fine gentle evening rain threads falling across the Kyoto sanctuary
  vec2 rp = rot2(-0.07) * vec2(cx, uv.y);
  float rcol = floor(rp.x * 88.0);
  float rh = h21(vec2(rcol, 7.3));
  float fy = fract(rp.y * 2.6 - ph * 0.44 * (0.7 + 0.5 * rh) + rh * 19.0);
  float xd = (fract(rp.x * 88.0) - 0.5) / 88.0;
  float streak = glw(xd, 0.0009) * smoothstep(0.84, 1.0, fy) * step(0.62 - 0.22 * uWeather.x, rh);
  col += vec3(0.76, 0.84, 0.86) * streak * (0.20 + 0.18 * uWeather.x) * (1.0 - 0.4 * day);

  // Dark wooden Engawa veranda framing (overhead eave + slender left/right cedar pillars + quiet deck sill)
  float eave = smoothstep(0.085, 0.068, uv.y);
  float sill = smoothstep(0.928, 0.942, uv.y);
  float postL = smoothstep(0.048, 0.036, uv.x);
  float postR = smoothstep(0.952, 0.964, uv.x);
  float woodM = clamp(max(max(eave, sill), max(postL, postR)), 0.0, 1.0);
  vec3 woodCol = mix(vec3(0.018, 0.014, 0.012), vec3(0.14, 0.10, 0.08), day);
  col = mix(col, woodCol, woodM * 0.95);
  col += vec3(0.95, 0.74, 0.42) * exp(-pow((uv.y - 0.930) / 0.003, 2.0)) * 0.16 * (1.0 - 0.4 * day);
  return col;
}`, 'kyotoCourtyard'],
  34: [`// Multi-scale procedural 3D impact crater heightfield (real shadowed bowls & raised rims for Moon & Mars!)
float craterHeight(vec2 q) {
  float h = 0.0;
  for (int oct = 0; oct < 2; oct++) {
    float sc = oct == 0 ? 1.0 : 2.35;
    float amp = oct == 0 ? 1.0 : 0.45;
    vec2 g = q * sc;
    vec2 id = floor(g), f = fract(g);
    float best = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 nb = vec2(float(i), float(j));
        vec2 cid = id + nb;
        float ch = h21(cid + float(oct) * 19.3);
        if (ch > 0.42) {
          vec2 ctr = nb + vec2(h21(cid + 3.1), h21(cid + 8.7)) * 0.72 + 0.14;
          float rad = mix(0.16, 0.42, h21(cid + 14.9));
          float d = length(f - ctr) / rad;
          if (d < 1.35) {
            float bowl = smoothstep(0.0, 0.92, d) - 1.0; // concave depression inside rim
            float rim  = exp(-pow((d - 0.96) / 0.16, 2.0)) * 0.34;
            float peak = exp(-d * d * 24.0) * 0.22 * step(0.76, ch); // central peak on large craters
            best += (bowl * 0.62 + rim + peak) * amp;
          }
        }
      }
    }
    h += best;
  }
  return h;
}
vec3 orbitalCupola(vec2 uv, float aspect, float ph, float en, float br, float day) {
  vec2 p = (uv - vec2(0.5, 0.50)) * vec2(aspect, 1.0);
  // Deep orbital space black-indigo
  vec3 col = vec3(0.004, 0.007, 0.016);

  // Seamless 3-World Solar System Grand Tour (~36 s per world, 108 s full cycle):
  // 0: Mars Orbit + SpaceX Nascent Colony ("Mars Base Alpha") -> 1: Cratered Moon + Earthrise -> 2: Earth Orbit + Aurora
  float worldPer = 36.0;
  float cyc = mod(ph / worldPer, 3.0);
  float wMars  = (smoothstep(2.86, 3.0, cyc) + smoothstep(1.0, 0.86, cyc) * step(cyc, 1.0)) * (1.0 - step(1.0, cyc) * (1.0 - step(2.86, cyc)));
  // Smooth continuous circular weights for 3 worlds (Mars [0..1], Moon [1..2], Earth [2..3])
  float f0 = clamp(1.0 - abs(cyc - 0.5) * 1.15, 0.0, 1.0);
  float f1 = clamp(1.0 - abs(cyc - 1.5) * 1.15, 0.0, 1.0);
  float f2 = clamp(1.0 - abs(cyc - 2.5) * 1.15, 0.0, 1.0);
  float dWrap = min(abs(cyc - 0.0), abs(cyc - 3.0));
  wMars = smoothstep(0.0, 0.18, cyc) * smoothstep(1.12, 0.88, cyc) + smoothstep(0.14, 0.0, dWrap) * 0.5;
  float wMoon = smoothstep(0.88, 1.12, cyc) * smoothstep(2.12, 1.88, cyc);
  float wEarth = smoothstep(1.88, 2.12, cyc) * smoothstep(3.0, 2.86, cyc) + smoothstep(0.14, 0.0, dWrap) * 0.5;
  float wSum = max(wMars + wMoon + wEarth, 0.001);
  wMars /= wSum; wMoon /= wSum; wEarth /= wSum;

  // Live sky objects: Earth's live Moon (in Earth orbit — without sea-horizon rocket launch), plus Starlink shell arc & rising amber Mars!
  col += realMoon((uv - vec2(clamp(0.28 + uAstro.w * 0.20, 0.18, 0.44), 0.21)) * vec2(aspect, 1.0), 0.028, uAstro.x, 0.0) * 0.95 * wEarth;
  col += specialSkyEvents(uv, aspect, ph, 0.0, vec4(uEvent.x, uEvent.y, uEvent.z * (1.0 - wEarth), uEvent.w * (1.0 - wEarth)));
  col += seasonalConstellation(uv, aspect, 0.0, ph, uAstro2.x);
  col += shootingStar(uv, aspect, ph, 0.0, uAstro2.y);

  // EARTH ORBIT SPECIAL: Faint glowing Starlink shell arc sweeping cleanly along Earth's curved blue limb + rising amber pinpoint of Mars!
  if (wEarth > 0.01) {
    // 1) Distant warm amber pinpoint of Mars rising gently above Earth's sapphire atmospheric rim!
    vec2 marsP = p - vec2(0.18, -0.055 - 0.018 * sin(ph * 0.06));
    float mCore = exp(-dot(marsP, marsP) / 0.000014) * 1.85;
    float mHalo = exp(-dot(marsP, marsP) / 0.00018) * 0.48;
    float mCross = (exp(-pow(marsP.x / 0.0011, 2.0)) * exp(-pow(marsP.y / 0.012, 2.0)) + exp(-pow(marsP.y / 0.0011, 2.0)) * exp(-pow(marsP.x / 0.012, 2.0))) * 0.35;
    col += vec3(1.0, 0.54, 0.30) * (mCore + mHalo + mCross) * wEarth;
    // 2) Starlink orbital shell arc (12 tiny pearl-silver satellites sweeping cleanly along Earth's curved limb!)
    if (uEvent.z > 0.01 && uSky.z >= 0.0) {
      vec2 limbC = vec2(0.0, 1.24);
      float shellR = 1.192;
      float arcHead = mix(-0.46, 0.76, uSky.z);
      for (int sl = 0; sl < 12; sl++) {
        float fsl = float(sl);
        float aS = arcHead - fsl * 0.026;
        if (aS > -0.45 && aS < 0.45) {
          vec2 satP = limbC + vec2(sin(aS), -cos(aS)) * shellR;
          vec2 ds = p - satP;
          float sFade = smoothstep(-0.45, -0.32, aS) * smoothstep(0.45, 0.30, aS);
          float dotS = exp(-dot(ds, ds) / 0.000007) * 1.4 + exp(-dot(ds, ds) / 0.000045) * 0.35;
          col += vec3(0.88, 0.95, 1.0) * dotS * sFade * uEvent.z * wEarth;
        }
      }
    }
  }

  // Prominent Iconic "Blue Marble" Earthrise + Orbiting SpaceX Starship HLS + Lunar Satellite Train (wMoon)!
  if (wMoon > 0.01) {
    // 1) Prominent Blue Marble Earth framed cleanly inside the upper-right central cupola window!
    vec2 erP = (uv - vec2(0.57, 0.33)) * vec2(aspect, 1.0);
    float erR = 0.092;
    float erD = length(erP) / erR;
    if (erD < 1.65) {
      float mask = smoothstep(1.03, 0.96, erD);
      float zE = sqrt(max(0.0, 1.0 - min(erD * erD, 1.0)));
      vec3 nE = normalize(vec3(erP / erR, zE));
      float sunL = smoothstep(-0.18, 0.50, dot(nE, normalize(vec3(0.68, -0.34, 0.64))));
      vec2 spUV = nE.xy * 2.4 + vec2(ph * 0.012, 0.8);
      float landE = smoothstep(0.47, 0.58, fbm2(spUV * 1.45));
      float desertE = smoothstep(0.55, 0.78, fbm2(spUV * 2.2 + 3.1)) * landE;
      float cld = smoothstep(0.46, 0.76, fbm2(nE.xy * 3.8 + vec2(ph * 0.018, 1.4)));
      vec3 oceanC = vec3(0.06, 0.28, 0.72);
      vec3 contC = mix(vec3(0.18, 0.48, 0.26), vec3(0.76, 0.64, 0.42), desertE);
      vec3 dayEarth = mix(mix(oceanC, contC, landE), vec3(0.96, 0.98, 1.0), cld * 0.76);
      // Warm golden city webs glittering softly across Earth's shadowed night crescent!
      float nCities = pow(clamp(fbm2(spUV * 4.5 + 1.9), 0.0, 1.0), 3.4) * landE * (1.0 - sunL) * (1.0 - cld * 0.5);
      vec3 eSurf = dayEarth * (0.04 + 0.96 * sunL) + vec3(1.0, 0.80, 0.40) * nCities * 0.95;
      // Luminous sapphire-cyan atmospheric Rayleigh limb rim!
      eSurf += vec3(0.32, 0.74, 1.0) * pow(1.0 - zE, 2.6) * (0.28 + 0.72 * sunL) * 0.95;
      col = mix(col, eSurf, mask * wMoon * 0.98);
      col += vec3(0.24, 0.62, 1.0) * exp(-max(erD - 1.0, 0.0) * 6.5) * smoothstep(0.85, 1.04, erD) * 0.34 * wMoon;
    }

    // 2) Orbiting Lunar Relay Satellites + Starlink-style 6-Satellite Pearl Train curving above the Moon!
    for (int sat = 0; sat < 6; sat++) {
      float fs = float(sat);
      float su = localTurn(0.0, 4.0) * 1.18 - fs * 0.032;
      float sFade = smoothstep(0.03, 0.14, su) * smoothstep(0.97, 0.84, su);
      vec2 sPos = vec2(mix(-0.46, 0.46, su), -0.08 - 0.10 * sin(su * 3.14159));
      vec2 ds = p - sPos;
      float glint = 0.68 + 0.32 * sin(ph * 2.4 + fs * 1.7);
      // Crisp sunlit satellite bus + twin miniature sapphire solar-panel wings
      float sDot = exp(-dot(ds, ds) / 0.000010) * 1.45;
      float sWing = exp(-pow(ds.y / 0.0014, 2.0)) * exp(-pow(ds.x / 0.0075, 2.0)) * 0.65;
      col += mix(vec3(0.95, 0.97, 1.0), vec3(0.44, 0.78, 1.0), 0.35) * (sDot + sWing) * glint * sFade * wMoon;
    }
    // Closer Lunar Communications Relay Satellite with twin distinct sapphire solar arrays gliding past Earth!
    {
      float ru = localTurn(1.0, 4.0);
      float rFade = smoothstep(0.04, 0.16, ru) * smoothstep(0.96, 0.84, ru);
      vec2 rPos = vec2(mix(0.36, -0.34, ru), -0.22 + 0.04 * sin(ru * 6.28318));
      vec2 dr = rot2(0.24) * (p - rPos);
      if (abs(dr.x) < 0.045 && abs(dr.y) < 0.022 && rFade > 0.01) {
        float bus = smoothstep(0.0065, 0.0045, abs(dr.x)) * smoothstep(0.0055, 0.0038, abs(dr.y));
        float wings = smoothstep(0.034, 0.031, abs(dr.x)) * step(0.008, abs(dr.x)) * smoothstep(0.0045, 0.0032, abs(dr.y));
        float dish = smoothstep(0.0045, 0.0028, length(dr - vec2(0.0, 0.0075)));
        float cellG = 0.75 + 0.25 * sin(dr.x * 520.0);
        col = mix(col, vec3(0.88, 0.78, 0.46), bus * rFade * 0.95);
        col = mix(col, vec3(0.16, 0.44, 0.86) * cellG, wings * rFade * 0.92);
        col = mix(col, vec3(0.92, 0.94, 0.98), dish * rFade * 0.92);
        col += vec3(0.45, 0.82, 1.0) * exp(-dot(dr, dr) / 0.00018) * 0.25 * rFade * wMoon;
      }
    }

    // 3) Gleaming SpaceX Starship HLS (Lunar Human Landing System) gliding calmly across Lunar Orbit!
    {
      float shU = localTurn(2.0, 4.0);
      float shFade = smoothstep(0.04, 0.16, shU) * smoothstep(0.96, 0.82, shU);
      vec2 shPos = vec2(mix(-0.24, 0.16, shU), 0.015 - 0.025 * sin(shU * 3.14159));
      // Slight sleek orbital pitch angle (-0.42 rad) over the cratered lunar limb
      vec2 ds = rot2(-0.42) * (p - shPos);
      if (abs(ds.x) < 0.075 && abs(ds.y) < 0.035 && shFade > 0.01) {
        // Horizontal nose pointing right (+x): white-and-steel Starship HLS fuselage + tapered nosecone
        float tBody = clamp((ds.x + 0.042) / 0.084, 0.0, 1.0);
        float hullR = 0.0088 * smoothstep(1.0, 0.68, tBody);
        float inHull = smoothstep(hullR + 0.0014, hullR - 0.0006, abs(ds.y)) * step(-0.042, ds.x) * step(ds.x, 0.042);
        // Forward & aft aero flaps / landing-leg pods
        float aftFin = smoothstep(0.0155, 0.0135, abs(ds.y)) * step(0.007, abs(ds.y)) * step(-0.042, ds.x) * step(ds.x, -0.025);
        float fwdFin = smoothstep(0.0125, 0.0105, abs(ds.y)) * step(0.0055, abs(ds.y)) * step(0.014, ds.x) * step(ds.x, 0.026);
        if (inHull > 0.01 || aftFin > 0.01 || fwdFin > 0.01) {
          float sunSide = clamp(0.68 - ds.y * 52.0, 0.16, 1.0);
          // Iconic HLS crisp white thermal coating + brushed stainless rings + dark solar band + crew viewport!
          vec3 shipC = mix(vec3(0.24, 0.27, 0.34), vec3(0.96, 0.97, 1.0), sunSide);
          float solarBand = step(-0.006, ds.x) * step(ds.x, 0.007);
          shipC = mix(shipC, vec3(0.08, 0.18, 0.34), solarBand * 0.85);
          float crewWin = smoothstep(0.0022, 0.0010, abs(ds.y + 0.001)) * step(0.016, ds.x) * step(ds.x, 0.022);
          shipC += vec3(1.0, 0.86, 0.52) * crewWin * 0.95;
          float mShip = clamp(max(inHull, max(aftFin, fwdFin)), 0.0, 1.0);
          col = mix(col, shipC, mShip * shFade * wMoon * 0.98);
        }
        // Subtle glowing blue-gold Raptor / upper-ring thruster plume trailing behind Starship HLS!
        vec2 pl = ds - vec2(-0.056, 0.0);
        float thr = exp(-pow(pl.y / 0.0045, 2.0)) * exp(-pow(pl.x / 0.018, 2.0)) * step(ds.x, -0.040);
        col += mix(vec3(0.45, 0.82, 1.0), vec3(1.0, 0.86, 0.56), 0.35) * thr * (0.95 + 0.25 * sin(ph * 5.0)) * shFade * wMoon;
      }
    }
  }
  // Distant pale-blue dot of Earth & tiny Phobos in the Martian sky (wMars)!
  if (wMars > 0.01) {
    vec2 dotE = (uv - vec2(0.70, 0.22)) * vec2(aspect, 1.0);
    col += vec3(0.56, 0.84, 1.0) * (exp(-dot(dotE, dotE) / 0.000018) * 1.4 + exp(-dot(dotE, dotE) / 0.00018) * 0.35) * wMars;
    vec2 phob = (uv - vec2(0.28, 0.25)) * vec2(aspect, 1.0);
    float phD = length(phob * vec2(0.88, 1.15));
    col += vec3(0.68, 0.62, 0.56) * smoothstep(0.012, 0.009, phD) * 0.72 * wMars;
  }

  // =========================================================================
  // CLASSIC BRUSHED-SILVER SAUCER UFO gliding silently outside the cupola windows!
  // =========================================================================
  {
    float uu = wMoon > 0.5 ? localTurn(3.0, 4.0) : localTurn(0.0, 1.0);
    if (uu > 0.0) {
      float uFade = smoothstep(0.0, 0.14, uu) * smoothstep(1.0, 0.82, uu);
      vec2 uPos = vec2(mix(-0.56, 0.58, uu), mix(-0.18, -0.05, uu) + 0.038 * sin(uu * 6.28318));
      vec2 du = p - uPos;
      // Gentle banking tilt as the saucer glides past the hexagonal window panes
      du = rot2(-0.12 + 0.08 * sin(uu * 3.14159)) * du;
      // Sleek lenticular brushed-silver disc hull
      float discD = length(vec2(du.x / 0.052, du.y / 0.0135));
      float inDisc = smoothstep(1.04, 0.92, discD);
      // Raised translucent glass cockpit cupola dome on top
      vec2 domeP = du - vec2(0.0, -0.009);
      float domeD = length(vec2(domeP.x / 0.021, domeP.y / 0.013));
      float inDome = smoothstep(1.04, 0.90, domeD) * step(domeP.y, 0.003);
      if (inDisc > 0.01 || inDome > 0.01) {
        float metalShade = clamp(0.65 - du.y * 28.0 - du.x * 5.0, 0.12, 1.0);
        vec3 hullC = mix(vec3(0.16, 0.20, 0.26), vec3(0.84, 0.89, 0.95), metalShade);
        // Specular metallic highlight streak along upper saucer rim
        hullC += vec3(1.0, 0.98, 0.94) * exp(-pow((du.y + 0.005) / 0.0035, 2.0)) * smoothstep(0.045, 0.01, abs(du.x)) * 0.45;
        vec3 domeC = mix(vec3(0.24, 0.68, 0.86), vec3(0.86, 0.96, 1.0), clamp(0.7 - domeP.y * 35.0, 0.0, 1.0));
        col = mix(col, hullC, inDisc * uFade * 0.96);
        col = mix(col, domeC, inDome * uFade * 0.82);
      }
      // 5 calm orbiting rim lights cycling softly along the saucer's equator
      for (int rl = 0; rl < 5; rl++) {
        float angL = ph * 1.4 + float(rl) * 1.2566;
        float lx = sin(angL) * 0.042;
        float ly = cos(angL) * 0.0035 + 0.001;
        float frontVis = smoothstep(-0.3, 0.3, cos(angL));
        vec2 dl = du - vec2(lx, ly);
        vec3 lCol = mod(float(rl), 2.0) < 0.5 ? vec3(0.42, 0.95, 1.0) : vec3(1.0, 0.86, 0.48);
        col += lCol * exp(-dot(dl, dl) / 0.000014) * 1.35 * frontVis * uFade;
      }
      // Ethereal soft ionized propulsion glow beneath the saucer belly
      vec2 bel = du - vec2(0.0, 0.012);
      col += vec3(0.32, 0.86, 1.0) * exp(-dot(bel * vec2(0.65, 1.6), bel * vec2(0.65, 1.6)) / 0.0012) * 0.32 * uFade;
    }
  }

  // Curved planetary sphere filling the lower half of the cupola viewport
  vec2 earthC = vec2(0.0, 1.24);
  float earthR = 1.14;
  float ed = length(p - earthC);
  float hLimb = ed - earthR;

  // Dynamic atmospheric limb glow: sapphire-cyan for Earth, thin dusty peach-blue for Mars, razor-crisp airless black for the Moon!
  vec3 atmoEarth = mix(vec3(0.18, 0.62, 1.0), vec3(0.56, 0.88, 1.0), exp(-max(hLimb, 0.0) * 55.0));
  vec3 atmoMars  = mix(vec3(0.86, 0.42, 0.24), vec3(0.48, 0.68, 0.94), exp(-max(hLimb, 0.0) * 42.0));
  vec3 atmoCol = atmoEarth * wEarth + atmoMars * wMars * 0.65;
  float atmoStr = wEarth + wMars * 0.52;
  float atmo = (exp(-max(hLimb, 0.0) * 34.0) * 0.95 + exp(-max(hLimb, 0.0) * 11.0) * 0.34) * atmoStr;
  col += atmoCol * atmo * (0.85 + 0.25 * en) * smoothstep(-0.02, 0.005, hLimb);

  // Shimmering emerald-violet Aurora Borealis arching above Earth's limb (wEarth only)
  if (wEarth > 0.01 && hLimb > 0.002 && hLimb < 0.18) {
    float angE = atan(p.x, -(p.y - earthC.y));
    float aurWave = 0.026 + 0.016 * sin(angE * 9.0 + ph * 0.22) + 0.008 * cos(angE * 17.0 - ph * 0.16);
    float aurVert = exp(-pow((hLimb - aurWave) / 0.024, 2.0));
    float aurRays = 0.55 + 0.45 * sin(angE * 52.0 + ph * 0.45 + vnoise(vec2(angE * 18.0, hLimb * 30.0)) * 4.0);
    float aurZone = exp(-pow((angE - 0.12) / 0.42, 2.0));
    vec3 aurCol = mix(vec3(0.14, 0.92, 0.58), vec3(0.52, 0.26, 0.88), smoothstep(0.018, 0.065, hLimb));
    col += aurCol * aurVert * aurRays * aurZone * (0.48 + 0.24 * en) * (1.0 - 0.65 * day) * wEarth;
  }

  // Planetary Surface Rendering (Mars + SpaceX Colony | Cratered Moonscape | Earth + City Webs)
  if (hLimb <= 0.006) {
    float inPlanet = smoothstep(0.006, -0.004, hLimb);
    float angE = atan(p.x, -(p.y - earthC.y));
    vec2 gCoord = vec2(angE * 4.5 + ph * 0.022, (earthR - ed) * 6.5 + ph * 0.006);
    vec3 surfCol = vec3(0.0);

    // ---- WORLD 0: MARS ORBIT + SPACEX NASCENT COLONY ("MARS BASE ALPHA") ----
    if (wMars > 0.01) {
      vec2 mq = gCoord * 1.45;
      float c0 = craterHeight(mq);
      float cx1 = craterHeight(mq + vec2(0.025, 0.0));
      float cy1 = craterHeight(mq + vec2(0.0, 0.025));
      float sunSlope = clamp(0.56 + (c0 - cx1) * 2.8 + (c0 - cy1) * 1.6, 0.14, 1.35);
      // Valles Marineris grand canyon scar + rusty ochre/terracotta basalt plains
      float canyon = exp(-pow((gCoord.y - (0.55 + 0.14 * sin(gCoord.x * 1.6))) / 0.075, 2.0)) * smoothstep(0.3, 0.7, fbm2(gCoord * 2.5));
      float dustVar = fbm2(gCoord * 1.8 + 4.1);
      vec3 marsBase = mix(vec3(0.34, 0.14, 0.08), vec3(0.76, 0.36, 0.20), dustVar);
      marsBase = mix(marsBase, vec3(0.16, 0.06, 0.04), canyon * 0.78);
      // Soft day/night terminator curvature across the Martian globe
      float term = smoothstep(-0.42, 0.48, angE + 0.24) * (0.68 + 0.32 * day) + 0.24;
      vec3 mCol = marsBase * sunSlope * term;

      // SPACEX NASCENT MARS COLONY ("MARS BASE ALPHA") framed right in the sunlit central plain!
      // Drifts gently across the central hexagonal cupola window on each Mars pass
      vec2 baseC = vec2(mix(0.14, -0.14, clamp(cyc, 0.0, 1.0)), 0.185);
      vec2 bp = p - baseC;
      if (length(bp) < 0.22) {
        // Neat dark-sapphire photovoltaic solar-array farm to the left of the colony
        vec2 solP = bp - vec2(-0.078, 0.026);
        if (abs(solP.x) < 0.036 && abs(solP.y) < 0.018) {
          float sGrid = smoothstep(0.12, 0.30, abs(fract(solP.x * 180.0) - 0.5)) * smoothstep(0.15, 0.35, abs(fract(solP.y * 240.0) - 0.5));
          mCol = mix(mCol, vec3(0.08, 0.22, 0.46) * (0.65 + 0.55 * sGrid), 0.90);
        }
        // Pressurized lit tubular corridors linking 3 translucent geodesic biodomes!
        float tube1 = smoothstep(0.0038, 0.0015, abs(bp.y - 0.012)) * step(-0.042, bp.x) * step(bp.x, 0.042);
        float tube2 = smoothstep(0.0035, 0.0014, abs(bp.x - 0.004)) * step(-0.026, bp.y) * step(bp.y, 0.024);
        mCol += vec3(0.95, 0.86, 0.68) * clamp(max(tube1, tube2), 0.0, 1.0) * 0.75;
        // 3 Geodesic Biodomes (central amber habitat + emerald hydroponic greenhouse + north science dome!)
        for (int dm = 0; dm < 3; dm++) {
          vec2 dc = dm == 0 ? vec2(0.0, 0.012) : (dm == 1 ? vec2(-0.036, 0.014) : vec2(0.036, 0.010));
          float dr = dm == 0 ? 0.022 : 0.015;
          vec2 dd = bp - dc;
          float rD = length(dd) / dr;
          if (rD < 1.3) {
            float inDm = smoothstep(1.04, 0.90, rD);
            // Geodesic hexagonal strut glint + warm amber/emerald interior glow
            float geoL = 0.78 + 0.22 * sin(dd.x * 420.0) * cos(dd.y * 420.0);
            vec3 dCol = dm == 1 ? vec3(0.32, 0.92, 0.56) : vec3(1.0, 0.80, 0.44);
            vec3 domeS = mix(vec3(0.62, 0.78, 0.92), dCol, 0.68) * geoL * (0.95 + 0.25 * en);
            mCol = mix(mCol, domeS, inDm * 0.94);
            mCol += dCol * exp(-rD * rD * 2.2) * 0.35;
          }
        }
        // TWO GLEAMING UPRIGHT STAINLESS-STEEL SPACEX STARSHIPS on circular illuminated landing pads!
        for (int st = 0; st < 2; st++) {
          vec2 padC = st == 0 ? vec2(0.088, 0.024) : vec2(0.122, 0.004);
          vec2 sp = bp - padC;
          // Circular concrete landing pad + amber perimeter beacons
          float padR = length(sp * vec2(1.0, 1.7));
          float inPad = smoothstep(0.018, 0.014, padR);
          mCol = mix(mCol, vec3(0.22, 0.20, 0.20), inPad * 0.85);
          float padRim = exp(-pow((padR - 0.015) / 0.0022, 2.0));
          mCol += vec3(1.0, 0.76, 0.34) * padRim * 0.65;
          // Gleaming upright stainless-steel Starship hull (Pad 2 slowly rises on a gentle methalox flame!)
          float lift = st == 1 ? smoothstep(0.45, 0.92, fract(ph * 0.045)) * 0.055 : 0.0;
          vec2 rP = sp - vec2(0.0, -0.018 - lift);
          float noseT = clamp((rP.y + 0.018) / 0.036, 0.0, 1.0);
          float rW = 0.0042 * smoothstep(0.0, 0.28, noseT);
          float inShip = smoothstep(rW + 0.0012, rW - 0.0005, abs(rP.x)) * step(-0.018, rP.y) * step(rP.y, 0.016);
          if (inShip > 0.02) {
            // Iconic two-tone Starship: gleaming sunlit stainless steel on left, dark ceramic heatshield on right!
            vec3 shipCol = rP.x < 0.0008 ? vec3(0.92, 0.94, 0.98) : vec3(0.12, 0.13, 0.16);
            mCol = mix(mCol, shipCol, inShip * 0.96);
          }
          // Soft amber-blue Raptor methalox exhaust flame under Pad 2 Starship during liftoff/landing!
          if (st == 1 && lift > 0.002) {
            vec2 fP = sp - vec2(0.0, -0.002 - lift * 0.6);
            float plume = exp(-pow(fP.x / 0.0055, 2.0)) * exp(-pow(fP.y / (0.014 + lift * 0.5), 2.0));
            mCol += mix(vec3(1.0, 0.82, 0.44), vec3(0.48, 0.80, 1.0), 0.30) * plume * 1.4;
          }
        }
      }
      // Subtle thin Martian horizon scatter
      mCol += atmoMars * exp(-max(-hLimb, 0.0) * 26.0) * 0.45;
      surfCol += mCol * wMars;
    }

    // ---- WORLD 1: LUNAR ORBIT — PHOTOREALISTIC CRATERED MOONSCAPE ----
    if (wMoon > 0.01) {
      vec2 lq = gCoord * 1.75;
      float c0 = craterHeight(lq);
      float cx1 = craterHeight(lq + vec2(0.022, 0.0));
      float cy1 = craterHeight(lq + vec2(0.0, 0.022));
      // Crisp high-contrast airless lunar sunlight & deep crater shadows!
      float lShade = clamp(0.50 + (c0 - cx1) * 4.2 + (c0 - cy1) * 2.2, 0.06, 1.45);
      float maria = smoothstep(0.44, 0.62, fbm2(gCoord * 0.95 + 1.8));
      vec3 regolith = mix(vec3(0.18, 0.19, 0.21), vec3(0.56, 0.57, 0.59), maria);
      // Fine lunar micro-regolith grain + bright crater ejecta dust
      regolith += vec3(0.14) * max(c0, 0.0);
      float termM = smoothstep(-0.38, 0.42, angE + 0.16) * 0.88 + 0.12;
      vec3 mnCol = regolith * lShade * termM;
      // Upright landed SpaceX Starship HLS & glowing Artemis Lunar South Pole outpost on the sunlit crater rim!
      vec2 outP = p - vec2(-0.06, 0.21);
      if (length(outP) < 0.09) {
        // Illuminated lunar landing pad + twin amber habitat dome beacons
        float lPad = smoothstep(0.016, 0.012, length(outP * vec2(1.0, 1.7)));
        mnCol = mix(mnCol, vec3(0.32, 0.34, 0.38), lPad * 0.75);
        // Upright gleaming white SpaceX Starship HLS standing tall on the lunar regolith + crisp dark shadow!
        vec2 hs = outP - vec2(0.0, -0.018);
        float hT = clamp((hs.y + 0.018) / 0.036, 0.0, 1.0);
        float hW = 0.0044 * smoothstep(0.0, 0.28, hT);
        float inHls = smoothstep(hW + 0.0012, hW - 0.0005, abs(hs.x)) * step(-0.018, hs.y) * step(hs.y, 0.016);
        float hShad = smoothstep(0.0045, 0.0020, abs(outP.y - 0.001)) * step(0.002, outP.x) * step(outP.x, 0.038);
        mnCol *= (1.0 - 0.65 * hShad);
        if (inHls > 0.02) {
          vec3 hlsC = hs.x < 0.0008 ? vec3(0.96, 0.97, 1.0) : vec3(0.22, 0.25, 0.30);
          mnCol = mix(mnCol, hlsC, inHls * 0.96);
        }
        vec2 habP = outP - vec2(-0.024, 0.005);
        mnCol += vec3(1.0, 0.84, 0.48) * (exp(-dot(habP, habP) / 0.000032) * 1.45 + exp(-dot(habP, habP) / 0.00042) * 0.36);
      }
      surfCol += mnCol * wMoon;
    }

    // ---- WORLD 2: EARTH ORBIT — OCEANS, CONTINENTS & GOLDEN CITY WEBS ----
    if (wEarth > 0.01) {
      float cont = fbm2(gCoord * 0.85);
      float land = smoothstep(0.46, 0.56, cont);
      float clouds = smoothstep(0.52, 0.82, fbm2(gCoord * 1.65 + vec2(4.2, -ph * 0.005)));
      vec3 surfN = mix(vec3(0.010, 0.022, 0.052), vec3(0.022, 0.030, 0.044), land);
      surfN += vec3(0.06, 0.10, 0.16) * clouds * 0.42;
      vec3 surfD = mix(vec3(0.08, 0.28, 0.56), vec3(0.26, 0.38, 0.28), land);
      surfD = mix(surfD, vec3(0.92, 0.94, 0.97), clouds * 0.78);
      vec3 eCol = mix(surfN, surfD, day);
      float cityHub = pow(clamp(fbm2(gCoord * 4.2 + 2.1), 0.0, 1.0), 3.6) * land;
      vec2 cg = gCoord * 28.0;
      vec2 ci = floor(cg), cf = fract(cg) - 0.5;
      float ch = h21(ci + 3.4);
      float cDot = exp(-dot(cf, cf) * 20.0) * step(0.44, ch) * smoothstep(0.10, 0.34, cityHub);
      eCol += vec3(1.0, 0.78, 0.38) * (cDot * 1.15 + cityHub * 0.55) * (1.0 - clouds * 0.55) * (1.0 - 0.78 * day);
      eCol += atmoEarth * exp(-max(-hLimb, 0.0) * 22.0) * 0.65;
      surfCol += eCol * wEarth;
    }

    col = mix(col, surfCol, inPlanet);
  }

  // Iconic 7-Window Hexagonal Observation Cupola interior frame catching live Mars amber / Lunar silver / Earth sapphire rim light!
  {
    float rC = length(p);
    float angC = atan(p.y, p.x);
    float hexAngle = mod(angC + 0.5235988, 1.0471976) - 0.5235988;
    float hexR = rC * cos(hexAngle);
    float innerRing = smoothstep(0.017, 0.010, abs(hexR - 0.265));
    float spokeAng = abs(mod(angC + 0.5235988, 1.0471976) - 0.5235988);
    float spokeDist = rC * sin(spokeAng);
    float radialStrut = smoothstep(0.020, 0.011, spokeDist) * smoothstep(0.255, 0.275, hexR);
    float outerHull = smoothstep(0.68, 0.74, hexR);
    float cupolaM = clamp(max(max(innerRing, radialStrut), outerHull), 0.0, 1.0);
    vec3 hullCol = vec3(0.016, 0.020, 0.028);
    float edgeBevel = smoothstep(0.024, 0.015, abs(hexR - 0.265)) * (1.0 - innerRing * 0.85);
    vec3 bounceCol = vec3(0.86, 0.44, 0.24) * wMars + vec3(0.66, 0.70, 0.76) * wMoon + vec3(0.28, 0.58, 0.88) * wEarth;
    col = mix(col, hullCol, cupolaM * 0.96);
    col += bounceCol * edgeBevel * 0.28;
  }
  return col;
}`, 'orbitalCupola'],
  35: [`vec3 mistForest(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float cx = (uv.x - 0.5) * aspect;
  float hz = 0.72;
  // Deep Black Forest twilight-emerald sky (misty silver-sage morning in Day mode)
  vec3 skyN = mix(vec3(0.008, 0.020, 0.028), vec3(0.036, 0.074, 0.082), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
  vec3 skyD = mix(vec3(0.46, 0.56, 0.58), vec3(0.76, 0.80, 0.76), pow(clamp(uv.y / hz, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, day);

  // Live Moon, Sun/Moon co-visibility, seasonal constellations & shooting stars above the tall canopy
  vec2 mUv = vec2(clamp(0.64 + uAstro.w * 0.22, 0.36, 0.84), 0.17);
  col += celestialSky(uv, aspect, day, mUv, vec2(clamp(0.32 + uAstro.z * 0.20, 0.16, 0.56), 0.18), 0.030, 0.90);
  col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
  col += shootingStar(uv, aspect, ph, day, uAstro2.y);

  // Diagonal luminous moonbeams / morning sunbeams slanting softly through the misty forest canopy
  for (int b = 0; b < 3; b++) {
    float fb = float(b);
    float bx = -0.34 + fb * 0.36 + 0.03 * sin(ph * 0.08 + fb * 2.1);
    float slant = (cx - bx) + (uv.y - 0.15) * 0.42;
    float shaft = exp(-pow(slant / (0.065 + uv.y * 0.09), 2.0)) * smoothstep(0.04, 0.36, uv.y) * smoothstep(0.96, 0.58, uv.y);
    vec3 sCol = mix(vec3(0.42, 0.66, 0.72), vec3(0.98, 0.92, 0.74), day);
    col += sCol * shaft * (0.12 + 0.08 * en + 0.04 * br);
  }

  // 4 layered depths of tall Black Forest pines receding into luminous drifting fog
  for (int L = 0; L < 4; L++) {
    float fL = float(L);
    float density = 14.0 - fL * 2.4;
    float baseLine = 0.52 + fL * 0.085;
    float sway = (0.006 + 0.016 * uWeather.y) * sin(ph * (0.22 + fL * 0.06) + cx * 3.0) * (1.0 - uv.y);
    float tx = (cx + sway) * density + fL * 3.7;
    float tid = floor(tx);
    float tf = fract(tx) - 0.5;
    float th = h21(vec2(tid, 12.7 + fL * 5.3));
    float treeTop = baseLine - (0.18 + 0.24 * th) * (0.85 + 0.18 * fL);
    float hNorm = clamp((uv.y - treeTop) / max(1.0 - treeTop, 0.05), 0.0, 1.0);
    // Crisp pointed conifer spire silhouette + tiered evergreen boughs + trunk
    float bough = (0.012 + 0.42 * pow(hNorm, 0.88)) * (0.76 + 0.24 * sin(hNorm * 42.0 + th * 12.0));
    float inCrown = smoothstep(bough + 0.022, bough - 0.014, abs(tf)) * step(treeTop, uv.y);
    float inTrunk = smoothstep(0.055, 0.025, abs(tf)) * step(treeTop + 0.10, uv.y);
    float inTree = clamp(max(inCrown, inTrunk), 0.0, 1.0) * step(0.18, th);

    float depth = fL / 3.0;
    vec3 pineN = mix(vec3(0.024, 0.050, 0.058), vec3(0.006, 0.014, 0.018), depth);
    vec3 pineD = mix(vec3(0.28, 0.38, 0.38), vec3(0.09, 0.14, 0.13), depth);
    col = mix(col, mix(pineN, pineD, day), inTree * (0.72 + 0.25 * depth));

    // Rolling luminous mist veil tucked between each forest layer
    float mistH = exp(-pow((uv.y - (baseLine + 0.04)) / (0.13 - fL * 0.012), 2.0));
    float mNoise = smoothstep(0.26, 0.80, fbm2(vec2(cx * (2.0 + fL * 0.7) - ph * (0.028 + fL * 0.012), uv.y * 4.5 + fL * 2.3)));
    vec3 mistC = mix(vec3(0.10, 0.20, 0.23), vec3(0.76, 0.82, 0.80), day);
    col = mix(col, mistC, mistH * mNoise * (0.34 - fL * 0.05) * (0.85 + 0.25 * en));
  }

  // Soft mossy forest floor silhouette & warm drifting fireflies (quiet golden-emerald glints at night)
  float floorY = 0.87 + 0.018 * sin(cx * 4.2) + 0.010 * cos(cx * 9.5);
  col = mix(col, mix(vec3(0.005, 0.012, 0.014), vec3(0.08, 0.12, 0.10), day), smoothstep(floorY - 0.015, floorY + 0.015, uv.y));
  if (day < 0.7) {
    for (int f = 0; f < 10; f++) {
      float ff = float(f);
      float fx = (h21(vec2(ff, 3.1)) - 0.5) * aspect * 1.4 + 0.06 * sin(ph * (0.18 + 0.04 * ff) + ff * 2.3);
      float fy = 0.56 + h21(vec2(ff, 7.9)) * 0.34 + 0.03 * cos(ph * (0.21 + 0.03 * ff) + ff);
      vec2 df = vec2(cx - fx, uv.y - fy);
      float pulse = pow(0.5 + 0.5 * sin(ph * (0.55 + 0.25 * h21(vec2(ff, 1.4))) + ff * 4.1), 3.0);
      float glow = exp(-dot(df, df) / 0.000045) * 1.1 + exp(-dot(df, df) / 0.00065) * 0.24;
      col += vec3(0.95, 0.88, 0.46) * glow * pulse * (1.0 - day * 1.3) * (0.75 + 0.35 * en);
    }
  }
  return col;
}`, 'mistForest'],
  36: [`float dhBell(float u, float c, float w) {
  float d = abs(u - c);
  d = min(d, 1.0 - d);
  return smoothstep(w, w * 0.35, d);
}
// Iconic Monument Valley Mitten Butte silhouette helper (tall sheer tower + side thumb spire + sloped talus apron)
float mittenButte(vec2 p, float h, float w, float thumbSide) {
  if (p.y > 0.02 || p.y < -h - 0.02 || abs(p.x) > w * 2.6) return 0.0;
  float ty = clamp(-p.y / max(h, 0.001), 0.0, 1.0);
  // Wide flared red-sandstone talus skirt at base -> sheer vertical monolith column
  float baseApron = smoothstep(w * (2.2 - ty * 3.0), w * (1.8 - ty * 3.0), abs(p.x)) * step(ty, 0.38);
  float mainTower = smoothstep(w * (0.72 - ty * 0.14), w * (0.64 - ty * 0.14), abs(p.x + thumbSide * w * 0.18)) * smoothstep(1.02, 0.96, ty);
  // Distinct thumb pinnacle rising beside the main monolith
  float tx = p.x - thumbSide * w * 0.88;
  float thumb = smoothstep(w * (0.28 - ty * 0.18), w * (0.21 - ty * 0.18), abs(tx)) * smoothstep(0.68, 0.62, ty);
  return clamp(max(baseApron, max(mainTower, thumb)), 0.0, 1.0);
}
// Tall multi-armed Sonoran Saguaro cactus silhouette helper
float saguaro(vec2 p, float h) {
  if (p.y > 0.01 || p.y < -h - 0.02 || abs(p.x) > h * 0.7) return 0.0;
  float r = h * 0.075;
  float trunk = smoothstep(r, r * 0.65, abs(p.x)) * smoothstep(-h, -h + r, p.y) * step(p.y, 0.0);
  // Left upward-curving arm
  vec2 al = p - vec2(-h * 0.22, -h * 0.50);
  float armL_v = smoothstep(r * 0.82, r * 0.5, abs(al.x)) * step(-h * 0.28, al.y) * step(al.y, 0.0);
  float armL_h = smoothstep(r * 0.80, r * 0.5, abs(al.y)) * step(-h * 0.24, p.x) * step(p.x, 0.0);
  // Right slightly higher upward-curving arm
  vec2 ar = p - vec2(h * 0.20, -h * 0.62);
  float armR_v = smoothstep(r * 0.78, r * 0.48, abs(ar.x)) * step(-h * 0.24, ar.y) * step(ar.y, 0.0);
  float armR_h = smoothstep(r * 0.76, r * 0.48, abs(ar.y)) * step(0.0, p.x) * step(p.x, h * 0.22);
  return clamp(max(trunk, max(max(armL_v, armL_h), max(armR_v, armR_h))), 0.0, 1.0);
}
// Crisp vector segment helper + Highway-Gothic "ROUTE" & "66" SDFs for the iconic U.S. Route 66 Shield sign
float r66Seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0)); }
float r66Digit6(vec2 p) {
  float bowl = abs(length(p - vec2(0.0, -0.17)) - 0.225);
  float stem = r66Seg(p, vec2(-0.225, -0.17), vec2(-0.225, 0.17));
  vec2 ap = p - vec2(0.0, 0.17);
  float ang = atan(ap.y, ap.x);
  float arch = (ang >= 0.44 && ang <= 3.14159) ? abs(length(ap) - 0.225) : min(length(p - vec2(-0.225, 0.17)), length(p - vec2(0.204, 0.266)));
  return min(bowl, min(stem, arch));
}
float r66WordRoute(vec2 q) {
  float d = 10.0;
  float w = 0.088, h = 0.115;
  // R (-0.54)
  vec2 p = q - vec2(-0.54, 0.59);
  d = min(d, r66Seg(p, vec2(-w, -h), vec2(-w, h)));
  d = min(d, r66Seg(p, vec2(-w, h), vec2(w * 0.55, h)));
  d = min(d, r66Seg(p, vec2(-w, 0.0), vec2(w * 0.55, 0.0)));
  d = min(d, r66Seg(p, vec2(w * 0.55, h), vec2(w, h * 0.5)));
  d = min(d, r66Seg(p, vec2(w, h * 0.5), vec2(w * 0.55, 0.0)));
  d = min(d, r66Seg(p, vec2(0.0, 0.0), vec2(w, -h)));
  // O (-0.27)
  p = q - vec2(-0.27, 0.59);
  d = min(d, abs(length(vec2(p.x / w, p.y / h)) - 1.0) * w);
  // U (0.0)
  p = q - vec2(0.0, 0.59);
  d = min(d, r66Seg(p, vec2(-w, h), vec2(-w, -h * 0.45)));
  d = min(d, r66Seg(p, vec2(w, h), vec2(w, -h * 0.45)));
  d = min(d, r66Seg(p, vec2(-w, -h * 0.45), vec2(-w * 0.45, -h)));
  d = min(d, r66Seg(p, vec2(-w * 0.45, -h), vec2(w * 0.45, -h)));
  d = min(d, r66Seg(p, vec2(w * 0.45, -h), vec2(w, -h * 0.45)));
  // T (+0.27)
  p = q - vec2(0.27, 0.59);
  d = min(d, r66Seg(p, vec2(-w, h), vec2(w, h)));
  d = min(d, r66Seg(p, vec2(0.0, h), vec2(0.0, -h)));
  // E (+0.54)
  p = q - vec2(0.54, 0.59);
  d = min(d, r66Seg(p, vec2(-w, -h), vec2(-w, h)));
  d = min(d, r66Seg(p, vec2(-w, h), vec2(w, h)));
  d = min(d, r66Seg(p, vec2(-w, 0.0), vec2(w * 0.72, 0.0)));
  d = min(d, r66Seg(p, vec2(-w, -h), vec2(w, -h)));
  return d;
}
vec3 desertHighway(vec2 uv, float aspect, float ph, float en, float br, float day) {
  float cx = (uv.x - 0.5) * aspect;
  float hz = 0.56;
  float nightMul = 1.0 - 0.50 * day;
  // Unhurried, deeply hypnotic ~40 mph midnight cruise (3.3x slower than before!)
  // Endless 270-second (4.5-minute) seamless 5-chapter American Southwest Grand Tour:
  // 1) Arches National Park (Delicate Arch & Balanced Rock) -> 2) Monument Valley (The Mittens & Merrick Butte) ->
  // 3) Sedona Red Rocks (Cathedral Rock Spires & Bell Rock) -> 4) Grand Canyon Layered Rim (Vishnu Temple) ->
  // 5) Sonoran Saguaro Sanctuary & Route 66 Oasis -> loops seamlessly!
  float jU = fract(ph / 270.0 + 0.02);
  float wArch  = dhBell(jU, 0.10, 0.14);
  float wMon   = dhBell(jU, 0.31, 0.14);
  float wSed   = dhBell(jU, 0.52, 0.13);
  float wCany  = dhBell(jU, 0.72, 0.13);
  float wSag   = dhBell(jU, 0.91, 0.13);

  // Subtle chapter-tuned Southwestern dark-sky twilight palette
  vec3 skyTopN = vec3(0.006, 0.009, 0.024);
  vec3 skyBotN = vec3(0.044, 0.036, 0.070);
  skyBotN = mix(skyBotN, vec3(0.072, 0.038, 0.056), wMon * 0.8 + wSed * 0.9);
  skyBotN = mix(skyBotN, vec3(0.058, 0.036, 0.078), wCany * 0.85);
  vec3 skyN = mix(skyTopN, skyBotN, pow(clamp(uv.y / hz, 0.0, 1.0), 1.50));
  vec3 skyD = mix(vec3(0.24, 0.44, 0.72), vec3(0.92, 0.66, 0.44), pow(clamp(uv.y / hz, 0.0, 1.0), 1.32));
  vec3 col = mix(skyN, skyD, day);

  // Colossal desert dark-sky Milky Way arch + Earth's live Moon + Orion + Santa + Starlink + Starship + Airliner!
  if (uv.y < hz + 0.02) {
    float mwAxis = (cx * 0.54 + (uv.y - 0.25) * 0.85);
    float mwBand = exp(-mwAxis * mwAxis * 13.0) * smoothstep(hz, hz - 0.22, uv.y);
    float mwDust = smoothstep(0.30, 0.82, fbm2(vec2(cx * 6.5, uv.y * 7.5)));
    col += vec3(0.28, 0.32, 0.48) * mwBand * mwDust * 0.38 * (1.0 - day);

    col += celestialSky(uv, aspect, day, vec2(clamp(0.70 + uAstro.w * 0.20, 0.46, 0.86), 0.19), vec2(clamp(0.28 + uAstro.z * 0.20, 0.16, 0.54), 0.21), 0.032, 0.96);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);

    // Distant lonely high-altitude airliner crossing the desert sky (52 s cycle)
    float ap = localTurn(0.0, 1.0);
    float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
    vec2 apPos = vec2(mix(0.12, 0.88, ap), mix(0.25, 0.17, ap));
    vec2 dap = (uv - apPos) * vec2(aspect, 1.0);
    col += (vec3(1.0, 0.92, 0.78) * exp(-dot(dap, dap) / 0.000018) + vec3(1.0, 0.30, 0.24) * exp(-dot(dap - vec2(-0.007, 0.0), dap - vec2(-0.007, 0.0)) / 0.000009) * (0.5 + 0.5 * sin(ph * 2.0))) * apFade;

    // Gentle distant monsoon heat-lightning sheet glow behind far mesas when Rain/Storm ambience is raised
    if (uWeather.x > 0.25 && day < 0.5) {
      float ltPulse = pow(max(0.0, sin(ph * 0.38) * sin(ph * 1.17)), 14.0);
      float ltZone = exp(-pow((cx + 0.28) / 0.32, 2.0)) * exp(-pow((uv.y - (hz - 0.04)) / 0.09, 2.0));
      col += vec3(0.62, 0.52, 0.88) * ltZone * ltPulse * 0.42 * uWeather.x;
    }

    // Warm horizon afterglow / distant Route 66 desert oasis glow
    float townGlow = exp(-pow((cx - 0.16) / 0.32, 2.0)) * exp(-pow((uv.y - hz) / 0.062, 2.0));
    col += mix(vec3(1.0, 0.60, 0.30), vec3(1.0, 0.72, 0.42), wSag) * townGlow * (0.30 + 0.22 * wSag + 0.14 * en) * nightMul;

    // =========================================================================
    // CHAPTER 1: ARCHES NATIONAL PARK — DELICATE ARCH & BALANCED ROCK!
    // (Stars, Milky Way & La Sal mountains shine right THROUGH the sandstone arch!)
    // =========================================================================
    if (wArch > 0.01) {
      float aP = clamp(jU / 0.22, 0.0, 1.0);
      float aScale = mix(0.62, 1.14, sin(aP * 3.14159));
      // Distant La Sal mountain silhouette far behind Delicate Arch
      float lasal = hz - (0.048 + 0.032 * abs(sin(cx * 3.4 + 0.8)) + 0.015 * abs(sin(cx * 8.2))) * wArch;
      col = mix(col, mix(vec3(0.018, 0.020, 0.040), vec3(0.38, 0.36, 0.44), day), smoothstep(lasal - 0.004, lasal + 0.004, uv.y) * wArch * 0.85);
      // Iconic freestanding DELICATE ARCH: true open inverted-horseshoe sandstone arch on TWO flared legs planted into slickrock!
      vec2 archC = vec2(mix(0.28, 0.44, aP), hz + 0.005);
      vec2 apA = (vec2(cx, uv.y) - archC) / max(aScale, 0.2);
      // Sloped slickrock sandstone bowl rising gently beneath both arch legs
      float slick = smoothstep(-0.022 + abs(apA.x) * 0.18, -0.016 + abs(apA.x) * 0.18, apA.y) * smoothstep(0.30, 0.18, abs(apA.x));
      // Open horseshoe arch: upper curved sandstone lintel (y < -0.055) + two wide flared vertical legs (left thicker, right slender)
      vec2 rpA = apA - vec2(0.0, -0.068);
      float strataW = 0.0045 * sin(apA.y * 120.0) + 0.003 * cos(apA.y * 55.0 + apA.x * 18.0);
      float outerU = length(vec2(rpA.x / (0.098 + strataW), rpA.y / 0.112));
      float innerU = length(vec2((rpA.x + 0.008) / (0.052 - strataW * 0.5), (rpA.y - 0.005) / 0.072));
      float archTop = smoothstep(1.03, 0.94, outerU) * smoothstep(0.92, 1.03, innerU) * step(rpA.y, 0.006);
      // Left broad flared sandstone pillar & right narrower weathered pillar planted squarely into the horizon!
      float legFlare = max(rpA.y, 0.0) * 0.42;
      float legL = smoothstep(0.026 + legFlare + strataW, 0.018 + legFlare + strataW, abs(rpA.x + 0.074 + legFlare * 0.35)) * step(0.0, rpA.y) * step(rpA.y, 0.075);
      float legR = smoothstep(0.020 + legFlare + strataW, 0.014 + legFlare + strataW, abs(rpA.x - 0.068 - legFlare * 0.30)) * step(0.0, rpA.y) * step(rpA.y, 0.075);
      float inArch = clamp(max(archTop, max(legL, legR)), 0.0, 1.0);
      float archM = clamp(max(slick, inArch), 0.0, 1.0);
      if (archM > 0.02) {
        float strata = 0.84 + 0.16 * sin(apA.y * 165.0 + apA.x * 8.0);
        vec3 redRock = mix(vec3(0.058, 0.024, 0.026), vec3(0.70, 0.31, 0.19), day) * strata;
        // Soft moonlit terracotta rim along the top sandstone crest of Delicate Arch
        float topRim = smoothstep(0.86, 1.02, outerU) * step(rpA.y, -0.02) * archTop;
        redRock += vec3(0.95, 0.58, 0.34) * topRim * 0.34 * nightMul;
        col = mix(col, redRock, archM * wArch);
      }
      // Companion BALANCED ROCK pedestal silhouette on the left horizon!
      vec2 brP = (vec2(cx, uv.y) - vec2(mix(-0.28, -0.46, aP), hz)) / max(aScale, 0.2);
      float pedB = smoothstep(0.065 - max(-brP.y, 0.0) * 0.55, 0.058 - max(-brP.y, 0.0) * 0.55, abs(brP.x)) * step(-0.085, brP.y) * step(brP.y, 0.01);
      float capB = smoothstep(0.042, 0.035, length((brP - vec2(0.0, -0.118)) * vec2(0.88, 1.18)));
      float brM = clamp(max(pedB, capB), 0.0, 1.0);
      col = mix(col, mix(vec3(0.034, 0.018, 0.026), vec3(0.56, 0.26, 0.18), day), brM * wArch);
    }

    // =========================================================================
    // CHAPTER 2: MONUMENT VALLEY — WEST MITTEN, EAST MITTEN & MERRICK BUTTE!
    // =========================================================================
    if (wMon > 0.01) {
      float mP = clamp((jU - 0.18) / 0.26, 0.0, 1.0);
      float mScale = mix(0.70, 1.12, sin(mP * 3.14159));
      float m1 = mittenButte((vec2(cx, uv.y) - vec2(mix(-0.26, -0.40, mP), hz)) / mScale, 0.175, 0.072, 1.0);  // West Mitten
      float m2 = mittenButte((vec2(cx, uv.y) - vec2(mix( 0.06,  0.14, mP), hz)) / mScale, 0.155, 0.066, -1.0); // East Mitten
      // Flat-topped Merrick Butte to the right
      vec2 mkP = (vec2(cx, uv.y) - vec2(mix(0.36, 0.52, mP), hz)) / mScale;
      float m3 = smoothstep(0.115 - max(-mkP.y, 0.0) * 0.45, 0.105 - max(-mkP.y, 0.0) * 0.45, abs(mkP.x)) * step(-0.125, mkP.y) * step(mkP.y, 0.01);
      float monM = clamp(max(m1, max(m2, m3)), 0.0, 1.0);
      if (monM > 0.02) {
        float strata = 0.86 + 0.14 * sin(uv.y * 190.0);
        vec3 monCol = mix(vec3(0.042, 0.018, 0.024), vec3(0.66, 0.27, 0.17), day) * strata;
        // Soft warm twilight rim along sheer sandstone walls
        monCol += vec3(0.92, 0.44, 0.24) * exp(-pow((uv.y - (hz - 0.14 * mScale)) / 0.04, 2.0)) * 0.18 * nightMul;
        col = mix(col, monCol, monM * wMon);
      }
    }

    // =========================================================================
    // CHAPTER 3: SEDONA RED ROCKS — CATHEDRAL ROCK SPIRES & BELL ROCK!
    // =========================================================================
    if (wSed > 0.01) {
      float sP = clamp((jU - 0.39) / 0.25, 0.0, 1.0);
      float sScale = mix(0.72, 1.12, sin(sP * 3.14159));
      // Cathedral Rock: 4 soaring vertical fluted sandstone cathedral spires rising from a shared crimson massif!
      vec2 sp = (vec2(cx, uv.y) - vec2(mix(-0.18, -0.34, sP), hz)) / sScale;
      float cathH = 0.065 * smoothstep(0.24, 0.12, abs(sp.x))
        + 0.135 * exp(-pow((sp.x + 0.095) / 0.028, 2.0))
        + 0.175 * exp(-pow((sp.x + 0.020) / 0.032, 2.0))
        + 0.160 * exp(-pow((sp.x - 0.055) / 0.028, 2.0))
        + 0.115 * exp(-pow((sp.x - 0.115) / 0.024, 2.0));
      float inCath = smoothstep(hz - cathH * sScale - 0.004, hz - cathH * sScale + 0.004, uv.y) * smoothstep(0.28, 0.18, abs(sp.x));
      // Iconic stepped conical Bell Rock on the right!
      vec2 br = (vec2(cx, uv.y) - vec2(mix(0.30, 0.46, sP), hz)) / sScale;
      float bellH = 0.135 * exp(-pow(br.x / 0.095, 2.0)) + 0.035 * smoothstep(0.035, 0.020, abs(br.x));
      float inBell = smoothstep(hz - bellH * sScale - 0.004, hz - bellH * sScale + 0.004, uv.y) * smoothstep(0.20, 0.12, abs(br.x));
      float sedM = clamp(max(inCath, inBell), 0.0, 1.0);
      if (sedM > 0.02) {
        float bands = 0.84 + 0.16 * sin(uv.y * 220.0);
        vec3 sedCol = mix(vec3(0.055, 0.018, 0.024), vec3(0.74, 0.25, 0.16), day) * bands;
        col = mix(col, sedCol, sedM * wSed);
      }
    }

    // =========================================================================
    // CHAPTER 4: GRAND CANYON RIM — 3 LAYERED DEPTHS OF TEMPLES & BUTTES!
    // =========================================================================
    if (wCany > 0.01) {
      float cDrift = ph * 0.018;
      for (int cl = 0; cl < 3; cl++) {
        float fcl = float(cl);
        float rx = cx * (1.2 + fcl * 0.4) + cDrift * (0.4 + fcl * 0.35) + fcl * 2.7;
        // Flat-topped stepped canyon mesas + pyramidal Vishnu Temple peaks
        float mesaStep = floor(0.5 + 3.0 * (0.5 + 0.5 * sin(rx * 2.2) * cos(rx * 4.7))) / 3.0;
        float temple = 0.045 * exp(-pow(fract(rx * 0.35) - 0.5, 2.0) * 55.0);
        float cTop = hz - ((0.145 - fcl * 0.042) * (0.45 + 0.55 * mesaStep) + temple * (1.0 - fcl * 0.25));
        float inCL = smoothstep(cTop - 0.004, cTop + 0.004, uv.y);
        vec3 cColN = mix(vec3(0.045, 0.028, 0.058), vec3(0.018, 0.014, 0.026), fcl / 2.0);
        vec3 cColD = mix(vec3(0.54, 0.34, 0.38), vec3(0.42, 0.20, 0.16), fcl / 2.0);
        col = mix(col, mix(cColN, cColD, day), inCL * wCany * (0.78 + 0.10 * fcl));
      }
    }

    // Gentle unifying far desert ridge along the horizon so transitions between chapters stay 100% seamless
    float baseRidge = hz - (0.024 + 0.014 * sin(cx * 4.5 + ph * 0.015) + 0.008 * cos(cx * 11.0));
    col = mix(col, mix(vec3(0.016, 0.014, 0.026), vec3(0.32, 0.21, 0.18), day), smoothstep(baseRidge - 0.003, baseRidge + 0.003, uv.y) * 0.85);
  } else {
    // =========================================================================
    // SLOW, HYPNOTIC WINDING DESERT HIGHWAY + PASSING SAGUARO & REFLECTORS!
    // =========================================================================
    float dy = max(uv.y - hz, 0.002);
    float z = 0.22 / dy;
    // Graceful slow S-curve bending gently left & right toward the horizon!
    float roadBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - dy / 0.44, 0.0, 1.0), 2.1);
    float rcx = cx - roadBend;
    float roadHalf = 0.020 + dy * 1.12;
    vec3 sandN = mix(vec3(0.024, 0.018, 0.032), vec3(0.010, 0.009, 0.018), smoothstep(0.0, 0.44, dy));
    vec3 sandD = mix(vec3(0.58, 0.39, 0.27), vec3(0.42, 0.28, 0.19), smoothstep(0.0, 0.44, dy));
    // Slow ~3.3x calmer desert floor scroll moving forward toward the driver!
    float scrub = vnoise(vec2(rcx * z * 1.3, z * 0.85 + ph * 0.34));
    col = mix(sandN, sandD, day) * (0.86 + 0.24 * scrub);

    // Asphalt highway deck + warm headlight pool glowing gently ahead on the dark road
    float inRoad = smoothstep(roadHalf + 0.006, roadHalf - 0.004, abs(rcx));
    vec3 asp = mix(vec3(0.015, 0.016, 0.024), vec3(0.18, 0.18, 0.20), day);
    float headPool = exp(-pow(rcx / (roadHalf * 0.85), 2.0)) * smoothstep(0.02, 0.38, dy) * 0.16 * nightMul;
    asp += vec3(0.86, 0.78, 0.62) * headPool;
    col = mix(col, asp, inRoad);

    // Slow, mesmerizing dashed warm-gold centerline & crisp white shoulders
    float edgeLine = exp(-pow((abs(rcx) - roadHalf * 0.90) / (0.0022 + dy * 0.014), 2.0));
    float dashPhase = fract(z * 0.52 + ph * 0.22);
    float dash = smoothstep(0.42, 0.46, dashPhase) * smoothstep(0.88, 0.84, dashPhase);
    float centerLine = exp(-pow(rcx / (0.0024 + dy * 0.016), 2.0)) * dash;
    float roadFade = smoothstep(0.002, 0.035, dy);
    col += vec3(0.76, 0.80, 0.86) * edgeLine * 0.42 * roadFade;
    col += vec3(1.0, 0.82, 0.42) * centerLine * (0.85 + 0.20 * en) * roadFade;

    // Calm roadside amber reflector posts passing gently along left & right shoulders
    float postPhase = fract(z * 0.26 + ph * 0.11);
    float nearPost = smoothstep(0.055, 0.0, abs(postPhase - 0.5));
    float postX = abs(rcx) - roadHalf * 1.07;
    float postGlow = exp(-pow(postX / (0.004 + dy * 0.024), 2.0)) * nearPost * roadFade;
    col += vec3(1.0, 0.72, 0.32) * postGlow * 0.72 * nightMul;

    // Distant lonely car miles ahead following the winding highway curve
    float carDy = 0.036 + 0.010 * sin(ph * 0.07);
    float carBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - carDy / 0.44, 0.0, 1.0), 2.1);
    float carX = carBend + 0.012;
    vec2 tcL = vec2(cx - (carX - 0.0055), dy - carDy);
    vec2 tcR = vec2(cx - (carX + 0.0055), dy - carDy);
    float tailGlow = exp(-dot(tcL, tcL) / 0.000014) + exp(-dot(tcR, tcR) / 0.000014);
    float tailHalo = exp(-dot(vec2(cx - carX, dy - carDy), vec2(cx - carX, dy - carDy)) / 0.00026) * 0.35;
    col += vec3(1.0, 0.24, 0.20) * (tailGlow * 1.15 + tailHalo) * nightMul;
  }

  // =========================================================================
  // CLASSIC ROADSIDE AMERICANA: Vintage Route 66 Gas Station (left shoulder)
  // & Art-Deco Nevada Desert Casino Oasis (right shoulder) gliding smoothly past!
  // =========================================================================
  {
    // 1) VINTAGE ROUTE 66 GAS STATION (Left shoulder: cantilevered neon canopy, pumps, glowing office & tall pole sign!)
    float uG = fract(ph * 0.025 + 0.54);
    float depthG = pow(uG, 2.25);
    float fadeG = smoothstep(0.05, 0.22, uG) * smoothstep(0.99, 0.90, uG);
    if (fadeG > 0.01) {
      float gBaseY = hz + 0.018 + depthG * 0.36;
      float gBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - (gBaseY - hz) / 0.44, 0.0, 1.0), 2.1);
      float gBaseX = gBend - (0.135 + depthG * 0.68);
      float gs = 0.22 + depthG * 1.15;
      vec2 gp = (vec2(cx - gBaseX, uv.y - gBaseY)) / gs;
      if (abs(gp.x) < 0.26 && gp.y < 0.08 && gp.y > -0.26) {
        // Warm amber canopy light spill across the desert asphalt beneath the pumps
        float spill = exp(-pow((gp.x + 0.01) / 0.13, 2.0)) * exp(-pow((gp.y - 0.012) / 0.026, 2.0));
        col += vec3(1.0, 0.76, 0.38) * spill * 0.36 * fadeG * nightMul;
        // Cozy mid-century station office on the far left of the canopy
        float offB = smoothstep(0.055, 0.050, abs(gp.x + 0.082)) * step(-0.068, gp.y) * step(gp.y, 0.002);
        if (offB > 0.02) {
          vec3 oc = mix(vec3(0.028, 0.032, 0.042), vec3(0.62, 0.58, 0.52), day);
          float oWin = smoothstep(0.036, 0.030, abs(gp.x + 0.082)) * smoothstep(0.018, 0.012, abs(gp.y + 0.032));
          oc += vec3(1.0, 0.80, 0.42) * oWin * 1.15 * nightMul;
          col = mix(col, oc, offB * fadeG * 0.96);
        }
        // Cantilevered flat Route 66 canopy roof + glowing turquoise/coral neon fascia trim!
        float canRoof = smoothstep(0.115, 0.108, abs(gp.x - 0.010)) * step(-0.086, gp.y) * step(gp.y, -0.068);
        float pil1 = smoothstep(0.007, 0.004, abs(gp.x - 0.085)) * step(-0.070, gp.y) * step(gp.y, 0.002);
        float pil2 = smoothstep(0.007, 0.004, abs(gp.x + 0.020)) * step(-0.070, gp.y) * step(gp.y, 0.002);
        // Two vintage rounded gas pump silhouettes under the bright canopy
        float pmp1 = smoothstep(0.009, 0.006, abs(gp.x - 0.012)) * step(-0.028, gp.y) * step(gp.y, 0.002);
        float pmp2 = smoothstep(0.009, 0.006, abs(gp.x - 0.052)) * step(-0.028, gp.y) * step(gp.y, 0.002);
        float strM = clamp(max(max(canRoof, max(pil1, pil2)), max(pmp1, pmp2)), 0.0, 1.0);
        if (strM > 0.02) {
          vec3 stC = mix(vec3(0.04, 0.045, 0.055), vec3(0.76, 0.74, 0.70), day);
          col = mix(col, stC, strM * fadeG * 0.96);
        }
        // Glowing turquoise neon roof strip + warm fluorescent under-canopy tube
        float nTop = exp(-pow((gp.y + 0.078) / 0.0045, 2.0)) * smoothstep(0.112, 0.098, abs(gp.x - 0.010));
        float nUnder = exp(-pow((gp.y + 0.064) / 0.0055, 2.0)) * smoothstep(0.102, 0.082, abs(gp.x - 0.010));
        col += (vec3(0.24, 0.92, 0.96) * nTop * 1.15 + vec3(1.0, 0.86, 0.56) * nUnder * 0.95) * fadeG * nightMul;
        // Tall roadside vintage glowing neon GAS pole sign rising beside the road shoulder!
        float pole = smoothstep(0.005, 0.0025, abs(gp.x - 0.132)) * step(-0.175, gp.y) * step(gp.y, 0.004);
        col = mix(col, vec3(0.05, 0.05, 0.06), pole * fadeG * 0.92);
        vec2 sgn = gp - vec2(0.132, -0.175);
        float signBox = smoothstep(0.036, 0.030, abs(sgn.x)) * smoothstep(0.024, 0.019, abs(sgn.y));
        float signRim = exp(-pow((max(abs(sgn.x) / 0.034, abs(sgn.y) / 0.022) - 1.0) / 0.18, 2.0));
        col = mix(col, vec3(0.12, 0.03, 0.04), signBox * fadeG * 0.94);
        col += (vec3(1.0, 0.36, 0.28) * signRim * 1.35 + vec3(1.0, 0.84, 0.44) * signBox * 0.65 + vec3(1.0, 0.40, 0.30) * exp(-dot(sgn, sgn) / 0.0045) * 0.35) * fadeG * nightMul;
      }
    }

    // 2) CLASSIC ART-DECO NEVADA DESERT CASINO OASIS (Right shoulder: stepped neon facade, marquee & starburst spire!)
    float uC = fract(ph * 0.025 + 0.46);
    float depthC = pow(uC, 2.25);
    float fadeC = smoothstep(0.05, 0.22, uC) * smoothstep(0.99, 0.90, uC);
    if (fadeC > 0.01) {
      float cBaseY = hz + 0.018 + depthC * 0.36;
      float cBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - (cBaseY - hz) / 0.44, 0.0, 1.0), 2.1);
      float cBaseX = cBend + (0.145 + depthC * 0.68);
      float cs = 0.22 + depthC * 1.15;
      vec2 cp = (vec2(cx - cBaseX, uv.y - cBaseY)) / cs;
      if (abs(cp.x) < 0.28 && cp.y < 0.08 && cp.y > -0.32) {
        // Warm golden-rose casino oasis ground glow spilling onto the desert shoulder
        float cSpill = exp(-pow(cp.x / 0.16, 2.0)) * exp(-pow((cp.y - 0.015) / 0.032, 2.0));
        col += vec3(1.0, 0.66, 0.36) * cSpill * 0.36 * fadeC * nightMul;
        // Stepped vintage Art-Deco casino main hall & central tower
        float hall = smoothstep(0.145, 0.138, abs(cp.x - 0.02)) * step(-0.072, cp.y) * step(cp.y, 0.004);
        float tower = smoothstep(0.056, 0.050, abs(cp.x - 0.02)) * step(-0.145, cp.y) * step(cp.y, -0.068);
        float bldM = clamp(max(hall, tower), 0.0, 1.0);
        if (bldM > 0.02) {
          vec3 bc = mix(vec3(0.032, 0.022, 0.036), vec3(0.58, 0.52, 0.46), day);
          // Warm Art-Deco vertical window ribs & golden lobby entrance
          float wRib = smoothstep(0.24, 0.40, abs(fract((cp.x - 0.02) * 85.0) - 0.5)) * smoothstep(0.032, 0.022, abs(cp.y + 0.036)) * smoothstep(0.12, 0.10, abs(cp.x - 0.02));
          float tRib = smoothstep(0.22, 0.38, abs(fract((cp.x - 0.02) * 95.0) - 0.5)) * smoothstep(0.032, 0.022, abs(cp.y + 0.106)) * smoothstep(0.044, 0.036, abs(cp.x - 0.02));
          bc += vec3(1.0, 0.80, 0.42) * clamp(wRib + tRib, 0.0, 1.0) * 0.92 * nightMul;
          col = mix(col, bc, bldM * fadeC * 0.96);
        }
        // Horizontal champagne-gold & ruby-rose neon marquee light bands (calm breathing glow!)
        float mq1 = exp(-pow((cp.y + 0.072) / 0.0045, 2.0)) * smoothstep(0.144, 0.130, abs(cp.x - 0.02));
        float mq2 = exp(-pow((cp.y + 0.145) / 0.0045, 2.0)) * smoothstep(0.056, 0.046, abs(cp.x - 0.02));
        float breathC = 0.84 + 0.16 * sin(ph * 1.15);
        col += (vec3(1.0, 0.82, 0.42) * mq1 * 1.25 + vec3(1.0, 0.34, 0.52) * mq2 * 1.20) * breathC * fadeC * nightMul;
        // Iconic tall vintage Nevada starburst casino marquee pylon right beside the highway!
        float pylon = smoothstep(0.015, 0.011, abs(cp.x + 0.112)) * step(-0.225, cp.y) * step(cp.y, 0.004);
        col = mix(col, vec3(0.045, 0.026, 0.042), pylon * fadeC * 0.96);
        // Vertical glowing turquoise & gold neon bulbs climbing the casino pylon
        float bulbY = exp(-pow((cp.x + 0.112) / 0.009, 2.0)) * step(-0.215, cp.y) * step(cp.y, -0.015);
        float bulbDots = 0.55 + 0.45 * sin(cp.y * 190.0 - ph * 1.6);
        col += mix(vec3(0.26, 0.92, 0.96), vec3(1.0, 0.82, 0.42), 0.5 + 0.5 * sin(cp.y * 65.0)) * bulbY * bulbDots * 1.25 * fadeC * nightMul;
        // Retro mid-century golden starburst crown atop the casino sign!
        vec2 sb = cp - vec2(-0.112, -0.238);
        float sbAng = atan(sb.y, sb.x);
        float sbR = length(sb);
        float rays = pow(0.5 + 0.5 * cos(sbAng * 8.0 + ph * 0.25), 6.0);
        float star = exp(-sbR / 0.024) * (0.45 + 0.95 * rays) + exp(-dot(sb, sb) / 0.00018) * 1.4;
        col += vec3(1.0, 0.84, 0.46) * star * breathC * fadeC * nightMul;
      }
    }
  }

  // =========================================================================
  // GLIDING SONORAN SAGUARO CACTI — WITH FESTIVE CHRISTMAS ORNAMENTS & STAR
  // TOPPERS WHEN CHRISTMAS SKY MODE IS ACTIVE!
  // =========================================================================
  float sagAmt = clamp(wSag * 1.15 + 0.48, 0.0, 1.0);
  if (sagAmt > 0.05) {
    for (int sc = 0; sc < 4; sc++) {
      float fsc = float(sc);
      if (sc >= 2 && wSag < 0.05) continue;
      float uS = fract(ph * 0.040 + fsc * 0.25 + 0.18); // calm 25 s approach from horizon to foreground!
      float side = mod(fsc, 2.0) < 0.5 ? -1.0 : 1.0;
      float depthS = pow(uS, 2.2);
      float baseY = hz + 0.015 + depthS * 0.42;
      float bendS = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - (baseY - hz) / 0.44, 0.0, 1.0), 2.1);
      float baseX = bendS + side * (0.095 + depthS * 0.78);
      float sagH = (0.028 + depthS * 0.25);
      vec2 sp = vec2(cx - baseX, uv.y - baseY);
      float inSag = saguaro(sp, sagH);
      float fadeS = smoothstep(0.02, 0.14, uS) * smoothstep(0.99, 0.92, uS) * (sc >= 2 ? wSag : sagAmt);
      if (inSag > 0.02) {
        vec3 sagCol = mix(vec3(0.026, 0.046, 0.042) + vec3(0.10, 0.08, 0.05) * depthS, vec3(0.16, 0.28, 0.16), day);
        col = mix(col, sagCol, inSag * fadeS * 0.96);
      }
      // Festive Christmas ornaments, twinkling garland & golden star topper on every Saguaro!
      if (uEvent.x > 0.01 && fadeS > 0.02 && abs(sp.x) < sagH * 0.55 && sp.y < 0.01 && sp.y > -sagH * 1.18) {
        float xmasVis = uEvent.x * fadeS * (0.55 + 0.45 * nightMul);
        // 1) Warm golden star topper crowning the tip of the Saguaro trunk
        vec2 stP = sp - vec2(0.0, -sagH * 1.03);
        float stR = length(stP) / max(sagH * 0.10, 0.002);
        float stRay = pow(0.5 + 0.5 * cos(atan(stP.y, stP.x) * 5.0), 4.0);
        float starG = exp(-stR * 1.8) * (0.55 + 0.95 * stRay) + exp(-stR * stR * 4.5) * 1.25;
        col += vec3(1.0, 0.88, 0.46) * starG * 1.15 * xmasVis;
        // 2) 6 jewel-toned Christmas glass ornaments (ruby, gold, sapphire, emerald) hanging on trunk & both arms!
        for (int oi = 0; oi < 6; oi++) {
          vec2 oOff = oi == 0 ? vec2(-0.22, -0.74)
                    : oi == 1 ? vec2(-0.18, -0.52)
                    : oi == 2 ? vec2( 0.20, -0.82)
                    : oi == 3 ? vec2( 0.18, -0.62)
                    : oi == 4 ? vec2(-0.02, -0.76)
                    :           vec2( 0.03, -0.44);
          vec2 od = sp - oOff * sagH;
          float oRad = max(sagH * 0.048, 0.0018);
          float od2 = dot(od, od) / (oRad * oRad);
          float orb = exp(-od2 * 1.6) * 1.45 + exp(-od2 * 0.22) * 0.36;
          float twk = 0.78 + 0.22 * sin(ph * 1.6 + float(oi) * 1.9 + fsc * 2.3);
          vec3 oCol = (oi == 0 || oi == 3) ? vec3(1.0, 0.22, 0.20)
                    : (oi == 1 || oi == 4) ? vec3(1.0, 0.84, 0.38)
                    : oi == 2              ? vec3(0.32, 0.78, 1.0)
                    :                        vec3(0.24, 0.96, 0.52);
          col += oCol * orb * twk * xmasVis;
        }
      }
    }
  }

  // =========================================================================
  // ICONIC ROADSIDE "ROUTE 66" HIGHWAY SHIELD SIGN (Right desert shoulder!)
  // Catches warm retroreflective headlight sheen as it glides smoothly past.
  // =========================================================================
  {
    float uR66 = fract(ph * 0.042 + 0.58);
    float depthR = pow(uR66, 2.25);
    float fadeR = smoothstep(0.04, 0.16, uR66) * smoothstep(0.99, 0.91, uR66);
    float baseY = hz + 0.018 + depthR * 0.42;
    float bendR = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - (baseY - hz) / 0.44, 0.0, 1.0), 2.1);
    float baseX = bendR + (0.072 + depthR * 0.54);
    float sz = 0.012 + depthR * 0.088;
    float postH = sz * 2.15;
    vec2 signCtr = vec2(baseX, baseY - postH);
    vec2 q = vec2((cx - signCtr.x) / sz, -(uv.y - signCtr.y) / sz);
    if (fadeR > 0.01 && abs(cx - baseX) < sz * 1.25 && uv.y < baseY + 0.01 && uv.y > signCtr.y - sz * 1.25) {
      float inPost = smoothstep(sz * 0.11, sz * 0.07, abs(cx - baseX)) * step(signCtr.y, uv.y) * step(uv.y, baseY);
      if (inPost > 0.02) {
        vec3 postCol = mix(vec3(0.09, 0.075, 0.065) + vec3(0.10, 0.08, 0.05) * depthR, vec3(0.26, 0.22, 0.18), day);
        col = mix(col, postCol, inPost * fadeR * 0.96);
        vec2 refP = vec2(cx - baseX, uv.y - (baseY - postH * 0.46));
        col += vec3(1.0, 0.68, 0.16) * exp(-dot(refP, refP) / max(sz * sz * 0.008, 0.000004)) * (0.4 + 0.9 * depthR) * fadeR * nightMul;
      }
      float shW = q.y > 0.42 ? mix(0.84, 0.92, clamp((q.y - 0.42) / 0.48, 0.0, 1.0))
                : q.y > -0.15 ? 0.94 - 0.08 * pow(sin((q.y + 0.15) * 3.8), 2.0)
                : mix(0.94, 0.02, pow(clamp((-0.15 - q.y) / 0.85, 0.0, 1.0), 1.35));
      float inShield = smoothstep(shW + 0.04, shW - 0.03, abs(q.x)) * smoothstep(0.94, 0.88, q.y) * smoothstep(-1.02, -0.95, q.y);
      if (inShield > 0.01) {
        float retro = mix(0.32 + 0.72 * smoothstep(0.15, 0.85, depthR), 0.92, day);
        vec3 faceCol = mix(vec3(0.96, 0.91, 0.80), vec3(0.98, 0.96, 0.91), day) * retro;
        faceCol *= (0.94 + 0.06 * cos(q.x * 2.4));
        float edgeD = min(abs(abs(q.x) - shW), min(abs(q.y - 0.90), abs(q.y + 0.98)));
        float border = smoothstep(0.09, 0.04, edgeD);
        float divBar = smoothstep(0.042, 0.018, abs(q.y - 0.34)) * step(abs(q.x), shW - 0.07);
        float dRoute = r66WordRoute(q);
        float d66 = min(r66Digit6((q - vec2(-0.31, -0.24)) * 1.12), r66Digit6((q - vec2(0.31, -0.24)) * 1.12));
        float ink = max(max(border, divBar), max(smoothstep(0.046, 0.020, dRoute), smoothstep(0.082, 0.045, d66)));
        vec3 signCol = mix(faceCol, vec3(0.035, 0.035, 0.042), ink);
        col = mix(col, signCol, inShield * fadeR * 0.98);
      }
    }
  }
  return col;
}`, 'desertHighway'],
  37: [`vec3 libraryRain(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Library in the Rain (Oxford / Kyoto Deep-Work Sanctuary):
  // Live rainy twilight sky, drifting city bokeh orbs & refracted sliding raindrops behind tall leaded glass,
  // framed by warm mahogany bookshelves, walnut desk & glowing emerald-brass banker's lamp!
  float nightMul = 1.0 - 0.52 * day;
  // 1) Live Rainy Evening / Overcast Daylight Sky & Soft City Bokeh seen through the tall arched window
  vec3 skyN = mix(vec3(0.014, 0.022, 0.048), vec3(0.068, 0.058, 0.095), pow(clamp(uv.y, 0.0, 1.0), 1.3));
  vec3 skyD = mix(vec3(0.46, 0.56, 0.68), vec3(0.78, 0.80, 0.82), pow(clamp(uv.y, 0.0, 1.0), 1.1));
  vec3 col = mix(skyN, skyD, day);
  // Real live Moon / Sun / seasonal constellations & special sky events gleaming through the arched fanlight!
  col += celestialSky(uv, aspect, day, vec2(clamp(0.48 + uAstro.w * 0.10, 0.42, 0.56), 0.23), vec2(clamp(0.52 + uAstro.z * 0.10, 0.44, 0.58), 0.24), 0.028, 0.90);
  col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
  col += shootingStar(uv, aspect, ph, day, uAstro2.y);

  // Soft out-of-focus courtyard & city bokeh orbs shimmering outside the wet leaded glass
  vec2 dropOff = vec2(0.0);
  float dropHi = 0.0;
  float rainDens = 0.68 + 0.55 * uWeather.x;
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    vec2 gScale = fl < 0.5 ? vec2(15.0 * aspect, 9.0) : vec2(26.0 * aspect, 15.0);
    vec2 g = uv * gScale;
    g.y -= ph * (fl < 0.5 ? 0.26 : 0.14) * rainDens;
    vec2 id = floor(g), f = fract(g) - 0.5;
    float h = h21(id + fl * 41.3);
    if (h > (0.44 - 0.18 * uWeather.x)) {
      float wiggle = 0.16 * sin(g.y * 2.2 + h * 19.0);
      vec2 dp = f - vec2((h - 0.5) * 0.35 + wiggle, sin(ph * 0.7 + h * 11.0) * 0.16);
      dp.y *= 0.68;
      float r = length(dp);
      float rad = mix(0.11, 0.24, fract(h * 13.7));
      if (r < rad) {
        float m = smoothstep(rad, rad * 0.35, r);
        dropOff += (dp / max(rad, 0.01)) * m * (fl < 0.5 ? 0.042 : 0.022);
        dropHi += exp(-dot(dp - vec2(-rad * 0.28, -rad * 0.30), dp - vec2(-rad * 0.28, -rad * 0.30)) / (rad * rad * 0.18)) * m * 0.55;
      }
    }
  }
  vec2 bUv = uv + dropOff;
  // Distant hazy rainy skyline silhouette outside the library window
  float cityH = 0.56 + 0.04 * sin(bUv.x * 24.0) + 0.03 * step(0.5, fract(bUv.x * 16.0));
  col = mix(col, mix(vec3(0.018, 0.022, 0.036), vec3(0.32, 0.36, 0.42), day), smoothstep(cityH - 0.018, cityH + 0.012, bUv.y) * 0.85);
  // 16 velvety bokeh discs refracting warmly through the wet windowpanes
  for (int b = 0; b < 16; b++) {
    float fb = float(b);
    float bh = h21(vec2(fb, 9.7));
    vec2 bp = vec2(0.37 + 0.26 * h21(vec2(fb, 2.3)) + 0.012 * sin(ph * 0.18 + fb), 0.38 + 0.36 * h21(vec2(fb, 5.1)));
    vec2 db = (bUv - bp) * vec2(aspect, 1.0);
    float rad = mix(0.018, 0.055, bh);
    float d = length(db);
    float disc = smoothstep(rad, rad * 0.72, d) * (0.72 + 0.28 * smoothstep(rad * 0.4, rad * 0.92, d));
    vec3 bCol = bh < 0.45 ? vec3(1.0, 0.76, 0.36) : (bh < 0.78 ? vec3(0.36, 0.72, 1.0) : vec3(1.0, 0.54, 0.34));
    float tw = 0.78 + 0.22 * sin(ph * (0.55 + 0.35 * bh) + fb * 2.1);
    col += bCol * disc * (0.28 + 0.16 * en) * tw * (0.45 + 0.55 * nightMul);
  }
  // Fine angled rain threads falling outside the glass + crisp droplet highlights
  vec2 rp = rot2(-0.10) * vec2((uv.x - 0.5) * aspect, uv.y);
  float rcol = floor(rp.x * 92.0);
  float rh = h21(vec2(rcol, 4.9));
  float rfy = fract(rp.y * 2.8 - ph * 0.62 * rainDens * (0.75 + 0.45 * rh) + rh * 17.0);
  float rxd = (fract(rp.x * 92.0) - 0.5) / 92.0;
  float rStreak = glw(rxd, 0.00095) * smoothstep(0.82, 1.0, rfy) * step(0.56 - 0.22 * uWeather.x, rh);
  col += vec3(0.80, 0.86, 0.94) * (rStreak * (0.24 + 0.22 * uWeather.x) + dropHi * 0.42);

  // 2) Composite photorealistic Oxford/Kyoto Mahogany Library Interior + Emerald-Brass Banker's Lamp!
  if (uAtelierAReady > 0.5) {
    vec4 lib = texture(uAtelierA, uv);
    // Warm cozy candlelit lamp flicker & ambient study warmth (responds softly to music energy & lamp tap!)
    float lampPulse = 0.90 + 0.10 * sin(ph * 1.9 + sin(ph * 3.7)) + 0.14 * en + 0.45 * uWeather.w;
    vec3 studyLit = mix(vec3(0.84, 0.78, 0.72), vec3(1.12, 1.08, 1.02), day);
    vec3 intCol = lib.rgb * studyLit;
    // Soft warm amber-gold glow spilling from the emerald-brass banker's lamp (x=0.28, y=0.71) onto desk & books
    vec2 lp = (uv - vec2(0.28, 0.71)) * vec2(aspect, 1.0);
    intCol += vec3(1.0, 0.76, 0.34) * exp(-dot(lp, lp) / 0.032) * 0.28 * lampPulse * nightMul;
    intCol += vec3(0.18, 0.82, 0.46) * exp(-dot(lp + vec2(0.0, 0.025), lp + vec2(0.0, 0.025)) / 0.0045) * 0.24 * lampPulse * nightMul;
    // Subtle floating golden dust motes drifting calmly in the banker's lamp cone
    vec2 dg = uv * vec2(32.0 * aspect, 20.0) - vec2(ph * 0.06, -ph * 0.09);
    vec2 di = floor(dg), df = fract(dg) - 0.5;
    float dh = h21(di + 5.7);
    float mote = exp(-dot(df, df) * 58.0) * step(0.88, dh) * exp(-dot(lp, lp) / 0.065);
    intCol += vec3(1.0, 0.88, 0.56) * mote * 0.65 * nightMul;
    col = mix(col, intCol, clamp(lib.a, 0.0, 1.0));
  } else {
    // Clean procedural warm mahogany arched window frame fallback while frame loads
    float inArch = step(abs(uv.x - 0.5), 0.16) * step(0.14, uv.y) * step(uv.y, 0.76);
    vec3 wood = mix(vec3(0.07, 0.04, 0.025), vec3(0.24, 0.15, 0.09), day);
    col = mix(wood, col, inArch);
  }
  return col;
}`, 'libraryRain'],
  38: [`vec3 venetianCanal(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Venetian Canal at Midnight: dark glassy canal between shadowy Gothic palazzos,
  // stretching amber lantern reflections across gentle ripples, arched stone bridge & one silent dark gondola beneath Earth's live Moon!
  float hz = 0.54;
  float cx = (uv.x - 0.5) * aspect;
  float nightMul = 1.0 - 0.52 * day;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  vec3 skyN = mix(vec3(0.008, 0.014, 0.032), vec3(0.034, 0.044, 0.072), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
  vec3 skyD = mix(vec3(0.32, 0.52, 0.78), vec3(0.88, 0.84, 0.76), pow(clamp(uv.y / hz, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, day);
  if (uv.y < hz) {
    col += celestialSky(uv, aspect, day, vec2(clamp(0.49 + uAstro.w * 0.14, 0.36, 0.62), 0.18), vec2(clamp(0.56 + uAstro.z * 0.14, 0.42, 0.72), 0.20), 0.032, 0.94);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);
  }
  // Canal perspective half-width widening smoothly toward foreground
  float dy = max(uv.y - hz, 0.0);
  float canalHW = 0.135 + dy * 0.96;
  // 1) Dark glassy Venetian canal water (below hz, between the palazzos)
  if (uv.y >= hz) {
    float wave = sin(dy * 92.0 - ph * 1.05 + cx * 16.0) * 0.009 + cos(dy * 150.0 + ph * 0.75 - cx * 22.0) * 0.004;
    vec3 watN = mix(vec3(0.007, 0.015, 0.024), vec3(0.018, 0.032, 0.044), exp(-dy * 3.5));
    vec3 watD = mix(vec3(0.10, 0.28, 0.34), vec3(0.24, 0.44, 0.46), exp(-dy * 2.8));
    col = mix(watN, watD, day);
    // Shimmering lunar / solar path down the center of the glassy canal
    float mPath = exp(-pow((cx + wave * 1.4) / (0.042 + dy * 0.18), 2.0)) * (0.45 + 0.55 * sin(dy * 110.0 - ph * 1.1));
    col += mix(vec3(0.70, 0.78, 0.92) * (0.28 + 0.38 * illum), vec3(1.0, 0.92, 0.74) * 0.45, day) * mPath * exp(-dy * 1.5);
    // Warm stretching amber palazzo lantern reflection columns along both water edges
    for (int side = -1; side <= 1; side += 2) {
      float fs = float(side);
      for (int li = 0; li < 4; li++) {
        float fl = float(li);
        float zL = 0.05 + fl * 0.105;
        float lx = fs * (0.135 + zL * 0.96) * 0.92;
        if (dy >= zL - 0.01) {
          float rdy = dy - zL;
          float refX = (cx - lx) + wave * (1.2 + rdy * 2.5);
          float colRef = exp(-pow(refX / (0.016 + rdy * 0.10), 2.0)) * exp(-rdy * 4.8) * (0.72 + 0.28 * sin(dy * 140.0 - ph * 1.5 + fl * 2.1));
          float flick = 0.88 + 0.12 * sin(ph * (1.7 + fl * 0.3) + fs * 2.0);
          col += vec3(1.0, 0.72, 0.30) * colRef * 0.58 * flick * nightMul;
        }
      }
    }
    // 2) One silent dark Venetian Gondola gliding calmly out from under the arched stone bridge!
    float gCyc = fract(ph * 0.022 + 0.18);
    float gFade = smoothstep(0.0, 0.14, gCyc) * smoothstep(1.0, 0.86, gCyc);
    float gDepth = pow(gCyc, 1.45);
    float gY = hz + 0.065 + gDepth * 0.34;
    float gX = -0.02 + 0.045 * sin(gCyc * 3.14159);
    float gSc = 0.30 + gDepth * 0.95;
    vec2 gp = (vec2(cx - gX, uv.y - gY)) / gSc;
    // Soft V-ripple wake trailing behind the gliding gondola
    if (uv.y < gY && uv.y > hz + 0.03) {
      float behind = (gY - uv.y) / max(gSc, 0.1);
      float wArm = exp(-pow((abs(gp.x) - behind * 0.52) / (0.012 + behind * 0.08), 2.0)) * exp(-behind * 4.5);
      col += vec3(0.62, 0.74, 0.84) * wArm * 0.24 * gFade;
    }
    if (abs(gp.x) < 0.14 && abs(gp.y) < 0.14 && gFade > 0.01) {
      // Sleek curved black gondola hull with upturned silver ferro prow & stern
      float hullCurve = 0.018 * pow(gp.x / 0.095, 2.0);
      float inHull = smoothstep(0.095, 0.082, abs(gp.x)) * smoothstep(0.018, 0.010, abs(gp.y + hullCurve));
      // Standing gondolier silhouette at stern & diagonal oar dipping gently
      float gond = smoothstep(0.0085, 0.005, abs(gp.x - 0.056)) * step(-0.072, gp.y) * step(gp.y, -0.008);
      float hat = smoothstep(0.015, 0.010, abs(gp.x - 0.056)) * smoothstep(0.0045, 0.002, abs(gp.y + 0.072));
      float oar = exp(-pow(((gp.y + 0.035) - (gp.x - 0.056) * 1.15) / 0.0024, 2.0)) * step(0.054, gp.x) * step(gp.x, 0.105);
      float gMask = clamp(max(max(inHull, gond), max(hat, oar)), 0.0, 1.0);
      col = mix(col, vec3(0.012, 0.014, 0.020), gMask * gFade * 0.96);
      // Warm amber bow lantern on the gondola prow + crisp reflection right below it!
      vec2 lan = gp - vec2(-0.072, -0.022);
      float gLan = exp(-dot(lan, lan) / 0.00018) * 1.65 + exp(-dot(lan, lan) / 0.0018) * 0.42;
      vec2 lanR = gp - vec2(-0.072, 0.024);
      float gLanR = exp(-dot(lanR * vec2(1.2, 0.45), lanR * vec2(1.2, 0.45)) / 0.00085) * 0.65;
      col += vec3(1.0, 0.78, 0.34) * (gLan + gLanR) * gFade * (0.7 + 0.3 * nightMul);
    }
  }

  // 3) Classic Arched Venetian Stone Footbridge spanning the mid-canal (hz + 0.048)!
  {
    float brY = hz + 0.046;
    float brW = 0.195;
    if (abs(cx) < brW && uv.y > brY - 0.088 && uv.y < brY + 0.026) {
      float archTop = brY - 0.066 + 0.036 * pow(cx / brW, 2.0);
      float archUnd = brY + 0.022 - 0.060 * sqrt(max(0.0, 1.0 - pow(cx / (brW * 0.76), 2.0)));
      float inBridge = smoothstep(archTop - 0.003, archTop + 0.003, uv.y) * smoothstep(archUnd + 0.003, archUnd - 0.003, uv.y);
      if (inBridge > 0.01) {
        vec3 stCol = mix(vec3(0.032, 0.032, 0.042), vec3(0.62, 0.58, 0.52), day);
        // Subtle stone balustrade cutouts along top rim of the bridge
        float bal = smoothstep(0.004, 0.001, abs(uv.y - (archTop + 0.012))) * step(0.5, sin(cx * 165.0));
        stCol = mix(stCol, vec3(0.95, 0.78, 0.46), bal * 0.16 * nightMul);
        col = mix(col, stCol, inBridge * 0.98);
      }
    }
  }

  // 4) Towering Shadowy Venetian Gothic Palazzos lining BOTH sides of the canal with warm arched trifora windows & wall lanterns!
  float wallEdge = abs(cx) - canalHW;
  if (wallEdge > -0.012) {
    float sideS = cx < 0.0 ? -1.0 : 1.0;
    float zDist = clamp((abs(cx) - 0.135) / 0.85, 0.0, 1.0);
    float bIdx = floor(zDist * 6.0) + (sideS < 0.0 ? 0.0 : 11.0);
    float bH = h21(vec2(bIdx, 4.7));
    float roofY = hz - (0.20 + 0.24 * zDist + 0.06 * bH);
    float inWall = smoothstep(-0.012, 0.004, wallEdge) * smoothstep(roofY - 0.005, roofY + 0.005, uv.y);
    if (inWall > 0.01) {
      vec3 palN = mix(vec3(0.018, 0.016, 0.024), vec3(0.042, 0.034, 0.038), bH);
      vec3 palD = mix(vec3(0.62, 0.42, 0.34), vec3(0.76, 0.62, 0.46), bH);
      vec3 pCol = mix(palN, palD, day);
      // Warm Gothic arched windows glowing gently across upper palazzo floors
      vec2 wg = vec2(zDist * 18.0, (uv.y - roofY) * 16.0);
      vec2 wi = floor(wg), wf = fract(wg) - 0.5;
      float wh = h21(wi + bIdx * 3.1);
      float archW = smoothstep(0.24, 0.16, abs(wf.x)) * smoothstep(0.32, 0.22, abs(wf.y)) * step(0.15, (uv.y - roofY) * 10.0);
      float litW = step(0.64, wh) * (0.78 + 0.22 * sin(ph * 0.7 + wh * 19.0));
      pCol += vec3(1.0, 0.74, 0.34) * archW * litW * 0.88 * nightMul;
      // Wrought-iron canal-side wall lanterns casting warm amber pools onto the stone facade
      float lanMask = exp(-pow(wallEdge / 0.028, 2.0)) * exp(-pow((uv.y - (hz + zDist * 0.28 - 0.05)) / 0.045, 2.0)) * step(0.55, sin(zDist * 26.0));
      pCol += vec3(1.0, 0.76, 0.32) * lanMask * (0.75 + 0.25 * uWeather.w) * nightMul;
      col = mix(col, pCol, inWall * 0.98);
    }
  }
  return col;
}`, 'venetianCanal'],
  39: [`// One jellyfish. q is in bell half-widths with y down. kind: 0 moon, 1 sea nettle, 2 crystal, 3 deep red.
// c is how far the bell is squeezed. Returns the light it gives (rgb) and how much it veils what is behind (a).
vec4 svJelly(vec2 q, float kind, float ph, float seed, float c, vec3 colA, vec3 colB, float lw) {
  vec3 e = vec3(0.0);
  float a = 0.0;
  if (kind < 0.5) {
    // moon jelly seen from below: a clear disc, a four-leaf centre, a short fringe
    vec2 m = q / vec2(1.0 - 0.07 * c, (1.0 - 0.07 * c) * (0.80 + 0.16 * sin(ph * 0.045 + seed)));
    float d = length(m), th = atan(m.y, m.x);
    float body = smoothstep(1.03, 0.95, d);
    float rim = glw(d - 0.95, 0.055);
    float canals = pow(abs(cos(th * 16.0)), 22.0) * smoothstep(0.3, 0.9, d) * body;
    float clover = 0.0;
    for (int k = 0; k < 4; k++) {
      float an = 1.570796 * float(k) + 0.25 * sin(seed);
      vec2 dir = vec2(cos(an), sin(an));
      vec2 petal = vec2((dot(m, dir) - 0.23) / 0.21, dot(m, vec2(-dir.y, dir.x)) / 0.145);   // a loop reaching out from the middle
      clover += glw(length(petal) - 0.90, 0.24);
    }
    float fringe = glw(d - 1.08, 0.08) * pow(abs(sin(th * 30.0 + sin(ph * 0.6 + d * 9.0))), 3.0);
    e = colA * (body * (0.10 + 0.22 * d * d) + rim * 0.62 + canals * 0.16 + fringe * 0.22) + mix(colA, vec3(1.0), 0.6) * clover * 0.55;
    a = body * 0.26;
  } else {
    // the bell: a dome that narrows and stands taller as it beats
    vec2 b = vec2(q.x / (1.0 - 0.14 * c), q.y / (0.82 + 0.16 * c));
    float d = length(b);
    float under = 0.17 * sqrt(max(0.0, 1.0 - b.x * b.x)) * (kind > 2.5 ? 1.7 : 1.0) + 0.035 * abs(sin(b.x * 12.0));
    float cut = smoothstep(under + 0.05, under - 0.04, b.y);
    float body = smoothstep(1.03, 0.95, d) * cut;
    float rim = glw(d - 0.95, 0.07) * cut;
    float lip = glw(b.y - under, 0.05) * smoothstep(1.02, 0.82, abs(b.x));
    vec2 sh = b - vec2(-0.34, -0.55);
    float shine = exp(-dot(sh, sh) * 14.0) * body;
    float ang = atan(b.x, 0.35 - b.y);
    if (kind < 1.5) {
      float stripe = pow(abs(cos(ang * 9.0)), 10.0) * smoothstep(0.15, 0.75, d);
      vec3 skin = mix(colA, colB, smoothstep(-0.70, 0.12, b.y));
      vec2 g = b * 13.0;
      float speck = smoothstep(0.34, 0.14, length(fract(g) - 0.5)) * step(0.55, h21(floor(g) + seed)) * smoothstep(-0.1, -0.7, b.y);
      e = skin * body * (0.26 + 0.28 * d * d + 0.28 * stripe + 0.30 * speck) + mix(skin, vec3(1.0), 0.45) * (rim * 0.40 + lip * 0.36 + shine * 0.22);
      a = body * 0.62;
    } else if (kind < 2.5) {
      float ribs = pow(abs(cos(ang * 7.0)), 30.0) * smoothstep(0.2, 0.9, d);
      vec2 cq = b - vec2(0.0, -0.3);
      float core = exp(-dot(cq, cq) * 6.0);
      e = colA * body * (0.07 + 0.32 * d * d * d + 0.24 * ribs) + colB * core * body * 0.30 + vec3(0.85, 0.95, 1.0) * (rim * 0.52 + lip * 0.40 + shine * 0.28);
      a = body * 0.20;
    } else {
      float core = smoothstep(0.76, 0.50, length(vec2(b.x, b.y + 0.2)));
      float lobes = core * pow(0.5 + 0.5 * cos(b.x * 13.0), 2.0);
      e = colA * (core * 0.46 + lobes * 0.55) + vec3(0.62, 0.78, 0.95) * (body * (0.06 + 0.22 * d * d * d) + rim * 0.50 + lip * 0.45 + shine * 0.24);
      a = max(body * 0.36, core * 0.72);
      // fine golden threads standing out all round
      vec2 o2 = q - vec2(0.0, 0.05);
      float ro = length(o2), th = atan(o2.y, o2.x);
      float wob = th + 0.07 * sin(ro * 2.6 - ph * 0.55 + th * 5.0) + 0.045 * sin(th * 13.0 + seed);
      float ray = pow(abs(cos(wob * 21.0)), 26.0);
      float len = 1.9 + 1.3 * h21(vec2(floor(wob * 6.6845 + 0.5), seed));
      float each = 0.45 + 0.55 * h21(vec2(floor(wob * 6.6845 + 0.5), seed + 4.0));
      e += colB * ray * each * smoothstep(0.90, 1.12, ro) * smoothstep(len + 0.5, len - 0.7, ro) * 0.60;
    }
    // long threads and frilled arms trail under the nettle and the crystal
    if (kind < 2.5 && q.y > 0.0 && q.y < 5.2 && abs(q.x) < 1.8) {
      float thread = 0.0;
      for (int i = 0; i < 7; i++) {
        float fi = float(i) - 3.0;
        float len = 3.2 + 1.8 * h21(vec2(float(i), seed));
        float k = q.y / len;
        if (k < 1.0) {
          float x = fi * 0.30 * (1.0 - 0.34 * c - 0.30 * k) + 0.34 * sin(q.y * 1.5 - ph * 0.42 + fi * 1.9 + seed) * k;
          thread += glw(q.x - x, lw) * (1.0 - k) * smoothstep(0.02, 0.2, q.y);
        }
      }
      float arm = 0.0, edge = 0.0;
      for (int i = 0; i < 3; i++) {
        float fi = float(i) - 1.0;
        float len = (kind < 1.5 ? 3.4 : 2.8) + 0.5 * sin(seed + float(i) * 2.0);
        float k = q.y / len;
        if (k < 1.0) {
          float x = fi * 0.24 + 0.30 * sin(q.y * 1.35 - ph * 0.36 + fi * 2.4 + seed) * min(1.0, q.y * 0.7);
          float hw = 0.19 * (1.0 - k) * (0.66 + 0.34 * sin(q.y * 10.0 - ph * 0.7 + fi * 3.0)) + 0.012;
          float dx = abs(q.x - x);
          float vis = smoothstep(0.05, 0.3, q.y) * (1.0 - k * k);
          arm += smoothstep(hw + 0.03, hw - 0.03, dx) * vis;
          edge += glw(dx - hw, max(0.04, lw)) * vis;
        }
      }
      vec3 armCol = kind < 1.5 ? colB : vec3(0.78, 0.90, 1.0);
      vec3 thrCol = kind < 1.5 ? mix(colA, vec3(1.0), 0.35) : colA;
      e += armCol * (min(arm, 1.5) * 0.18 + min(edge, 1.6) * 0.24) + thrCol * thread * 0.42;
      a = max(a, min(arm, 1.0) * 0.28);
    }
  }
  return vec4(e, a);
}

vec3 abyssalObs(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Abyssal Observatory (20,000 Leagues Calm): warm brushed-brass bathysphere porthole
  // looking into deep pelagic indigo water with pulsing bioluminescent jellyfish, marine snow & gliding manta ray!
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  float r = length(p);
  float portR = 0.425;
  // 1) Deep pelagic midnight-indigo ocean gradient + gentle surface sunlight caustics (brighter in Day mode)
  vec3 deepN = mix(vec3(0.012, 0.036, 0.088), vec3(0.003, 0.008, 0.024), clamp(uv.y, 0.0, 1.0));
  vec3 deepD = mix(vec3(0.04, 0.24, 0.42), vec3(0.010, 0.055, 0.135), clamp(uv.y, 0.0, 1.0));
  vec3 col = mix(deepN, deepD, day);
  // Undulating god-ray light shafts filtering softly from far above
  float shafts = pow(0.5 + 0.5 * sin((p.x + p.y * 0.35) * 14.0 + ph * 0.18 + fbm2(p * 3.0) * 2.5), 4.0) * smoothstep(0.42, -0.42, p.y);
  col += mix(vec3(0.16, 0.48, 0.74), vec3(0.44, 0.86, 0.96), day) * shafts * (0.14 + 0.28 * day + 0.08 * en);

  // 2) Occasional ultra-calm distant pelagic Manta Ray silhouette gliding across the abyss!
  {
    float mu = fract(ph * 0.024 + 0.35);
    float mFade = smoothstep(0.0, 0.16, mu) * smoothstep(1.0, 0.84, mu);
    vec2 mPos = vec2(mix(-0.52, 0.52, mu), -0.10 + 0.06 * sin(mu * 6.28318));
    vec2 dm = p - mPos;
    float flap = 0.018 * sin(ph * 1.6 - abs(dm.x) * 18.0) * abs(dm.x) * 8.0;
    float wing = smoothstep(0.095, 0.01, abs(dm.x)) * smoothstep(0.016, 0.004, abs(dm.y - flap - abs(dm.x) * 0.18));
    float tail = glw(dm.y - 0.005 * sin(ph * 2.4 + dm.x * 28.0), 0.0022) * smoothstep(0.16, 0.02, -dm.x) * step(0.0, -dm.x);
    col = mix(col, vec3(0.006, 0.014, 0.032), clamp(wing + tail * 0.8, 0.0, 1.0) * 0.72 * mFade);
  }

  // 3) Jellyfish of four kinds, tiny to very large, each rising and sinking very slowly and beating as it goes
  {
    // x, y, size, kind   (far and large ones first, so the nearer ones pass in front)
    const vec4 J[9] = vec4[9](
      vec4(-0.17, -0.13, 0.150, 2.0), vec4( 0.30, -0.24, 0.017, 2.0), vec4(-0.31,  0.23, 0.015, 0.0),
      vec4( 0.13, -0.15, 0.080, 1.0), vec4(-0.14,  0.15, 0.064, 0.0), vec4( 0.19,  0.17, 0.040, 3.0),
      vec4( 0.30,  0.00, 0.030, 1.0), vec4(-0.27, -0.01, 0.032, 0.0), vec4( 0.02,  0.25, 0.026, 1.0));
    const vec3 CA[9] = vec3[9](
      vec3(0.46, 0.70, 1.0), vec3(0.60, 0.86, 1.0), vec3(0.50, 0.72, 1.0),
      vec3(0.92, 0.20, 0.52), vec3(0.30, 0.58, 1.0), vec3(1.0, 0.27, 0.05),
      vec3(1.0, 0.56, 0.16), vec3(0.70, 0.44, 1.0), vec3(0.20, 0.95, 0.72));
    const vec3 CB[9] = vec3[9](
      vec3(0.55, 0.80, 1.0), vec3(0.70, 0.90, 1.0), vec3(0.60, 0.80, 1.0),
      vec3(0.22, 0.80, 1.0), vec3(0.55, 0.80, 1.0), vec3(0.90, 0.82, 0.42),
      vec3(1.0, 0.86, 0.56), vec3(0.86, 0.70, 1.0), vec3(0.62, 1.0, 0.92));
    // how far up and down, how fast (radians a second), how bright
    const vec3 M[9] = vec3[9](
      vec3(0.055, 0.031, 0.46), vec3(0.085, 0.050, 0.55), vec3(0.070, 0.044, 0.55),
      vec3(0.095, 0.042, 1.00), vec3(0.080, 0.050, 0.95), vec3(0.085, 0.046, 1.00),
      vec3(0.115, 0.038, 0.92), vec3(0.105, 0.052, 0.90), vec3(0.065, 0.058, 0.88));
    float xk = clamp(aspect * 1.1, 0.62, 1.25);          // closer together on a tall screen, spread on a wide one
    float bio = 0.84 + 0.20 * en + 0.14 * br + 0.30 * uWeather.w;
    for (int j = 0; j < 9; j++) {
      float fj = float(j), R = J[j].z;
      float seed = fj * 2.39 + 0.7;
      float beat = ph * (0.96 - R * 2.2) + seed * 1.7;
      float c = pow(0.5 + 0.5 * sin(beat), 1.6);
      vec2 pos = vec2(J[j].x * xk + 0.020 * sin(ph * 0.029 + seed),
                      J[j].y + M[j].x * sin(ph * M[j].y + seed) - 0.10 * R * pow(0.5 + 0.5 * sin(beat - 0.9), 1.6));
      vec2 q = (p - pos) / R;
      float tl = 0.15 * sin(ph * 0.037 + seed * 2.0);
      q = mat2(cos(tl), -sin(tl), sin(tl), cos(tl)) * q;
      if (q.y < -3.6 || q.y > 5.4 || abs(q.x) > 3.6) continue;
      vec4 jl = svJelly(q, J[j].w, ph, seed, c, CA[j], CB[j], max(0.030, 0.0017 / R));
      col = col * (1.0 - clamp(jl.a, 0.0, 1.0) * M[j].z * 0.8) + jl.rgb * M[j].z * bio;
      col += CA[j] * exp(-dot(q, q) * 0.42) * (0.050 + 0.04 * en) * M[j].z;
    }
  }

  // 4) Drifting marine snow & bioluminescent plankton motes (3 parallax layers)
  for (int l = 0; l < 3; l++) {
    float fl = float(l);
    vec2 sg = p * (14.0 + fl * 11.0) + vec2(sin(ph * 0.12 + fl) * 0.4, ph * (0.14 + fl * 0.06));
    vec2 si = floor(sg), sf = fract(sg) - 0.5;
    float sh = h21(si + fl * 29.1);
    float mote = exp(-dot(sf, sf) * 48.0) * step(0.84 - 0.08 * uWeather.w, sh);
    float tw = 0.6 + 0.4 * sin(ph * 1.4 + sh * 31.0);
    col += mix(vec3(0.68, 0.88, 1.0), vec3(0.98, 0.86, 0.56), step(0.93, sh)) * mote * tw * (0.45 + 0.55 * uWeather.w);
  }

  // 5) Warm Brushed-Brass Bathysphere Porthole Frame (rivets, machined bevel, curved thick-glass specular!)
  float glassSpec = glw(r - (portR - 0.022), 0.018) * smoothstep(0.25, -0.75, p.x + p.y) * 0.14;
  col += vec3(0.74, 0.90, 1.0) * glassSpec * step(r, portR);
  float inFrame = smoothstep(portR - 0.006, portR + 0.006, r);
  if (inFrame > 0.001) {
    float ang = atan(p.y, p.x);
    float rimRing = smoothstep(portR + 0.105, portR + 0.088, r);
    // Warm brushed antique brass bevel catching gentle overhead cabin lamp light
    float lightDir = clamp(0.52 - sin(ang) * 0.34 - cos(ang) * 0.24, 0.10, 1.0);
    vec3 brass = mix(vec3(0.14, 0.10, 0.045), vec3(0.72, 0.56, 0.28), pow(lightDir, 1.25)) * mix(0.75, 1.08, day);
    // Subtle concentric machined brass grooves + 12 recessed porthole hex rivets
    brass *= (0.92 + 0.08 * sin(r * 420.0));
    float lip = glw(r - (portR + 0.014), 0.0055);
    brass += vec3(0.98, 0.84, 0.50) * lip * (0.35 + 0.45 * lightDir);
    float segA = mod(ang + 3.1415926, 0.5235988) - 0.2617994;
    vec2 rivP = vec2(r - (portR + 0.056), segA * (portR + 0.056));
    float riv = smoothstep(0.015, 0.011, length(rivP));
    float rivHi = smoothstep(0.009, 0.004, length(rivP + vec2(0.003, 0.003)));
    brass = mix(brass, brass * 0.45 + vec3(0.22, 0.16, 0.07) * rivHi, riv);
    // Deep matte obsidian-bronze submarine hull wall outside the brass porthole ring
    vec3 hull = mix(vec3(0.014, 0.016, 0.022), vec3(0.048, 0.046, 0.044), day * 0.55);
    vec3 fCol = mix(hull, brass, rimRing);
    col = mix(col, fCol, inFrame);
  }
  return col;
}`, 'abyssalObs'],
  40: [`vec3 saharaNomad(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Sahara Nomad Observatory: wind-sculpted twilight & moonlit dunes under a blazing real-date Milky Way arch,
  // seasonal constellations, live Moon, and a single warm nomad camp lantern on a distant dune ridge!
  float hz = 0.57;
  float cx = (uv.x - 0.5) * aspect;
  float nightMul = 1.0 - 0.58 * day;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  vec3 skyN = mix(vec3(0.006, 0.009, 0.024), vec3(0.048, 0.036, 0.064), pow(clamp(uv.y / hz, 0.0, 1.0), 1.55));
  vec3 skyD = mix(vec3(0.22, 0.46, 0.78), vec3(0.94, 0.82, 0.64), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
  vec3 col = mix(skyN, skyD, day);
  // Warm rose-amber desert afterglow along the endless Sahara horizon
  col += mix(vec3(0.56, 0.30, 0.16), vec3(0.92, 0.76, 0.50), day) * exp(-pow((uv.y - hz) / 0.11, 2.0)) * (0.42 + 0.16 * en);

  if (uv.y < hz + 0.04) {
    // Blazing diagonal Sahara Milky Way galactic dust lane & star-cloud arch!
    if (day < 0.75) {
      float mwCurve = 0.28 + 0.16 * sin(cx * 1.45 - 0.4) - cx * 0.24;
      float mwD = abs(uv.y - mwCurve);
      float mwBand = exp(-pow(mwD / 0.115, 2.0));
      float dustRift = smoothstep(0.32, 0.72, fbm2(vec2(cx * 5.2 + ph * 0.004, uv.y * 9.5)));
      float fineDust = fbm2(vec2(cx * 14.0, uv.y * 22.0) + 3.1);
      vec3 mwCol = mix(vec3(0.26, 0.34, 0.56), vec3(0.92, 0.80, 0.64), fineDust);
      col += mwCol * mwBand * (0.36 * dustRift + 0.14) * (1.0 - day * 1.25);
      // Dense glittering galactic star cluster speckles embedded inside the Milky Way arch
      vec2 mg = vec2(cx * 56.0, uv.y * 56.0);
      float mh = h21(floor(mg) + 17.3);
      vec2 mf = fract(mg) - 0.5;
      col += vec3(0.96, 0.94, 1.0) * exp(-dot(mf, mf) * 52.0) * step(0.84, mh) * mwBand * 0.65 * (1.0 - day * 1.25);
    }
    col += celestialSky(uv, aspect, day, vec2(clamp(0.30 + uAstro.w * 0.20, 0.18, 0.48), 0.20), vec2(clamp(0.72 + uAstro.z * 0.20, 0.56, 0.86), 0.21), 0.032, 0.96);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);
  }

  // Four wind-sculpted Saharan erg sand-dune ridges with razor-crisp slip-face light & shadow!
  for (int di = 0; di < 4; di++) {
    float fd = float(di);
    float baseY = hz + fd * 0.095;
    float amp = 0.048 + fd * 0.016;
    float freq = 1.9 + fd * 0.55;
    float phaseD = fd * 2.15 + 0.6;
    float ridgeY = baseY - amp * (0.5 + 0.5 * sin(cx * freq + phaseD) + 0.22 * cos(cx * freq * 2.1 - phaseD));
    float slope = cos(cx * freq + phaseD) * freq - 0.46 * sin(cx * freq * 2.1 - phaseD) * freq;
    float inDune = smoothstep(ridgeY - 0.003, ridgeY + 0.003, uv.y);
    if (inDune > 0.01) {
      float litSide = smoothstep(-0.65, 0.75, slope);
      float ripple = 0.92 + 0.08 * sin((uv.y - ridgeY) * 160.0 + cx * 24.0 + fbm2(vec2(cx * 8.0, uv.y * 12.0)) * 3.0);
      vec3 shadN = mix(vec3(0.014, 0.014, 0.026), vec3(0.026, 0.020, 0.032), fd / 3.0);
      vec3 litN  = mix(vec3(0.095, 0.072, 0.058), vec3(0.19, 0.145, 0.105), 0.45 + 0.55 * illum);
      vec3 shadD = vec3(0.46, 0.28, 0.18);
      vec3 litD  = vec3(0.92, 0.74, 0.48);
      vec3 dCol = mix(mix(shadN, litN, litSide), mix(shadD, litD, litSide), day) * ripple;
      // Crisp moonlit / golden rim highlight along each razor-sharp wind-carved dune crest!
      float crest = exp(-pow((uv.y - ridgeY) / 0.0055, 2.0));
      dCol += mix(vec3(0.84, 0.76, 0.62) * (0.22 + 0.30 * illum), vec3(1.0, 0.90, 0.66) * 0.42, day) * crest;
      col = mix(col, dCol, inDune);
    }
    // On the 3rd dune ridge (di == 2): Nomad silhouette tent & single warm breathing brass camp lantern!
    if (di == 2) {
      float campX = 0.24;
      float campY = baseY - amp * (0.5 + 0.5 * sin(campX * freq + phaseD) + 0.22 * cos(campX * freq * 2.1 - phaseD));
      vec2 tp = vec2(cx - campX, uv.y - campY);
      // Graceful peaked Tuareg desert tent silhouette
      float tRoof = 0.032 * clamp(1.0 - abs(tp.x) / 0.068, 0.0, 1.0);
      float inTent = step(abs(tp.x), 0.065) * step(-tRoof, tp.y) * step(tp.y, 0.005);
      col = mix(col, mix(vec3(0.014, 0.011, 0.016), vec3(0.24, 0.18, 0.14), day), inTent * 0.96);
      // Single warm glowing amber camp lantern right outside the tent doorway + warm sand spill!
      vec2 lp = tp - vec2(-0.048, -0.007);
      float flick = 0.86 + 0.14 * sin(ph * 2.3 + sin(ph * 5.1)) + 0.20 * en + 0.75 * uWeather.w;
      float lanCore = exp(-dot(lp, lp) / 0.000045) * 2.1 + exp(-dot(lp, lp) / 0.0008) * 0.65;
      float sandSpill = exp(-dot(lp * vec2(0.55, 1.6), lp * vec2(0.55, 1.6)) / 0.0042) * 0.42;
      col += vec3(1.0, 0.72, 0.28) * (lanCore + sandSpill) * flick * (0.35 + 0.65 * nightMul);
      // Tiny rising golden campfire embers drifting gently into the night air
      for (int em = 0; em < 3; em++) {
        float fem = float(em);
        float eu = fract(ph * 0.16 + fem * 0.33);
        vec2 ep = lp - vec2(0.008 * sin(eu * 9.0 + fem), -eu * 0.085);
        col += vec3(1.0, 0.78, 0.34) * exp(-dot(ep, ep) / 0.000009) * (1.0 - eu) * 1.1 * nightMul;
      }
    }
  }
  return col;
}`, 'saharaNomad'],
  41: [`vec3 sakuraDusk(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Shinkansen Sakura Dusk: misty twilight Japanese mountain valley, distant Mount Fuji silhouette,
  // arched gorge bridge with a serene gliding lit Shinkansen bullet train & 3 depths of weightless drifting cherry-blossom petals!
  float hz = 0.60;
  float cx = (uv.x - 0.5) * aspect;
  float nightMul = 1.0 - 0.50 * day;
  // Soft sakura-violet to warm rose-dusk twilight sky (crisp pastel spring morning in Day mode)
  vec3 skyN = mix(vec3(0.020, 0.022, 0.056), vec3(0.16, 0.10, 0.17), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
  vec3 skyD = mix(vec3(0.52, 0.68, 0.88), vec3(0.96, 0.86, 0.88), pow(clamp(uv.y / hz, 0.0, 1.0), 1.25));
  vec3 col = mix(skyN, skyD, day);
  col += mix(vec3(0.82, 0.44, 0.52), vec3(1.0, 0.88, 0.86), day) * exp(-pow((uv.y - hz + 0.03) / 0.14, 2.0)) * (0.36 + 0.14 * en);

  if (uv.y < hz) {
    col += celestialSky(uv, aspect, day, vec2(clamp(0.32 + uAstro.w * 0.18, 0.20, 0.48), 0.19), vec2(clamp(0.74 + uAstro.z * 0.16, 0.58, 0.86), 0.20), 0.030, 0.92);
    col += seasonalConstellation(uv, aspect, day, ph, uAstro2.x);
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);

    // Distant serene Mount Fuji volcanic cone rising faintly behind the misty valley!
    float fjDx = cx - 0.12;
    float fjH = 0.165 * exp(-pow(abs(fjDx) / 0.24, 1.38));
    float fjTop = hz - min(fjH, 0.152);
    float inFj = smoothstep(fjTop - 0.004, fjTop + 0.004, uv.y);
    if (inFj > 0.01) {
      float relH = clamp((hz - uv.y) / 0.152, 0.0, 1.0);
      float isSnow = smoothstep(0.62 + 0.06 * sin(fjDx * 55.0), 0.68 + 0.06 * sin(fjDx * 55.0), relH);
      vec3 fjCol = mix(mix(vec3(0.055, 0.060, 0.105), vec3(0.46, 0.50, 0.62), day), mix(vec3(0.58, 0.54, 0.66), vec3(0.98, 0.96, 0.97), day), isSnow);
      col = mix(col, fjCol, inFj * 0.85);
    }
  }

  // Layered misty Japanese cedar mountain ridges cradling the valley gorge
  float m1 = hz - 0.075 - 0.048 * sin(cx * 2.2 + 0.8) - 0.022 * cos(cx * 5.4);
  float m2 = hz + 0.015 - 0.055 * cos(cx * 2.8 - 0.6) - 0.018 * sin(cx * 7.2);
  col = mix(col, mix(vec3(0.028, 0.034, 0.056), vec3(0.32, 0.36, 0.44), day), smoothstep(m1 - 0.006, m1 + 0.006, uv.y) * 0.90);
  col = mix(col, mix(vec3(0.018, 0.022, 0.036), vec3(0.22, 0.26, 0.30), day), smoothstep(m2 - 0.005, m2 + 0.005, uv.y) * 0.96);

  // Soft misty river gorge flowing beneath the bridge (below hz + 0.08)
  float rivTop = hz + 0.095;
  if (uv.y >= rivTop) {
    float rdy = uv.y - rivTop;
    vec3 rivN = mix(vec3(0.018, 0.026, 0.048), vec3(0.055, 0.044, 0.072), exp(-rdy * 3.5));
    vec3 rivD = mix(vec3(0.46, 0.56, 0.66), vec3(0.84, 0.80, 0.82), exp(-rdy * 3.0));
    col = mix(col, mix(rivN, rivD, day), smoothstep(rivTop, rivTop + 0.025, uv.y));
  }
  // Swirling silver-rose valley mist band hugging the bridge piers
  float mist = fbm2(vec2(cx * 3.2 - ph * 0.025, uv.y * 8.0));
  col = mix(col, mix(vec3(0.24, 0.22, 0.32), vec3(0.92, 0.88, 0.90), day), exp(-pow((uv.y - (hz + 0.06)) / 0.085, 2.0)) * mist * 0.38);

  // Graceful Arched Mountain Valley Viaduct Bridge + Silent Gliding Shinkansen Bullet Train!
  float brY = hz + 0.035;
  {
    // Slender concrete/steel viaduct deck & three tall arched gorge piers
    float deck = smoothstep(0.008, 0.004, abs(uv.y - brY));
    float pier = smoothstep(0.015, 0.010, abs(fract((cx + 0.18) * 2.1) - 0.5) / 2.1) * step(brY, uv.y) * step(uv.y, rivTop + 0.03);
    vec3 brCol = mix(vec3(0.035, 0.036, 0.050), vec3(0.56, 0.54, 0.54), day);
    col = mix(col, brCol, clamp(max(deck, pier), 0.0, 1.0) * 0.94);

    // Sleek Aerodynamic Shinkansen Bullet Train gliding unhurriedly across the bridge every ~44 s!
    float tCyc = fract(ph / 44.0 + 0.12);
    if (tCyc < 0.42) {
      float tu = tCyc / 0.42;
      float trainCtr = mix(-1.25, 1.25, tu);
      float dtX = cx - trainCtr;
      float trainLen = 0.36;
      if (abs(dtX) < trainLen && uv.y > brY - 0.022 && uv.y < brY + 0.002) {
        // Tapered aerodynamic duckbill nose on both ends
        float endT = smoothstep(trainLen, trainLen - 0.035, abs(dtX));
        float roofY = brY - 0.016 * (0.35 + 0.65 * endT);
        float inTr = smoothstep(roofY - 0.0015, roofY + 0.0015, uv.y) * step(uv.y, brY - 0.002) * step(abs(dtX), trainLen);
        if (inTr > 0.01) {
          vec3 trCol = mix(vec3(0.18, 0.20, 0.26), vec3(0.95, 0.96, 0.98), day);
          // Classic sapphire Shinkansen side stripe + continuous warm golden lit passenger windows!
          float stripe = smoothstep(0.0022, 0.0008, abs(uv.y - (brY - 0.0055)));
          trCol = mix(trCol, vec3(0.12, 0.42, 0.84), stripe * 0.85);
          float wins = smoothstep(0.0032, 0.0012, abs(uv.y - (brY - 0.010))) * step(0.28, fract(dtX * 52.0)) * smoothstep(trainLen - 0.02, trainLen - 0.04, abs(dtX));
          trCol += vec3(1.0, 0.84, 0.46) * wins * (1.25 * nightMul + 0.25);
          col = mix(col, trCol, inTr * 0.98);
        }
        // Soft warm headlight beam sweeping softly ahead of the Shinkansen nose
        vec2 hl = vec2(dtX - trainLen, uv.y - (brY - 0.006));
        col += vec3(1.0, 0.94, 0.78) * exp(-dot(hl, hl) / 0.00012) * 1.4 * nightMul;
      }
      // Shimmering warm golden Shinkansen reflection gliding across the misty river gorge below!
      if (uv.y >= rivTop) {
        float refM = smoothstep(trainLen, trainLen - 0.06, abs(cx - trainCtr)) * exp(-(uv.y - rivTop) * 8.5) * (0.65 + 0.35 * sin(uv.y * 140.0 - ph * 2.0));
        col += vec3(1.0, 0.80, 0.42) * refM * 0.42 * nightMul;
      }
    }
  }

  // Graceful foreground Sakura (Cherry Blossom) silhouette branches framing upper-left & upper-right corners
  for (int b = 0; b < 2; b++) {
    float side = b == 0 ? -1.0 : 1.0;
    float bx = side < 0.0 ? uv.x : (1.0 - uv.x);
    if (bx < 0.34 && uv.y < 0.42) {
      float bCurve = 0.06 + 0.35 * pow(bx, 1.35) + 0.012 * sin(bx * 24.0 + float(b));
      float inBr = smoothstep(0.012 - bx * 0.025, 0.004, abs(uv.y - bCurve)) * smoothstep(0.32, 0.24, bx);
      col = mix(col, vec3(0.025, 0.016, 0.026), inBr * 0.92);
      // Soft backlit sakura blossom clusters clinging along the swaying twig
      float blN = fbm2(vec2(bx * 28.0 + float(b) * 4.0, uv.y * 28.0));
      float blCluster = exp(-pow((uv.y - bCurve) / 0.048, 2.0)) * smoothstep(0.33, 0.16, bx) * smoothstep(0.46, 0.76, blN);
      col = mix(col, mix(vec3(0.88, 0.62, 0.72), vec3(1.0, 0.86, 0.90), 0.5 + 0.5 * day), blCluster * 0.72);
    }
  }

  // 3 Parallax Depths of Weightless Tumbling Sakura Petals drifting gently across the entire twilight valley!
  float windSpd = 1.0 + uWeather.y * 0.9;
  for (int pl = 0; pl < 3; pl++) {
    float fpl = float(pl);
    float sc = 10.0 + fpl * 8.0;
    vec2 pg = vec2((uv.x * aspect - ph * (0.045 + 0.022 * fpl) * windSpd) * sc, (uv.y - ph * (0.032 + 0.014 * fpl)) * sc);
    vec2 pi = floor(pg), pf = fract(pg) - 0.5;
    float phh = h21(pi + fpl * 53.7);
    if (phh > (0.76 - 0.10 * uWeather.w)) {
      vec2 off = vec2(0.18 * sin(ph * 0.9 + phh * 17.0), 0.16 * cos(ph * 0.7 + phh * 23.0));
      vec2 pp = rot2(ph * (0.8 + phh) + phh * 6.28) * (pf - off);
      // Organic elongated cherry-blossom petal shape (not a round dot!)
      float pRad = length(vec2(pp.x * 1.15, pp.y * 2.25));
      float petal = smoothstep(0.18, 0.06, pRad);
      vec3 pCol = mix(vec3(0.98, 0.74, 0.82), vec3(1.0, 0.94, 0.96), fract(phh * 9.3));
      col = mix(col, pCol, petal * (0.82 - 0.18 * fpl));
    }
  }
  return col;
}`, 'sakuraDusk'],
  42: [`// ---- M/Y SVARA: a small 3D model of a motor yacht (sea at y = 0, bow toward +x, one unit is about five metres),
// seen from a helicopter that circles her and, every three minutes, lands on her foredeck and lifts off again.
float sySeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
float syEase(float a, float b, float x) { float k = clamp((x - a) / (b - a), 0.0, 1.0); return k * k * k * (k * (k * 6.0 - 15.0) + 10.0); }

// ---- hull and decks
float syTip(float y) { return 11.1 + 0.9 * clamp(y / 1.3, 0.0, 1.1); }
float syHullW(float x, float y) {
  float k = clamp((x - 3.0) / (syTip(y) - 3.0), 0.0, 1.0);
  float w = 1.75 * (1.0 - pow(k, 2.1));
  w *= 0.90 + 0.10 * smoothstep(-12.0, -8.0, x);
  return w * (0.82 + 0.18 * clamp(y, 0.0, 1.0));
}
float syDeckY(float x) { return 1.15 + 0.20 * smoothstep(3.0, 6.3, x); }
// a deck outline seen from above: rounded nose and tail, gently waving sides
float syPlan(vec2 q, float xa, float xf, float w, float nose, float tail, float wav, float seed) {
  float ww = w * (1.0 + wav * sin(q.x * 1.15 + seed));
  float a = xf - nose, b = xa + tail;
  float ex = q.x > a ? (q.x - a) / nose : (q.x < b ? (b - q.x) / tail : 0.0);
  float k = q.x > a ? min(ww, nose) : (q.x < b ? min(ww, tail) : ww);
  return (length(vec2(ex, q.y / ww)) - 1.0) * k;
}
float syPrism(float plan, float y, float y0, float y1, float r) {
  vec2 d = vec2(plan + r, abs(y - 0.5 * (y0 + y1)) - 0.5 * (y1 - y0) + r);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - r;
}
float syBox(vec3 p, vec3 c, vec3 b, float r) { vec3 d = abs(p - c) - b + r; return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - r; }
float syCap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)) - r; }

// x = distance, y = material: 1 hull, 2 deck, 3 glass, 4 silver-blue roofs, 5 white fittings, 6 dark, 7 ensign
vec2 syMap(vec3 p, float ph) {
  float hull = max(max(abs(p.z) - syHullW(p.x, p.y), p.y - syDeckY(p.x)), max(-p.y - 0.2, max(-12.0 + 0.30 * clamp(1.0 - p.y, 0.0, 1.0) - p.x, p.x - syTip(p.y))));
  vec2 res = vec2(hull * 0.85, (p.y > syDeckY(p.x) - 0.03 && abs(p.z) < syHullW(p.x, p.y) - 0.07) ? 2.0 : 1.0);
  vec2 q = p.xz;
  float d;
  if (p.y > 1.0 && p.y < 3.2 && p.x < 6.4 && p.x > -9.4) {
    float lift = 0.055 * sin(p.x * 0.75 + 0.6);
    // three tiers: a raked band of dark glass under a flowing roof
    d = syPrism(syPlan(q, -7.6, 5.35, 1.59, 3.4, 0.9, 0.045, 1.9) + (p.y - 1.15) * 0.22, p.y, 1.10, 1.60, 0.02);
    if (d < res.x) res = vec2(d, 3.0);
    d = syPrism(syPlan(q, -8.8, 5.8, 1.66, 3.6, 1.6, 0.055, 1.9), p.y - lift, 1.58, 1.71, 0.055);
    if (d < res.x) res = vec2(d, 4.0);
    d = syPrism(syPlan(q, -5.9, 3.45, 1.31, 2.8, 0.8, 0.055, 3.6) + (p.y - 1.70) * 0.22, p.y - lift, 1.68, 2.09, 0.02);
    if (d < res.x) res = vec2(d, 3.0);
    d = syPrism(syPlan(q, -6.8, 3.9, 1.38, 3.0, 1.4, 0.065, 3.6), p.y - lift * 1.3, 2.07, 2.20, 0.055);
    if (d < res.x) res = vec2(d, 4.0);
    d = syPrism(syPlan(q, -4.3, 1.55, 1.03, 2.1, 0.7, 0.06, 5.3) + (p.y - 2.19) * 0.24, p.y - lift, 2.17, 2.54, 0.02);
    if (d < res.x) res = vec2(d, 3.0);
    d = syPrism(syPlan(q, -5.0, 2.0, 1.10, 2.2, 1.1, 0.07, 5.3), p.y - lift * 1.6, 2.51, 2.63, 0.05);
    if (d < res.x) res = vec2(d, 4.0);
  }
  if (p.y > 2.4 && p.x < 0.4 && p.x > -5.0) {
    d = syPrism(syPlan(q, -3.4, -0.7, 0.55, 1.1, 0.4, 0.0, 0.0) + (p.y - 2.62) * 0.35, p.y, 2.55, 2.92, 0.03);
    if (d < res.x) res = vec2(d, 5.0);
    d = syPrism(syPlan(q, -3.7, -0.3, 0.70, 1.3, 0.5, 0.0, 0.0), p.y, 2.90, 3.02, 0.05);
    if (d < res.x) res = vec2(d, 5.0);
    // mast, spreaders and radar domes
    d = syCap(p, vec3(-2.0, 2.9, 0.0), vec3(-2.55, 4.45, 0.0), 0.085);
    d = min(d, syBox(p, vec3(-2.22, 3.55, 0.0), vec3(0.07, 0.030, 0.56), 0.02));
    d = min(d, syBox(p, vec3(-2.38, 3.98, 0.0), vec3(0.05, 0.026, 0.36), 0.02));
    d = min(d, length(p - vec3(-2.58, 4.52, 0.0)) - 0.09);
    d = min(d, length(vec3(p.x + 1.35, p.y - 3.27, abs(p.z) - 0.40)) - 0.23);
    d = min(d, length(p - vec3(-3.05, 3.20, 0.0)) - 0.18);
    if (d < res.x) res = vec2(d, 5.0);
    d = syBox(p, vec3(-3.25, 3.22, 0.0), vec3(0.13, 0.24, 0.30), 0.05);
    d = max(d, -(p.y - 3.05));
    if (d < res.x) res = vec2(d, 6.0);
  }
  d = syCap(p, vec3(-5.3, 2.2, 0.55), vec3(-5.55, 4.1, 0.55), 0.018);
  if (d < res.x) res = vec2(d, 6.0);
  if (p.x < -7.8) {
    // aft deck: rail, loungers, ensign
    d = length(vec2(abs(p.z) - (syHullW(p.x, 1.15) - 0.06), p.y - 1.44)) - 0.018;
    d = max(d, max(-11.9 - p.x, p.x + 8.6));
    d = min(d, syCap(p, vec3(-11.9, 1.44, -1.45), vec3(-11.9, 1.44, 1.45), 0.018));
    d = min(d, syBox(p, vec3(-8.95, 1.24, 0.55), vec3(0.28, 0.08, 0.20), 0.07));
    d = min(d, syBox(p, vec3(-8.95, 1.24, -0.55), vec3(0.28, 0.08, 0.20), 0.07));
    if (d < res.x) res = vec2(d, 5.0);
    d = syCap(p, vec3(-11.5, 1.15, 0.0), vec3(-11.72, 2.05, 0.0), 0.025);
    if (d < res.x) res = vec2(d, 6.0);
    d = syBox(p, vec3(-11.98, 1.86, 0.07 * sin(p.x * 9.0 + ph * 3.0) * (-11.7 - p.x)), vec3(0.26, 0.15, 0.012), 0.008) * 0.8;
    if (d < res.x) res = vec2(d, 7.0);
  }
  return res;
}

// ---- lettering, drawn stroke by stroke in units of letter height
float syGlyph(vec2 q, int c) {
  float d = 1e3;
  if (c == 0) { d = min(sySeg(q, vec2(0.0, 0.0), vec2(0.0, 1.0)), sySeg(q, vec2(0.0, 1.0), vec2(0.33, 0.42))); d = min(d, sySeg(q, vec2(0.33, 0.42), vec2(0.66, 1.0))); d = min(d, sySeg(q, vec2(0.66, 1.0), vec2(0.66, 0.0))); }
  else if (c == 1) d = sySeg(q, vec2(0.06, 0.0), vec2(0.52, 1.0));
  else if (c == 2) { d = min(sySeg(q, vec2(0.0, 1.0), vec2(0.33, 0.50)), sySeg(q, vec2(0.66, 1.0), vec2(0.33, 0.50))); d = min(d, sySeg(q, vec2(0.33, 0.50), vec2(0.33, 0.0))); }
  else if (c == 3) {
    d = min(sySeg(q, vec2(0.62, 0.86), vec2(0.46, 1.0)), sySeg(q, vec2(0.46, 1.0), vec2(0.17, 1.0))); d = min(d, sySeg(q, vec2(0.17, 1.0), vec2(0.0, 0.80)));
    d = min(d, sySeg(q, vec2(0.0, 0.80), vec2(0.12, 0.58))); d = min(d, sySeg(q, vec2(0.12, 0.58), vec2(0.52, 0.46))); d = min(d, sySeg(q, vec2(0.52, 0.46), vec2(0.66, 0.23)));
    d = min(d, sySeg(q, vec2(0.66, 0.23), vec2(0.48, 0.0))); d = min(d, sySeg(q, vec2(0.48, 0.0), vec2(0.18, 0.0))); d = min(d, sySeg(q, vec2(0.18, 0.0), vec2(0.02, 0.15)));
  }
  else if (c == 4) d = min(sySeg(q, vec2(0.0, 1.0), vec2(0.33, 0.0)), sySeg(q, vec2(0.33, 0.0), vec2(0.66, 1.0)));
  else if (c == 5) { d = min(sySeg(q, vec2(0.0, 0.0), vec2(0.33, 1.0)), sySeg(q, vec2(0.33, 1.0), vec2(0.66, 0.0))); d = min(d, sySeg(q, vec2(0.12, 0.34), vec2(0.54, 0.34))); }
  else {
    d = min(sySeg(q, vec2(0.0, 0.0), vec2(0.0, 1.0)), sySeg(q, vec2(0.0, 1.0), vec2(0.48, 1.0))); d = min(d, sySeg(q, vec2(0.48, 1.0), vec2(0.64, 0.80)));
    d = min(d, sySeg(q, vec2(0.64, 0.80), vec2(0.48, 0.54))); d = min(d, sySeg(q, vec2(0.48, 0.54), vec2(0.0, 0.54))); d = min(d, sySeg(q, vec2(0.28, 0.54), vec2(0.66, 0.0)));
  }
  return d;
}
// "M/Y SVARA" from x = 0 to about 7.6 letter heights
float syMotorName(vec2 q) {
  if (q.y < -0.3 || q.y > 1.3 || q.x < -0.3 || q.x > 7.9) return 1e3;
  float d = min(syGlyph(q, 0), syGlyph(q - vec2(0.92, 0.0), 1));
  d = min(d, syGlyph(q - vec2(1.68, 0.0), 2));
  d = min(d, min(syGlyph(q - vec2(3.0, 0.0), 3), syGlyph(q - vec2(3.92, 0.0), 4)));
  d = min(d, min(syGlyph(q - vec2(4.84, 0.0), 5), syGlyph(q - vec2(5.76, 0.0), 6)));
  return min(d, syGlyph(q - vec2(6.68, 0.0), 5));
}
// "SVARA" from x = 0 to about 4.3 letter heights
float syShortName(vec2 q) {
  if (q.y < -0.3 || q.y > 1.3 || q.x < -0.3 || q.x > 4.6) return 1e3;
  float d = min(syGlyph(q, 3), syGlyph(q - vec2(0.92, 0.0), 4));
  d = min(d, min(syGlyph(q - vec2(1.84, 0.0), 5), syGlyph(q - vec2(2.76, 0.0), 6)));
  return min(d, syGlyph(q - vec2(3.68, 0.0), 5));
}

// ---- sky, far coast and sea
vec3 syHorizonC(float a, float day) {
  vec3 c = mix(vec3(0.15, 0.13, 0.19), vec3(0.72, 0.81, 0.90), day);
  return c + mix(vec3(0.34, 0.15, 0.05), vec3(0.16, 0.09, 0.0), day) * pow(0.5 + 0.5 * cos(a - 4.2), 3.0);
}
vec3 sySky(vec3 rd, float ph, float day) {
  float a = atan(rd.z, rd.x), el = max(rd.y / max(length(rd.xz), 0.001), 0.0);
  vec3 col = mix(syHorizonC(a, day), mix(vec3(0.030, 0.055, 0.125), vec3(0.42, 0.64, 0.88), day), smoothstep(0.0, 0.14, el));
  col = mix(col, mix(vec3(0.006, 0.012, 0.036), vec3(0.14, 0.40, 0.76), day), smoothstep(0.12, 0.60, el));
  vec2 sg = vec2(a * 70.0, el * 76.0);
  vec2 sf = fract(sg) - 0.5 - (vec2(h21(floor(sg) + 8.7), h21(floor(sg) + 1.9)) - 0.5) * 0.6;
  float sh = h21(floor(sg) + 3.1);
  col += vec3(0.82, 0.88, 1.0) * exp(-dot(sf, sf) * 130.0) * step(0.80, sh) * (0.6 + 0.4 * sin(ph * 1.2 + sh * 40.0)) * (1.0 - day) * smoothstep(0.015, 0.08, el);
  return col;
}

vec3 syWorld(vec3 ro, vec3 rd, float ph, float day, float illum, out float dist) {
  float night = 1.0 - day;
  vec3 sun = normalize(vec3(-0.35, 0.72, 0.56));
  float a = atan(rd.z, rd.x);
  float el = rd.y / max(length(rd.xz), 0.001);
  vec3 horizonC = syHorizonC(a, day);
  vec3 col;
  dist = 1e4;
  if (rd.y >= 0.0) col = sySky(rd, ph, day);
  else {
    float t = -ro.y / rd.y;
    dist = t;
    vec2 P = ro.xz + rd.xz * t;
    float fade = 1.0 / (1.0 + t * 0.022);
    // the sea runs aft past her as she goes
    vec2 Q = P + vec2(ph * 0.90, ph * 0.12);
    vec2 g = vec2(0.0);
    float e = 0.12;
    float n0 = vnoise(Q * 0.85), m0 = vnoise(Q * 2.6 + vec2(0.0, ph * 0.5)), k0 = vnoise(Q * 0.23 + 3.0);
    g += vec2(vnoise((Q + vec2(e, 0.0)) * 0.85) - n0, vnoise((Q + vec2(0.0, e)) * 0.85) - n0) / e * 0.34;
    g += vec2(vnoise((Q + vec2(e, 0.0)) * 2.6 + vec2(0.0, ph * 0.5)) - m0, vnoise((Q + vec2(0.0, e)) * 2.6 + vec2(0.0, ph * 0.5)) - m0) / e * 0.11;
    vec3 n = normalize(vec3(-g.x * fade, 1.0, -g.y * fade));
    vec3 rr = reflect(rd, n);
    rr.y = abs(rr.y);
    float fres = 0.02 + 0.98 * pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 5.0);
    vec3 deep = mix(vec3(0.004, 0.015, 0.036), vec3(0.005, 0.066, 0.155), day) * (0.78 + 0.44 * k0) * (0.86 + 0.28 * n0);
    col = mix(deep, sySky(rr, ph, day), clamp(fres * 0.85, 0.0, 0.8));
    col += mix(vec3(0.55, 0.66, 0.95) * (0.25 + 0.6 * illum), vec3(1.0, 0.93, 0.76), day) * pow(max(dot(rr, sun), 0.0), 160.0) * 1.1;
    col = mix(horizonC * 0.80, col, exp(-t * 0.0042));
    // white water: along both sides, the bow wave, and the wake
    float fine = vnoise(vec2(P.x * 2.2 + ph * 2.0, P.y * 3.4)), coarse = vnoise(vec2(P.x * 0.9 + ph * 0.8, P.y * 1.4 + 7.0));
    float tex = smoothstep(0.30, 0.78, fine * 0.55 + coarse * 0.45);
    float foam = 0.0;
    float along = 11.0 - P.x;
    if (along > 0.0 && P.x > -12.3) {
      float off = abs(P.y) - syHullW(P.x, 0.0);
      foam += glw(max(off, 0.0), 0.30 + along * 0.048) * exp(-along * 0.012) * (0.55 + 0.90 * tex) * smoothstep(0.0, 1.2, along);
      foam += glw(abs(P.y) - 0.30 - along * 0.23, 0.20 + along * 0.045) * exp(-along * 0.055) * tex * 1.7;
      col *= 1.0 - 0.30 * exp(-max(off, 0.0) * 2.4) * day;
    }
    float aft = -12.0 - P.x;
    if (aft > -0.4) {
      float back = max(aft, 0.0);
      float wide = 1.45 + back * 0.11;
      foam += glw(P.y, wide) * exp(-back * 0.045) * (0.25 + 1.0 * tex);
      foam += glw(abs(P.y) - 2.2 - back * 0.30, 0.28 + back * 0.025) * exp(-back * 0.035) * tex * 0.65;
    }
    col = mix(col, mix(vec3(0.16, 0.30, 0.42), vec3(0.90, 0.95, 0.98), day), clamp(foam, 0.0, 1.0) * 0.92);
    // lights under the transom at night
    col += vec3(0.05, 0.55, 0.70) * exp(-dot((P - vec2(-12.7, 0.0)) * vec2(0.55, 0.45), (P - vec2(-12.7, 0.0)) * vec2(0.55, 0.45))) * night * 0.55;
    // a few small boats going their own way
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec2 at = i == 0 ? vec2(34.0, -26.0) : (i == 1 ? vec2(-30.0, 34.0) : (i == 2 ? vec2(-52.0, -20.0) : vec2(44.0, 30.0)));
      vec2 dir = normalize(i == 0 ? vec2(-1.0, 0.35) : (i == 1 ? vec2(1.0, 0.2) : (i == 2 ? vec2(0.4, 1.0) : vec2(-0.6, -1.0))));
      at += dir * 7.0 * sin(ph * 0.022 + fi * 1.7);
      vec2 b = P - at;
      if (dot(b, b) > 100.0) continue;
      float s = cos(ph * 0.022 + fi * 1.7) >= 0.0 ? 1.0 : -1.0;
      vec2 l = vec2(dot(b, dir), dot(b, vec2(-dir.y, dir.x))) * vec2(s, 1.0);
      float hb = max(abs(l.x) - 0.9, abs(l.y) - 0.26 * (1.0 - smoothstep(-0.1, 0.9, l.x)));
      float wk = step(l.x, -0.6) * glw(l.y, 0.16 - l.x * 0.07) * exp(l.x * 0.32) * (0.4 + 0.8 * tex);
      col = mix(col, mix(vec3(0.20, 0.30, 0.42), vec3(0.88, 0.94, 0.98), day), clamp(wk, 0.0, 1.0));
      col = mix(col, mix(vec3(0.10, 0.11, 0.16), vec3(0.96, 0.96, 0.94), day), smoothstep(0.05, -0.05, hb));
      col = mix(col, mix(vec3(0.05, 0.06, 0.09), vec3(0.24, 0.34, 0.46), day), smoothstep(0.03, -0.03, max(abs(l.x + 0.28) - 0.28, abs(l.y) - 0.12)));
      col += vec3(1.0, 0.82, 0.48) * exp(-dot(l, l) * 7.0) * night;
    }
  }
  // the coast to one side and two far islands, with their houses and lamps
  if (el > -0.006 && el < 0.09) {
    vec2 ring = vec2(cos(a), sin(a));
    float coast = smoothstep(0.10, 0.80, cos(a + 2.0));
    float isl = max(glw(atan(sin(a - 1.1), cos(a - 1.1)), 0.11), glw(atan(sin(a - 2.9), cos(a - 2.9)), 0.07) * 0.7);
    isl = max(isl, glw(atan(sin(a - 0.16), cos(a - 0.16)), 0.085) * 0.8);
    float ridge = coast * (0.012 + 0.034 * vnoise(ring * 5.0 + 7.0) + 0.012 * vnoise(ring * 17.0)) + isl * (0.016 + 0.012 * vnoise(ring * 24.0 + 3.0));
    if (ridge > 0.002 && el < ridge) {
      vec3 land = mix(vec3(0.022, 0.030, 0.058), mix(vec3(0.24, 0.32, 0.36), vec3(0.46, 0.45, 0.40), vnoise(vec2(a * 60.0, el * 300.0))), day);
      land = mix(land, horizonC, 0.30);
      vec2 lg = vec2(a * 260.0, el * 320.0);
      vec2 lf = fract(lg) - 0.5 - (vec2(h21(floor(lg) + 2.0), h21(floor(lg) + 5.0)) - 0.5) * 0.6;
      float town = step(1.0 - 0.55 * smoothstep(0.42, 0.74, vnoise(ring * 13.0 + 31.0)), h21(floor(lg) + 11.0)) * step(el, ridge * 0.5);
      land = mix(land, vec3(0.94, 0.90, 0.84), town * smoothstep(0.42, 0.22, max(abs(lf.x), abs(lf.y))) * day);
      land += vec3(1.0, 0.76, 0.40) * town * exp(-dot(lf, lf) * 18.0) * night;
      col = land;
      dist = 500.0;
    }
  }
  return col;
}

// ---- shading a point of the yacht
float syShadow(vec3 p, vec3 l, float ph) {
  float r = 1.0, t = 0.04;
  for (int i = 0; i < 18; i++) {
    float d = syMap(p + l * t, ph).x;
    r = min(r, 7.0 * d / t);
    t += clamp(d, 0.05, 0.5);
    if (r < 0.01 || t > 4.0) break;
  }
  return clamp(r, 0.0, 1.0);
}
vec3 syShade(vec3 p, vec3 rd, float m, float ph, float day, float px, float illum, float land) {
  float night = 1.0 - day;
  vec3 sun = normalize(vec3(-0.35, 0.72, 0.56));
  vec2 k = vec2(1.0, -1.0) * 0.012;
  vec3 n = normalize(k.xyy * syMap(p + k.xyy, ph).x + k.yyx * syMap(p + k.yyx, ph).x + k.yxy * syMap(p + k.yxy, ph).x + k.xxx * syMap(p + k.xxx, ph).x);
  float aa = max(px, 0.006);
  vec3 alb = vec3(0.92, 0.92, 0.91), glow = vec3(0.0);
  float shine = 0.06;
  if (m < 1.5) {
    // hull: two dark sheer lines, a boot stripe, a row of ports and her name on both sides
    float side = smoothstep(0.35, 0.6, abs(n.z));
    float run = smoothstep(-11.4, -10.2, p.x) * (1.0 - smoothstep(8.6, 10.2, p.x));
    alb = mix(alb, vec3(0.05, 0.08, 0.12), smoothstep(aa, -aa, abs(p.y - 0.93) - 0.030) * run);
    alb = mix(alb, vec3(0.05, 0.08, 0.12), smoothstep(aa, -aa, abs(p.y - 0.25) - 0.022) * run);
    alb = mix(alb, vec3(0.03, 0.05, 0.09), smoothstep(aa, -aa, p.y - 0.11));
    float port = max(abs(fract(p.x * 1.35) - 0.5) / 1.35 - 0.20, abs(p.y - 0.58) - 0.075);
    float ports = smoothstep(aa, -aa, port) * step(-8.0, p.x) * step(p.x, 2.9) * side;
    alb = mix(alb, vec3(0.03, 0.04, 0.06), ports);
    glow += vec3(1.0, 0.74, 0.40) * ports * night * 0.85 * step(0.35, h21(vec2(floor(p.x * 1.35), 3.0)));
    float h = 0.40;
    vec2 q = vec2(p.z > 0.0 ? p.x - 4.1 : 4.1 + 7.34 * h - p.x, p.y - 0.40) / h;
    float nd = syMotorName(q) * h - 0.030;
    float nm = smoothstep(aa, -aa, nd) * side;
    alb = mix(alb, vec3(0.04, 0.10, 0.24), nm * day);
    glow += vec3(1.0, 0.76, 0.32) * nm * night;
    // "SVARA" across the transom
    if (p.x < -11.4 && n.x < -0.5) {
      float t = smoothstep(aa, -aa, syShortName(vec2(p.z + 0.66, p.y - 0.55) / 0.30) * 0.30 - 0.022);
      alb = mix(alb, vec3(0.04, 0.10, 0.24), t * day);
      glow += vec3(1.0, 0.76, 0.32) * t * night;
    }
    shine = 0.14;
  } else if (m < 2.5) {
    if (p.x < -6.0) {
      // teak aft deck with its pool
      alb = vec3(0.62, 0.45, 0.28) * (0.90 + 0.14 * vnoise(vec2(p.x * 2.0, floor(p.z * 11.0) * 7.0))) * (1.0 - 0.25 * smoothstep(0.40, 0.50, abs(fract(p.z * 11.0) - 0.5)) * (1.0 - smoothstep(0.004, 0.02, px)));
      float pool = max(abs(p.x + 10.3) - 0.75, abs(p.z) - 0.55);
      alb = mix(alb, vec3(0.93, 0.93, 0.91), smoothstep(aa, -aa, pool - 0.09));
      alb = mix(alb, vec3(0.16, 0.66, 0.74), smoothstep(aa, -aa, pool));
      glow += vec3(0.08, 0.62, 0.72) * smoothstep(aa, -aa, pool) * night * 0.75;
    } else {
      // foredeck: the helicopter pad, ring and H, and her name ahead of it
      alb = vec3(0.86, 0.87, 0.87) * (0.96 + 0.07 * vnoise(p.xz * 9.0));
      vec2 q = p.xz - vec2(7.40, 0.0);
      float r = length(q);
      alb = mix(alb, vec3(0.70, 0.73, 0.75), smoothstep(aa, -aa, r - 1.02));
      float ring = abs(r - 0.90) - 0.055;
      float hh = min(max(abs(abs(q.y) - 0.27) - 0.060, abs(q.x) - 0.40), max(abs(q.x) - 0.060, abs(q.y) - 0.27));
      alb = mix(alb, vec3(0.50, 0.27, 0.17), smoothstep(aa, -aa, ring));
      alb = mix(alb, vec3(0.16, 0.14, 0.14), smoothstep(aa, -aa, hh));
      float lh = 0.265 * mix(0.48, 1.0, clamp(uRes.x / uRes.y, 0.0, 1.0));   // smaller on an upright screen, so it all fits
      float t = smoothstep(aa, -aa, syShortName(vec2(p.z + 2.17 * lh, p.x - (9.63 - 0.5 * lh)) / lh) * lh - 0.022 * lh / 0.265);
      alb = mix(alb, vec3(0.50, 0.27, 0.17), t);
      // ring of pad lamps, and the helicopter's own light as it comes down
      float la = atan(q.y, q.x) / 0.5236;
      float ld = length(vec2((fract(la) - 0.5) * 0.5236 * r, r - 1.14));
      glow += vec3(0.30, 1.0, 0.55) * (smoothstep(aa + 0.02, -aa, ld - 0.026) + glw(ld, 0.09) * 0.25) * mix(1.0, 0.0, day);
      glow += alb * vec3(1.0, 0.96, 0.86) * land * night * glw(r, 1.5) * 0.40;
    }
  } else if (m < 3.5) {
    // glass: dark, mirroring the sky; lit from inside at night
    alb = vec3(0.012, 0.022, 0.038);
    shine = 0.30;
    float bay = floor(p.x * 1.7);
    float pane = smoothstep(0.05 + aa, 0.05 - aa, abs(fract(p.x * 1.7) - 0.5) / 1.7 - 0.20);
    float tier = p.y < 1.66 ? 0.0 : (p.y < 2.16 ? 1.0 : 2.0);
    glow += vec3(1.0, 0.70, 0.36) * pane * night * (0.20 + 0.75 * step(0.30, h21(vec2(bay, tier)))) * smoothstep(0.75, 0.35, abs(n.y)) * 0.80;
    alb = mix(alb, vec3(0.30, 0.34, 0.38), (1.0 - pane) * 0.35 * day);
  } else if (m < 4.5) {
    alb = mix(vec3(0.46, 0.61, 0.74), vec3(0.93, 0.94, 0.95), smoothstep(0.90, 0.995, n.y) * 0.25);
    shine = 0.30;
  } else if (m < 5.5) {
    alb = vec3(0.93, 0.93, 0.92);
    shine = 0.12;
  } else if (m < 6.5) {
    alb = vec3(0.07, 0.08, 0.10);
  } else {
    alb = vec3(0.70, 0.07, 0.07);
  }
  float dif = clamp(dot(n, sun), 0.0, 1.0);
  float sh = dif > 0.0 ? syShadow(p + n * 0.03, sun, ph) : 0.0;
  vec3 amb = mix(vec3(0.17, 0.22, 0.34), vec3(0.42, 0.52, 0.66), day) * (0.72 + 0.28 * n.y);
  vec3 key = mix(vec3(0.20, 0.26, 0.42) * (0.55 + 0.45 * illum), vec3(0.74, 0.66, 0.54), day);
  vec3 col = alb * (amb + key * dif * sh);
  vec3 rr = reflect(rd, n);
  vec3 env = rr.y > 0.0 ? sySky(rr, ph, day) : mix(vec3(0.005, 0.016, 0.034), vec3(0.01, 0.09, 0.18), day);
  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(-rd, n), 0.0, 1.0), 5.0);
  col = mix(col, env, clamp(shine * (0.35 + fres), 0.0, 0.85));
  col += key * pow(max(dot(rr, sun), 0.0), 60.0) * shine * sh * 1.4;
  // warm deck lighting under each roof at night
  if (m > 3.5 && m < 4.5) col += vec3(1.0, 0.66, 0.34) * night * smoothstep(-0.3, -0.9, n.y) * 0.45;
  return col + glow;
}

vec3 medSuperyacht(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // M/Y SVARA from the pilot's seat: circle her, near and far, then set down on the bow and lift away
  float night = 1.0 - day;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  vec2 s = vec2((uv.x - 0.5) * aspect, 0.5 - uv.y);
  float px = 1.0 / uRes.y;
  float T = mod(ph, 180.0);
  float narrow = 1.0 - clamp(aspect, 0.0, 1.0);
  float az = 1.02 + ph * 0.030;
  float R = (27.0 - 10.0 * cos(ph * 0.043 + 1.2)) * (1.0 + 0.75 * narrow);
  float H = (9.0 + 3.2 * sin(ph * 0.027 + 0.5)) * (1.0 + 0.45 * narrow);
  float cyc = ph - T;
  float w1, w2;                       // 1 = busy at the pad (cockpit, landing light), 1 = sitting on it
  vec3 ro, ta;
  if (T < 147.0) {
    // circle, curve in behind the pad, then ease forward and down until the pad is underneath us
    w1 = syEase(92.0, 122.0, T);
    w2 = syEase(119.0, 138.0, T);
    float azR = 1.02 + (cyc + 92.0) * 0.030;
    float turn = mod(2.855 - azR + 3.14159265, 6.2831853) - 3.14159265;   // the short way, so the view never flips
    float th = az + (turn - (az - azR)) * w1;
    float rad = mix(R, 5.32, w1);
    ta = mix(vec3(0.0, 1.0, 0.0), vec3(7.9, 1.3, 0.0), w1);
    ro = ta + vec3(rad * cos(th), mix(H - 1.0, 3.6, w1), rad * sin(th));
    ro = mix(ro, vec3(7.95, 1.97, 0.0), w2);
    ta = mix(ta, vec3(10.4, 1.494, 0.0), syEase(0.40, 1.0, w2));
  } else {
    // lift straight up, fly out over the bow, then turn back to her: the pad stays behind and below
    float u1 = syEase(147.0, 155.0, T), u2 = syEase(153.0, 166.0, T), u3 = syEase(156.0, 180.0, T);
    w1 = 1.0 - u3;
    w2 = 1.0 - u1;
    float azR = 1.02 + (cyc + 180.0) * 0.030;
    float th = (mod(azR + 3.14159265, 6.2831853) - 3.14159265 + az - azR) * u3;
    float yaw = (mod(azR, 6.2831853) - 3.14159265 + az - azR) * u3;
    float rad = mix(7.95 + 9.05 * u2, R, u3);
    ro = vec3(rad * cos(th), mix(1.97 + 0.6 * u1 + 2.93 * u2, H, u3), rad * sin(th));
    float pitch = mix(mix(mix(0.192, 0.42, u1), 0.075, u2), atan((H - 1.0) / R), u3);
    ta = ro + 20.0 * vec3(cos(yaw) * cos(pitch), -sin(pitch), sin(yaw) * cos(pitch));
  }
  // a hovering machine is never quite still
  ro += vec3(sin(ph * 0.71), sin(ph * 0.93), cos(ph * 0.57)) * 0.035 * (1.0 - w2 * w2);
  float roll = 0.012 * sin(ph * 0.37) * (1.0 - w2) + 0.035 * (1.0 - w1) * sin(ph * 0.043 + 1.2);
  float foc = 1.55 * clamp(aspect * 0.95, 0.46, 1.0);
  vec3 f = normalize(ta - ro);
  vec3 r = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
  vec3 u = cross(r, f);
  vec2 sv = rot2(roll) * s;
  vec3 rd = normalize(f * foc + r * sv.x + u * (sv.y + 0.085 * (1.0 - w1)));

  float behind;
  vec3 col = syWorld(ro, rd, ph, day, illum, behind);
  col += shootingStar(uv, aspect, ph, day, uAstro2.y) * step(0.0, rd.y);

  // ---- the yacht: march the ray, keeping the nearest miss so thin parts and edges stay smooth
  vec3 inv = 1.0 / (rd + vec3(1e-5));
  vec3 t0 = (vec3(-12.4, -0.2, -2.0) - ro) * inv, t1 = (vec3(12.3, 4.7, 2.0) - ro) * inv;
  vec3 lo = min(t0, t1), hi = max(t0, t1);
  float tn = max(max(lo.x, lo.y), max(lo.z, 0.0)), tf = min(min(hi.x, hi.y), hi.z);
  if (tf > tn) {
    float cone = px / foc;
    float t = tn, bestT = 0.0, best = 1e3, mat = 0.0, hitT = -1.0;
    for (int i = 0; i < 110; i++) {
      vec2 h = syMap(ro + rd * t, ph);
      float rel = h.x / max(cone * t, 1e-5);
      if (rel < best) { best = rel; bestT = t; }
      if (h.x < cone * t * 0.35) { hitT = t; mat = h.y; break; }
      t += max(h.x * 0.85, cone * t * 0.35);
      if (t > tf) break;
    }
    float alpha = 1.0;
    if (hitT < 0.0) {
      alpha = clamp(1.3 - best, 0.0, 1.0);
      hitT = bestT;
      if (alpha > 0.0) mat = syMap(ro + rd * bestT, ph).y;
    }
    if (alpha > 0.0 && hitT < behind) {
      vec3 c = syShade(ro + rd * hitT, rd, mat, ph, day, cone * hitT, illum, w1);
      col = mix(col, c, alpha);
    }
  }
  // lamps: masthead, side lights and the ensign staff
  float facing = 0.0;
  for (int i = 0; i < 3; i++) {
    vec3 lp = i == 0 ? vec3(-2.6, 4.66, 0.0) : (i == 1 ? vec3(0.6, 2.75, 1.05) : vec3(0.6, 2.75, -1.05));
    vec3 v = lp - ro;
    float z = dot(v, f);
    if (z < 1.0) continue;
    if (i > 0 && (ro.z - lp.z) * (i == 1 ? 1.0 : -1.0) < 0.0) continue;
    vec2 sc = vec2(dot(v, r), dot(v, u)) * foc / z - vec2(0.0, 0.085 * (1.0 - w1));
    vec2 dv = sv - sc;
    vec3 lc = i == 0 ? vec3(1.0, 0.92, 0.74) : (i == 1 ? vec3(0.20, 1.0, 0.45) : vec3(1.0, 0.24, 0.18));
    col += lc * (exp(-dot(dv, dv) / 0.000018) + exp(-dot(dv, dv) / 0.0006) * 0.10) * night;
  }

  // ---- the cockpit around the pilot: glare shield, window posts, a few dim instrument lamps
  float cab = mix(0.55, 1.0, w1);
  float shake = 0.0016 * sin(ph * 2.3) * (1.0 - 0.6 * w2);
  float halfW = aspect * 0.5;
  float hump = 0.070 * clamp(aspect * 0.9, 0.3, 1.0);
  float brow = -0.470 + hump * glw(s.x, halfW * 0.55) + shake + 0.018 * w1;
  float dash = smoothstep(px * 2.0, -px * 2.0, s.y - brow);
  float post = 1e3;
  for (int i = 0; i < 2; i++) {
    float sg = i == 0 ? -1.0 : 1.0;
    post = min(post, sySeg(vec2(s.x, s.y - shake), vec2(sg * halfW * 0.80, -0.50), vec2(sg * (halfW + 0.035), 0.56)) - 0.010);
  }
  float frame = max(dash, smoothstep(px * 2.0, -px * 2.0, post));
  vec3 cabC = mix(vec3(0.008, 0.010, 0.014), vec3(0.055, 0.062, 0.072), day) + vec3(0.05) * glw(s.y - brow + 0.006, 0.006) * dash;
  col = mix(col, cabC, frame * mix(cab, 1.0, dash * 0.6));
  for (int i = 0; i < 5; i++) {
    float fi = float(i) - 2.0;
    vec2 d = s - vec2(fi * 0.042, -0.480 + hump * 0.55 * glw(fi * 0.042, halfW * 0.55) + shake);
    col += (abs(fi) < 1.5 ? vec3(0.20, 0.85, 0.55) : vec3(1.0, 0.66, 0.22)) * exp(-dot(d, d) / 0.000010) * (0.45 + 0.25 * night);
  }
  return col;
}`, 'medSuperyacht'],
  43: [`// ---- Aegean schooner: a small 3D model (sea at y = 0, bow toward +x) seen by a camera that slowly circles it
vec3 schCam; vec2 schF, schR; float schFoc, schAA;
// world point -> (screen x, screen height above the horizon, depth)
vec3 schPr(vec3 P) {
  vec2 d = P.xz - schCam.xz;
  float z = dot(d, schF);
  return vec3(dot(d, schR), P.y - schCam.y, 0.0) * (schFoc / max(z, 0.2)) + vec3(0.0, 0.0, z);
}
float schSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-7), 0.0, 1.0));
}
float schTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / max(dot(e0, e0), 1e-7), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / max(dot(e1, e1), 1e-7), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / max(dot(e2, e2), 1e-7), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
void schOver(inout vec4 acc, vec3 c, float a) { acc.rgb = acc.rgb * (1.0 - a) + c * a; acc.a = acc.a * (1.0 - a) + a; }
float schQuad(vec2 s, vec3 a, vec3 b, vec3 c, vec3 d) {
  return min(schTri(s, schPr(a).xy, schPr(b).xy, schPr(c).xy), schTri(s, schPr(a).xy, schPr(c).xy, schPr(d).xy)) - schAA;
}
const float SCH_X[7] = float[7](-2.00, -1.60, -0.80, 0.10, 1.00, 1.70, 2.22);   // deck stations, stern to bow
const float SCH_W[7] = float[7](-1.70, -1.48, -0.80, 0.10, 1.00, 1.54, 1.86);   // the same stations at the waterline
const float SCH_B[7] = float[7](0.27, 0.39, 0.47, 0.48, 0.39, 0.21, 0.015);     // half beam
const float SCH_D[7] = float[7](0.58, 0.50, 0.43, 0.43, 0.48, 0.56, 0.66);      // deck height (the sheer)

// one topside of the hull, panel by panel from the far end: white, a gilt line, red below
void schSide(inout vec4 acc, vec2 s, float px, float sg, vec3 sun, vec3 ambient, vec3 key) {
  for (int n = 0; n < 6; n++) {
    int i = schCam.x >= 0.0 ? n : 5 - n;
    vec2 a = schPr(vec3(SCH_X[i], SCH_D[i], sg * SCH_B[i])).xy, b = schPr(vec3(SCH_X[i + 1], SCH_D[i + 1], sg * SCH_B[i + 1])).xy;
    vec2 wa = schPr(vec3(SCH_W[i], 0.0, sg * SCH_B[i] * 0.72)).xy, wb = schPr(vec3(SCH_W[i + 1], 0.0, sg * SCH_B[i + 1] * 0.72)).xy;
    float sd = min(schTri(s, a, b, wb), schTri(s, a, wb, wa)) - px * 0.7;
    float cov = smoothstep(px, -px, sd);
    if (cov <= 0.0) continue;
    float dl = schSeg(s, a, b), wl = schSeg(s, wa, wb);
    float t = wl / max(wl + dl, 1e-6);
    vec3 nrm = normalize(vec3(-(SCH_B[i + 1] - SCH_B[i]) / (SCH_X[i + 1] - SCH_X[i]), 0.25, sg));
    vec3 lit = ambient + key * clamp(dot(nrm, sun), 0.0, 1.0);
    vec3 c = vec3(0.93, 0.91, 0.86);
    c = mix(c, vec3(0.78, 0.60, 0.26), smoothstep(0.040, 0.012, abs(t - 0.84)));
    c = mix(c, vec3(0.44, 0.07, 0.06), smoothstep(0.34, 0.27, t));
    c = mix(c, vec3(0.34, 0.20, 0.10), smoothstep(0.92, 0.95, t));
    schOver(acc, c * lit * (0.82 + 0.18 * t), cov);
  }
}

// her name, lettered on both sides of the hull so it reads the right way from either
void schName(inout vec4 acc, vec2 s, float px, float sg, float day) {
  const vec4 L[18] = vec4[18](
    vec4(1.0,1.0,0.0,1.0), vec4(0.0,1.0,0.0,0.52), vec4(0.0,0.52,1.0,0.52), vec4(1.0,0.52,1.0,0.0), vec4(1.0,0.0,0.0,0.0),   // S
    vec4(0.0,1.0,0.5,0.0), vec4(0.5,0.0,1.0,1.0),                                                                          // V
    vec4(0.0,0.0,0.5,1.0), vec4(0.5,1.0,1.0,0.0), vec4(0.2,0.36,0.8,0.36),                                                  // A
    vec4(0.0,0.0,0.0,1.0), vec4(0.0,1.0,1.0,1.0), vec4(1.0,1.0,1.0,0.50), vec4(1.0,0.50,0.0,0.50), vec4(0.35,0.50,1.0,0.0),   // R
    vec4(0.0,0.0,0.5,1.0), vec4(0.5,1.0,1.0,0.0), vec4(0.2,0.36,0.8,0.36));                                                 // A
  const float at[18] = float[18](0.0,0.0,0.0,0.0,0.0, 1.0,1.0, 2.0,2.0,2.0, 3.0,3.0,3.0,3.0,3.0, 4.0,4.0,4.0);
  vec3 mid = schPr(vec3(0.0, 0.25, sg * 0.42));
  float k = schFoc / max(mid.z, 0.5);
  if (length((s - mid.xy) * vec2(1.0, 2.5)) > 0.95 * k) return;
  float d = 1e3;
  for (int i = 0; i < 18; i++) {
    float x0 = -0.50 + 0.215 * at[i];
    vec2 p0 = vec2(x0 + 0.14 * L[i].x, 0.155 + 0.175 * L[i].y), p1 = vec2(x0 + 0.14 * L[i].z, 0.155 + 0.175 * L[i].w);
    vec3 a = schPr(vec3(sg * p0.x, p0.y, sg * mix(0.345, 0.478, p0.y / 0.43))), b = schPr(vec3(sg * p1.x, p1.y, sg * mix(0.345, 0.478, p1.y / 0.43)));
    d = min(d, schSeg(s, a.xy, b.xy));
  }
  float w = max(px * 0.55, 0.017 * k);
  float facing = smoothstep(0.16, 0.36, sg * schCam.z / length(schCam.xz));
  schOver(acc, mix(vec3(1.0, 0.76, 0.30), vec3(0.05, 0.09, 0.26), day), smoothstep(w + px * 0.6, w - px * 0.6, d) * facing);
}

// the whole vessel as colour and cover
vec4 schShip(vec2 s, float px, float ph, float day, vec3 sun) {
  vec4 acc = vec4(0.0);
  schAA = px;
  float night = 1.0 - day;
  float nearZ = schCam.z >= 0.0 ? 1.0 : -1.0;
  vec3 ambient = mix(vec3(0.17, 0.20, 0.32), vec3(0.70, 0.74, 0.84), day);
  vec3 key = mix(vec3(0.34, 0.38, 0.52), vec3(0.42, 0.36, 0.24), day);
  vec3 litNear = ambient + key * clamp(dot(vec3(0.0, 0.25, nearZ), sun), 0.0, 1.0);
  bool astern = schCam.x < -2.0;
  float transom = smoothstep(px, -px, schQuad(s, vec3(-2.0, 0.58, 0.27), vec3(-2.0, 0.58, -0.27), vec3(-1.70, 0.0, -0.19), vec3(-1.70, 0.0, 0.19)));
  vec3 transomC = vec3(0.86, 0.84, 0.80) * (ambient + key * clamp(dot(vec3(-1.0, 0.2, 0.0), sun), 0.0, 1.0));
  if (!astern) schOver(acc, transomC, transom);
  schSide(acc, s, px, -nearZ, sun, ambient, key);
  // deck
  {
    float sd = 1e3;
    for (int i = 0; i < 6; i++) sd = min(sd, schQuad(s, vec3(SCH_X[i], SCH_D[i], SCH_B[i]), vec3(SCH_X[i + 1], SCH_D[i + 1], SCH_B[i + 1]), vec3(SCH_X[i + 1], SCH_D[i + 1], -SCH_B[i + 1]), vec3(SCH_X[i], SCH_D[i], -SCH_B[i])));
    schOver(acc, vec3(0.52, 0.35, 0.19) * (ambient + key * 0.6), smoothstep(px, -px, sd));
  }
  schSide(acc, s, px, nearZ, sun, ambient, key);
  schName(acc, s, px, nearZ, day);
  if (astern) schOver(acc, transomC, transom);
  // deckhouse with lamplit ports
  {
    float zc = nearZ * 0.20;
    float side = smoothstep(px, -px, schQuad(s, vec3(-1.42, 0.45, zc), vec3(-0.92, 0.45, zc), vec3(-0.96, 0.70, zc), vec3(-1.38, 0.70, zc)));
    float endx = schCam.x > -1.17 ? -0.92 : -1.42;
    float end = smoothstep(px, -px, schQuad(s, vec3(endx, 0.45, 0.20), vec3(endx, 0.45, -0.20), vec3(endx, 0.70, -0.20), vec3(endx, 0.70, 0.20)));
    float roof = smoothstep(px, -px, schQuad(s, vec3(-1.40, 0.70, 0.21), vec3(-0.94, 0.70, 0.21), vec3(-0.94, 0.70, -0.21), vec3(-1.40, 0.70, -0.21)));
    schOver(acc, vec3(0.45, 0.28, 0.14) * ambient, end);
    schOver(acc, vec3(0.56, 0.36, 0.18) * litNear, side);
    schOver(acc, vec3(0.80, 0.78, 0.72) * (ambient + key * 0.7), roof);
    for (int i = 0; i < 3; i++) {
      vec3 w = schPr(vec3(-1.30 + 0.14 * float(i), 0.575, zc));
      float r = 0.030 * schFoc / max(w.z, 0.5);
      schOver(acc, mix(vec3(1.0, 0.76, 0.40), vec3(0.14, 0.18, 0.24), day), smoothstep(r + px, r - px, length(s - w.xy)) * step(0.0, side - 0.5));
    }
  }
  // bowsprit
  {
    vec3 a = schPr(vec3(2.05, 0.60, 0.0)), b = schPr(vec3(3.00, 0.86, 0.0));
    schOver(acc, vec3(0.36, 0.22, 0.11) * (ambient + key), smoothstep(px, -px, schSeg(s, a.xy, b.xy) - max(px * 0.7, 0.022 * schFoc / b.z)));
  }
  // sails and masts, the farthest first. Corners: tack, clew, peak, head of the luff
  const vec3 V[20] = vec3[20](
    vec3(-0.72, 0.76, 0.0), vec3(-2.12, 0.82, 0.46), vec3(-1.68, 2.98, 0.37), vec3(-0.72, 2.55, 0.0),     // mainsail
    vec3( 0.62, 0.74, 0.0), vec3(-0.50, 0.78, 0.36), vec3(-0.26, 2.56, 0.29), vec3( 0.62, 2.22, 0.0),     // foresail
    vec3(-0.72, 2.64, 0.0), vec3(-1.62, 3.03, 0.36), vec3(-0.70, 3.40, 0.0), vec3(-0.70, 3.40, 0.0),      // main topsail
    vec3( 2.14, 0.72, 0.0), vec3( 0.86, 0.80, 0.26), vec3( 0.70, 2.68, 0.0), vec3( 0.70, 2.68, 0.0),      // staysail
    vec3( 2.96, 0.88, 0.0), vec3( 1.58, 0.98, 0.22), vec3( 0.70, 3.00, 0.0), vec3( 0.70, 3.00, 0.0));     // flying jib
  float dep[7]; int ord[7];
  for (int i = 0; i < 5; i++) dep[i] = dot((V[i * 4] + V[i * 4 + 1] + V[i * 4 + 2] + V[i * 4 + 3]).xz * 0.25 - schCam.xz, schF);
  dep[5] = dot(vec2(-0.70, 0.0) - schCam.xz, schF) - 0.03;   // main mast
  dep[6] = dot(vec2( 0.66, 0.0) - schCam.xz, schF) - 0.03;   // fore mast
  for (int i = 0; i < 7; i++) {
    int j = i - 1;
    for (; j >= 0; j--) { if (dep[ord[j]] >= dep[i]) break; ord[j + 1] = ord[j]; }
    ord[j + 1] = i;
  }
  for (int k = 0; k < 7; k++) {
    int i = ord[k];
    if (i >= 5) {
      float mx = i == 5 ? -0.70 : 0.66;
      vec3 a = schPr(vec3(mx, 0.45, 0.0)), b = schPr(vec3(mx, i == 5 ? 3.55 : 3.10, 0.0));
      schOver(acc, vec3(0.42, 0.26, 0.13) * (ambient + key * 0.8), smoothstep(px, -px, schSeg(s, a.xy, b.xy) - max(px * 0.8, 0.030 * schFoc / a.z)));
      continue;
    }
    vec3 A = V[i * 4], B = V[i * 4 + 1], C = V[i * 4 + 2], D = V[i * 4 + 3];
    vec2 a = schPr(A).xy, b = schPr(B).xy, c = schPr(C).xy, d = schPr(D).xy;
    float sd = min(schTri(s, a, b, c), schTri(s, a, c, d)) - px;
    float cov = smoothstep(px, -px, sd);
    if (cov > 0.0) {
      vec3 n = normalize(cross(B - A, D - A));
      if (dot(n.xz, schCam.xz) < 0.0) n = -n;                          // the face we see
      float lam = dot(n, sun);
      float through = max(-lam, 0.0);                                   // light coming through the canvas from behind
      float du = schSeg(s, a, d), dv = schSeg(s, a, b);
      float u = du / max(du + schSeg(s, b, c), 1e-6), v = dv / max(dv + schSeg(s, d, c), 1e-6);
      vec3 canvas = mix(vec3(0.90, 0.86, 0.76), vec3(0.98, 0.95, 0.88), day);
      vec3 col = canvas * (ambient + key * max(lam, 0.0) * 0.9 + vec3(0.30, 0.22, 0.12) * through);
      col *= 0.84 + 0.22 * sin(u * 3.14159);
      col *= 1.0 - 0.09 * smoothstep(0.06, 0.0, abs(fract(v * 7.0) - 0.5));
      col += vec3(1.0, 0.70, 0.34) * night * 0.26 * exp(-v * 3.2);        // deck lamps on the foot of the sail
      schOver(acc, col, cov * 0.97);
    }
    float lw = max(px * 0.6, 0.016 * schFoc / max(dep[i], 0.5));
    vec3 wood = vec3(0.38, 0.23, 0.12) * (ambient + key);
    if (i < 2) schOver(acc, wood, smoothstep(px, -px, min(schSeg(s, a, b), schSeg(s, d, c)) - lw));   // boom and gaff
  }
  // standing rigging
  {
    float r = 1e3;
    r = min(r, schSeg(s, schPr(vec3(0.66, 3.10, 0.0)).xy, schPr(vec3(3.00, 0.86, 0.0)).xy));
    r = min(r, schSeg(s, schPr(vec3(0.66, 3.10, 0.0)).xy, schPr(vec3(-0.70, 3.55, 0.0)).xy));
    r = min(r, schSeg(s, schPr(vec3(-0.70, 3.55, 0.0)).xy, schPr(vec3(-2.02, 0.60, 0.0)).xy));
    for (int k = 0; k < 2; k++) {
      float sg = k == 0 ? 1.0 : -1.0;
      r = min(r, schSeg(s, schPr(vec3(-0.70, 3.30, 0.0)).xy, schPr(vec3(-0.86, 0.45, sg * 0.46)).xy));
      r = min(r, schSeg(s, schPr(vec3(0.66, 2.90, 0.0)).xy, schPr(vec3(0.50, 0.46, sg * 0.45)).xy));
    }
    schOver(acc, vec3(0.20, 0.17, 0.15) * (ambient + key), smoothstep(px * 1.4, 0.0, r) * 0.55);
  }
  // ensign at the stern
  {
    float fl = 0.05 * sin(ph * 2.2);
    vec3 a = schPr(vec3(-2.00, 1.10, 0.0)), b = schPr(vec3(-2.00, 0.88, 0.0)), c = schPr(vec3(-2.48, 0.96 + fl, 0.10 + fl));
    schOver(acc, vec3(0.62, 0.08, 0.08) * (ambient + key), smoothstep(px, -px, schTri(s, a.xy, b.xy, c.xy)));
    vec3 p0 = schPr(vec3(-2.00, 0.55, 0.0));
    schOver(acc, vec3(0.3, 0.2, 0.12), smoothstep(px, -px, schSeg(s, p0.xy, a.xy) - px * 0.6));
  }
  return acc;
}

vec3 medSchooner(vec2 uv, float aspect, float ph, float en, float br, float day) {
  // Aegean Grand Schooner: the camera circles a two-masted schooner under sail, now close, now far off,
  // past islands, a mainland coast, a lighthouse and other boats
  float hzS = 0.60;
  float px = 1.15 / uRes.y;
  vec2 s = rot2(0.007 * sin(ph * 0.31)) * vec2((uv.x - 0.5) * aspect, hzS - uv.y);
  float az = 0.80 + ph * 0.024;                                   // once round in a little over four minutes
  float R = 10.2 - 3.6 * cos(ph * 0.0165);                        // 6.6 units off at the closest, 13.8 at the farthest
  schCam = vec3(R * sin(az), 1.20 + 0.40 * sin(ph * 0.011 + 0.4), R * cos(az));
  schF = -vec2(sin(az), cos(az));
  schR = vec2(-schF.y, schF.x);
  schFoc = 1.20 * clamp(aspect * 1.20, 0.60, 1.0);
  float head = atan(schF.x, schF.y);
  float a = head - atan(s.x / schFoc);                            // the compass bearing this pixel looks along
  float night = 1.0 - day;
  float illum = 0.5 - 0.5 * cos(uAstro.x * 6.2831853);
  float moonAz = 3.9;
  vec3 sun = normalize(vec3(sin(moonAz), 0.62, cos(moonAz)));
  float el = s.y / schFoc;
  vec2 ring = vec2(cos(a), sin(a));
  vec3 horizonC = mix(vec3(0.20, 0.13, 0.13), vec3(0.86, 0.90, 0.93), day);
  horizonC += mix(vec3(0.34, 0.16, 0.04), vec3(0.12, 0.06, -0.02), day) * pow(0.5 + 0.5 * cos(a - 5.4), 3.0);
  vec3 col;

  if (s.y > 0.0) {
    vec3 zen = mix(vec3(0.006, 0.012, 0.034), vec3(0.16, 0.45, 0.80), day);
    vec3 mid = mix(vec3(0.030, 0.050, 0.108), vec3(0.50, 0.72, 0.92), day);
    col = mix(horizonC, mid, smoothstep(0.0, 0.16, el));
    col = mix(col, zen, smoothstep(0.14, 0.55, el));
    // stars that wheel past as the camera goes round
    vec2 sg = vec2(a * 46.0, el * 52.0);
    vec2 si = floor(sg), sf = fract(sg) - 0.5;
    float sh = h21(si + 3.1);
    vec2 so = (vec2(h21(si + 8.7), h21(si + 1.9)) - 0.5) * 0.6;
    col += vec3(0.82, 0.88, 1.0) * exp(-dot(sf - so, sf - so) * 140.0) * step(0.80, sh) * (0.55 + 0.45 * sin(ph * 1.3 + sh * 40.0)) * night * smoothstep(0.02, 0.12, el);
    col += vec3(0.20, 0.16, 0.36) * smoothstep(0.45, 0.85, fbm2(ring * 2.3 + vec2(el * 5.0, -el * 3.0))) * smoothstep(0.08, 0.30, el) * night * 0.34;
    col += shootingStar(uv, aspect, ph, day, uAstro2.y);
    // soft cloud bank low on the horizon
    col = mix(col, mix(vec3(0.05, 0.07, 0.13), vec3(0.97, 0.97, 0.98), day), smoothstep(0.52, 0.80, fbm2(ring * 5.0 + vec2(0.0, el * 26.0))) * glw(el - 0.10, 0.05) * 0.55);
  } else {
    col = horizonC;
  }
  // the moon, fixed in the sky while we go round
  float md = atan(sin(head - moonAz), cos(head - moonAz));
  if (abs(md) < 1.2 && s.y > 0.0) {
    vec2 mc = vec2(tan(md), 0.34 / cos(md)) * schFoc;
    vec2 mq = (s - mc) / 0.030;
    float disc = smoothstep(1.03, 0.95, length(mq));
    float dark = smoothstep(1.06, 0.92, length(mq - vec2((uAstro.x < 0.5 ? -1.0 : 1.0) * 2.1 * illum, 0.0)));
    vec3 moonC = vec3(0.93, 0.93, 0.88) * (0.88 + 0.12 * vnoise(mq * 3.0 + 4.0));
    col = mix(col, moonC, disc * max(1.0 - dark, 0.07) * mix(1.0, 0.5, day));
    col += vec3(0.40, 0.48, 0.66) * exp(-dot(mq, mq) / 18.0) * 0.22 * illum * night;
  }

  // ---- the sea
  if (s.y <= 0.0) {
    float zc = schCam.y * schFoc / max(-s.y, 0.0012);
    vec2 W = schCam.xz + schF * zc + schR * (s.x * zc / schFoc);
    float fade = 1.0 / (1.0 + zc * 0.045);
    float w1 = vnoise(W * 1.25 + vec2(ph * 0.34, ph * 0.10));
    float w2 = vnoise(W * 3.4 - vec2(ph * 0.22, ph * 0.46));
    float wave = (w1 * 0.62 + w2 * 0.38 - 0.5) * fade;
    vec3 seaN = mix(vec3(0.006, 0.018, 0.040), vec3(0.040, 0.085, 0.140), clamp(0.45 + wave * 1.6, 0.0, 1.0));
    vec3 seaD = mix(vec3(0.02, 0.19, 0.36), vec3(0.15, 0.52, 0.64), clamp(0.45 + wave * 1.6, 0.0, 1.0));
    col = mix(seaN, seaD, day);
    col = mix(col, horizonC * 0.82, exp(s.y * 30.0) * 0.85);       // the far water takes the sky's colour
    float dm = atan(sin(a - moonAz), cos(a - moonAz));
    float path = glw(dm, 0.045 - s.y * 0.30);
    col += mix(vec3(0.62, 0.72, 0.94) * (0.25 + 0.55 * illum), vec3(1.0, 0.96, 0.82) * 0.55, day) * path * smoothstep(0.58, 0.92, w2 * 0.7 + w1 * 0.4);
    // wake astern and the bow wave
    float behind = -W.x - 1.75;
    float foam = vnoise(vec2(W.x * 4.5 + ph * 1.5, W.y * 8.0));
    float wake = step(0.0, behind) * glw(W.y, 0.24 + max(behind, 0.0) * 0.14) * exp(-max(behind, 0.0) * 0.20) * smoothstep(0.36, 0.78, foam) * fade;
    float along = 2.05 - W.x;
    float bow = step(0.0, along) * glw(abs(W.y) - 0.10 - max(along, 0.0) * 0.27, 0.07 + max(along, 0.0) * 0.025) * exp(-max(along, 0.0) * 0.42) * smoothstep(0.30, 0.75, foam) * fade;
    col += mix(vec3(0.20, 0.72, 0.84) * 0.60, vec3(0.92, 0.96, 1.0) * 0.72, day) * clamp(wake + bow, 0.0, 1.0);
  }

  // ---- mainland along one side of the compass, with town lights
  {
    float env = smoothstep(-0.15, 0.70, cos(a - 2.3));
    float ridge = env * (0.010 + 0.040 * vnoise(ring * 4.0 + 7.0) + 0.016 * vnoise(ring * 14.0 + 2.0)) * schFoc;
    float m = smoothstep(px, -px, s.y - ridge) * step(-px, s.y) * env;
    vec3 land = mix(vec3(0.030, 0.040, 0.072), vec3(0.45, 0.55, 0.62), day);
    col = mix(col, land, clamp(m * 1.4, 0.0, 1.0));
    vec2 lg = vec2(a * 210.0, s.y * 240.0);
    vec2 li = floor(lg), lf = fract(lg) - 0.5 - (vec2(h21(li + 2.0), h21(li + 5.0)) - 0.5) * 0.7;
    float town = smoothstep(0.42, 0.74, vnoise(ring * 11.0 + 31.0));
    col += vec3(1.0, 0.76, 0.40) * exp(-dot(lf, lf) * 20.0) * step(1.0 - 0.42 * town, h21(li + 11.0)) * step(s.y, ridge * 0.55) * step(0.0, s.y) * env * night * (0.55 + 0.45 * h21(li));
  }
  // ---- islands: position (x, z), radius, height
  {
    const vec4 IS[5] = vec4[5](vec4(34.0, 14.0, 8.0, 3.0), vec4(-28.0, 27.0, 6.0, 2.3), vec4(-44.0, -22.0, 12.0, 4.6), vec4(6.0, -46.0, 7.0, 1.8), vec4(24.0, -28.0, 2.6, 0.9));
    for (int i = 0; i < 5; i++) {
      vec3 v = schPr(vec3(IS[i].x, 0.0, IS[i].y));
      if (v.z < 3.0) continue;
      float half_ = IS[i].z * schFoc / v.z;
      float u = (s.x - v.x) / half_;
      if (abs(u) >= 1.0) continue;
      float tall = IS[i].w * schFoc / v.z * pow(1.0 - u * u, 0.75) * (0.55 + 0.70 * vnoise(vec2(u * 2.6 + float(i) * 7.0, 1.3))) * (1.0 + 0.10 * vnoise(vec2(u * 22.0, float(i))));
      float up = s.y - v.y;
      float inI = smoothstep(px, -px, up - tall) * smoothstep(-px, px, up);
      float haze = smoothstep(15.0, 75.0, v.z);
      vec3 rock = mix(vec3(0.016, 0.024, 0.038), mix(vec3(0.26, 0.31, 0.20), vec3(0.58, 0.50, 0.38), vnoise(vec2(u * 7.0, up * 120.0))), day);
      rock = mix(rock, horizonC * 0.75, haze * 0.55);
      rock = mix(rock, mix(vec3(0.10, 0.11, 0.13), vec3(0.95, 0.90, 0.78), day), smoothstep(px * 4.0, px, up) * step(abs(u), 0.7));   // beach
      col = mix(col, rock, inI);
      // whitewashed village and its lamps
      if (i == 0 || i == 2) {
        vec2 vg = vec2(u * 16.0, up / max(half_, 0.001) * 46.0);
        float vh = h21(floor(vg) + float(i) * 5.0);
        vec2 vf = fract(vg) - 0.5 - (vec2(h21(floor(vg) + 2.0), vh) - 0.5) * 0.6;
        float dot_ = exp(-dot(vf, vf) * 16.0) * step(0.66, h21(floor(vg) + 9.0)) * step(abs(u - 0.15), 0.45) * step(up, tall * 0.55);
        float house = smoothstep(0.30, 0.20, max(abs(vf.x), abs(vf.y) * 1.3)) * step(0.66, h21(floor(vg) + 9.0)) * step(abs(u - 0.15), 0.45) * step(up, tall * 0.55);
        col = mix(col, vec3(0.93, 0.89, 0.82), house * day * inI * 0.85);
        col += vec3(1.0, 0.78, 0.40) * dot_ * night * inI * 1.1;
      }
      // the island's reflection
      if (up < 0.0) col *= 1.0 - 0.40 * exp(up * 90.0) * (1.0 - u * u);
    }
    // lighthouse on the small island, its beam sweeping round
    vec3 b0 = schPr(vec3(24.0, 0.55, -28.0));
    if (b0.z > 3.0) {
      vec3 b1 = schPr(vec3(24.0, 2.6, -28.0));
      col = mix(col, mix(vec3(0.24, 0.24, 0.28), vec3(0.97, 0.96, 0.93), day), smoothstep(px, -px, schSeg(s, b0.xy, b1.xy) - max(px, 0.14 * schFoc / b0.z)));
      float turn = pow(max(0.0, cos(ph * 0.55)), 30.0);
      float dl = dot(s - b1.xy, s - b1.xy);
      col += vec3(1.0, 0.92, 0.66) * night * (exp(-dl / 0.000030) * (0.55 + 1.1 * turn) + exp(-dl / 0.0011) * 0.45 * turn);
    }
  }
  // ---- other boats: two under sail, two fishing with a lamp
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 at = i == 0 ? vec2(17.0, 5.0) : (i == 1 ? vec2(-15.0, -13.0) : (i == 2 ? vec2(-5.0, 22.0) : vec2(13.0, -19.0)));
    at += vec2(sin(ph * 0.011 + fi * 2.0), cos(ph * 0.009 + fi * 3.0)) * 2.2;
    vec3 v = schPr(vec3(at.x, 0.0, at.y));
    if (v.z < 4.0) continue;
    float k = schFoc / v.z;
    vec2 q = (s - v.xy) / k;                       // back in world units, standing on the water
    if (abs(q.x) > 2.0 || q.y > 2.6 || q.y < -0.9) continue;
    float wpx = px / k;
    float hull = max(abs(q.x) - 0.72 + max(0.0, 0.22 - q.y) * 0.8, max(q.y - 0.22, -q.y));
    vec3 hc = mix(vec3(0.020, 0.028, 0.050), i < 2 ? vec3(0.92, 0.92, 0.90) : vec3(0.16, 0.34, 0.52), day);
    col = mix(col, hc, smoothstep(wpx, -wpx, hull));
    if (i < 2) {
      float sail = min(schTri(q, vec2(-0.03, 0.32), vec2(-0.03, 2.05), vec2(-0.78, 0.38)), schTri(q, vec2(0.05, 0.32), vec2(0.05, 1.80), vec2(0.66, 0.34)));
      col = mix(col, mix(vec3(0.20, 0.23, 0.33), vec3(0.98, 0.95, 0.88), day), smoothstep(wpx, -wpx, sail));
      col += vec3(1.0, 0.90, 0.66) * exp(-dot(q - vec2(0.0, 2.15), q - vec2(0.0, 2.15)) / 0.012) * night * 0.9;
    } else {
      col = mix(col, hc * 1.3, smoothstep(wpx, -wpx, max(abs(q.x + 0.15) - 0.24, abs(q.y - 0.36) - 0.15)));
      vec2 lq = q - vec2(0.38, 0.62);
      col += vec3(1.0, 0.72, 0.32) * (exp(-dot(lq, lq) / 0.014) * 1.2 + exp(-dot(lq, lq) / 0.22) * 0.22) * night;
      col += vec3(1.0, 0.68, 0.30) * glw(q.x - 0.38, 0.12) * smoothstep(-0.9, -0.05, q.y) * step(q.y, -0.02) * smoothstep(0.4, 0.8, vnoise(vec2(q.x * 9.0, q.y * 22.0 + ph * 2.0))) * night * 0.7;
    }
  }

  // ---- the schooner and her reflection
  {
    float bob = 0.022 * sin(ph * 0.62);
    vec2 bs = s - vec2(0.0, bob * schFoc / R);
    vec3 mid = schPr(vec3(0.2, 1.7, 0.0));
    float reach = 3.6 * schFoc / max(mid.z, 1.0);
    if (s.y < 0.0 && abs(s.x - mid.x) < reach) {
      float ripple = (vnoise(vec2(s.x * 90.0, s.y * 260.0 - ph * 1.6)) - 0.5) * 0.016;
      vec4 r = schShip(vec2(s.x + ripple, -s.y - 2.0 * schCam.y * schFoc / mid.z), px * 2.5, ph, day, sun);
      col = mix(col, r.rgb / max(r.a, 0.001) * mix(0.45, 0.65, day), r.a * 0.46 * exp(s.y * 4.0));
    }
    if (abs(bs.x - mid.x) < reach && abs(bs.y - mid.y) < reach) {
      vec4 sh = schShip(bs, px, ph, day, sun);
      col = col * (1.0 - sh.a) + sh.rgb;
    }
    // lamps: masthead, stern lantern, side lights
    vec3 lm = schPr(vec3(-0.70, 3.58, 0.0)), ls = schPr(vec3(-1.95, 0.78, 0.0));
    float glow = night * (0.85 + 0.15 * en);
    col += vec3(1.0, 0.92, 0.70) * exp(-dot(bs - lm.xy, bs - lm.xy) / 0.000022) * glow;
    col += vec3(1.0, 0.70, 0.30) * (exp(-dot(bs - ls.xy, bs - ls.xy) / 0.000030) * 1.2 + exp(-dot(bs - ls.xy, bs - ls.xy) / 0.0012) * 0.18) * glow;
    if (schCam.z > 0.0) { vec3 g = schPr(vec3(1.55, 0.66, 0.28)); col += vec3(0.20, 1.0, 0.45) * exp(-dot(bs - g.xy, bs - g.xy) / 0.000016) * glow; }
    else { vec3 g = schPr(vec3(1.55, 0.66, -0.28)); col += vec3(1.0, 0.24, 0.18) * exp(-dot(bs - g.xy, bs - g.xy) / 0.000016) * glow; }
  }
  return col;
}`, 'medSchooner'],
};

const VS_FLAT = `#version 300 es
precision highp float;
uniform mat4 uVP;
uniform vec3 uPos;
uniform float uSize;
layout(location = 0) in vec3 aP;
out float vH;
void main() {
  vH = aP.y;
  gl_Position = uVP * vec4(uPos + vec3(aP.x * uSize, aP.y * uSize, aP.z * uSize), 1.0);
}`;
const FS_FLAT = `#version 300 es
precision highp float;
uniform float uAlpha;
in float vH;
out vec4 o;
void main() {
  vec3 gold = vec3(0.90, 0.70, 0.30);
  o = vec4(gold * (0.5 + 0.5 * vH) * uAlpha, uAlpha);
}`;

/* ------------------------------------------------------------------ mode ladders */
function buildLadders() {
  const sq = [];
  for (let m = 1; m <= 9; m++) for (let n = 0; n < m; n++) sq.push({ a: n, b: m, f: n * n + m * m });
  sq.sort((p, q) => p.f - q.f);
  const ci = [];
  for (let m = 0; m <= 4; m++) for (let n = 1; n <= 3; n++) ci.push({ a: m, b: n, f: Math.PI * (n + m * 0.5 - 0.25) });
  ci.sort((p, q) => p.f - q.f);
  return { square: sq, circle: ci };
}
const LADDER = buildLadders();

export function modeForHz(hz, shape) {
  const L = shape ? LADDER.circle : LADDER.square;
  const lo = Math.log2(110), hi = Math.log2(1100);
  const u = Math.min(1, Math.max(0, (Math.log2(Math.max(hz, 20)) - lo) / (hi - lo)));
  const i = Math.round(u * (L.length - 1));
  return [L[i].a, L[i].b];
}

/* ------------------------------------------------------------------ main class */

// Real-time astronomical sky model from the device UTC/local clock (zero network, zero GPS, 100% privacy-first)
export function computeAstroInfo(now = new Date()) {
  const SYNODIC_MS = 29.530588853 * 86400000;
  const EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14, 0);
  const phase = ((((now.getTime() - EPOCH_MS) / SYNODIC_MS) % 1) + 1) % 1; // 0=New, 0.25=1st Qtr, 0.5=Full, 0.75=Last Qtr
  const ageDays = phase * 29.530588853;
  const illum = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
  const elong = Math.min(phase, 1 - phase);
  const dayCoVis = Math.max(0, Math.min(1, Math.min((elong - 0.03) / 0.07, (0.47 - elong) / 0.07)));
  const hr = now.getHours() + now.getMinutes() / 60;
  const sunOff = Math.max(-0.32, Math.min(0.32, ((hr - 12) / 6) * 0.28));
  const dir = phase < 0.5 ? 1 : -1;
  const moonOff = Math.max(-0.32, Math.min(0.32, -0.18 * dir + 0.14 * Math.sin(phase * Math.PI * 2)));
  // Day of year for seasonal constellations, real-calendar meteor showers & solstices/equinoxes
  const y0 = new Date(now.getFullYear(), 0, 1);
  const doy = Math.floor((now - y0) / 86400000) + 1;
  const yearFrac = doy / 365.25;
  const m = now.getMonth() + 1, d = now.getDate();
  // Real annual meteor showers: Geminids (Dec 10-16), Perseids (Aug 9-15), Quadrantids (Jan 1-5), Lyrids (Apr 19-25), Orionids (Oct 18-25)
  let showerName = '', meteorAmt = 0.0;
  if (m === 12 && d >= 10 && d <= 16) { showerName = 'Geminids'; meteorAmt = 1.0; }
  else if (m === 8 && d >= 9 && d <= 15) { showerName = 'Perseids'; meteorAmt = 1.0; }
  else if (m === 1 && d >= 1 && d <= 5) { showerName = 'Quadrantids'; meteorAmt = 0.9; }
  else if (m === 4 && d >= 19 && d <= 25) { showerName = 'Lyrids'; meteorAmt = 0.8; }
  else if (m === 10 && d >= 18 && d <= 25) { showerName = 'Orionids'; meteorAmt = 0.8; }
  const fullMoonHalo = Math.max(0, Math.min(1, (illum - 0.84) / 0.14));
  let seasonalEvent = '';
  if (m === 12 && d >= 20 && d <= 22) seasonalEvent = 'Winter Solstice';
  else if (m === 6 && d >= 20 && d <= 22) seasonalEvent = 'Summer Solstice';
  else if (m === 3 && d >= 19 && d <= 21) seasonalEvent = 'Vernal Equinox';
  else if (m === 9 && d >= 21 && d <= 23) seasonalEvent = 'Autumnal Equinox';
  const phaseName = phase < 0.03 || phase >= 0.97 ? 'New Moon'
    : phase < 0.22 ? 'Waxing Crescent' : phase < 0.28 ? 'First Quarter'
    : phase < 0.47 ? 'Waxing Gibbous' : phase < 0.53 ? 'Full Moon'
    : phase < 0.72 ? 'Waning Gibbous' : phase < 0.78 ? 'Last Quarter' : 'Waning Crescent';
  const constellation = yearFrac < 0.17 || yearFrac >= 0.90 ? 'Orion & Taurus'
    : yearFrac < 0.42 ? 'Leo' : yearFrac < 0.68 ? 'Cygnus' : 'Cassiopeia';
  // Living Sky smooth solar arc (0 = midnight, 1 = midday, smooth dawn 5:30-8:00 & dusk 17:00-20:00)
  const dawn = Math.max(0, Math.min(1, (hr - 5.5) / 2.5));
  const dusk = Math.max(0, Math.min(1, (20.0 - hr) / 3.0));
  const livingDay = Math.min(dawn, dusk);
  return {
    v1: [phase, dayCoVis, sunOff, moonOff],
    v2: [yearFrac, meteorAmt, fullMoonHalo, seasonalEvent ? 1.0 : 0.0],
    phase, ageDays, illum, dayCoVis, phaseName, constellation, showerName, seasonalEvent, livingDay,
  };
}
function computeAstro(now = new Date()) { return computeAstroInfo(now); }

export class SandPlate {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' })
      || canvas.getContext('webgl2', { antialias: false, alpha: false })
      || canvas.getContext('webgl2');
    if (!gl) throw new Error('WebGL2 is not available in this browser.');
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('This device cannot render to float textures (EXT_color_buffer_float).');
    gl.getExtension('OES_texture_float_linear');
    this.gl = gl;
    this.contextLost = false;
    this.lowPower = false;
    this.preserveGas = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.contextLost = true; }, false);
    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false; this._ll = null; this._hz = null; this._hzProgs = {}; this._fig = null; this._figProgs = {}; this._geishaTex = null; this._geishaReady = 0; this._geishaLoading = false; this._geishaTex2 = null; this._geishaReady2 = 0; this._geishaLoading2 = false; this._atTex = {};
      try { this._build(); this.resize(); this.scatter(); } catch (err) { console.warn('WebGL restore failed', err); }
    }, false);

    // public state
    this.shape = 0;            // 0 square 1 circle
    this.amp = 0.0;            // vibration amplitude (0..1.4), driven by the audio engine
    this.hue = 0.07;           // backdrop hue 0..1
    this.hueTarget = 0.07;
    this.energy = 0;
    this.breath = 0;
    this.sat = 0.8;
    this.motion = 1;
    this.hypno = 1;
    this.paused = false;
    this.mandala = 1;
    this.day = 0; this._day = 0;
    this.petalTarget = 12; this._petA = 12; this._petB = 12; this._petMix = 1;
    this.resonance = 0.6; this.glass = 0.6; this.viewScale = 1; this.figSize = 0.86;     // 0.86 fits the whole figure on screen
    this.plateOn = false; this._plateVis = 0;          // the sacred figure is the hero; the cymatic plate is optional
    this.figAmt = 1; this.stars = 0.6; this._figA = 1; this._figB = 1; this._figMix = 0;   // sacred figure and starfield
    this.reactive = true;
    this.gasStyle = 1;         // 0 nebula, 1 sunset clouds
    this.gasAmt = 0.7;         // coloured gas clouds behind the mandala (0 turns them off)
    this.gasDrive = { level: 0, onset: false, bass: 0, pc: -1 };   // set each frame from the music (Meyda features)
    this.orbit = false;
    this.orbitSpeed = 0.05;
    this.yaw = 0; this.pitch = 1.5; this.dist = 4.2;      // looking down onto the plate, so the round plate reads as a circle
    this.panelShiftY = 0;
    this.topShift = 0;         // share of the screen height kept clear at the top, for the quote: the plate sits below it
    this.panelShift = 0;       // NDC x-offset so the plate sits right of the control panel
    this.tint = [0.95, 0.74, 0.30];
    this.grain = 1.0;
    this.tool = 'brush';

    this.modeA = [2, 5]; this.modeB = [2, 5]; this.blend = 1; this._pendingMode = null;
    this.shock = { x: 0, y: 0, age: 9, strength: 0 };
    this.cursor = { x: 0, y: 0, vx: 0, vy: 0, active: 0, radius: 0.055, lx: 0, ly: 0 };
    this.pour = { mode: 0, time: 0, dur: 20, active: false, dropH: 0.95, settle: 0, cmd: 0 };
    this.scatterCmd = 0;
    this.time = 0;
    this.frames = 0;
    this.astroOverride = null;
    this.weather = [0.35, 0.25, 0.35];
    this._weather = [0.35, 0.25, 0.35];
    this.scenePulse = 0;
    this.starHover = 0;
    this._starHover = 0;
    this.skyEvent = [0, 0, 0, 0];
    this.wishTap = [0.5, 0.3, 99, 0];
    this.hourglass = [0, 0, 0, 0];
    this._astro = computeAstro();
    this._astroAt = Date.now();

    this._build();
    this.resize();
    this.scatter();
  }

  _compile(type, src) {
    const gl = this.gl; const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
    return s;
  }
  _program(vs, fs) {
    const gl = this.gl; const p = gl.createProgram();
    const s1 = this._compile(gl.VERTEX_SHADER, vs), s2 = this._compile(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, s1); gl.attachShader(p, s2);
    gl.linkProgram(p);
    gl.deleteShader(s1); gl.deleteShader(s2);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p, u };
  }

  _tex() {
    const gl = this.gl; const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, SIM, SIM, 0, gl.RGBA, gl.FLOAT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  _build() {
    const gl = this.gl;
    this.simProg = this._program(VS_QUAD, FS_SIM);
    this.grainProg = this._program(VS_GRAIN, FS_GRAIN);
    this.plateProg = this._program(VS_PLATE, FS_PLATE);
    this.bgProg = this._program(VS_QUAD, FS_BACKDROP);
    this._hzProgs = {};
    this._hz = null;
    this._geishaTex = null;
    this._geishaReady = 0;
    this._geishaLoading = false;
    this._figProgs = {};
    this._fig = null;
    this.flatProg = this._program(VS_FLAT, FS_FLAT);
    this.vao = gl.createVertexArray();
    try { this.gas = new GasClouds(gl, this.vao); } catch (e) { console.warn('gas clouds unavailable', e); this.gas = null; }

    this.tex = [[this._tex(), this._tex()], [this._tex(), this._tex()]];   // [set][ping/pong]
    this.fbo = [0, 1].map(i => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex[0][i], 0);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.tex[1][i], 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      return f;
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.cur = 0;

    // funnel (hopper) geometry: a cone, unit size, apex at the origin pointing down
    const seg = 28, v = [];
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      v.push(0, 0, 0, Math.cos(a0) * 0.9, 1.5, Math.sin(a0) * 0.9, Math.cos(a1) * 0.9, 1.5, Math.sin(a1) * 0.9);
      v.push(Math.cos(a0) * 0.9, 1.5, Math.sin(a0) * 0.9, Math.cos(a1) * 0.9, 1.5, Math.sin(a1) * 0.9, Math.cos(a0) * 0.96, 1.5, Math.sin(a0) * 0.96);
    }
    this.coneVerts = v.length / 3;
    this.coneVao = gl.createVertexArray();
    gl.bindVertexArray(this.coneVao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  resize() {
    const maxDpr = this.lowPower ? 1.25 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = this.forceSize ? this.forceSize[0] : Math.max(2, Math.floor(this.canvas.clientWidth * dpr));
    const h = this.forceSize ? this.forceSize[1] : Math.max(2, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.dpr = dpr;
  }

  _figProg(id) {
    const k = Math.round(id);
    if (this._figProgs[k]) return this._figProgs[k];
    const spec = FIG_SRC[k];
    if (!spec) return null;
    try { this._figProgs[k] = this._program(VS_QUAD, figFrag(spec[0], spec[1])); }
    catch (e) { console.warn('Figure shader ' + k + ' failed:', e); this._figProgs[k] = null; }
    return this._figProgs[k];
  }

  _horizonProg(id) {
    const k = Math.round(id);
    if (this._hzProgs[k]) return this._hzProgs[k];
    const spec = HORIZON_SRC[k];
    if (!spec) return null;
    try { this._hzProgs[k] = this._program(VS_QUAD, horizonFrag(spec[0], spec[1])); }
    catch (e) { console.warn('Horizon shader ' + k + ' failed:', e); this._hzProgs[k] = null; }
    return this._hzProgs[k];
  }

  _ensureGeishaTex() {
    const gl = this.gl;
    if (!this._geishaTex) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      this._geishaTex = t;
    }
    if (!this._geishaLoading && this._geishaReady < 0.5) {
      this._geishaLoading = true;
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        if (!this.gl || !this._geishaTex || this.contextLost) return;
        const g = this.gl;
        g.activeTexture(g.TEXTURE6); g.bindTexture(g.TEXTURE_2D, this._geishaTex);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im);
        g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        this._geishaReady = 1.0;
      };
      im.onerror = () => { this._geishaLoading = false; };
      im.src = 'img/geisha-svara.jpg';
    }
    if (!this._geishaTex2) {
      const t2 = gl.createTexture();
      gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t2);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      this._geishaTex2 = t2;
      this._geishaReady2 = 0;
    }
    if (!this._geishaLoading2 && !this._geishaReady2) {
      this._geishaLoading2 = true;
      const im2 = new Image();
      im2.crossOrigin = 'anonymous';
      im2.onload = () => {
        if (!this.gl || !this._geishaTex2 || this.contextLost) return;
        const g = this.gl;
        g.activeTexture(gl.TEXTURE7); g.bindTexture(gl.TEXTURE_2D, this._geishaTex2);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        g.texImage2D(gl.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im2);
        g.generateMipmap(gl.TEXTURE_2D);
        g.texParameteri(gl.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        this._geishaReady2 = 1.0;
      };
      im2.onerror = () => { this._geishaLoading2 = false; };
      im2.src = 'img/geisha-svara-smile.jpg';
    }
  }

  /* How visible the SVARA mark is: every 80 s it takes 12 s to rise, stays 8 s and takes 12 s to fade. markForce (0..1) overrides it, for video making. */
  _markEnv() {
    if (this.markForce != null) return this.markForce;
    const t = this.time % 80, sm = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    return sm(14, 26, t) * (1 - sm(34, 46, t));
  }
  _ensureAtelierTex(url, unit) {
    const gl = this.gl;
    if (!this._atTex) this._atTex = {};
    let rec = this._atTex[url];
    if (!rec) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
      rec = this._atTex[url] = { tex: t, ready: 0, loading: true };
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => {
        if (!this.gl || this.contextLost || !this._atTex || this._atTex[url] !== rec) return;
        const g = this.gl;
        g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, rec.tex);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im);
        g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        rec.ready = 1.0;
        rec.loading = false;
      };
      im.onerror = () => { rec.loading = false; };
      im.src = url;
    }
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, rec.tex);
    return rec.ready;
  }

  /* -------------------------------------------------------------- controls */
  gasPoke(x, y, vx, vy) { if (this.gas) this.gas.poke(x, y, vx, vy); }          // the cursor stirs the smoke
  gasBurst(x, y, hue, k) { if (this.gas) this.gas.burst(x, y, hue, k); }          // a click puffs smoke
  setFigure(i) {            // 0 none, 1 Flower of Life, 2 Metatron's Cube, 3 Infinity, 4 Golden tunnel, 5 Gold filigree
    if (i === this._figB) return;
    this._figA = this._figMix >= 0.5 ? this._figB : this._figA;
    this._figB = i; this._figMix = 0.0001;
  }
  scatter() { this.scatterCmd = 1; this.pour.active = false; this.pour.settle = 0; }
  setShape(s) { if (s !== this.shape) { this.shape = s; this.setMode(this._lastMode || [2, 5], true); this.scatter(); } }
  setModeForHz(hz) { this._lastHz = hz; this.setMode(modeForHz(hz, this.shape), false); }
  setMode(m, instant) {
    this._lastMode = m;
    const cur = this.blend >= 0.999 ? this.modeB : this.modeA;
    if (!instant && cur[0] === m[0] && cur[1] === m[1]) return;
    if (instant) { this.modeA = m.slice(); this.modeB = m.slice(); this.blend = 1; return; }
    // crossfade from whatever is showing now
    this.modeA = this.blend >= 0.5 ? this.modeB.slice() : this.modeA.slice();
    this.modeB = m.slice(); this.blend = 0;
  }
  strike(x = 0, y = 0, strength = 1) { this.shock = { x, y, age: 0, strength }; }
  startPour(mode, dur) {
    this.pour = { mode, time: 0, dur, active: true, dropH: 0.95, settle: 1, cmd: 1 };
  }
  pourProgress() { return this.pour.active ? Math.min(1, this.pour.time / this.pour.dur) : 1; }
  isPouring() { return this.pour.active && this.pour.time < this.pour.dur + 1.5; }
  hopperPos() {
    const p = this.pour; if (!p.active) return null;
    const u = Math.min(1, p.time / p.dur);
    if (p.mode === 1) { const a = u * Math.PI * 12, r = 0.78 * (1 - 0.92 * u); return [Math.cos(a) * r, Math.sin(a) * r]; }
    if (p.mode === 2) return [0, 0];
    return [Math.sin(p.time * 0.5) * 0.7, Math.sin(p.time * 0.25) * 0.7];
  }

  /* pointer interaction: ray against the plate plane */
  _ray(ndcX, ndcY) {
    const inv = M.inv(this.vp);
    const un = (x, y, z) => {
      const v = [inv[0] * x + inv[4] * y + inv[8] * z + inv[12], inv[1] * x + inv[5] * y + inv[9] * z + inv[13],
        inv[2] * x + inv[6] * y + inv[10] * z + inv[14], inv[3] * x + inv[7] * y + inv[11] * z + inv[15]];
      return [v[0] / v[3], v[1] / v[3], v[2] / v[3]];
    };
    const a = un(ndcX, ndcY, -1), b = un(ndcX, ndcY, 1);
    const t = -a[1] / (b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t];
  }
  pickPlate(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((clientY - r.top) / r.height) * 2 - 1);
    if (!this.vp || this._plateVis < 0.5) return null;
    const p = this._ray(nx - this.panelShift, ny - (this.panelShiftY - this.topShift));
    const inside = this.shape ? Math.hypot(p[0], p[1]) <= 1.04 : Math.max(Math.abs(p[0]), Math.abs(p[1])) <= 1.04;
    return { x: p[0], y: p[1], inside };
  }
  setCursor(pt, down) {
    const c = this.cursor;
    if (pt && pt.inside && down && this.tool === 'brush') {
      c.vx = (pt.x - c.lx) * 0.9; c.vy = (pt.y - c.ly) * 0.9;
      c.x = pt.x; c.y = pt.y; c.lx = pt.x; c.ly = pt.y; c.active = 1;
    } else { c.active = 0; c.vx = 0; c.vy = 0; if (pt) { c.lx = pt.x; c.ly = pt.y; } }
  }

  /* -------------------------------------------------------------- frame */
  frame(dt) {
    if (this.contextLost) return;
    const gl = this.gl;
    dt = Math.min(dt, 0.05);
    this.time += dt; this.frames++;
    this.resize();
    const W = this.canvas.width, H = this.canvas.height;

    // smooth hue (shortest path round the colour wheel)
    const target = this.reactive ? this.hueTarget : 0.09;
    let dh = target - this.hue; if (dh > 0.5) dh -= 1; if (dh < -0.5) dh += 1;
    this.hue = (this.hue + dh * Math.min(1, dt * 1.6) + 1) % 1;

    // petal crossfade
    if (this.petalTarget !== this._petB) { this._petA = this._petMix >= 0.5 ? this._petB : this._petA; this._petB = this.petalTarget; this._petMix = 0; }
    if (this._petMix < 1) { this._petMix = Math.min(1, this._petMix + dt / 1.8); if (this._petMix >= 1) this._petA = this._petB; }
    if (this._figMix > 0) { this._figMix = Math.min(1, this._figMix + dt / 3.5); if (this._figMix >= 1) { this._figA = this._figB; this._figMix = 0; } }
    { const tgt = this.plateOn ? 1 : 0, dv = tgt - this._plateVis; this._plateVis = Math.abs(dv) < 0.003 ? tgt : this._plateVis + dv * Math.min(1, dt * 2.6); }
    const pv = this._plateVis, pvs = pv * pv * (3 - 2 * pv);
    if (this.blend < 1) this.blend = Math.min(1, this.blend + dt * 0.9);
    if (this.shock.age < 3) this.shock.age += dt;
    const pr = this.pour;
    if (pr.active) {
      pr.time += dt;
      if (pr.time > pr.dur + 2) pr.settle = Math.max(0, 1 - (pr.time - pr.dur - 2) / 8);
      if (pr.time > pr.dur + 10) { pr.active = false; pr.settle = 0; }
    }

    // ---- simulate (fixed 60 Hz substeps keep the physics frame-rate independent)
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    gl.useProgram(this.simProg.p);
    const U = this.simProg.u;
    const steps = this.paused || this.motion < 0.01 || pv < 0.01 ? 0 : Math.max(1, Math.min(3, Math.round(dt * 60)));
    for (let s = 0; s < steps; s++) {
      const src = this.cur, dst = 1 - this.cur;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo[dst]);
      gl.viewport(0, 0, SIM, SIM);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0][src]); gl.uniform1i(U.uS0, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[1][src]); gl.uniform1i(U.uS1, 1);
      gl.uniform1f(U.uDt, 1 / 60); gl.uniform1f(U.uTime, this.time + s * 0.017);
      gl.uniform1f(U.uAmp, this.amp);
      gl.uniform4f(U.uShock, this.shock.x, this.shock.y, this.shock.age, this.shock.age < 1.4 ? this.shock.strength * (1 - this.shock.age / 1.4) : 0);
      const c = this.cursor;
      gl.uniform4f(U.uCursor, c.x, c.y, c.radius, c.active);
      gl.uniform2f(U.uCursorVel, c.vx, c.vy);
      gl.uniform1f(U.uScatter, s === 0 ? this.scatterCmd : 0);
      gl.uniform1f(U.uPourCmd, s === 0 ? pr.cmd : 0);
      gl.uniform4f(U.uPour, pr.mode, pr.time, pr.dur, pr.dropH);
      gl.uniform1f(U.uSettle, pr.settle);
      gl.uniform1f(U.uGravity, 2.4);
      gl.uniform2f(U.uModeA, this.modeA[0], this.modeA[1]);
      gl.uniform2f(U.uModeB, this.modeB[0], this.modeB[1]);
      gl.uniform1f(U.uBlend, this.blend);
      gl.uniform1f(U.uShape, this.shape);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.cur = dst;
    }
    if (steps > 0) { this.scatterCmd = 0; pr.cmd = 0; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);

    // ---- camera
    if (this.orbit && !this._dragging) this.yaw += dt * this.orbitSpeed;
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const aspect = W / H;
    // the sheet below (phones) pushes the plate up; the quote band above pushes it down. With a band kept clear,
    // the whole plate must fit in what is left (3.6 at full height is edge to edge; 4.1 leaves a little air), so the quote never sits on it.
    const vis = Math.max(0.3, 1 - this.panelShiftY - this.topShift);
    const dEff = Math.max(this.dist, 3.9 / Math.max(aspect, 0.3), (this.topShift > 0.001 ? 4.1 : 2.7) / vis) / (this.viewScale || 1);   // viewScale: the two-finger pinch
    const eye = [Math.sin(this.yaw) * cp * dEff, sp * dEff, Math.cos(this.yaw) * cp * dEff];
    const proj = M.persp(0.62, aspect, 0.1, 30);
    const view = M.lookAt(eye, [0, 0, 0], [0, 1, 0]);
    let vp = M.mul(proj, view);
    const shift = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, this.panelShift, this.panelShiftY - this.topShift, 0, 1]);
    vp = M.mul(shift, vp);
    this.vp = vp;

    // ---- gas clouds: fed by the music, preserved across 4K/share captures, stopped cleanly under Reduce Motion
    const gasOn = this.gas && this.gasAmt > 0.001;
    if (gasOn) {
      if (!this.preserveGas) this.gas.resize(W, H, this.dpr, this.lowPower);
      if (!this.paused && !this.preserveGas && this.motion > 0.01) {
        const gdt = Math.min(dt, 0.033) * this.motion;
        const gd = this.gasDrive;
        let ring;
        if (this._plateVis > 0.5) {
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
          const pts = this.shape < 0.5
            ? [[-1.06, -1.06], [1.06, -1.06], [1.06, 1.06], [-1.06, 1.06]]
            : Array.from({ length: 24 }, (_, k) => { const a = k / 24 * 6.2832; return [1.075 * Math.cos(a), 1.075 * Math.sin(a)]; });
          for (const [x, z] of pts) {
            const iw = 1 / (vp[3] * x + vp[11] * z + vp[15]);
            const nx = (vp[0] * x + vp[8] * z + vp[12]) * iw * 0.5 + 0.5, ny = (vp[1] * x + vp[9] * z + vp[13]) * iw * 0.5 + 0.5;
            if (nx < x0) x0 = nx; if (nx > x1) x1 = nx; if (ny < y0) y0 = ny; if (ny > y1) y1 = ny;
          }
          ring = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx: (x1 - x0) / 2 * aspect, ry: (y1 - y0) / 2, shape: this.shape };
        } else {          // no plate: a circle just round the sacred figure
          const R = 0.36 * (this.figSize || 0.86);
          ring = { cx: 0.5 + this.panelShift * 0.5, cy: 1 - (0.52 - (this.panelShiftY - this.topShift) * 0.5), rx: R, ry: R, shape: 1 };
        }
        this.gas.lines = this._ll ? this._ll.t : null;
        this.gas.feed(gdt, { hue: this.hue, sat: this.reactive ? this.sat : 0.3, level: gd.level, onset: gd.onset, punch: gd.punch, bright: gd.bright, bass: gd.bass, pc: gd.pc, chroma: gd.chroma, amt: this.gasAmt, style: this.gasStyle,
          cx: 0.5 + this.panelShift * 0.5, cy: 1 - (0.52 - (this.panelShiftY - this.topShift) * 0.5),
          ring });
        gd.onset = false;
        this.gas.step(gdt);
      }
      gl.bindVertexArray(this.vao);
    }

    // ---- draw: lazy-compiled sacred figures (1..24) & full-bleed Horizon Worlds (25..32)
    const kW = 1 - Math.exp(-2.8 * Math.max(dt, 0.001));
    for (let wi = 0; wi < 3; wi++) this._weather[wi] += (this.weather[wi] - this._weather[wi]) * kW;
    this.scenePulse = Math.max(0, this.scenePulse - dt * 0.55);
    this._starHover += (this.starHover - this._starHover) * (1 - Math.exp(-4.5 * Math.max(dt, 0.001)));
    this._day += (this.day - this._day) * (1 - Math.exp(-(this.dayRate || 3.6) * Math.max(dt, 0.001)));   // dayRate: a slower glide while the sky is changing by gesture
    const cx = 0.5 + this.panelShift * 0.5, cy = 0.52 - (this.panelShiftY - this.topShift) * 0.5;
    const fm = this._figMix, gMix = fm * fm * (3 - 2 * fm);
    const wa = 1 - gMix, wb = gMix;
    const fa = Math.round(this._figA), fb = Math.round(this._figB);
    const sfA = fa >= 1 && fa <= 24 && fa !== 6 && wa > 0.001 && this.figAmt > 0.001;
    const sfB = fb >= 1 && fb <= 24 && fb !== 6 && wb > 0.001 && this.figAmt > 0.001;
    const figW = (sfA ? wa : 0) + (sfB ? wb : 0);
    const goldW = (sfA && isGoldFigJs(fa) ? wa : 0) + (sfB && isGoldFigJs(fb) ? wb : 0);
    const neonW = (sfA && isNeonFigJs(fa) ? wa : 0) + (sfB && isNeonFigJs(fb) ? wb : 0);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vao);
    if (figW > 0.001) {
      if (!this._fig || this._fig.w !== W || this._fig.h !== H) {
        if (this._fig) { gl.deleteTexture(this._fig.t); gl.deleteFramebuffer(this._fig.f); }
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        this._fig = { t, f, w: W, h: H };
      }
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._fig.f); gl.viewport(0, 0, W, H);
      const drawFig = (id, weight) => {
        const fp = this._figProg(id); if (!fp) return;
        gl.useProgram(fp.p);
        const FU = fp.u;
        gl.uniform2f(FU.uRes, W, H); gl.uniform2f(FU.uCentre, cx, cy);
        gl.uniform1f(FU.uTime, this.time); gl.uniform1f(FU.uEnergy, this.energy);
        gl.uniform1f(FU.uBreath, this.breath); gl.uniform1f(FU.uMotion, this.motion);
        gl.uniform1f(FU.uFigSize, this.figSize); gl.uniform1f(FU.uWeight, weight);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (sfA && sfB) {
        drawFig(fa, wa);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        drawFig(fb, wb);
        gl.disable(gl.BLEND);
      } else {
        drawFig(sfA ? fa : fb, sfA ? wa : wb);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const hzA = fa >= 25 && wa > 0.001, hzB = fb >= 25 && wb > 0.001;
    const hzW = ((hzA ? wa : 0) + (hzB ? wb : 0)) * Math.min(1, Math.max(0, this.figAmt));
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (hzW > 0.001) {
      if (!this._hz || this._hz.w !== W || this._hz.h !== H) {
        if (this._hz) { gl.deleteTexture(this._hz.t); gl.deleteFramebuffer(this._hz.f); }
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        this._hz = { t, f, w: W, h: H };
      }
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._hz.f); gl.viewport(0, 0, W, H);
      const drawHz = (id) => {
        const hp = this._horizonProg(id); if (!hp) return;
        gl.useProgram(hp.p);
        const HU = hp.u;
        gl.uniform2f(HU.uRes, W, H);
        gl.uniform1f(HU.uTime, this.time); gl.uniform1f(HU.uEnergy, this.energy);
        gl.uniform1f(HU.uBreath, this.breath); gl.uniform1f(HU.uMotion, this.motion);
        gl.uniform1f(HU.uDay, this._day);
        if (!this.astroOverride && Date.now() - this._astroAt > 30000) { this._astro = computeAstro(); this._astroAt = Date.now(); }
        const ast = this.astroOverride || this._astro;
        const a1 = ast.v1 || ast, a2 = ast.v2 || [0.95, 0.0, 0.0, 0.0];
        if (HU.uAstro) gl.uniform4f(HU.uAstro, a1[0], a1[1], a1[2], a1[3]);
        if (HU.uAstro2) gl.uniform4f(HU.uAstro2, a2[0], a2[1], a2[2], a2[3]);
        if (HU.uWeather) gl.uniform4f(HU.uWeather, this._weather[0], this._weather[1], this._weather[2], this.scenePulse);
        if (HU.uStarHover) gl.uniform1f(HU.uStarHover, this._starHover);
        if (HU.uEvent) gl.uniform4f(HU.uEvent, this.skyEvent[0], this.skyEvent[1], this.skyEvent[2], this.skyEvent[3]);
        const sky = this.skyShow = skyTurn(this.time * this.motion, this.skyEvent, a2[1]);
        if (HU.uSky) gl.uniform4f(HU.uSky, sky.local, sky.santa, sky.starlink, sky.starship);
        if (HU.uSky2) gl.uniform4f(HU.uSky2, sky.star, sky.starSeed, sky.localN, 0);
        if (HU.uWishTap) gl.uniform4f(HU.uWishTap, this.wishTap[0], this.wishTap[1], this.wishTap[2], this.wishTap[3]);
        if (HU.uGeisha) {
          this._ensureGeishaTex();
          gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this._geishaTex);
          gl.uniform1i(HU.uGeisha, 6);
          if (HU.uGeishaReady) gl.uniform1f(HU.uGeishaReady, this._geishaReady);
          if (HU.uGeisha2 && this._geishaTex2) {
            gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this._geishaTex2);
            gl.uniform1i(HU.uGeisha2, 7);
            if (HU.uGeishaReady2) gl.uniform1f(HU.uGeishaReady2, this._geishaReady2 || 0);
          }
        }
        if (HU.uAtelierA) {
          const urlA = id === 32 ? 'img/cloud-vistas-day-2.jpg' : id === 33 ? 'img/kyoto-atelier.jpg' : id === 37 ? 'img/library-rain-frame.webp' : null;
          const rdyA = urlA ? this._ensureAtelierTex(urlA, 8) : 0;
          gl.uniform1i(HU.uAtelierA, 8);
          if (HU.uAtelierAReady) gl.uniform1f(HU.uAtelierAReady, rdyA);
        }
        if (HU.uAtelierB) {
          const urlB = id === 32 ? 'img/g800-frame.webp' : null;
          const rdyB = urlB ? this._ensureAtelierTex(urlB, 9) : 0;
          gl.uniform1i(HU.uAtelierB, 9);
          if (HU.uAtelierBReady) gl.uniform1f(HU.uAtelierBReady, rdyB);
        }
        if (HU.uMark) {
          const mk = HORIZON_MARK[id];
          const rdyM = mk ? this._ensureAtelierTex('img/svara-mark.png', 10) : 0;
          gl.uniform1i(HU.uMark, 10);
          if (HU.uMarkReady) gl.uniform1f(HU.uMarkReady, rdyM);
          if (HU.uMarkEnv) gl.uniform1f(HU.uMarkEnv, this._markEnv());
          if (HU.uMarkPos) gl.uniform4f(HU.uMarkPos, mk ? mk[0] : 0, mk ? mk[1] : 0, mk ? mk[2] : 0.3, mk ? mk[3] : 0);
          if (HU.uMarkTint) gl.uniform3f(HU.uMarkTint, mk ? mk[4] : 1, mk ? mk[5] : 1, mk ? mk[6] : 1);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (hzA && hzB) {
        drawHz(this._figA);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
        gl.blendColor(0, 0, 0, wb / (wa + wb));
        drawHz(this._figB);
        gl.disable(gl.BLEND);
      } else {
        drawHz(hzA ? this._figA : this._figB);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    // ---- draw: backdrop
    gl.useProgram(this.bgProg.p);
    const B = this.bgProg.u;
    gl.uniform2f(B.uRes, W, H);
    gl.uniform1f(B.uTime, this.time); gl.uniform1f(B.uEnergy, this.energy); gl.uniform1f(B.uBreath, this.breath);
    gl.uniform1f(B.uMotion, this.motion); gl.uniform1f(B.uHypno, this.hypno); gl.uniform1f(B.uSat, this.reactive ? this.sat : 0.3);
    gl.uniform3f(B.uHsvHue, this.hue, 0, 0);
    gl.uniform3f(B.uPetals, this._petA, this._petB, this._petMix * this._petMix * (3 - 2 * this._petMix));
    gl.uniform1f(B.uMandala, this.mandala); gl.uniform1f(B.uDay, this._day);
    gl.uniform1f(B.uFigW, figW);
    gl.uniform2f(B.uGeoStyle, goldW, neonW);
    if (figW > 0.001 && this._fig) { gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this._fig.t); gl.uniform1i(B.uFigTex, 5); }
    gl.uniform1f(B.uHorizonW, hzW);
    if (B.uG800) gl.uniform1f(B.uG800, (this._figA === 32 ? wa : 0) + (this._figB === 32 ? wb : 0));
    if (B.uHourglass) {
      gl.uniform4f(B.uHourglass, this.hourglass[0], this.hourglass[1], this.hourglass[2], this.hourglass[3]);
      if (B.uHgFil) {
        const hgRdy = this.hourglass[0] > 0.002 ? this._ensureAtelierTex('img/sandglass-filigree.jpg', 9) : 0;
        gl.uniform1i(B.uHgFil, 9);
        if (B.uHgFilReady) gl.uniform1f(B.uHgFilReady, hgRdy);
      }
    }
    if (hzW > 0.001 && this._hz) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this._hz.t); gl.uniform1i(B.uHorizon, 4); }
    gl.uniform1f(B.uGeoAmt, this.figAmt); gl.uniform1f(B.uFigSize, this.figSize); gl.uniform4f(B.uModes, this.modeA[0], this.modeA[1], this.modeB[0], this.modeB[1]); gl.uniform1f(B.uModeMix, this.blend); gl.uniform1f(B.uReson, this.resonance * (1 - pvs)); gl.uniform1f(B.uHero, 1 - pvs); gl.uniform1f(B.uStars, this.stars * (1 - this._day));
    gl.uniform2f(B.uCentre, cx, cy);
    gl.uniform1f(B.uGasAmt, gasOn ? this.gasAmt : 0);
    gl.uniform1f(B.uGasStyle, this.gasStyle); gl.uniform1f(B.uGasGain, this.gasGain || 3.0); gl.uniform1f(B.uPass, 0);
    const lightOn = gasOn && this.gasStyle > 0.5 && (this.lineLight ?? 1) > 0.001;
    gl.uniform1f(B.uLineLight, lightOn ? (this.lineLight ?? 1) : 0);
    if (gasOn) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.gas.texture); gl.uniform1i(B.uGas, 2); }
    if (lightOn) {                                   // pass 1: just the lines, a third of the size
      const lw = Math.max(64, Math.round(W / 3)), lh = Math.max(64, Math.round(H / 3));
      if (!this._ll || this._ll.w !== lw || this._ll.h !== lh) {
        if (this._ll) { gl.deleteTexture(this._ll.t); gl.deleteFramebuffer(this._ll.f); }
        const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, lw, lh, 0, gl.RGBA, gl.HALF_FLOAT, null);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        this._ll = { t, f, w: lw, h: lh };
      }
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null);      // the pass writes into the texture the sky later reads: unbind it, or the GPU sees a feedback loop
      gl.bindFramebuffer(gl.FRAMEBUFFER, this._ll.f); gl.viewport(0, 0, lw, lh);
      gl.uniform2f(B.uRes, lw, lh); gl.uniform1f(B.uPass, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.uniform2f(B.uRes, W, H); gl.uniform1f(B.uPass, 0);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this._ll.t); gl.uniform1i(B.uLines, 3);
    }
    gl.viewport(0, 0, W, H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ---- draw: plate (it grows out of the centre when shown, and is skipped entirely when away)
    if (pv < 0.01) { gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); return; }
    const sc = 0.08 + 0.92 * pvs;
    vp = M.mul(vp, new Float32Array([sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, sc, 0, 0, 0, 0, 1]));
    gl.useProgram(this.plateProg.p);
    const P = this.plateProg.u;
    gl.uniformMatrix4fv(P.uVP, false, vp);
    gl.uniform1f(P.uShape, this.shape); gl.uniform1f(P.uTime, this.time); gl.uniform1f(P.uGlass, this.glass);
    gl.uniform1f(P.uBezel, Math.min(1, this.breath * 0.9 + this.energy * 0.25));
    const hc = hsv2rgb(this.hue, 0.7, 1); gl.uniform3f(P.uAccent, hc[0], hc[1], hc[2]);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // ---- draw: grains (additive-ish)
    gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.grainProg.p);
    const G = this.grainProg.u;
    gl.uniformMatrix4fv(G.uVP, false, vp);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[0][this.cur]); gl.uniform1i(G.uS0, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[1][this.cur]); gl.uniform1i(G.uS1, 1);
    // H is already multiplied by dpr; avoid double-scaling grain size by dpr^2
    gl.uniform1f(G.uPointSize, Math.max(1.8, 2.9 * (H / 900)) * this.grain * (0.4 + 0.6 * pvs));
    gl.uniform3f(G.uTint, this.tint[0], this.tint[1], this.tint[2]);
    gl.drawArrays(gl.POINTS, 0, COUNT);

    // ---- draw: hopper
    const hp = this.hopperPos();
    if (hp) {
      const fade = Math.min(1, (pr.dur + 1.5 - pr.time) / 1.5, pr.time / 0.6);
      if (fade > 0) {
        gl.useProgram(this.flatProg.p);
        const F = this.flatProg.u;
        gl.uniformMatrix4fv(F.uVP, false, vp);
        gl.uniform3f(F.uPos, hp[0], 1.0, hp[1]);
        gl.uniform1f(F.uSize, 0.085);
        gl.uniform1f(F.uAlpha, 0.9 * fade);
        gl.bindVertexArray(this.coneVao);
        gl.drawArrays(gl.TRIANGLES, 0, this.coneVerts);
        gl.bindVertexArray(this.vao);
      }
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
  }
}

export class FallbackPlate {
  constructor(canvas) {
    let target = canvas;
    let ctx = target.getContext('2d');
    // If webgl2 already locked the original canvas (e.g. EXT_color_buffer_float failed), swap in a fresh canvas so 2D works
    if (!ctx && target.parentNode) {
      const fresh = target.cloneNode(false);
      target.parentNode.replaceChild(fresh, target);
      target = fresh;
      ctx = target.getContext('2d');
    }
    this.canvas = target;
    this.ctx = ctx;
    this.shape = 0; this.amp = 0; this.hue = 0.07; this.hueTarget = 0.07;
    this.energy = 0; this.breath = 0; this.sat = 0.8; this.motion = 1; this.hypno = 1;
    this.paused = false; this.mandala = 1; this.day = 0; this._day = 0;
    this.petalTarget = 12; this._petA = 12; this._petB = 12; this._petMix = 1;
    this.resonance = 0.6; this.glass = 0.6; this.figSize = 0.86;
    this.plateOn = false; this._plateVis = 0;
    this.figAmt = 1; this.stars = 0.6; this._figA = 1; this._figB = 1; this._figMix = 0;
    this.reactive = true; this.orbit = false; this.orbitSpeed = 0.05;
    this.yaw = 0; this.pitch = 1.5; this.dist = 4.2;
    this.panelShiftY = 0; this.panelShift = 0; this.topShift = 0;
    this.tint = [0.95, 0.74, 0.30]; this.grain = 1.0; this.tool = 'brush';
    this.modeA = [2, 5]; this.modeB = [2, 5]; this.blend = 1;
    this.shock = { x: 0, y: 0, age: 9, strength: 0 };
    this.cursor = { x: 0, y: 0, vx: 0, vy: 0, active: 0, radius: 0.055, lx: 0, ly: 0 };
    this.pour = { mode: 0, time: 0, dur: 20, active: false, dropH: 0.95, settle: 0, cmd: 0 };
    this.time = 0; this.frames = 0; this.isFallback = true;
    this.resize();
  }
  resize() {
    const maxDpr = this.lowPower ? 1.25 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = this.forceSize ? this.forceSize[0] : Math.max(2, Math.floor(this.canvas.clientWidth * dpr));
    const h = this.forceSize ? this.forceSize[1] : Math.max(2, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.dpr = dpr;
  }
  setFigure(i) { this._figA = this._figB; this._figB = i; this._figMix = 0; }
  scatter() { this.shock = { x: 0, y: 0, age: 0, strength: 0.8 }; }
  setShape(s) { this.shape = s; }
  setModeForHz(hz) { this._lastHz = hz; this.modeB = modeForHz(hz, this.shape); }
  setMode(m) { this.modeA = m.slice(); this.modeB = m.slice(); this.blend = 1; }
  strike(x = 0, y = 0, strength = 1) { this.shock = { x, y, age: 0, strength }; }
  startPour(mode, dur) { this.pour = { mode, time: 0, dur, active: true, dropH: 0.95, settle: 1, cmd: 0 }; }
  pourProgress() { return this.pour.active ? Math.min(1, this.pour.time / this.pour.dur) : 1; }
  isPouring() { return this.pour.active && this.pour.time < this.pour.dur; }
  pickPlate() { return null; }
  gasPoke() {} gasBurst() {}
  setCursor() {}
  frame(dt) {
    dt = Math.min(dt, 0.05);
    if (!this.paused) { this.time += dt; if (this.shock.age < 3) this.shock.age += dt; if (this.pour.active) { this.pour.time += dt; if (this.pour.time > this.pour.dur) this.pour.active = false; } }
    this.resize();
    const g = this.ctx; if (!g) return;
    const W = this.canvas.width, H = this.canvas.height;
    const target = this.reactive ? this.hueTarget : 0.09;
    let dh = target - this.hue; if (dh > 0.5) dh -= 1; if (dh < -0.5) dh += 1;
    this.hue = (this.hue + dh * Math.min(1, dt * 1.6) + 1) % 1;
    this._day += (this.day - this._day) * 0.08;
    const [r, gr, b] = hsv2rgb(this.hue, this._day > 0.5 ? 0.35 : 0.65, this._day > 0.5 ? 0.85 : 0.72);
    const R = Math.round(r * 255), G = Math.round(gr * 255), B = Math.round(b * 255);
    g.fillStyle = this._day > 0.5 ? '#f1e9d6' : '#07080b';
    g.fillRect(0, 0, W, H);
    const cx = W * (0.5 + this.panelShift * 0.5), cy = H * (0.48 - (this.panelShiftY - this.topShift) * 0.5);
    const base = Math.min(W, H) * 0.36 * this.figSize;
    const pulse = 1 + this.energy * 0.14 + this.breath * 0.08;
    const aura = g.createRadialGradient(cx, cy, base * 0.05, cx, cy, base * 1.45);
    aura.addColorStop(0, `rgba(${R},${G},${B},${this._day > 0.5 ? 0.22 : 0.30})`);
    aura.addColorStop(0.6, `rgba(${R},${G},${B},${this._day > 0.5 ? 0.08 : 0.10})`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = aura; g.fillRect(0, 0, W, H);
    g.save(); g.translate(cx, cy);
    const gold = this._day > 0.5 ? 'rgba(134,97,15,' : 'rgba(214,178,94,';
    const petals = Math.max(6, Math.round(this.petalTarget || 12));
    const rot = this.motion ? this.time * 0.08 : 0;
    g.rotate(rot);
    for (let k = 0; k < petals; k++) {
      const a = (k / petals) * Math.PI * 2;
      g.beginPath();
      g.ellipse(Math.cos(a) * base * 0.38 * pulse, Math.sin(a) * base * 0.38 * pulse, base * 0.36 * pulse, base * 0.15 * pulse, a, 0, Math.PI * 2);
      g.strokeStyle = gold + (0.28 + this.energy * 0.25) + ')';
      g.lineWidth = Math.max(1.2, this.dpr * 1.1);
      g.stroke();
    }
    for (let ring = 1; ring <= 4; ring++) {
      g.beginPath();
      g.arc(0, 0, base * (ring * 0.26) * pulse, 0, Math.PI * 2);
      g.strokeStyle = gold + (0.24 / ring + this.energy * 0.12) + ')';
      g.lineWidth = Math.max(1, this.dpr);
      g.stroke();
    }
    if (this.shock.age < 1.6) {
      const u = this.shock.age / 1.6;
      g.beginPath(); g.arc(0, 0, base * (0.15 + u * 1.25), 0, Math.PI * 2);
      g.strokeStyle = gold + ((1 - u) * 0.65 * this.shock.strength) + ')';
      g.lineWidth = Math.max(1.5, this.dpr * 2);
      g.stroke();
    }
    g.restore();
  }
}

export function hsv2rgb(h, s, v) {
  const k = (n) => { const x = (h * 6 + n) % 6; return v * (1 - s * Math.max(0, Math.min(x, 4 - x, 1))); };
  return [k(5), k(3), k(1)];
}
