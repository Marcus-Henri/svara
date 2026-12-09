shader_type canvas_item;
// Frequency-reactive studio backdrop: a deep tinted glow behind the plate, slow aurora
// veils and a vignette. Colours are muted jewel tones so the plate stays the star.

uniform vec3 glow_color : source_color = vec3(0.30, 0.20, 0.08);
uniform vec3 edge_color : source_color = vec3(0.015, 0.016, 0.022);
uniform vec3 veil_color : source_color = vec3(0.20, 0.12, 0.30);
uniform float energy = 0.0;
uniform float t = 0.0;
uniform vec2 centre = vec2(0.5, 0.52);
uniform float motion = 1.0;
uniform float breath = 0.0;      // 0..1 slow breathing pulse
uniform float hypno = 1.0;       // strength of the rings / mandala weave
uniform vec3 petals = vec3(12.0, 12.0, 1.0);   // lotus petal counts A, B and the crossfade between them
uniform float mandala = 1.0;     // strength of the lotus mandala
uniform float day = 0.0;         // 0 night, 1 daylight
uniform vec3 geo = vec3(1.0, 1.0, 0.0);   // sacred figure A, figure B, crossfade
uniform float geo_amt = 1.0;
uniform float stars_amt = 0.6;
uniform float hero = 1.0;                  // 1 when the plate is away: the figure is the hero
uniform vec4 modes = vec4(2.0, 5.0, 2.0, 5.0);   // the plate's two crossfading standing-wave modes
uniform float mode_mix = 0.0;
uniform float fig_size = 0.86;             // 0.86 fits the whole figure on screen
uniform float reson = 0.0;                 // cymatics living inside the figure
uniform sampler2D gas_tex : filter_linear, repeat_disable;   // coloured gas clouds (scripts/gas_clouds.gd)
uniform float gas_amt = 0.0;
uniform float gas_gain = 3.0;
uniform float line_pass = 0.0;               // 1: draw only the figure's lines (a small pass the smoke is emitted from and lit by)
uniform float line_light = 1.0;
uniform sampler2D lines_tex : filter_linear, repeat_disable;

float h21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float vnoise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}

mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(vec2(c, -s), vec2(s, c)); }
float segd(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
float glw(float d, float w) { float x = d / w; return exp(-x * x); }

// Flower of Life: nineteen circles on a hexagonal lattice. The outer ring unfolds and folds back over about two minutes,
// a wave of light runs out from the seed, and a bead of light circles every petal.
float flowerOfLife(vec2 d, float ph, float en, float br) {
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
}

// Metatron's Cube: thirteen circles, every centre joined to every other, inside a glowing ring.
float metatron(vec2 d, float ph, float en, float br) {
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
}

// Infinity: six filaments of light along a figure-eight, each wandering a little, with streaks that travel along them.
float infinityStreams(vec2 d, float ph, float en) {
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
    float tg = atan(p.y, abs(p.x));
    float flow = pow(0.5 + 0.5 * sin(tg * 8.0 - ph * 0.4 + fk * 1.1), 3.0);
    g += glw(dist, 0.0042) * (0.35 + 0.8 * flow) * (0.65 + 0.4 * en) + glw(dist, 0.03) * 0.06;
  }
  return g * 0.55;
}

// A corridor of light: square rings rush away to a bright centre, with points of light at every crossing.
float tunnelGrid(vec2 d, float ph, float en) {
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
}

// Gold filigree: a twelve-fold kaleidoscope folded through a lace-making iteration, with glitter on the threads.
float filigree(vec2 d, float ph, float en) {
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
}

// A lotus-petal ring: pointed arches, n of them, drawn as a thin glowing line.
float lotus(float n, float ang, float r, float base, float amp, float ph) {
  float p = abs(cos(n * ang * 0.5 + ph));
  float rp = base + amp * (1.0 - p);
  float dd = (r - rp) / (0.0042 + 0.0035 * (1.0 - p));
  return exp(-dd * dd);
}

// ---- Wave 1: Sacred Geometry ------------------------------------------------------------------------------------

// Seed of Life: one circle and the six that bloom around it, held inside a ring. The seven days of creation.
float seedOfLife(vec2 d, float ph, float en, float br) {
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
}

// Vesica Piscis: two circles, each passing through the other's centre. The almond between them is the doorway.
float vesicaPiscis(vec2 d, float ph, float en, float br) {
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
}

float triEdge(vec2 p, float apexY, float baseY, float hw) {
  vec2 A = vec2(0.0, apexY), B = vec2(-hw, baseY), C = vec2(hw, baseY);
  return min(segd(p, A, B), min(segd(p, B, C), segd(p, C, A)));
}

// Sri Yantra: nine interlocking triangles, four rising and five falling, round a single point; two rings of lotus petals and a gated square.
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
}

// The Bagua and the Yin Yang: eight trigrams of broken and unbroken line around the turning pair.
float baguaYinYang(vec2 d, float ph, float en, float br) {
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
  float tq = mod(a + 0.3926991, 6.2831853);
  float k = floor(tq / 0.7853982);
  float da = tq - k * 0.7853982 - 0.3926991;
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
}

// A waxing crescent or a waning one: a disc with a bite taken out of it. dir -1 opens left (the ")" waxing moon), +1 opens right.
float crescent(vec2 p, vec2 c, float R, float off, float dir) {
  vec2 c2 = c + vec2(dir * off, 0.0);
  float R2 = R * 0.86;
  float l1 = length(p - c), l2 = length(p - c2);
  float outside = smoothstep(R2 - 0.004, R2 + 0.004, l2);
  float inside = smoothstep(R + 0.004, R - 0.004, l1);
  float g = glw(l1 - R, 0.0034) * outside + glw(l2 - R2, 0.0034) * inside;
  g += 0.30 * outside * inside;
  return g;
}

// The Triple Moon: waxing, full and waning, held in a ring. Maiden, mother, crone.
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
}

// Girih: ten-pointed stars, nested and counter-turned, in the manner of the geometric tilework of Islamic architecture.
float girihStar(vec2 d, float ph, float en, float br) {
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
}

// ---- Wave 2: Christian contemplative --------------------------------------------------------------------------

float boxSd(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
float orEll(vec2 p, vec2 c, vec2 ab, float a) {
  vec2 u = vec2(cos(a), sin(a)); vec2 v = p - c;
  vec2 q = vec2(dot(v, u), dot(v, vec2(-u.y, u.x)));
  return (length(q / ab) - 1.0) * min(ab.x, ab.y);
}

// The Latin Cross: a cross of light with radiance from its heart, light running down the stem, held in a halo.
float latinCross(vec2 d, float ph, float en, float br) {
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
}

// The Ichthys: two arcs that make a fish, with ripples spreading from it as from a still pond.
float ichthys(vec2 d, float ph, float en, float br) {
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
}

// The Dove: wings of light-feathers rising and falling, an olive branch in the beak, glory behind.
float dove(vec2 d, float ph, float en, float br) {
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
}

// Chi-Rho: the first two letters of Christ, X and P, in a ring, with alpha and omega beside them.
float chiRho(vec2 d, float ph, float en, float br) {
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
}

vec2 trefoil(float tt) { return vec2(sin(tt) + 2.0 * sin(2.0 * tt), -(cos(tt) - 2.0 * cos(2.0 * tt))); }

// The Triquetra: one unbroken line woven over and under itself, three times, in a ring. The Trinity knot.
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
}

// A Gothic rose window: twelve lancets round a flower of twelve petals, in rings of stone. The panes take turns to glow.
float roseWindow(vec2 d, float ph, float en, float br) {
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
}

// ---- Wave 3: the far future, drawn in neon ---------------------------------------------------------------------

// distance to an ellipse-plane ring: a circle of radius rr in a plane seen at a slant (y squashed by k)
float slantRing(vec2 p, float rr, float k) {
  vec2 q = vec2(p.x, p.y / k);
  float rq = length(q);
  return abs(rq - rr) * rq / max(length(vec2(q.x, q.y / k)), 0.0001);
}

// Event Horizon: a black hole. A dark shadow inside a thin photon ring; the accretion disk crosses in front of it
// and, bent by gravity, arches over the top; bright knots stream round the disk, brighter on the side turning towards us.
float eventHorizon(vec2 d, float ph, float en, float br) {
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
}

// Spiral Galaxy: two arms on a logarithmic spiral, seen at a slant, turning very slowly, with stars caught in the arms.
float spiralGalaxy(vec2 d, float ph, float en, float br) {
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
}

// Rain City: towers in the rain seen through a round window, lit windows coming and going, a second skyline in the haze
// behind, the street glowing at their feet, and a pale moon.
float rainCity(vec2 d, float ph, float en, float br) {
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
}

// Neon Horizon: a banded sun going down behind low mountains, and a grid of light running out to meet it.
float neonHorizon(vec2 d, float ph, float en, float br) {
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
}

// Orbital Station: a great wheel turning in the dark, its spokes and lit windows going round, above the edge of a planet.
float orbitalStation(vec2 d, float ph, float en, float br) {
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
}

// Hyperspace: stars drawn out into lines, streaming past from a bright point far ahead. Slow, like drifting.
float hyperspace(vec2 d, float ph, float en, float br) {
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
}

bool isNeonFig(float f) { return f > 18.5; }

bool isGoldFig(float f) { return (f > 3.5 && f < 5.5) || (f > 8.5 && f < 9.5) || (f > 11.5 && f < 13.5) || (f > 15.5 && f < 16.5); }

float figure(float i, vec2 d, float ph, float en, float br) {
  if (i < 0.5) return 0.0;
  if (i < 1.5) return flowerOfLife(d, ph, en, br);
  if (i < 2.5) return metatron(d, ph, en, br);
  if (i < 3.5) return infinityStreams(d, ph, en);
  if (i < 4.5) return tunnelGrid(d, ph, en);
  if (i < 5.5) return filigree(d, ph, en);
  if (i < 6.5) return 0.0;
  if (i < 7.5) return seedOfLife(d, ph, en, br);
  if (i < 8.5) return vesicaPiscis(d, ph, en, br);
  if (i < 9.5) return sriYantra(d, ph, en, br);
  if (i < 10.5) return baguaYinYang(d, ph, en, br);
  if (i < 11.5) return tripleMoon(d, ph, en, br);
  if (i < 12.5) return girihStar(d, ph, en, br);
  if (i < 13.5) return latinCross(d, ph, en, br);
  if (i < 14.5) return ichthys(d, ph, en, br);
  if (i < 15.5) return dove(d, ph, en, br);
  if (i < 16.5) return chiRho(d, ph, en, br);
  if (i < 17.5) return triquetra(d, ph, en, br);
  if (i < 18.5) return roseWindow(d, ph, en, br);
  if (i < 19.5) return eventHorizon(d, ph, en, br);
  if (i < 20.5) return spiralGalaxy(d, ph, en, br);
  if (i < 21.5) return rainCity(d, ph, en, br);
  if (i < 22.5) return neonHorizon(d, ph, en, br);
  if (i < 23.5) return orbitalStation(d, ph, en, br);
  return hyperspace(d, ph, en, br);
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

float res_field(vec2 q, vec2 md) {
	vec2 u = q * 0.5 + 0.5;
	const float RPI = 3.14159265;
	return cos(md.x * RPI * u.x) * cos(md.y * RPI * u.y) - cos(md.y * RPI * u.x) * cos(md.x * RPI * u.y);
}


float fbm2(vec2 p) { return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 - 1.9); }
vec2 ghash(vec2 p) { p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1.0 + 2.0 * fract(sin(p) * 43758.5453); }
float gnoise(vec2 p) {
	vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
	return mix(mix(dot(ghash(i), f), dot(ghash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
			   mix(dot(ghash(i + vec2(0, 1)), f - vec2(0, 1)), dot(ghash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
// Coloured smoke: the dye is the smoke's density and its colour is the colour of the sound that made it. Drawn the way smoke
// looks in a dark room: translucent, brightest where it is dense, with a soft glow along the edges of every wisp and curl.
// (The same as the web edition's gasCloud; uv here runs y down, the lighting works y up.)
float gdens(vec2 p) { vec3 d = texture(gas_tex, p).rgb; return clamp(max(d.r, max(d.g, d.b)) * gas_gain, 0.0, 2.0); }
vec4 gasCloud(vec2 uv, float aspect, float res_y, vec3 line_light_c) {
	float tm = t * 0.02 * motion, e = 4.0 / res_y;
	vec2 q = vec2(uv.x * aspect, 1.0 - uv.y);
	vec2 w = 0.0022 * vec2(gnoise(q * 9.0 + tm), gnoise(q * 9.0 - tm + 7.0)) + 0.0010 * vec2(gnoise(q * 24.0 - tm * 2.0), gnoise(q * 24.0 + tm * 2.0 + 3.0));
	vec2 p0 = uv + vec2(w.x, -w.y), ex = vec2(e / aspect, 0.0), ey = vec2(0.0, e);
	vec3 c0 = texture(gas_tex, p0).rgb * gas_gain;
	float d0 = max(c0.r, max(c0.g, c0.b));
	vec2 g = vec2(gdens(p0 + ex) - gdens(p0 - ex), -(gdens(p0 + ey) - gdens(p0 - ey))) / (2.0 * e);
	vec3 N = normalize(vec3(-g * 0.05, 1.0));
	float a = 0.80 * (1.0 - exp(-pow(d0, 1.5) * 1.8));
	vec3 S = normalize(vec3(-0.6, -0.4, 0.7));
	float lit = clamp(dot(N, S), 0.0, 1.0);
	vec3 chroma = c0 / max(d0, 0.001);
	chroma = clamp(mix(vec3(dot(chroma, vec3(0.333))), chroma, 1.3), 0.0, 1.0);
	vec3 c = chroma * (0.62 + 0.30 * lit) * (0.55 + 0.60 * smoothstep(0.0, 1.0, d0)) * 1.3;
	float edge = clamp(length(g) * 0.030, 0.0, 1.0);
	c += (chroma * 0.5 + 0.5) * edge * 0.18;
	c += line_light_c * 0.5 * (1.0 - smoothstep(0.0, 0.8, d0));
	return vec4(c * a, a);
}

void fragment() {
	vec2 uv = UV;
	float aspect = SCREEN_PIXEL_SIZE.y / SCREEN_PIXEL_SIZE.x;
	vec2 d = (uv - centre) * vec2(aspect, 1.0) * 1.0;
	float r = length(d);
	float tt = t * 0.06 * motion;

	float halo = exp(-r * r * 3.6);
	float wide = exp(-r * 1.4);
	// Slow curtains of light drifting behind the plate
	float n1 = vnoise(vec2(uv.x * 2.2 + tt, uv.y * 1.3 - tt * 0.7));
	float n2 = vnoise(vec2(uv.x * 4.1 - tt * 1.3, uv.y * 2.4 + tt));
	float curtain = smoothstep(0.35, 0.85, n1 * 0.65 + n2 * 0.35) * (1.0 - uv.y * 0.55);

	// Hypnotic layer: slow rings radiating from the plate and a soft 12-fold mandala weave,
	// both breathing together. Subtle by design: they sit behind the plate.
	float ang = atan(d.y, d.x);
	float ph = t * motion;
	float rings = 0.5 + 0.5 * sin(r * 22.0 - ph * 0.42 + 0.35 * sin(ang * 6.0 + ph * 0.07));
	rings = pow(rings, 7.0);
	float rings2 = 0.5 + 0.5 * sin(r * 9.0 - ph * 0.17);
	rings2 = pow(rings2, 4.0);
	float weave = 0.5 + 0.5 * cos(ang * 12.0 + r * 7.0 - ph * 0.09);
	weave *= 0.5 + 0.5 * sin(ang * 5.0 - r * 11.0 + ph * 0.06);
	float breathe = 0.82 + 0.18 * sin(ph * 0.45) + 0.35 * breath;
	float hyp = (rings * 0.20 + rings2 * 0.11 + weave * 0.13) * exp(-r * 1.6) * smoothstep(0.12, 0.30, r) * breathe * hypno;

	// Petal-count mandala: the lotus of the sounding chakra, crossfaded when it changes
	float a_rot = ang + ph * 0.012;
	float ma = lotus(petals.x, a_rot, r, 0.405, 0.075, 0.0) + 0.55 * lotus(petals.x, a_rot, r, 0.47, 0.06, 1.5708) + 0.30 * lotus(petals.x, a_rot, r, 0.34, 0.035, 0.0);
	float mb = lotus(petals.y, a_rot, r, 0.405, 0.075, 0.0) + 0.55 * lotus(petals.y, a_rot, r, 0.47, 0.06, 1.5708) + 0.30 * lotus(petals.y, a_rot, r, 0.34, 0.035, 0.0);
	float petal = mix(ma, mb, petals.z) * (0.55 + 0.30 * sin(ph * 0.33) + 0.5 * breath) * mandala;

	// Sacred figures (crossfading from one to the next) and the starfield
	vec2 dg = d / max(fig_size, 0.2);
	float fig = 0.0;
	float gold = 0.0;
	float neon = 0.0;
	if (geo_amt > 0.001) {
		float wa = 1.0 - geo.z;
		float wb = geo.z;
		if (wa > 0.001) { fig += figure(geo.x, dg, ph, energy, breath) * wa; }
		if (wb > 0.001) { fig += figure(geo.y, dg, ph, energy, breath) * wb; }
		gold = (isGoldFig(geo.x) ? wa : 0.0) + (isGoldFig(geo.y) ? wb : 0.0);
		neon = (isNeonFig(geo.x) ? wa : 0.0) + (isNeonFig(geo.y) ? wb : 0.0);
		fig *= geo_amt * (1.0 + 0.4 * hero);
	}
	// cymatics inside the figure: lines glow where the standing wave is still (the nodal lines, where sand gathers)
	float sand_ln = 0.0;
	if (reson > 0.001) {
		vec2 q = dg / 0.54;
		float f = mix(res_field(q, modes.xy), res_field(q, modes.zw), mode_mix) * (0.85 + 0.15 * sin(ph * 0.5 + breath));
		float nod = exp(-abs(f) * 3.4);
		float msk = smoothstep(1.1, 0.88, length(q));
		fig *= mix(1.0, 0.22 + 1.7 * nod, clamp(reson, 0.0, 1.0) * msk);
		sand_ln = pow(nod, 3.0) * msk * reson * (0.55 + 0.9 * h21(floor(d * 380.0) + floor(ph * 1.5)));
	}
	float stars = (stars_amt > 0.001 && line_pass < 0.5) ? starfield(uv, aspect, ph) * stars_amt : 0.0;

	vec3 col = edge_color;
	col += veil_color * petal * (0.20 + 0.35 * energy);
	col += veil_color * hyp * (1.0 + 1.4 * energy);
	col += glow_color * (halo * (0.85 + 0.9 * energy) + wide * 0.22);
	col += veil_color * curtain * (0.16 + 0.22 * energy) * wide;
	// A breath of light at the horizon line
	col += glow_color * 0.10 * exp(-abs(uv.y - 0.78) * 9.0) * (0.6 + energy);
	vec3 line_col = mix(mix(veil_color * 1.5 + vec3(0.05), vec3(1.0), 0.35), vec3(1.0, 0.778, 0.4), gold * 0.88);
	// the far-future figures glow in neon: cyan low down, magenta high up
	vec3 neon_col = mix(vec3(0.22, 0.92, 1.0), vec3(1.0, 0.30, 0.82), smoothstep(0.22, -0.3, dg.y));
	line_col = mix(line_col, neon_col * 1.1, neon);
	vec3 lp_col = line_col * fig * (0.42 + 0.55 * energy) + veil_color * (petal * 0.9 + hyp * 1.6) * (0.5 + 0.6 * energy);   // the small pass that only draws the lines
	// Smoke: translucent coloured smoke over a slightly deeper dusk sky, lit by the figure's lines
	vec3 gas = vec3(0.0);
	if (gas_amt > 0.001 && line_pass < 0.5) {
		float res_y = 1.0 / SCREEN_PIXEL_SIZE.y;
		vec3 ll = vec3(0.0);
		if (line_light > 0.001) {                                  // a soft blur of the small line pass: two rings of taps
			for (int k = 0; k < 8; k++) {
				float ka = 0.7854 * float(k);
				vec2 dv = vec2(cos(ka) / aspect, sin(ka));
				ll += texture(lines_tex, uv + dv * 0.012).rgb * 0.7 + texture(lines_tex, uv + dv * 0.034).rgb * 0.5;
			}
			ll = (ll + texture(lines_tex, uv).rgb * 2.0) * line_light * 0.20;
		}
		vec4 cl = gasCloud(uv, aspect, res_y, ll);
		float ga = min(gas_amt, 1.0), edge_fade = 1.0 - 0.25 * smoothstep(0.6, 1.2, r);
		vec2 suv = vec2(uv.x, 1.0 - uv.y);
		vec3 sky = mix(vec3(0.07, 0.06, 0.20), vec3(0.50, 0.20, 0.30), pow(1.0 - suv.y, 2.4));
		vec2 sp = (suv - vec2(0.02, 0.10)) * vec2(aspect, 1.0);
		sky += vec3(1.0, 0.52, 0.26) * 0.55 * exp(-length(sp) * 2.4) + vec3(1.0, 0.80, 0.55) * 0.35 * exp(-length(sp) * 7.0);
		col = mix(col, sky * 0.20 + col * 0.35, 0.25 * ga);
		col += ll * 0.30 * (1.0 - cl.a);
		col = col * (1.0 - cl.a * ga * 0.88 * edge_fade) + cl.rgb * gas_amt * edge_fade;
		gas = cl.rgb * gas_amt;
	}
	col += line_col * fig * (0.42 + 0.55 * energy);
	col += vec3(0.85, 0.9, 1.0) * stars * (0.8 + 0.4 * energy);
	col += vec3(1.0, 0.8, 0.45) * sand_ln * (0.10 + 0.22 * energy);
	// Vignette
	col *= 1.0 - smoothstep(0.45, 1.05, r) * 0.55;
	// Daylight: warm paper with the same figures drawn as soft ink
	vec3 paper = vec3(0.955, 0.925, 0.855);
	vec3 tint = clamp(glow_color * 3.8, 0.0, 1.0);
	vec3 day_col = mix(paper, tint, 0.20 * halo + 0.12 * wide);
	day_col -= (vec3(1.0) - clamp(veil_color * 1.7, 0.0, 1.0)) * (petal * (0.20 + 0.25 * energy) + hyp * 0.75) * 0.6;
	day_col -= (vec3(1.0) - clamp(veil_color * 1.7, 0.0, 1.0)) * (fig * 0.34 + sand_ln * 0.07);
	day_col *= 1.0 - smoothstep(0.55, 1.1, r) * 0.10;
	// by day the clouds are a watercolour wash, tinting the paper toward their colour
	float gl2 = max(gas.r, max(gas.g, gas.b));
	if (gl2 > 0.0005) { day_col *= mix(vec3(1.0), vec3(0.62) + 0.38 * gas / gl2, clamp(gl2 * 1.6, 0.0, 0.55)); }
	col = mix(col, day_col, day);
	// Fine film grain prevents banding in the dark gradients
	col += (h21(uv * 1733.0 + fract(t)) - 0.5) * 0.012;
	COLOR = vec4(max(col, vec3(0.0)), 1.0);
	if (line_pass > 0.5) { COLOR = vec4(lp_col, 1.0); }
}
