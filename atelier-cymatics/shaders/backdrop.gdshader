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
uniform vec4 astro = vec4(0.054, 0.25, 0.0, -0.15); // x=moonPhase, y=dayCoVis, z=sunOff, w=moonOff
uniform vec4 astro2 = vec4(0.94, 1.0, 0.0, 0.0); // x=yearFrac, y=meteorAmt, z=fullMoonHalo, w=solsticeTint
uniform vec4 weather = vec4(0.0, 0.0, 0.0, 0.0);
uniform float star_hover = 0.0;
uniform vec4 sky_event = vec4(0.0, 0.0, 0.0, 0.0);
uniform vec4 wish_tap = vec4(0.5, 0.3, 99.0, 0.0);
uniform vec4 hourglass = vec4(0.0, 0.0, 0.0, 0.0); // x=opacity, y=progress, z=style, w=flipAngle
uniform sampler2D geisha_tex : filter_linear, repeat_disable;
uniform float geisha_ready = 0.0;
uniform sampler2D geisha_tex2 : filter_linear, repeat_disable;
uniform float geisha_ready2 = 0.0;
uniform sampler2D g800_frame_tex : filter_linear, repeat_disable;
uniform float g800_frame_ready = 0.0;
uniform sampler2D cloud_vistas_tex : filter_linear, repeat_disable;
uniform float cloud_vistas_ready = 0.0;
uniform sampler2D kyoto_atelier_tex : filter_linear, repeat_disable;
uniform float kyoto_atelier_ready = 0.0;
uniform sampler2D library_frame_tex : filter_linear, repeat_disable;
uniform float library_frame_ready = 0.0;
uniform sampler2D hg_filigree_tex : filter_linear, repeat_disable;
uniform float hg_filigree_ready = 0.0;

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
float fbm2(vec2 p) { return 0.55 * vnoise(p) + 0.30 * vnoise(p * 2.1 + 3.7) + 0.15 * vnoise(p * 4.3 - 1.9); }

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

bool isNeonFig(float f) { return f > 18.5 && f < 24.5; }

bool isGoldFig(float f) { return (f > 3.5 && f < 5.5) || (f > 8.5 && f < 9.5) || (f > 11.5 && f < 13.5) || (f > 15.5 && f < 16.5); }

bool isHorizonFig(float f) { return f > 24.5; }

// ---------- Full-bleed Horizon Worlds (25 Night Runway, 26 Midnight Skyline, 27 2049 Rain) ----------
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
// Living SVARA Geisha Hologram sampler: slow head-turn to look at you & smile + graceful fan waft + Spinner wake ripple!
vec3 sampleLivingGeisha(vec2 huv, float ph, float pulse, float spDist, float wakeOn, out float fanMask, out vec2 outUv) {
	float hu = huv.x; float hv = huv.y;
	fanMask = smoothstep(0.51, 0.62, hv) * smoothstep(0.98, 0.85, hv) * smoothstep(0.02, 0.15, hu) * smoothstep(0.97, 0.80, hu);
	vec2 gUv = huv;
	float fanAng = 0.115 * (sin(ph * 0.56) + 0.22 * sin(ph * 1.12));
	vec2 pivot = vec2(0.42, 0.85);
	gUv = pivot + rot2(fanAng * fanMask) * (gUv - pivot);
	gUv.y += 0.0075 * cos(ph * 0.56) * fanMask;
	gUv.x += 0.0028 * sin(ph * 0.28 + hv * 2.4);
	gUv.y += 0.0040 * cos(ph * 0.22);
	if (wakeOn > 0.01 && spDist < 0.16) {
		gUv.x += sin(spDist * 135.0 - ph * 11.0) * exp(-spDist * 18.0) * 0.020 * wakeOn;
		gUv.y += cos(spDist * 110.0 - ph * 9.0) * exp(-spDist * 20.0) * 0.008 * wakeOn;
	}
	outUv = clamp(gUv, 0.002, 0.998);
	float turnCyc = fract(ph / 22.0 + 0.16);
	float gazeW = clamp(smoothstep(0.24, 0.44, turnCyc) * smoothstep(0.92, 0.72, turnCyc) + pulse * 0.85, 0.0, 1.0);
	float headM = smoothstep(0.56, 0.32, hv);
	vec2 uvA = clamp(outUv + vec2(-0.012 * gazeW * headM, 0.0), 0.002, 0.998);
	vec2 uvB = clamp(outUv + vec2( 0.012 * (1.0 - gazeW) * headM, 0.0), 0.002, 0.998);
	vec3 pA = texture(geisha_tex, uvA).rgb;
	vec3 pB = geisha_ready2 > 0.5 ? texture(geisha_tex2, uvB).rgb : pA;
	vec3 portrait = mix(pA, pB, gazeW * geisha_ready2);
	float bCyc = fract(ph / 18.0);
	float blinkAmt = smoothstep(0.955, 0.975, bCyc) * smoothstep(0.998, 0.978, bCyc);
	if (blinkAmt > 0.001 && geisha_ready > 0.5) {
		vec2 eL = mix(vec2(0.365, 0.342), vec2(0.400, 0.336), gazeW);
		vec2 eR = mix(vec2(0.465, 0.338), vec2(0.548, 0.328), gazeW);
		float eyeL = exp(-dot((huv - eL) * vec2(1.0, 2.8), (huv - eL) * vec2(1.0, 2.8)) / 0.0012);
		float eyeR = exp(-dot((huv - eR) * vec2(1.0, 2.8), (huv - eR) * vec2(1.0, 2.8)) / 0.0015);
		portrait = mix(portrait, vec3(0.76, 0.70, 0.64), clamp(eyeL + eyeR, 0.0, 1.0) * blinkAmt * 0.60);
	}
	return portrait;
}

vec3 specialSkyEvents(vec2 uv, float aspect, float ph, float dayAmt, vec4 ev) {
	vec3 outCol = vec3(0.0);
	float nightVis = 1.0 - smoothstep(0.30, 0.72, dayAmt);
	if (nightVis < 0.01) return outCol;

	if (ev.x > 0.01 && uv.y < 0.56) {
		float cyc = fract(ph * 0.026 + 0.32);
		float fade = smoothstep(0.0, 0.07, cyc) * smoothstep(1.0, 0.90, cyc);
		float sx = mix(1.06, -0.14, cyc);
		float sy = 0.21 + 0.030 * sin(cyc * 6.28318) - 0.022 * cyc;
		vec2 dp = (uv - vec2(sx, sy)) * vec2(aspect, 1.0) * 0.78;
		if (dp.x > 0.0 && dp.x < 0.26) {
			float trailY = dp.y - 0.008 * sin(dp.x * 38.0 - ph * 3.0);
			float dust = exp(-pow(trailY / (0.0045 + dp.x * 0.028), 2.0)) * exp(-dp.x * 9.5);
			float sparkle = smoothstep(0.52, 0.95, h21(floor(vec2(dp.x * 180.0 - ph * 12.0, trailY * 220.0))));
			outCol += vec3(1.0, 0.86, 0.48) * dust * (0.38 + 0.72 * sparkle) * fade * ev.x * nightVis;
		}
		float sleighBody = exp(-pow((dp.x - 0.044) / 0.019, 2.0)) * exp(-pow((dp.y + 0.002) / 0.0072, 2.0));
		float santaCap = exp(-dot(dp - vec2(0.046, -0.012), dp - vec2(0.046, -0.012)) / 0.000034);
		float runner = exp(-pow((dp.x - 0.044) / 0.025, 2.0)) * exp(-pow((dp.y - 0.0065) / 0.0020, 2.0));
		outCol += (vec3(1.0, 0.84, 0.50) * (sleighBody * 0.95 + runner * 1.2) + vec3(0.98, 0.24, 0.20) * santaCap * 1.3) * fade * ev.x * nightVis;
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
		float rGal = 0.0032 * sin(ph * 4.5 + 5.0);
		vec2 dRud = dp - vec2(-0.079, -0.006 + rGal);
		float rudCore = exp(-dot(dRud, dRud) / 0.000018) * 2.1;
		float rudHalo = exp(-dot(dRud, dRud) / 0.00032) * 0.82 * (0.82 + 0.18 * sin(ph * 2.2));
		outCol += vec3(1.0, 0.20, 0.16) * (rudCore + rudHalo) * fade * ev.x * nightVis;
	}

	if (ev.y > 0.01 && uv.y < 0.62) {
		float nyStr = min(ev.y, 1.0);
		for (int b = 0; b < 6; b++) {
			if (b >= 3 && ev.y < 1.5) break;
			float fb = float(b);
			float period = 7.4 + fb * 1.9;
			float slot = floor(ph / period + fb * 0.29);
			float lt = fract(ph / period + fb * 0.29);
			if (lt < 0.88) {
				float hx = h21(vec2(slot, 13.7 + fb * 5.1));
				float hy = h21(vec2(slot, 27.3 + fb * 3.7));
				vec2 ctr = vec2(0.14 + hx * 0.72, 0.12 + hy * 0.28);
				vec2 dp = (uv - ctr) * vec2(aspect, 1.0);
				float grow = 1.0 - exp(-lt * 4.2);
				dp.y -= lt * lt * 0.048;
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
	if (wish_tap.w > 0.5 && wish_tap.w < 1.5 && wish_tap.z > 0.0 && wish_tap.z < 4.6) {
		float lt = wish_tap.z / 4.6;
		vec2 dp = (uv - wish_tap.xy) * vec2(aspect, 1.0);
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

	if (ev.z > 0.01 && uv.y < 0.58) {
		float cyc = fract(ph * 0.0185 + 0.42);
		float passFade = smoothstep(0.0, 0.08, cyc) * smoothstep(1.0, 0.86, cyc);
		vec2 p0 = vec2(-0.18, 0.42);
		vec2 p1 = vec2(1.18, 0.08);
		vec2 dir = normalize(p1 - p0);
		float trainHead = mix(-0.12, 1.35, cyc);
		for (int s = 0; s < 14; s++) {
			float fs = float(s);
			float along = trainHead - fs * 0.024;
			if (along > 0.0 && along < 1.35) {
				vec2 satPos = p0 + dir * along;
				float shadow = smoothstep(1.12, 0.78, satPos.x) * smoothstep(-0.04, 0.12, satPos.x);
				vec2 ds = (uv - satPos) * vec2(aspect, 1.0);
				float core = exp(-dot(ds, ds) / 0.0000075);
				float halo = exp(-dot(ds, ds) / 0.000060) * 0.38;
				float glint = 0.82 + 0.18 * sin(ph * 1.6 + fs * 0.9);
				outCol += vec3(0.95, 0.97, 1.0) * (core * 1.45 + halo) * shadow * glint * passFade * ev.z * nightVis;
			}
		}
	}

	if (ev.w > 0.01 && uv.y < 0.72) {
		float cyc = fract(ph * 0.0155 + 0.28);
		if (cyc < 0.86) {
			float u = cyc / 0.86;
			float fade = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.85, u);
			float rx = 0.22 + pow(u, 1.72) * 0.56;
			float ry = 0.62 - pow(u, 0.78) * 0.46;
			float rx2 = 0.22 + pow(min(u + 0.02, 1.0), 1.72) * 0.56;
			float ry2 = 0.62 - pow(min(u + 0.02, 1.0), 0.78) * 0.46;
			vec2 vel = normalize(vec2((rx2 - rx) * aspect, ry2 - ry));
			vec2 dp = (uv - vec2(rx, ry)) * vec2(aspect, 1.0);
			float along = dot(dp, -vel);
			float perp = abs(dp.x * vel.y - dp.y * vel.x);
			float engine = exp(-dot(dp, dp) / 0.000030) * 2.0 + exp(-dot(dp, dp) / 0.00028) * 0.65;
			outCol += vec3(1.0, 0.86, 0.54) * engine * fade * ev.w * nightVis;
			if (along > 0.0 && along < 0.58) {
				float aFade = smoothstep(0.0, 0.016, along) * smoothstep(0.58, 0.18, along);
				float plumeW = 0.0028 + along * (0.042 + 0.14 * smoothstep(0.26, 0.88, u));
				float plume = exp(-pow(perp / plumeW, 2.0)) * exp(-along * (9.2 - 3.8 * u)) * aFade;
				float jellyAmt = smoothstep(0.22, 0.74, u);
				float jW = 0.014 + pow(along, 0.82) * 0.26;
				float jelly = exp(-pow(perp / jW, 2.0)) * exp(-along * 5.6) * smoothstep(0.0, 0.04, along) * smoothstep(0.56, 0.16, along) * jellyAmt;
				vec3 pCol = mix(vec3(1.0, 0.74, 0.36), vec3(0.76, 0.88, 1.0), clamp(along * 4.2 + jellyAmt * 0.45, 0.0, 1.0));
				outCol += (pCol * plume * 0.95 + vec3(0.56, 0.80, 1.0) * jelly * 0.48) * fade * ev.w * nightVis;
			}
			if (u > 0.41 && u < 0.53) {
				float hsU = (u - 0.41) / 0.12;
				float hsR = length(dp);
				float ringR = hsU * 0.062;
				float ringW = 0.0035 + hsU * 0.004;
				float hsRing = exp(-pow((hsR - ringR) / ringW, 2.0)) * smoothstep(0.0, 0.15, hsU) * smoothstep(1.0, 0.25, hsU);
				float hsCore = exp(-hsR * hsR / 0.00028) * exp(-hsU * 4.5);
				outCol += mix(vec3(0.42, 0.82, 1.0), vec3(1.0, 0.86, 0.52), 0.45) * (hsRing * 1.15 + hsCore * 0.95) * fade * ev.w * nightVis;
			}
			if (u < 0.26) {
				vec2 padD = (uv - vec2(0.22, 0.63)) * vec2(aspect, 1.0);
				float padGlow = exp(-dot(padD, padD) / 0.0050) * (1.0 - u / 0.26);
				outCol += vec3(1.0, 0.66, 0.28) * padGlow * 0.72 * ev.w * nightVis;
			}
		}
		if (cyc > 0.44 && cyc < 0.96) {
			float bU = (cyc - 0.44) / 0.52;
			float bFade = smoothstep(0.0, 0.08, bU) * smoothstep(1.0, 0.94, bU);
			float bx = mix(0.36, 0.22, pow(bU, 0.88)) + 0.025 * sin(bU * 3.14159);
			float by = mix(0.37, 0.625, pow(bU, 1.18));
			vec2 bdp = (uv - vec2(bx, by)) * vec2(aspect, 1.0);
			float bPin = exp(-dot(bdp, bdp) / 0.000012) * 1.35;
			outCol += vec3(0.92, 0.95, 1.0) * bPin * bFade * ev.w * nightVis;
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

vec3 celestialSky(vec2 uv, float aspect, float dayAmt, vec2 moonUv, vec2 sunUv, float moonRad, float strength) {
	float phase = astro.x;
	float dayCoVis = astro.y;
	vec2 mp = (uv - moonUv) * vec2(aspect, 1.0);
	float moonVis = mix(1.0, dayCoVis * 0.88, dayAmt);
	vec3 c = realMoon(mp, moonRad, phase, dayAmt) * moonVis * strength;
	if (dayAmt > 0.005) {
		vec2 sp = (uv - sunUv) * vec2(aspect, 1.0);
		float sd = length(sp);
		float sunDisk = smoothstep(0.032, 0.025, sd);
		float sunHalo = exp(-sd * 6.5) * 0.42 + exp(-sd * 2.0) * 0.18;
		c += (vec3(1.0, 0.97, 0.88) * sunDisk * 0.92 + vec3(1.0, 0.86, 0.62) * sunHalo) * dayAmt * strength;
	}
	c += specialSkyEvents(uv, aspect, t * motion, dayAmt, sky_event) * strength;
	return c;
}


// Subtle real seasonal night-sky constellation based on current time of year (astro2.x = dayOfYear / 365.25)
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
  if (dayAmt > 0.45 || uv.y > 0.52) return vec3(0.0);
  float period = mix(48.0, 16.0, clamp(showerAmt, 0.0, 1.0));
  float cyc = floor(ph / period);
  float loc = fract(ph / period);
  // Brief 1.4 s serene glide once per cycle
  float dur = 1.4 / period;
  if (loc > dur) return vec3(0.0);
  float u = loc / dur;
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

vec3 nightRunway(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float hz = 0.48;
	float vpX = 0.44;
	vec3 skyNight = mix(vec3(0.014, 0.021, 0.046), vec3(0.052, 0.080, 0.142), pow(clamp(uv.y / hz, 0.0, 1.0), 1.65));
	vec3 skyDay = mix(vec3(0.56, 0.62, 0.72), vec3(0.88, 0.79, 0.70), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
	vec3 col = mix(skyNight, skyDay, d_day);
	float hBand = exp(-abs(uv.y - hz) * 15.0);
	col += mix(vec3(0.24, 0.17, 0.10), vec3(0.42, 0.34, 0.25), d_day) * hBand * (0.55 + 0.25 * en);
	float ridge = hz - (0.026 * abs(sin(uv.x * 7.2 + 0.9)) + 0.014 * abs(sin(uv.x * 19.0 + 2.1)) + 0.007 * vnoise(vec2(uv.x * 26.0, 1.4)));
	float atcX = 0.74;
	if (uv.y < hz) {
		float mtn = smoothstep(ridge - 0.004, ridge + 0.003, uv.y);
		col = mix(col, mix(vec3(0.018, 0.024, 0.042), vec3(0.32, 0.34, 0.40), d_day), mtn * 0.92);
		vec2 cg = vec2(uv.x * aspect * 95.0, (hz - uv.y) * 260.0);
		vec2 ci = floor(cg);
		vec2 cf = fract(cg) - 0.5;
		float ch = h21(ci + 4.2);
		float clit = step(0.68, ch) * smoothstep(0.030, 0.003, hz - uv.y);
		float ctw = 0.72 + 0.28 * sin(ph * (0.4 + ch) + ch * 25.0);
		vec3 cCol = mix(vec3(1.0, 0.76, 0.40), vec3(0.60, 0.84, 1.0), step(0.88, ch));
		col += cCol * exp(-dot(cf, cf) * 22.0) * clit * ctw * (0.42 - 0.22 * d_day);
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.34 + astro.w * 0.25, 0.24, 0.56), 0.22), vec2(clamp(0.62 + astro.z * 0.22, 0.46, 0.78), 0.21), 0.028, 0.92) + seasonalConstellation(uv, aspect, d_day, ph, astro2.x) + shootingStar(uv, aspect, ph, d_day, astro2.y);
		float termIn = smoothstep(0.16, 0.145, abs(uv.x - (atcX + 0.01))) * step(hz - 0.030, uv.y);
		if (termIn > 0.01) {
			col = mix(col, mix(vec3(0.020, 0.028, 0.046), vec3(0.34, 0.37, 0.43), d_day), termIn * 0.95);
			float gateStrip = exp(-pow((uv.y - (hz - 0.013)) / 0.0042, 2.0)) * (0.55 + 0.45 * smoothstep(0.15, 0.45, abs(fract(uv.x * 58.0) - 0.5)));
			col += vec3(1.0, 0.80, 0.44) * gateStrip * termIn * (0.72 + 0.18 * en) * (1.0 - 0.42 * d_day);
			float flood = pow(0.5 + 0.5 * sin(uv.x * 65.0), 10.0) * exp(-pow((uv.y - (hz - 0.030)) / 0.006, 2.0));
			col += vec3(0.82, 0.92, 1.0) * flood * termIn * 0.42 * (1.0 - 0.5 * d_day);
		}
		float tx = (uv.x - atcX) * aspect;
		float th = hz - uv.y;
		float shaftHW = mix(0.0155, 0.0098, clamp(th / 0.142, 0.0, 1.0));
		float inShaft = smoothstep(shaftHW + 0.0018, shaftHW - 0.0012, abs(tx)) * step(0.0, th) * step(th, 0.144);
		if (inShaft > 0.01) {
			vec3 shCol = mix(vec3(0.024, 0.034, 0.056), vec3(0.52, 0.55, 0.60), d_day);
			float rimL = exp(-pow((tx + shaftHW * 0.85) / 0.0032, 2.0));
			shCol += mix(vec3(0.38, 0.56, 0.80), vec3(0.95, 0.92, 0.86), d_day) * rimL * 0.35;
			float stair = exp(-pow((tx - 0.0015) / 0.0018, 2.0)) * smoothstep(0.025, 0.035, th) * smoothstep(0.132, 0.122, th);
			float band = exp(-pow((th - 0.122) / 0.004, 2.0));
			shCol += vec3(1.0, 0.78, 0.42) * (stair * 0.28 + band * 0.45) * (1.0 - 0.45 * d_day);
			col = mix(col, shCol, inShaft);
		}
		float cabU = clamp((th - 0.142) / 0.044, 0.0, 1.0);
		float cabHW = mix(0.014, 0.032, pow(cabU, 0.82));
		float inCabBody = smoothstep(cabHW + 0.0018, cabHW - 0.0012, abs(tx)) * step(0.140, th) * step(th, 0.188);
		if (inCabBody > 0.01) {
			vec3 cabCol = mix(vec3(0.022, 0.030, 0.048), vec3(0.46, 0.49, 0.54), d_day);
			float inGlass = smoothstep(0.153, 0.157, th) * smoothstep(0.185, 0.181, th) * smoothstep(cabHW - 0.002, cabHW - 0.0045, abs(tx));
			float cabMullion = exp(-pow(abs(tx) / 0.0016, 2.0)) + exp(-pow((abs(tx) - cabHW * 0.48) / 0.0015, 2.0));
			vec3 glassGlow = mix(vec3(1.0, 0.80, 0.44), vec3(0.48, 0.88, 0.96), 0.28 + 0.14 * sin(ph * 0.18 + tx * 25.0));
			cabCol = mix(cabCol, glassGlow * (0.92 + 0.22 * en), inGlass * (1.0 - clamp(cabMullion, 0.0, 0.82)));
			col = mix(col, cabCol, inCabBody);
		}
		float inRoof = smoothstep(0.0365, 0.0335, abs(tx)) * step(0.186, th) * step(th, 0.197);
		col = mix(col, mix(vec3(0.018, 0.024, 0.038), vec3(0.42, 0.45, 0.50), d_day), inRoof);
		float domeD = length(vec2(tx - 0.012, (th - 0.200) * 1.15));
		float inDome = smoothstep(0.0085, 0.0065, domeD) * step(0.196, th);
		col = mix(col, mix(vec3(0.08, 0.10, 0.15), vec3(0.84, 0.84, 0.86), d_day), inDome);
		float inMast = exp(-pow((tx + 0.004) / 0.0013, 2.0)) * step(0.196, th) * step(th, 0.242);
		col = mix(col, mix(vec3(0.24, 0.30, 0.42), vec3(0.32, 0.35, 0.40), d_day), inMast * 0.85);
		vec2 dCab = vec2(tx, th - 0.170);
		col += vec3(1.0, 0.78, 0.42) * exp(-dot(dCab * vec2(0.8, 1.4), dCab * vec2(0.8, 1.4)) / 0.0022) * (0.24 + 0.10 * en) * (1.0 - 0.55 * d_day);
		vec2 dBcn = vec2(tx + 0.004, th - 0.208);
		float bPhase = ph * 0.70;
		float bWhite = pow(max(0.0, sin(bPhase)), 4.0);
		float bGreen = pow(max(0.0, -sin(bPhase)), 4.0);
		float bCore = exp(-dot(dBcn, dBcn) / 0.000018);
		float bHalo = exp(-dot(dBcn, dBcn) / 0.00028) * 0.38;
		col += (vec3(1.0, 0.94, 0.78) * bWhite + vec3(0.30, 0.95, 0.68) * bGreen) * (bCore * 1.4 + bHalo) * (1.0 - 0.55 * d_day);
		vec2 dTip = vec2(tx + 0.004, th - 0.242);
		float tipGlow = exp(-dot(dTip, dTip) / 0.000014) * (0.55 + 0.45 * sin(ph * 1.3));
		col += vec3(1.0, 0.30, 0.24) * tipGlow * (1.0 - 0.5 * d_day);
	} else {
		float dy = max(uv.y - hz, 0.0025);
		float z = 0.14 / dy;
		float wx = (uv.x - vpX) * aspect * z;
		float distFade = smoothstep(0.002, 0.045, dy) * exp(-z * 0.042);
		vec3 tarmacN = mix(vec3(0.018, 0.024, 0.038), vec3(0.032, 0.045, 0.068), exp(-abs(wx + 0.18) * 1.3) * 0.65);
		vec3 tarmacD = mix(vec3(0.28, 0.31, 0.37), vec3(0.40, 0.44, 0.50), exp(-abs(wx + 0.18) * 1.1) * 0.55);
		col = mix(tarmacN, tarmacD, d_day);
		float wetN = vnoise(vec2(wx * 5.0, z * 0.65));
		col += mix(vec3(0.05, 0.07, 0.11), vec3(0.14, 0.13, 0.12), d_day) * wetN * 0.35 * distFade;
		float rx1 = -0.22; float rw1 = 0.26;
		float rx2 =  0.56; float rw2 = 0.20;
		float on1 = smoothstep(rw1 + 0.05, rw1 - 0.02, abs(wx - rx1));
		float on2 = smoothstep(rw2 + 0.05, rw2 - 0.02, abs(wx - rx2));
		col = mix(col, mix(vec3(0.026, 0.036, 0.056), vec3(0.24, 0.27, 0.32), d_day), max(on1, on2) * 0.55 * distFade);
		float pz = fract(z * 1.35) - 0.5;
		float lampZ = exp(-pz * pz * 42.0);
		float reflZ = 0.22 + 0.78 * exp(-pz * pz * 7.5);
		float e1 = exp(-pow((abs(wx - rx1) - rw1) / 0.024, 2.0));
		float e2 = exp(-pow((abs(wx - rx2) - rw2) / 0.024, 2.0));
		vec3 amber = vec3(1.0, 0.72, 0.30);
		col += amber * (e1 + e2 * 0.85) * (lampZ * 1.25 + reflZ * 0.30) * distFade * (1.0 - 0.35 * d_day);
		float c1 = exp(-pow((wx - rx1) / 0.015, 2.0));
		float c2 = exp(-pow((wx - rx2) / 0.015, 2.0));
		float dash = smoothstep(0.08, 0.38, abs(fract(z * 0.68) - 0.5));
		float rabbit = pow(0.5 + 0.5 * sin(z * 0.55 + ph * 1.65), 10.0) * (0.28 + 1.05 * en);
		vec3 ice = vec3(0.86, 0.94, 1.0);
		col += ice * c1 * ((1.0 - dash) * 0.32 + lampZ * 0.70 + rabbit * 1.35) * distFade;
		col += ice * c2 * ((1.0 - dash) * 0.24 + lampZ * 0.52) * distFade;
		float thZ = exp(-pow((z - 1.55) / 0.09, 2.0));
		col += vec3(0.24, 0.92, 0.68) * thZ * (on1 * 0.95 + on2 * 0.65) * (0.55 + 0.35 * en) * distFade;
		float txL = exp(-pow((wx - (rx1 - rw1 - 0.28)) / 0.028, 2.0));
		float txR = exp(-pow((wx - (rx2 + rw2 + 0.26)) / 0.028, 2.0));
		float txM = exp(-pow((wx - 0.18) / 0.028, 2.0));
		float tpz = fract(z * 0.95 + 0.3) - 0.5;
		float tLamp = exp(-tpz * tpz * 32.0);
		col += vec3(0.24, 0.62, 1.0) * (txL + txR + txM * 0.7) * (tLamp * 0.95 + 0.16) * distFade * (1.0 - 0.4 * d_day);
		float atcRefX = (uv.x - atcX) * aspect;
		float atcRef = exp(-pow(atcRefX / (0.028 + dy * 0.12), 2.0)) * exp(-dy * 4.2) * (0.65 + 0.35 * wetN);
		col += vec3(1.0, 0.78, 0.42) * atcRef * (0.28 + 0.12 * en) * (1.0 - 0.5 * d_day);
	}
	{
		float u = fract(ph * 0.036);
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
		if (uv.y >= hz) {
			float touch = smoothstep(0.32, 0.56, u);
			vec2 grA = vec2(pA.x, hz + dyA);
			vec2 dgA = (uv - grA) * vec2(aspect, 1.0);
			float cone = exp(-pow(dgA.x / (sc * (1.2 + max(dgA.y, 0.0) * 14.0)), 2.0)) * smoothstep(-0.01, 0.015, dgA.y) * exp(-max(dgA.y, 0.0) * 11.0);
			col += vec3(0.88, 0.92, 1.0) * cone * touch * fadeA * 0.52;
		}
	}
	{
		float v = fract(ph * 0.027 + 0.37);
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
	float glassSheen = exp(-pow((uv.x * 0.65 - uv.y + 0.22) / 0.18, 2.0)) * 0.024 + exp(-pow((uv.x * 0.65 - uv.y - 0.18) / 0.11, 2.0)) * 0.015;
	col += mix(vec3(0.76, 0.84, 0.96), vec3(1.0, 0.95, 0.88), 0.35) * glassSheen;
	for (int l = 0; l < 3; l++) {
		vec2 lp = vec2(0.32 + float(l) * 0.23, 0.068);
		vec2 dl = (uv - lp) * vec2(aspect, 1.8);
		col += vec3(1.0, 0.84, 0.56) * exp(-dot(dl, dl) / 0.0014) * 0.095 * (1.0 - 0.65 * d_day);
	}
	float m1 = smoothstep(0.0075, 0.0042, abs(uv.x - 0.19));
	float m2 = smoothstep(0.0075, 0.0042, abs(uv.x - 0.85));
	float mEdge = exp(-pow((uv.x - 0.196) / 0.0016, 2.0)) + exp(-pow((uv.x - 0.844) / 0.0016, 2.0));
	float transom = smoothstep(0.0065, 0.0032, abs(uv.y - 0.115));
	float sill = smoothstep(0.932, 0.942, uv.y);
	float sillRim = exp(-pow((uv.y - 0.935) / 0.0026, 2.0));
	vec3 frameCol = mix(vec3(0.016, 0.019, 0.026), vec3(0.14, 0.15, 0.18), d_day);
	float frameMask = clamp(max(max(m1, m2), max(transom * 0.88, sill)), 0.0, 1.0);
	col = mix(col, frameCol, frameMask * 0.94);
	col += vec3(0.95, 0.80, 0.54) * (mEdge * 0.14 + sillRim * 0.20) * (1.0 - 0.4 * d_day);
	return col;
}

vec3 skylineSample(vec2 uv, float aspect, float wl, float ph, float en, float d_day) {
	vec3 c = vec3(0.0);
	float h = wl - uv.y;
	if (h < -0.008) return c;
	vec3 glassDark = mix(vec3(0.016, 0.025, 0.048), vec3(0.24, 0.29, 0.37), d_day);
	vec3 glassLit  = mix(vec3(0.040, 0.064, 0.112), vec3(0.46, 0.52, 0.60), d_day);
	vec3 goldW = vec3(1.0, 0.82, 0.48);
	vec3 iceW  = vec3(0.58, 0.88, 1.0);
	float nightMul = 1.0 - 0.50 * d_day;
	float fujiDx = (uv.x - 0.41) * aspect;
	float fujiH = 0.225 * exp(-pow(abs(fujiDx) * 2.55, 1.48)) - 0.014 * exp(-fujiDx * fujiDx * 140.0);
	float ridgeFar = 0.072 + 0.042 * sin(uv.x * 6.2 + 0.8) + 0.024 * cos(uv.x * 13.5 - 1.2) + 0.010 * vnoise(vec2(uv.x * 22.0, 1.7));
	float mtnH = max(fujiH, ridgeFar);
	if (h < mtnH) {
		float mEdge = smoothstep(mtnH, mtnH - 0.005, h);
		vec3 mCol = mix(vec3(0.018, 0.028, 0.056), vec3(0.36, 0.42, 0.52), d_day);
		float snow = smoothstep(0.145, 0.185, h) * step(ridgeFar + 0.01, fujiH) * smoothstep(0.06, 0.0, abs(fujiDx) - (0.22 - h) * 0.65);
		mCol += mix(vec3(0.30, 0.42, 0.62), vec3(0.52, 0.52, 0.54), d_day) * snow * 0.72;
		c = mix(c, mCol, mEdge * 0.92);
	}
	{
		float bw = 0.036;
		float id = floor(uv.x / bw);
		float hb = h21(vec2(id, 4.7));
		float bh = 0.032 + 0.068 * hb * (0.65 + 0.35 * sin(uv.x * 4.5 + 0.5));
		float lx = fract(uv.x / bw);
		if (lx > 0.12 && lx < 0.88 && h > 0.0 && h < bh) {
			c = mix(vec3(0.014, 0.022, 0.042), vec3(0.30, 0.34, 0.42), d_day);
			vec2 wg = vec2((lx - 0.12) * 14.0, h * 155.0);
			float wh = h21(floor(wg) + vec2(id * 17.0, 2.3));
			vec2 wf = fract(wg) - 0.5;
			float wake = smoothstep(0.30, 0.75, sin(ph * (0.09 + 0.12 * wh) + wh * 40.0));
			float win = exp(-(wf.x * wf.x * 26.0 + wf.y * wf.y * 22.0)) * step(0.48, wh) * wake;
			c += mix(goldW, iceW, step(0.76, wh)) * win * 0.42 * nightMul;
		}
	}
	{
		float dx = (uv.x - 0.115) * aspect;
		float H = 0.255; float u = h / H;
		if (u > 0.0 && u < 1.04 && abs(dx) < 0.07) {
			float outerW = 0.0038 + 0.050 * pow(max(1.0 - u, 0.0), 2.35);
			float inOuter = smoothstep(outerW + 0.0018, outerW - 0.0012, abs(dx)) * step(u, 0.96);
			float archH = 0.19 * sqrt(max(1.0 - pow(dx / 0.028, 2.0), 0.0));
			float hollowBase = step(h, archH * H) * step(abs(dx), 0.027);
			float inLeg = inOuter * (1.0 - hollowBase * 0.92);
			float deck1 = smoothstep(0.011, 0.004, abs(u - 0.24)) * smoothstep(0.036, 0.031, abs(dx));
			float deck2 = smoothstep(0.010, 0.004, abs(u - 0.48)) * smoothstep(0.021, 0.017, abs(dx));
			float spire = exp(-pow(dx / 0.0016, 2.0)) * step(0.92, u) * step(u, 1.03);
			float towerM = clamp(max(max(inLeg, max(deck1, deck2)), spire), 0.0, 1.0);
			if (towerM > 0.02) {
				float lattice = 0.55 + 0.45 * abs(sin(dx * 320.0 + h * 260.0) * sin(dx * 320.0 - h * 260.0));
				vec3 eCol = mix(vec3(0.05, 0.04, 0.04), vec3(0.32, 0.30, 0.28), d_day);
				eCol += goldW * (0.34 * lattice + 0.48 * max(deck1, deck2) + 0.18 * en) * nightMul;
				c = mix(c, eCol, towerM * 0.94);
			}
			float topG = exp(-dot(vec2(dx, h - H * 0.98), vec2(dx, h - H * 0.98)) / 0.000045) * (0.65 + 0.35 * sin(ph * 1.1));
			c += goldW * topG * 0.9 * nightMul;
		}
	}
	{
		float dx = (uv.x - 0.215) * aspect;
		float H = 0.265; float u = h / H;
		if (u > 0.0 && u < 1.0 && abs(dx) < 0.04) {
			float hw = 0.030 * (1.0 - u * 0.89);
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
	{
		float dx = (uv.x - 0.315) * aspect;
		float H = 0.300; float u = h / H;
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
	{
		float dx = (uv.x - 0.415) * aspect;
		float H = 0.315; float u = h / H;
		if (u > 0.0 && u < 1.0 && abs(dx) < 0.045) {
			float tierU = clamp((u - 0.14) / 0.66, 0.0, 0.999);
			float seg = fract(tierU * 7.0);
			float hw = u < 0.14 ? mix(0.028, 0.021, u / 0.14)
					 : (u < 0.80 ? (0.0155 + 0.0068 * seg) * (1.0 - tierU * 0.14)
					 : (u < 0.88 ? 0.010 : 0.0019));
			float m = smoothstep(hw + 0.0014, hw - 0.0010, abs(dx));
			if (m > 0.02) {
				vec3 bCol = mix(glassDark, glassLit, u * 0.75);
				float eave = step(0.14, u) * step(u, 0.80) * smoothstep(0.80, 0.98, seg);
				float centerCoin = exp(-pow(dx / 0.004, 2.0)) * step(0.14, u) * step(u, 0.80) * smoothstep(0.35, 0.55, seg) * smoothstep(0.75, 0.55, seg);
				bCol += mix(goldW, vec3(0.45, 0.95, 0.78), 0.25) * (eave * 0.48 + centerCoin * 0.25) * (0.85 + 0.25 * en) * nightMul;
				c = mix(c, bCol, m);
			}
		}
	}
	{
		float dx = (uv.x - 0.520) * aspect;
		float H = 0.415; float u = h / H;
		if (u > 0.0 && u < 1.0 && abs(dx) < 0.065) {
			float wL = u < 0.14 ? 0.044 : (u < 0.28 ? 0.032 : (u < 0.44 ? 0.022 : (u < 0.60 ? 0.014 : (u < 0.74 ? 0.0085 : (u < 0.86 ? 0.0045 : 0.0016)))));
			float wR = u < 0.10 ? 0.046 : (u < 0.22 ? 0.035 : (u < 0.36 ? 0.025 : (u < 0.52 ? 0.017 : (u < 0.68 ? 0.0105 : (u < 0.80 ? 0.0055 : 0.0016)))));
			float m = smoothstep(-wL - 0.0015, -wL + 0.0012, dx) * smoothstep(wR + 0.0015, wR - 0.0012, dx);
			if (m > 0.02) {
				vec3 bCol = mix(vec3(0.018, 0.030, 0.058), vec3(0.055, 0.090, 0.148), u * 0.9);
				bCol = mix(bCol, vec3(0.48, 0.54, 0.62), d_day);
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
	{
		float dx = (uv.x - 0.635) * aspect;
		float H = 0.285; float u = h / H;
		if (u > 0.0 && u < 1.0 && abs(dx) < 0.075) {
			float sep = 0.030;
			float dt = min(abs(dx + sep), abs(dx - sep));
			float hw = u < 0.56 ? 0.0155 : (u < 0.72 ? 0.0115 : (u < 0.83 ? 0.0070 : 0.0017));
			float inTwins = smoothstep(hw + 0.0014, hw - 0.0010, dt);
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
	{
		float dx = (uv.x - 0.765) * aspect;
		float H = 0.215; float u = h / H;
		if (u > 0.0 && u < 1.08 && abs(dx) < 0.13) {
			float dt = min(abs(dx + 0.050), min(abs(dx), abs(dx - 0.050)));
			float legBend = 0.004 * pow(1.0 - clamp(u, 0.0, 1.0), 2.0);
			float inT = smoothstep(0.0145 + legBend, 0.0125 + legBend, dt) * step(u, 0.90);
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
	{
		float dx = (uv.x - 0.935) * aspect;
		float H = 0.305; float u = h / H;
		if (u > 0.0 && u < 1.0 && abs(dx) < 0.045) {
			float hw = 0.0022 + 0.015 * pow(max(1.0 - u, 0.0), 2.1);
			float inSpire = smoothstep(hw + 0.0014, hw - 0.0010, abs(dx));
			float pod1 = smoothstep(0.0135, 0.0110, length(vec2(dx, (h - H * 0.44) * 1.15)));
			float pod2 = smoothstep(0.0095, 0.0075, length(vec2(dx, (h - H * 0.72) * 1.15)));
			float m = clamp(max(inSpire, max(pod1, pod2)), 0.0, 1.0);
			if (m > 0.02) {
				vec3 bCol = mix(glassDark, vec3(0.06, 0.10, 0.16), u);
				bCol = mix(bCol, vec3(0.55, 0.58, 0.64), d_day);
				bCol += iceW * (pod1 * 0.62 + pod2 * 0.72 + inSpire * 0.18) * (0.85 + 0.25 * en) * nightMul;
				c = mix(c, bCol, m);
			}
		}
	}
	{
		float dx = (uv.x - 0.875) * aspect;
		if (h > 0.0 && h < 0.12 && abs(dx) < 0.12) {
			float s1 = smoothstep(0.002, -0.002, h - 0.098 * pow(max(0.0, 1.0 - pow((dx + 0.022 - h * 0.22) / 0.042, 2.0)), 0.65)) * step(-0.042, dx + 0.022 - h * 0.22) * step(dx + 0.022 - h * 0.22, 0.030);
			float s2 = smoothstep(0.002, -0.002, h - 0.078 * pow(max(0.0, 1.0 - pow((dx - 0.016 - h * 0.22) / 0.036, 2.0)), 0.65)) * step(-0.036, dx - 0.016 - h * 0.22) * step(dx - 0.016 - h * 0.22, 0.026);
			float s3 = smoothstep(0.002, -0.002, h - 0.056 * pow(max(0.0, 1.0 - pow((dx - 0.050 - h * 0.20) / 0.028, 2.0)), 0.65)) * step(-0.028, dx - 0.050 - h * 0.20) * step(dx - 0.050 - h * 0.20, 0.022);
			float sail = clamp(max(s1, max(s2, s3)), 0.0, 1.0);
			if (sail > 0.02) {
				vec3 sCol = mix(vec3(0.28, 0.25, 0.22), vec3(0.88, 0.86, 0.82), d_day);
				float uplight = exp(-h * 14.0) * 0.85 + 0.25;
				sCol += goldW * uplight * (0.48 + 0.20 * en) * nightMul;
				c = mix(c, sCol, sail * 0.96);
			}
		}
	}
	{
		float trackH = 0.024;
		float beam = smoothstep(0.0046, 0.0022, abs(h - trackH));
		float pier = smoothstep(0.0032, 0.0014, abs((fract(uv.x * 15.0) - 0.5) / 15.0)) * step(0.0, h) * step(h, trackH);
		if (beam > 0.02 || pier > 0.02) {
			c = mix(c, mix(vec3(0.020, 0.026, 0.040), vec3(0.32, 0.35, 0.40), d_day), clamp(max(beam, pier * 0.85), 0.0, 1.0));
			float railGlow = exp(-pow((h - (trackH - 0.0035)) / 0.0018, 2.0));
			c += mix(iceW, goldW, 0.45) * railGlow * 0.28 * nightMul;
		}
		for (int ti = 0; ti < 2; ti++) {
			float ft = float(ti);
			float dir = ft < 0.5 ? 1.0 : -1.0;
			float pos = ft < 0.5 ? mix(-0.14, 1.14, fract(ph * 0.034 + 0.15)) : mix(1.14, -0.14, fract(ph * 0.024 + 0.62));
			float dtx = uv.x - pos;
			float carL = ft < 0.5 ? 0.056 : 0.044;
			float trY = trackH + 0.0075;
			float taper = smoothstep(carL, carL - 0.012, abs(dtx));
			float inTrain = step(abs(dtx), carL) * smoothstep(0.0068 * taper + 0.0015, 0.0042 * taper, abs(h - trY));
			if (inTrain > 0.02) {
				vec3 trCol = mix(vec3(0.08, 0.11, 0.17), vec3(0.76, 0.78, 0.82), d_day);
				float winSeg = smoothstep(0.08, 0.24, abs(fract(dtx * 68.0) - 0.5));
				float winBand = smoothstep(0.0034, 0.0012, abs(h - (trY + 0.0012))) * smoothstep(carL - 0.005, carL - 0.014, abs(dtx));
				trCol += goldW * winBand * winSeg * (1.05 + 0.25 * en) * nightMul;
				c = mix(c, trCol, inTrain);
			}
			float headX = pos + dir * carL;
			float tailX = pos - dir * carL;
			vec2 dHd = vec2((uv.x - headX) * aspect, h - trY);
			vec2 dTl = vec2((uv.x - tailX) * aspect, h - trY);
			c += iceW * exp(-dot(dHd * vec2(0.7, 1.8), dHd * vec2(0.7, 1.8)) / 0.00018) * 0.65 * nightMul;
			c += vec3(1.0, 0.34, 0.28) * exp(-dot(dTl, dTl) / 0.00005) * 0.65 * nightMul;
		}
	}
	for (int f = 0; f < 2; f++) {
		float fx = f == 0 ? 0.470 : 0.765;
		float dx = (uv.x - fx) * aspect;
		float fhMax = (0.044 + 0.018 * sin(ph * (0.45 + 0.15 * float(f)) + float(f) * 2.1) + 0.022 * en);
		if (h > 0.0 && h < fhMax + 0.015 && abs(dx) < 0.055) {
			float plume = exp(-pow(dx / (0.0045 + h * 0.32), 2.0)) * smoothstep(fhMax, fhMax * 0.18, h);
			float arcL = exp(-pow((abs(dx) - h * 0.58) / 0.0042, 2.0)) * smoothstep(fhMax * 0.78, fhMax * 0.12, h);
			float mist = (plume * 0.65 + arcL * 0.42) * (0.75 + 0.25 * vnoise(vec2(dx * 85.0, h * 95.0 - ph * 2.4)));
			c += mix(vec3(0.84, 0.92, 1.0), goldW, 0.48) * mist * (0.55 + 0.30 * en) * (1.0 - 0.35 * d_day);
		}
	}
	return c;
}

vec3 midnightSkyline(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float wl = 0.67;
	vec3 skyN = mix(vec3(0.011, 0.017, 0.040), vec3(0.052, 0.084, 0.160), pow(clamp(uv.y / wl, 0.0, 1.0), 1.6));
	vec3 skyD = mix(vec3(0.54, 0.63, 0.77), vec3(0.92, 0.84, 0.74), pow(clamp(uv.y / wl, 0.0, 1.0), 1.4));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.22, 0.15, 0.09), vec3(0.36, 0.28, 0.20), d_day) * exp(-pow((uv.y - wl) / 0.16, 2.0)) * (0.62 + 0.24 * en);
	if (uv.y < wl) {
		float ap = fract(ph * 0.024 + 0.14);
		float apFade = smoothstep(0.0, 0.08, ap) * smoothstep(1.0, 0.90, ap);
		vec2 apPos = vec2(mix(0.06, 0.94, ap), mix(0.14, 0.24, ap));
		vec2 dap = (uv - apPos) * vec2(aspect, 1.0);
		float apCore = exp(-dot(dap, dap) / 0.000018);
		float apHalo = exp(-dot(dap, dap) / 0.00018) * 0.35;
		float apNav = exp(-dot(dap - vec2(-0.007, 0.001), dap - vec2(-0.007, 0.001)) / 0.000008) * (0.5 + 0.5 * sin(ph * 1.8));
		float apTrail = exp(-pow(dap.y / 0.0022, 2.0)) * smoothstep(-0.055, 0.0, dap.x) * step(dap.x, 0.0) * 0.18;
		col += (vec3(1.0, 0.92, 0.78) * (apCore + apHalo) + vec3(1.0, 0.30, 0.24) * apNav * 0.8 + vec3(0.75, 0.84, 0.96) * apTrail) * apFade;
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.27 + astro.w * 0.22, 0.18, 0.45), 0.22), vec2(clamp(0.72 + astro.z * 0.22, 0.56, 0.86), 0.20), 0.030, 0.95) + seasonalConstellation(uv, aspect, d_day, ph, astro2.x) + shootingStar(uv, aspect, ph, d_day, astro2.y);
		vec3 skyBld = skylineSample(uv, aspect, wl, ph, en, d_day);
		float bMask = smoothstep(0.004, 0.022, max(skyBld.r, max(skyBld.g, skyBld.b)));
		col = mix(col, skyBld, bMask);
	} else {
		float dy = uv.y - wl;
		float wn = vnoise(vec2(uv.x * aspect * 14.0, dy * 38.0 - ph * 0.35));
		float ripX = (sin(dy * 135.0 - ph * 1.45 + wn * 4.5) * 0.0038 + sin(dy * 240.0 + ph * 0.85) * 0.0014) * (0.30 + dy * 2.8) * (1.0 + 0.30 * en);
		vec2 ruv = vec2(uv.x + ripX / aspect, wl - dy * 1.15);
		vec3 refl = skylineSample(ruv, aspect, wl, ph, en, d_day);
		vec3 waterBase = mix(vec3(0.011, 0.019, 0.038), vec3(0.30, 0.37, 0.46), d_day);
		float waterFade = exp(-dy * 2.2);
		col = mix(waterBase, refl * 0.78 + waterBase * 0.32, waterFade);
		float crest = pow(clamp(0.5 + 0.5 * sin(dy * 145.0 - ph * 1.2 + wn * 5.2), 0.0, 1.0), 8.0) * exp(-dy * 4.2);
		col += mix(vec3(0.78, 0.88, 1.0), vec3(1.0, 0.84, 0.54), 0.55) * crest * (0.12 + 0.10 * en) * (1.0 - 0.45 * d_day);
	}
	float blvd = exp(-pow((uv.y - wl) / 0.0048, 2.0));
	col += vec3(1.0, 0.80, 0.46) * blvd * 0.34 * (1.0 - 0.42 * d_day);
	return col;
}

vec3 neoRainCity(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
  float st = 0.76;
  float cx = (uv.x - 0.5) * aspect;
  // Deep brooding Ridley Scott noir atmosphere (warm amber-haze Blade Runner 2049 dust in Day mode)
  vec3 fogN = mix(vec3(0.008, 0.015, 0.028), vec3(0.036, 0.068, 0.098), pow(clamp(uv.y / st, 0.0, 1.0), 1.4));
  vec3 fogD = mix(vec3(0.42, 0.36, 0.24), vec3(0.66, 0.54, 0.34), pow(clamp(uv.y / st, 0.0, 1.0), 1.25));
  vec3 col = mix(fogN, fogD, d_day);

  // Subtle warm amber & deep teal atmospheric glow behind the distant Tyrell pyramids
  float skyGlow = exp(-pow((cx + 0.05) / 0.52, 2.0)) * exp(-pow((uv.y - 0.48) / 0.32, 2.0));
  col += mix(vec3(0.11, 0.20, 0.26), vec3(0.32, 0.23, 0.12), 0.42 + 0.28 * sin(ph * 0.09)) * skyGlow * (0.78 + 0.30 * en);

  if (uv.y < st) {
    col += celestialSky(uv, aspect, d_day, vec2(clamp(0.24 + astro.w * 0.16, 0.14, 0.38), 0.15), vec2(clamp(0.24 + astro.z * 0.16, 0.14, 0.38), 0.18), 0.025, 0.36);
    col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
  }

  // Distant Neon Off-World Advertising Blimp drifting high above the far skyline (~92 s cycle)
  // Casts a sweeping pale-gold volumetric spotlight cone down through the rain toward the Tyrell Pyramid
  float blimpBeamMask = 0.0;
  {
    float bu90 = fract(ph * 0.0108 + 0.14);
    float bFade = smoothstep(0.0, 0.10, bu90) * smoothstep(1.0, 0.88, bu90);
    float blX = mix(-0.74, 0.18, bu90);
    float blY = 0.138 + 0.011 * sin(ph * 0.13);
    vec2 db = vec2(cx - blX, uv.y - blY);
    float hull = smoothstep(1.0, 0.70, length(vec2(db.x / 0.078, db.y / 0.020)));
    float gond = smoothstep(0.026, 0.020, abs(db.x)) * smoothstep(0.008, 0.004, abs(db.y - 0.019));
    float dirMask = clamp(max(hull, gond), 0.0, 1.0);
    col = mix(col, vec3(0.010, 0.015, 0.024), dirMask * 0.88 * bFade * step(uv.y, st));
    float strip = exp(-pow(db.x / 0.048, 2.0)) * exp(-pow((db.y - 0.006) / 0.0055, 2.0));
    float stripScan = 0.78 + 0.22 * sin(db.x * 190.0 - ph * 2.2);
    col += mix(vec3(1.0, 0.76, 0.38), vec3(0.38, 0.90, 1.0), 0.28 + 0.22 * sin(ph * 0.35)) * strip * stripScan * 0.92 * bFade * (1.0 - 0.45 * d_day);
    float navL = exp(-dot(db - vec2(-0.072, 0.0), db - vec2(-0.072, 0.0)) / 0.000018) * (0.55 + 0.45 * sin(ph * 1.8));
    float navR = exp(-dot(db - vec2( 0.072, 0.0), db - vec2( 0.072, 0.0)) / 0.000018) * (0.55 + 0.45 * cos(ph * 1.8));
    col += (vec3(1.0, 0.28, 0.22) * navL + vec3(0.32, 0.92, 1.0) * navR) * bFade;
    vec2 aimTarget = vec2(-0.07 + 0.14 * sin(ph * 0.16), 0.46);
    vec2 bOrig = vec2(blX + 0.012, blY + 0.020);
    vec2 bDir = normalize(aimTarget - bOrig);
    vec2 relB = vec2(cx, uv.y) - bOrig;
    float alongB = dot(relB, bDir);
    float perpB = abs(relB.x * bDir.y - relB.y * bDir.x);
    float mainCone = exp(-pow(perpB / (0.009 + max(alongB, 0.0) * 0.155), 2.0)) * smoothstep(0.0, 0.032, alongB) * exp(-alongB * 2.25);
    float mainCore = exp(-pow(perpB / (0.003 + max(alongB, 0.0) * 0.055), 2.0)) * smoothstep(0.0, 0.025, alongB) * exp(-alongB * 3.1);
    blimpBeamMask = clamp(mainCone * bFade, 0.0, 1.0);
    col += vec3(1.0, 0.88, 0.62) * (mainCone * 0.24 + mainCore * 0.18) * bFade * (1.0 - 0.52 * d_day) * step(uv.y, st);
    vec2 bOrig2 = vec2(blX - 0.028, blY + 0.018);
    float ang2 = -0.32 + 0.22 * sin(ph * 0.24 + 1.8);
    vec2 bDir2 = vec2(sin(ang2), cos(ang2));
    vec2 rel2 = vec2(cx, uv.y) - bOrig2;
    float along2 = dot(rel2, bDir2);
    float perp2 = abs(rel2.x * bDir2.y - rel2.y * bDir2.x);
    float cone2 = exp(-pow(perp2 / (0.006 + max(along2, 0.0) * 0.11), 2.0)) * smoothstep(0.0, 0.03, along2) * exp(-along2 * 3.8);
    col += vec3(1.0, 0.82, 0.50) * cone2 * 0.16 * bFade * (1.0 - 0.52 * d_day) * step(uv.y, st);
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
    col += bCol * beam * (0.16 + 0.10 * en) * (1.0 - 0.5 * d_day);
  }

  // =========================================================================
  // PLANE 1 (DISTANT BACKGROUND): Monumental Tyrell Pyramids + Diverse Distant Spires
  // =========================================================================
  if (uv.y < st) {
    // 1A. Distant varied silhouette towers (needle spire, stepped ziggurat, twin domes, slanted monoliths)
    vec3 distCol = mix(vec3(0.022, 0.036, 0.056), vec3(0.38, 0.33, 0.26), d_day);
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
      vec3 pDark = mix(vec3(0.018, 0.024, 0.038), vec3(0.24, 0.21, 0.17), d_day);
      vec3 pLit  = mix(vec3(0.042, 0.046, 0.058), vec3(0.46, 0.39, 0.29), d_day);
      vec3 pCol = mix(pDark, pLit, facet * 0.75);
      // Iconic horizontal stepped Mayan-futurist ribs & diagonal sloping buttress lines
      float stepRib = smoothstep(0.75, 0.96, sin(pyH * 145.0));
      float buttress = exp(-pow((abs(px) - (0.048 + pyH * 0.28)) / 0.009, 2.0)) + exp(-pow((abs(px) - (0.115 + pyH * 0.50)) / 0.008, 2.0));
      pCol += mix(vec3(0.26, 0.22, 0.16), vec3(0.55, 0.48, 0.36), d_day) * (stepRib * 0.18 + buttress * 0.26);
      // Rim catch-light along the truncated summit ridge & sloping shoulders
      float rimTop = exp(-pow((uv.y - pTop) / 0.007, 2.0)) * 0.55;
      float rimSlope = exp(-pow((pHalf - abs(px)) / 0.010, 2.0)) * 0.60;
      pCol += vec3(1.0, 0.80, 0.48) * (rimTop + rimSlope) * (0.45 + 0.18 * en) * (1.0 - 0.3 * d_day);
      // Thousands of tiny amber & pale-cyan recessed pyramid windows
      vec2 pg = vec2(px * 135.0, pyH * 175.0);
      float pwh = h21(floor(pg) + vec2(3.3, 9.1));
      vec2 pwf = fract(pg) - 0.5;
      float pwin = exp(-(pwf.x * pwf.x * 24.0 + pwf.y * pwf.y * 18.0)) * step(0.52, pwh) * (0.55 + 0.45 * sin(ph * 0.14 + pwh * 40.0));
      pCol += mix(vec3(1.0, 0.78, 0.42), vec3(0.48, 0.88, 1.0), step(0.80, pwh)) * pwin * 0.62 * (1.0 - 0.42 * d_day);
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
        pCol += vec3(1.0, 0.86, 0.50) * (carGlow * 1.25 + carTrail) * (1.0 - 0.42 * d_day);
      }
      col = mix(col, pCol, inPyr * 0.94);
    }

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
        col += vec3(1.0, 0.82, 0.46) * (ev * 0.95 + et) * (1.0 - 0.45 * d_day);
      }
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
          col += sTint * plume * 0.20 * (1.0 - 0.45 * d_day);
        }
      }
    }

    // Atmospheric mist veil separating Distant Background from Mid-Ground skyline!
    float mist1 = exp(-pow((uv.y - 0.62) / 0.18, 2.0)) * (0.35 + 0.35 * fbm2(vec2(cx * 2.5 + ph * 0.02, uv.y * 4.0)));
    col = mix(col, mix(vec3(0.042, 0.078, 0.108), vec3(0.58, 0.48, 0.32), d_day), mist1 * 0.42);

    // =========================================================================
    // PLANE 2 (MID-GROUND): Varied Futuristic Silhouettes (Sloped Buttress, Cylindrical Silo, Cantilevered Wedge)
    // =========================================================================
    // 2A. Mid-left dark cylindrical tower with cyan rings & antennas (cx ~ -0.49)
    float inCyl = smoothstep(0.068, 0.062, abs(cx + 0.49)) * step(0.37, uv.y);
    if (inCyl > 0.01) {
      float cylShade = sqrt(max(0.0, 1.0 - pow((cx + 0.49) / 0.068, 2.0)));
      vec3 cBody = mix(vec3(0.012, 0.022, 0.036), vec3(0.24, 0.22, 0.20), d_day) * (0.55 + 0.65 * cylShade);
      float cRing = exp(-pow((uv.y - 0.44) / 0.005, 2.0)) + exp(-pow((uv.y - 0.56) / 0.004, 2.0));
      cBody += vec3(0.32, 0.88, 1.0) * cRing * 0.55 * (1.0 - 0.45 * d_day);
      col = mix(col, cBody, inCyl * 0.92);
    }
    // Iconic pale-cyan illuminated emblem on mid-left tower
    vec2 cySign = vec2(cx + 0.49, uv.y - 0.50);
    float inCy = smoothstep(0.032, 0.024, abs(cySign.x)) * smoothstep(0.020, 0.014, abs(cySign.y));
    col += vec3(0.45, 0.92, 0.98) * (inCy * (0.78 + 0.22 * sin(uv.y * 250.0)) * 0.82 + exp(-dot(cySign, cySign) / 0.0022) * 0.20) * (1.0 - 0.45 * d_day);

    // 2B. Mid-right brutalist cantilevered wedge tower (supporting the SVARA hologram emitter below!)
    // Slants dramatically outward like the right-side structure in the Tyrell pyramid reference still!
    float wedgeL = 0.25 + (st - uv.y) * 0.16;
    float wedgeR = 0.56 - (st - uv.y) * 0.08;
    float inWedge = smoothstep(wedgeL - 0.004, wedgeL + 0.004, cx) * smoothstep(wedgeR + 0.004, wedgeR - 0.004, cx) * step(0.60, uv.y);
    if (inWedge > 0.01) {
      vec3 wBody = mix(vec3(0.014, 0.020, 0.032), vec3(0.22, 0.20, 0.18), d_day);
      vec2 wg = vec2(cx * 115.0, uv.y * 155.0);
      float wwh = h21(floor(wg) + vec2(7.2, 1.9));
      vec2 wwf = fract(wg) - 0.5;
      float wwin = exp(-(wwf.x * wwf.x * 24.0 + wwf.y * wwf.y * 18.0)) * step(0.56, wwh);
      wBody += vec3(1.0, 0.80, 0.44) * wwin * 0.55 * (1.0 - 0.45 * d_day);
      col = mix(col, wBody, inWedge * 0.95);
    }

    // 2C. Mid-center-left lower gothic-ribbed sloped foreground pyramid wing (echoing Photo 2's ribbed front face!)
    float fgX = cx + 0.24;
    float fgTop = 0.49;
    float fgSlantL = -0.15 - (uv.y - fgTop) * 0.14;
    float fgSlantR =  0.14 - (uv.y - fgTop) * 0.12;
    float inRibPyr = smoothstep(fgSlantL - 0.003, fgSlantL + 0.003, fgX) * smoothstep(fgSlantR + 0.003, fgSlantR - 0.003, fgX) * step(fgTop, uv.y);
    if (inRibPyr > 0.01) {
      vec3 rbCol = mix(vec3(0.012, 0.018, 0.028), vec3(0.18, 0.17, 0.16), d_day);
      // Vertical Gothic-industrial exterior rib columns + interior glowing micro-windows (just like Photo 2!)
      float ribCols = smoothstep(0.62, 0.92, sin((fgX + (uv.y - fgTop) * 0.13) * 145.0));
      vec2 rg = vec2((fgX + (uv.y - fgTop) * 0.13) * 130.0, uv.y * 180.0);
      float rwh = h21(floor(rg) + vec2(4.1, 8.7));
      vec2 rwf = fract(rg) - 0.5;
      float rwin = exp(-(rwf.x * rwf.x * 26.0 + rwf.y * rwf.y * 18.0)) * step(0.46, rwh) * (1.0 - ribCols * 0.85);
      rbCol += mix(vec3(0.82, 0.95, 1.0), vec3(1.0, 0.82, 0.46), step(0.68, rwh)) * rwin * 0.72 * (1.0 - 0.42 * d_day);
      rbCol += vec3(0.24, 0.26, 0.28) * ribCols * 0.14;
      col = mix(col, rbCol, inRibPyr * 0.96);
    }

    // Second soft atmospheric haze band separating Mid-Ground from Foreground framing towers
    float mist2 = exp(-pow((uv.y - 0.72) / 0.11, 2.0)) * (0.4 + 0.4 * fbm2(vec2(cx * 3.0 - ph * 0.035, uv.y * 5.0)));
    col = mix(col, mix(vec3(0.032, 0.060, 0.088), vec3(0.52, 0.44, 0.30), d_day), mist2 * 0.36);

    // =========================================================================
    // PLANE 3 (FOREGROUND FRAMING): Closest Sloped Monolith Edges (Far Left & Far Right)
    // =========================================================================
    // Far-left closest sloped tower with rooftop antennas & warm catch-light
    float flEdge = -0.58 - (st - uv.y) * 0.14;
    float inFL = step(cx, flEdge) * step(0.36, uv.y);
    if (inFL > 0.5) {
      vec3 flCol = mix(vec3(0.008, 0.012, 0.020), vec3(0.14, 0.13, 0.13), d_day);
      flCol += vec3(1.0, 0.80, 0.48) * exp(-abs(cx - flEdge) * 42.0) * 0.32 * (1.0 - 0.45 * d_day);
      vec2 fg1 = vec2(cx * 115.0, uv.y * 170.0);
      float fh1 = h21(floor(fg1));
      vec2 ff1 = fract(fg1) - 0.5;
      float fw1 = exp(-(ff1.x * ff1.x * 26.0 + ff1.y * ff1.y * 18.0)) * step(0.50, fh1);
      flCol += mix(vec3(1.0, 0.80, 0.44), vec3(0.92, 0.94, 0.96), step(0.75, fh1)) * fw1 * 0.62 * (1.0 - 0.45 * d_day);
      col = flCol;
    }
    // Far-right closest angled cantilever roof (echoing the slanted right wing in Photo 2!) + distant neon kanban
    float frEdge = 0.62 + (st - uv.y) * 0.22;
    float inFR = step(frEdge, cx) * step(0.34, uv.y);
    if (inFR > 0.5) {
      vec3 frCol = mix(vec3(0.007, 0.010, 0.017), vec3(0.14, 0.13, 0.13), d_day);
      frCol += vec3(0.38, 0.86, 1.0) * exp(-abs(cx - frEdge) * 40.0) * 0.28 * (1.0 - 0.45 * d_day);
      vec2 fg2 = vec2(cx * 110.0, uv.y * 165.0);
      float fh2 = h21(floor(fg2) + vec2(5.1, 2.3));
      vec2 ff2 = fract(fg2) - 0.5;
      float fw2 = exp(-(ff2.x * ff2.x * 26.0 + ff2.y * ff2.y * 18.0)) * step(0.54, fh2);
      frCol += vec3(0.95, 0.84, 0.58) * fw2 * 0.55 * (1.0 - 0.45 * d_day);
      col = frCol;
    }
  }

  // =========================================================================
  // FLOATING TRANSLUCENT SKY HOLOGRAM: SVARA स्वर Geisha (Zero opaque box!)
  // Projected upward from the mid-right rooftop emitter — smaller, airy, ethereal,
  // completely clear of the central Tyrell pyramid & top quotes!
  // =========================================================================
  {
    float hx0 = 0.245;
    float hx1 = 0.525;
    float hy0 = 0.215;
    float hy1 = 0.615;
    float hu = (cx - hx0) / (hx1 - hx0);
    float hv = (uv.y - hy0) / (hy1 - hy0);
    float gazeTap = (wish_tap.w > 19.5 && wish_tap.z < 10.5)
      ? smoothstep(0.0, 0.75, wish_tap.z) * smoothstep(10.5, 6.2, wish_tap.z) : 0.0;
    float tapCx = (wish_tap.x - 0.5) * aspect;
    float gazeBias = clamp((tapCx - 0.385) * 0.018, -0.008, 0.008) * gazeTap;

    // Subtle upward conical holographic projector beam rising from the rooftop below (y = 0.63 -> 0.56)
    vec2 emit = vec2(0.385, 0.625);
    vec2 relE = vec2(cx - emit.x, emit.y - uv.y);
    if (relE.y > 0.0 && relE.y < 0.28) {
      float coneW = 0.018 + relE.y * 0.52;
      float beam = exp(-pow(relE.x / coneW, 2.0)) * smoothstep(0.28, 0.02, relE.y) * smoothstep(0.0, 0.025, relE.y);
      float bScan = 0.78 + 0.22 * sin(uv.y * 190.0 - ph * 1.6);
      col += mix(vec3(0.32, 0.84, 0.98), vec3(1.0, 0.82, 0.48), 0.42) * beam * bScan * (0.20 + 0.08 * en + 0.14 * max(weather.w, gazeTap)) * (1.0 - 0.55 * d_day);
    }
    // Glowing projector emitter lens on the wedge rooftop
    col += vec3(0.55, 0.92, 1.0) * exp(-dot(vec2(cx - emit.x, uv.y - emit.y), vec2(cx - emit.x, uv.y - emit.y)) / 0.00018) * 0.85 * (1.0 - 0.5 * d_day);

    // Ambient holographic sky halo around her silhouette
    vec2 hSpill = vec2((cx - 0.385) * 1.4, (uv.y - 0.415) * 1.1);
    col += mix(vec3(0.30, 0.72, 0.92), vec3(1.0, 0.82, 0.48), 0.55) * exp(-dot(hSpill, hSpill) / 0.042) * (0.14 + 0.10 * en + 0.16 * weather.w) * (1.0 - 0.55 * d_day);

  float u1 = fract(ph * 0.0345 + 0.18);
  float spFade1 = smoothstep(0.0, 0.09, u1) * smoothstep(1.0, 0.90, u1);
  float passThru = mod(floor(ph * 0.0345 + 0.18), 2.0) < 0.5 ? 1.0 : 0.0;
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
      float gPulse = clamp(max(weather.w, gazeTap), 0.0, 1.0);
      vec2 tapShifted = vec2(clamp(hu - gazeBias * smoothstep(0.60, 0.28, hv), 0.002, 0.998), hv);
      vec3 portrait = sampleLivingGeisha(tapShifted, ph, gPulse, spDist1, wakeOn, fanW, gUv);

      float luma = dot(portrait, vec3(0.299, 0.587, 0.114));
      float holoAlpha = smoothstep(0.032, 0.22, luma) * geisha_ready;
      float softFade = smoothstep(0.0, 0.08, hu) * smoothstep(1.0, 0.90, hu) * smoothstep(0.0, 0.07, hv) * smoothstep(1.0, 0.80, hv);
      float scan = 0.68 + 0.32 * sin(hv * 260.0 - ph * 1.3);
      float wave = 0.90 + 0.10 * sin(hv * 16.0 - ph * 0.55);
      vec3 pShift = texture(geisha_tex, clamp(gUv + vec2(0.004, 0.0), 0.002, 0.998)).rgb;
      vec3 holoCol = portrait * vec3(1.08, 1.00, 0.92) + vec3(0.18, 0.68, 0.92) * max(pShift - portrait, vec3(0.0)) * 0.65;
      holoCol *= (1.0 + fanW * (0.18 + 0.16 * en + 0.40 * weather.w));
      holoCol += vec3(1.0, 0.84, 0.46) * fanW * (0.06 * en + 0.22 * weather.w);

      float pierceRing = 0.0;
      float partHole = 1.0;
      if (wakeOn > 0.01 && spDist1 < 0.15) {
        pierceRing = exp(-pow((spDist1 - 0.040) / 0.016, 2.0)) * wakeOn;
        partHole = 1.0 - 0.42 * exp(-spDist1 * spDist1 / 0.0012) * wakeOn;
        holoCol += mix(vec3(0.32, 0.92, 1.0), vec3(1.0, 0.78, 0.46), 0.45) * pierceRing * 1.35;
      }

      float vis = holoAlpha * softFade * partHole * (0.74 + 0.16 * en + 0.06 * br) * (1.0 - 0.35 * d_day);
      float bgKeep = mix(0.42, 0.78, wakeOn * exp(-spDist1 * 8.0));
      col = mix(col, col * bgKeep + holoCol * scan * wave * 1.18, clamp(vis, 0.0, 0.90));
    }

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

    float u2 = fract(ph * 0.024 + 0.62);
    float spFade2 = smoothstep(0.0, 0.12, u2) * smoothstep(1.0, 0.88, u2);
    float sx2 = mix(0.24, -0.54, u2);
    float sy2 = mix(0.22, 0.27, u2);
    vec2 dp2 = vec2(cx - sx2, uv.y - sy2);
    float head2 = exp(-dot(dp2, dp2) / 0.000032) * 1.15;
    float tail2 = exp(-pow(dp2.y / 0.0028, 2.0)) * smoothstep(0.08, 0.0, dp2.x) * step(0.0, dp2.x) * 0.55;
    col += (vec3(1.0, 0.94, 0.82) * head2 + vec3(1.0, 0.34, 0.28) * tail2) * spFade2 * step(uv.y, st);

    float dustPower = clamp(gazeTap * 1.15 + weather.w * 0.55 + en * 0.22, 0.0, 1.25);
    if (dustPower > 0.04 && cx > 0.18 && cx < 0.58 && uv.y > 0.46) {
      float tAge = wish_tap.w > 19.5 ? wish_tap.z : ph;
      for (int dm = 0; dm < 18; dm++) {
        float fm = float(dm);
        float h1 = h21(vec2(fm, 17.3));
        float h2 = h21(vec2(fm, 43.9));
        float dropP = fract(tAge * (0.14 + 0.08 * h2) + h1);
        float dx0 = 0.385 + (h1 - 0.5) * 0.17 + 0.022 * sin(ph * 1.1 + fm * 1.9 + dropP * 5.0);
        float dy0 = mix(0.50, 0.94, dropP);
        float isRef = step(st, dy0);
        vec2 dpD = vec2((cx - dx0) * (1.0 - 0.35 * isRef), uv.y - dy0);
        float mote = exp(-dot(dpD, dpD) / mix(0.000018, 0.000048, isRef));
        float mEnv = smoothstep(0.0, 0.12, dropP) * smoothstep(1.0, 0.72, dropP) * (0.55 + 0.45 * sin(ph * 3.5 + fm * 4.1));
        vec3 mCol = mix(vec3(0.36, 0.92, 1.0), vec3(1.0, 0.84, 0.46), fract(fm * 0.37));
        col += mCol * mote * mEnv * dustPower * (1.0 - 0.45 * d_day);
      }
    }
  }

  // Slow-drifting volumetric rain-mist bank passing gently across the lower canyon
  if (uv.y < st + 0.02) {
    float mistBand = smoothstep(0.50, 0.73, uv.y) * smoothstep(st + 0.02, st - 0.05, uv.y);
    float mTex = smoothstep(0.34, 0.82, fbm2(vec2(cx * 2.4 - ph * 0.055, uv.y * 5.2 + 1.3)));
    vec3 mistTint = mix(vec3(0.10, 0.19, 0.26), vec3(0.52, 0.44, 0.30), smoothstep(-0.10, 0.46, cx));
    col = mix(col, col + mistTint * (0.22 + 0.10 * en), mistBand * mTex * 0.48 * (1.0 - 0.45 * d_day));
  }

  // Wet mirror canyon street reflection below st
  if (uv.y >= st) {
    float dy = uv.y - st;
    vec3 stBase = mix(vec3(0.010, 0.016, 0.026), vec3(0.24, 0.22, 0.20), d_day);
    float rip = sin(dy * 125.0 - ph * 1.45 + vnoise(vec2(cx * 18.0, dy * 30.0)) * 4.0) * 0.018;
    float rx = cx + rip * (0.4 + dy * 3.0);
    float rCyan = exp(-pow((rx + 0.48) / 0.15, 2.0));
    float rPyr = exp(-pow((rx + 0.07) / 0.24, 2.0));
    float rHolo = exp(-pow((rx - 0.38) / 0.18, 2.0));
    float stFade = exp(-dy * 2.4);
    float shimmer = 0.72 + 0.28 * sin(dy * 88.0 - ph * 1.7 + rx * 20.0);
    col = stBase + (vec3(0.24, 0.82, 0.96) * rCyan * 0.42 + vec3(1.0, 0.76, 0.42) * rPyr * 0.38 + vec3(0.88, 0.84, 0.62) * rHolo * 0.48) * stFade * shimmer * (0.8 + 0.38 * en) * (1.0 - 0.45 * d_day);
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
    vec3 holoScatter = mix(vec3(1.0, 0.86, 0.50), vec3(0.34, 0.94, 1.0), step(0.91, rh));
    vec3 rainTint = mix(rainBase, holoScatter, clamp(holoRainZone * 0.92, 0.0, 1.0));
    rainTint = mix(rainTint, vec3(1.0, 0.90, 0.64), blimpBeamMask * 0.72);
    float rainBoost = 1.0 + holoRainZone * (1.65 + 0.55 * weather.w) + blimpBeamMask * 1.15;
    col += rainTint * streak * (0.11 + 0.14 * weather.x - fl * 0.035) * rainBoost * (1.0 - 0.45 * d_day);
  }
  return col;
}

vec3 midnightLighthouse(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
  float hz = 0.50;
  float cx = (uv.x - 0.5) * aspect;
  float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
  vec2 moonUv = vec2(clamp(0.34 + astro.w * 0.22, 0.22, 0.50), 0.22);
  vec2 sunUv  = vec2(clamp(0.68 + astro.z * 0.20, 0.52, 0.82), 0.21);
  // Deep marine midnight indigo sky with a faint warm twilight horizon band
  vec3 skyN = mix(vec3(0.009, 0.016, 0.038), vec3(0.036, 0.068, 0.128), pow(clamp(uv.y / hz, 0.0, 1.0), 1.55));
  vec3 skyD = mix(vec3(0.46, 0.60, 0.78), vec3(0.90, 0.84, 0.74), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
  vec3 col = mix(skyN, skyD, d_day);
  // Soft coastal dusk/sea mist glow along the horizon
  col += mix(vec3(0.14, 0.20, 0.30), vec3(0.42, 0.38, 0.32), d_day) * exp(-abs(uv.y - hz) * 14.0) * (0.55 + 0.20 * en);
  col += vec3(0.34, 0.21, 0.13) * exp(-abs(uv.y - hz) * 18.0) * exp(-pow((uv.x - 0.82) / 0.36, 2.0)) * 0.45 * (1.0 - 0.5 * d_day);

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
    col += mwCol * mwBand * (0.45 + 0.55 * mwDust) * (0.42 - 0.20 * illum) * (1.0 - d_day);

    // Real astronomical Moon (and Sun+Moon co-visibility in Day mode)
    col += celestialSky(uv, aspect, d_day, moonUv, sunUv, 0.036, 1.0) + seasonalConstellation(uv, aspect, d_day, ph, astro2.x) + shootingStar(uv, aspect, ph, d_day, astro2.y);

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
      col += bCol * (beamCore * 0.58 + beamHaze * 0.24 + backBeam * 0.26) * (0.88 + 0.24 * en) * (1.0 - 0.62 * d_day);
    }

    // Rugged rocky headland cliff
    float inCliff = smoothstep(cliffTop - 0.003, cliffTop + 0.003, uv.y) * step(0.01, cliffSlope);
    if (inCliff > 0.01) {
      float rockTex = fbm2(vec2(lhx * 38.0, (uv.y - cliffTop) * 48.0));
      vec3 rockCol = mix(vec3(0.018, 0.022, 0.032), vec3(0.055, 0.050, 0.046), rockTex);
      rockCol = mix(rockCol, vec3(0.28, 0.29, 0.32), d_day);
      // Warm golden light spilling onto the cliff rock beneath the lighthouse & keeper's cottage
      float cliffLit = exp(-pow((lhx - 0.015) / 0.11, 2.0)) * exp(-max(uv.y - cliffTop, 0.0) * 20.0);
      rockCol += vec3(0.95, 0.72, 0.38) * cliffLit * (0.28 + 0.16 * rockTex) * (1.0 - 0.5 * d_day);
      col = mix(col, rockCol, inCliff * 0.98);
    }

    // Cozy keeper's cottage beside the lighthouse base (right of tower) with warm lit windows
    {
      vec2 cp = vec2(lhx - 0.044, uv.y - (lhBaseY - 0.018));
      float inWall = smoothstep(0.030, 0.027, abs(cp.x)) * smoothstep(0.020, 0.017, abs(cp.y));
      float inRoof = step(abs(cp.x), 0.034) * step(cp.y, -0.016) * step(-0.036 + abs(cp.x) * 0.58, cp.y);
      if (inWall > 0.01 || inRoof > 0.01) {
        vec3 cCol = mix(vec3(0.036, 0.042, 0.055), vec3(0.84, 0.82, 0.78), d_day);
        if (inRoof > 0.01) cCol = mix(vec3(0.018, 0.022, 0.030), vec3(0.28, 0.25, 0.24), d_day);
        float w1 = smoothstep(0.0055, 0.0035, abs(cp.x + 0.010)) * smoothstep(0.007, 0.0045, abs(cp.y + 0.001));
        float w2 = smoothstep(0.0055, 0.0035, abs(cp.x - 0.011)) * smoothstep(0.007, 0.0045, abs(cp.y + 0.001));
        cCol += vec3(1.0, 0.78, 0.38) * max(w1, w2) * 1.35 * (1.0 - 0.4 * d_day);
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
        vec3 tCol = mix(stoneN, stoneD, d_day);
        // Subtle warm lantern down-wash near top of shaft
        tCol += vec3(1.0, 0.82, 0.48) * exp(-max(lhH - th, 0.0) * 28.0) * 0.28 * (1.0 - 0.5 * d_day);
        // Warm glowing arched doorway at base & tiny keeper's window midway up
        float door = smoothstep(0.0048, 0.0032, abs(lhx)) * step(0.0, th) * smoothstep(0.024, 0.019, th);
        float winMid = smoothstep(0.0032, 0.0020, abs(lhx)) * smoothstep(0.0055, 0.0035, abs(th - lhH * 0.52));
        tCol += vec3(1.0, 0.74, 0.32) * (door * 1.45 + winMid * 1.05) * (1.0 - 0.4 * d_day);
        col = mix(col, tCol, inTower);
      }
      // Dark iron gallery balcony deck right beneath lantern room
      float gallery = smoothstep(0.0185, 0.0160, abs(lhx)) * smoothstep(0.0055, 0.0030, abs(th - lhH));
      col = mix(col, vec3(0.018, 0.022, 0.032), gallery);
      // Glowing Fresnel glass lantern room + dark domed cupola cap
      float inLantern = smoothstep(0.0115, 0.0092, abs(lhx)) * step(lhH + 0.003, th) * step(th, lhH + 0.022);
      float inDome = smoothstep(0.0135, 0.0110, length(vec2(lhx, (th - (lhH + 0.022)) * 1.1))) * step(lhH + 0.021, th);
      col = mix(col, mix(vec3(0.022, 0.026, 0.036), vec3(0.26, 0.24, 0.24), d_day), inDome);
      float lanternBloom = exp(-dot(dLamp, dLamp) / 0.00014) * 1.6 + exp(-dot(dLamp, dLamp) / 0.0014) * 0.48 + towardViewer * exp(-length(dLamp) * 8.5) * 0.85;
      col += mix(vec3(1.0, 0.90, 0.64), vec3(0.95, 0.98, 1.0), 0.35) * (inLantern * 1.35 + lanternBloom) * (1.0 - 0.45 * d_day);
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
    col = mix(seaN, seaD, d_day);
    // Subtle pale moonlit/sky sheen across every moving wave crest so the ocean clearly reads as alive & rolling
    col += mix(vec3(0.22, 0.34, 0.52), vec3(0.75, 0.82, 0.88), d_day) * (crest * 0.22 + fineGlint * 0.14) * smoothstep(0.003, 0.04, dy);

    // Live lunar-phase moonlight path (subtle silver thread on crescent nights, broad luminous highway toward Full Moon!)
    float moonCx = (moonUv.x - 0.5) * aspect;
    float pathW = (0.045 + dy * 0.22) * (1.0 + 0.38 * en + 0.12 * br);
    float moonPath = exp(-pow((cx - moonCx) / pathW, 2.0));
    float moonWater = (0.14 + 0.86 * illum) * (1.0 - 0.82 * d_day);
    col += mix(vec3(0.84, 0.91, 1.0), vec3(1.0, 0.94, 0.78), 0.25) * moonPath * (crest * 0.65 + fineGlint * 0.52 + 0.08) * moonWater * smoothstep(0.002, 0.025, dy);
    // Warm sun shimmer on water in Day mode
    if (d_day > 0.01) {
      float sunCx = (sunUv.x - 0.5) * aspect;
      float sunPath = exp(-pow((cx - sunCx) / (0.055 + dy * 0.26), 2.0));
      col += vec3(1.0, 0.92, 0.72) * sunPath * (crest * 0.55 + fineGlint * 0.65) * d_day * 0.65;
    }

    // Warm golden lighthouse & doorway reflection dancing on the moving water directly below the headland (like Photo 2!)
    float lhWaterRef = exp(-pow(lhx / (0.045 + dy * 0.16), 2.0)) * exp(-dy * 2.4) * (0.45 + 0.75 * crest + 0.35 * fineGlint);
    col += vec3(1.0, 0.76, 0.36) * lhWaterRef * (0.58 + 0.20 * en) * (1.0 - 0.45 * d_day);

    // Sweeping lighthouse searchlight reflection skimming across the moving dark ocean waves
    float sweepRefX = (lhX - 0.5) * aspect + sweepX * (0.38 + dy * 1.15);
    float lhBeamRef = exp(-pow((cx - sweepRefX) / (0.10 + dy * 0.32), 2.0)) * (0.32 + 0.68 * crest) * exp(-dy * 2.0);
    col += vec3(0.92, 0.92, 0.78) * lhBeamRef * (0.28 + 0.18 * en) * (1.0 - 0.55 * d_day);

    // Crashing white-silver surf & sea foam curling around the base of the rocky headland & foreground rocks
    float surfBand = exp(-pow((dy - 0.045 * smoothstep(-0.26, 0.05, lhx)) / 0.028, 2.0)) * smoothstep(-0.32, -0.04, lhx) * smoothstep(0.42, 0.06, lhx);
    float foamPulse = 0.55 + 0.45 * sin(ph * 1.15 - lhx * 12.0 + vnoise(vec2(lhx * 22.0, dy * 35.0 - ph * 0.5)) * 4.0);
    float foamTex = smoothstep(0.32, 0.78, fbm2(vec2(lhx * 26.0 + ph * 0.15, dy * 42.0 - ph * 0.45)));
    col += mix(vec3(0.62, 0.74, 0.88), vec3(0.94, 0.96, 0.98), d_day) * surfBand * foamPulse * foamTex * 0.62;

    // Rocky headland submerged cliff foot extending slightly into the surf + dark foreground sea rock (lower-left)
    float footY = hz + 0.052 * smoothstep(-0.20, 0.04, lhx) * smoothstep(0.40, 0.08, lhx) + 0.012 * vnoise(vec2(lhx * 22.0, 4.1)) * smoothstep(-0.22, 0.0, lhx);
    float inFoot = smoothstep(footY + 0.004, footY - 0.004, uv.y) * smoothstep(-0.22, -0.14, lhx) * smoothstep(0.42, 0.30, lhx);
    col = mix(col, mix(vec3(0.012, 0.016, 0.024), vec3(0.22, 0.24, 0.28), d_day), inFoot * 0.94);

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
      col = mix(col, mix(vec3(0.010, 0.014, 0.024), vec3(0.18, 0.20, 0.24), d_day), shipMask * 0.96);

      // Pale V-wake trailing smoothly behind the vessel on the moving dark water
      float behind = -ds.x * dir;
      if (behind > 0.0 && behind < sc * 5.2 && abs(ds.y) < sc * 0.65) {
        float wakeSpread = 0.003 + behind * 0.12;
        float wakeLine = exp(-pow((abs(ds.y) - wakeSpread * 0.72) / (0.0028 + behind * 0.025), 2.0)) * exp(-behind / (sc * 2.6));
        col += mix(vec3(0.42, 0.62, 0.82), vec3(0.86, 0.90, 0.94), d_day) * wakeLine * 0.38;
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
      col += (vec3(1.0, 0.92, 0.72) * wDot + vec3(1.0, 0.20, 0.16) * rDot + vec3(0.18, 1.0, 0.48) * gDot) * (1.0 - 0.55 * d_day);

      // Shimmering vertical Red, Green & Warm-White reflections dancing on the moving waves below each ship!
      if (ds.y > 0.0 && ds.y < 0.16) {
        float wRip = 0.45 + 0.55 * sin(ds.y * 165.0 - ph * 2.2 + wx * 4.0);
        float wDecay = exp(-ds.y * 18.0) * wRip;
        float rRef = exp(-pow((ds.x - pRed.x) / (lr * 1.8 + ds.y * 0.12), 2.0)) * wDecay;
        float gRef = exp(-pow((ds.x - pGreen.x) / (lr * 1.8 + ds.y * 0.12), 2.0)) * wDecay;
        float wRef = exp(-pow((ds.x - pCab.x) / (lr * 2.0 + ds.y * 0.14), 2.0)) * wDecay;
        col += (vec3(1.0, 0.22, 0.18) * rRef * 0.65 + vec3(0.18, 0.98, 0.50) * gRef * 0.65 + vec3(1.0, 0.88, 0.60) * wRef * 0.42) * (1.0 - 0.55 * d_day);
      }
    }

    // Quiet foreground dark sea rock silhouette in the lower-left corner (depth framing like Photo 1 & Photo 7)
    float fgRockH = 0.94 - 0.068 * exp(-pow((uv.x - 0.16) / 0.12, 2.0)) - 0.022 * fbm2(vec2(uv.x * 24.0, 6.3)) * exp(-pow((uv.x - 0.16) / 0.15, 2.0));
    float inFgRock = smoothstep(fgRockH - 0.004, fgRockH + 0.004, uv.y) * smoothstep(0.32, 0.22, uv.x);
    col = mix(col, mix(vec3(0.010, 0.013, 0.020), vec3(0.18, 0.20, 0.23), d_day), inFgRock * 0.95);
  }
  return col;
}

vec3 alpineCabin(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
  float lk = 0.72;
  float cx = (uv.x - 0.5) * aspect;
  float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
  // Crisp Swiss-Alpine blue-hour twilight sky warming subtly toward the horizon
  vec3 skyN = mix(vec3(0.012, 0.024, 0.062), vec3(0.065, 0.115, 0.215), pow(clamp(uv.y / lk, 0.0, 1.0), 1.45));
  vec3 skyD = mix(vec3(0.46, 0.62, 0.82), vec3(0.92, 0.86, 0.78), pow(clamp(uv.y / lk, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, d_day);
  col += mix(vec3(0.14, 0.12, 0.18), vec3(0.32, 0.24, 0.18), d_day) * exp(-pow((uv.y - lk + 0.12) / 0.18, 2.0)) * 0.48;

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
    col += mix(vec3(0.14, 0.58, 0.48), vec3(0.28, 0.36, 0.72), uv.x) * aurBand * aurCurtain * (0.18 + 0.10 * en) * (1.0 - 0.4 * illum) * (1.0 - d_day);

    // Real live astronomical Moon (and Sun+Moon co-visibility in Day mode)
    vec2 aMoonUv = vec2(clamp(0.28 + astro.w * 0.22, 0.16, 0.44), 0.20);
    col += celestialSky(uv, aspect, d_day, aMoonUv, vec2(clamp(0.72 + astro.z * 0.20, 0.56, 0.86), 0.20), 0.030, 0.96) + seasonalConstellation(uv, aspect, d_day, ph, astro2.x) + shootingStar(uv, aspect, ph, d_day, astro2.y);
    if (astro2.z > 0.01 && d_day < 0.5) { float mdH = length((uv - aMoonUv) * vec2(aspect, 1.0)); col += vec3(0.80, 0.88, 1.0) * exp(-pow((mdH - 0.12) / 0.013, 2.0)) * astro2.z * (1.0 - d_day * 2.0) * 0.16; }

    // Snow-dusted Alpine peaks & ski mountain
    float inPeak = smoothstep(skiMtn - 0.0035, skiMtn + 0.0035, uv.y);
    if (inPeak > 0.01) {
      float snowTex = fbm2(vec2(uv.x * 26.0, uv.y * 34.0));
      float snowRim = exp(-max(uv.y - skiMtn, 0.0) * 24.0);
      vec3 mtnN = mix(vec3(0.022, 0.038, 0.076), vec3(0.068, 0.105, 0.175), snowTex * 0.65 + snowRim * 0.55);
      vec3 mtnD = mix(vec3(0.48, 0.56, 0.68), vec3(0.92, 0.94, 0.98), snowRim * 0.65 + snowTex * 0.35);
      vec3 mtnCol = mix(mtnN, mtnD, d_day);
      mtnCol += mix(vec3(0.32, 0.46, 0.70), vec3(0.22, 0.24, 0.28), d_day) * snowRim * (0.45 + 0.25 * illum + 0.15 * en);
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
        col += pisteGlow * piste * (0.46 + 0.14 * en) * (1.0 - 0.55 * d_day);
        // Necklace of crisp slope floodlights curving down the edge of the ski run (like Photo 3!)
        for (int lp = 0; lp < 11; lp++) {
          float lt = (float(lp) + 0.3) / 11.0;
          float lx = mix(0.565, 0.360, lt) + 0.036 * sin(lt * 5.2) - mix(0.013, 0.036, lt);
          float ly = mix(0.345, 0.645, lt);
          vec2 dlp = (uv - vec2(lx, ly)) * vec2(aspect, 1.0);
          float lamp = exp(-dot(dlp, dlp) / 0.000018) * 1.4 + exp(-dot(dlp, dlp) / 0.00028) * 0.28;
          vec3 lCol = lt > 0.65 ? vec3(1.0, 0.82, 0.48) : vec3(0.76, 0.92, 1.0);
          col += lCol * lamp * (1.0 - 0.55 * d_day);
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
          col = mix(col, mix(vec3(0.45, 0.62, 0.85), vec3(0.20, 0.24, 0.30), d_day), cableLine * 0.55);

          // 4 slender steel lift pylons along the ascent with tiny warm summit/tower beacons
          for (int p = 0; p < 4; p++) {
            float pt = (float(p) + 0.8) / 4.6;
            vec2 pTop = mix(botLift, topLift, pt);
            float inPylon = smoothstep(0.0018, 0.0007, abs(uv.x - pTop.x)) * step(pTop.y - 0.004, uv.y) * step(uv.y, pTop.y + 0.026);
            float crossArm = smoothstep(0.0065, 0.0045, abs(uv.x - pTop.x)) * smoothstep(0.0018, 0.0008, abs(uv.y - pTop.y));
            col = mix(col, vec3(0.02, 0.03, 0.05), clamp(max(inPylon, crossArm), 0.0, 1.0) * 0.90);
            vec2 dpL = (uv - vec2(pTop.x, pTop.y - 0.005)) * vec2(aspect, 1.0);
            col += vec3(1.0, 0.82, 0.46) * exp(-dot(dpL, dpL) / 0.000010) * 0.95 * (1.0 - 0.5 * d_day);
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
            col += vec3(0.95, 0.86, 0.65) * exp(-dot(dUp, dUp) / 0.000009) * 0.55 * (1.0 - 0.45 * d_day);

            // Downhill return chair (gliding calmly from topLift -> botLift)
            float uDn = fract(fch / 7.0 - ph * 0.016 + 0.07);
            float sagDn = 0.0045 * sin(uDn * 12.566) * sin(uDn * 12.566);
            vec2 cDn = vec2(mix(botLift.x, topLift.x, uDn), mix(botLift.y, topLift.y, uDn) + sagDn + 0.0110);
            vec2 dDn = (uv - cDn) * vec2(aspect, 1.0);
            float chairDn = smoothstep(0.0038, 0.0019, abs(dDn.x)) * smoothstep(0.0032, 0.0014, abs(dDn.y));
            float hangDn  = smoothstep(0.0011, 0.0004, abs(dDn.x)) * step(-0.0045, dDn.y) * step(dDn.y, 0.0);
            col = mix(col, vec3(0.018, 0.025, 0.040), clamp(max(chairDn, hangDn), 0.0, 1.0) * 0.85);
            col += vec3(0.70, 0.88, 1.0) * exp(-dot(dDn, dDn) / 0.000008) * 0.42 * (1.0 - 0.45 * d_day);
          }
          // Glowing summit lift station house at topLift
          vec2 dSt = (uv - topLift) * vec2(aspect, 1.0);
          float inSt = smoothstep(0.014, 0.011, abs(dSt.x)) * smoothstep(0.009, 0.006, abs(dSt.y));
          col = mix(col, vec3(0.025, 0.032, 0.048), inSt * 0.92);
          col += vec3(1.0, 0.84, 0.52) * exp(-dot(dSt, dSt) / 0.00018) * 0.55 * (1.0 - 0.45 * d_day);
        }
      }
    }

    // Foreground snowy pine valley ridge + distant Swiss ski-resort chalets at the slope base
    float inRidge = smoothstep(valleyY - 0.003, valleyY + 0.003, uv.y);
    col = mix(col, mix(vec3(0.014, 0.024, 0.046), vec3(0.24, 0.30, 0.38), d_day), inRidge * 0.96);

    // Warm distant Alpine village chalets nestled at the foot of the ski run (x = 0.30..0.46)
    for (int v = 0; v < 4; v++) {
      float fv = float(v);
      vec2 vp = vec2(0.305 + fv * 0.044, lk - 0.026 - 0.008 * mod(fv, 2.0));
      vec2 dv = (uv - vp) * vec2(aspect, 1.0);
      float vWall = smoothstep(0.018, 0.015, abs(dv.x)) * smoothstep(0.012, 0.009, abs(dv.y));
      float vRoof = step(abs(dv.x), 0.021) * step(dv.y, -0.009) * step(-0.023 + abs(dv.x) * 0.68, dv.y);
      if (vWall > 0.01 || vRoof > 0.01) {
        vec3 vc = vRoof > 0.01 ? mix(vec3(0.20, 0.25, 0.34), vec3(0.90, 0.92, 0.96), d_day) : mix(vec3(0.03, 0.04, 0.06), vec3(0.45, 0.42, 0.38), d_day);
        float vw = smoothstep(0.0032, 0.0018, abs(abs(dv.x) - 0.006)) * smoothstep(0.0038, 0.0020, abs(dv.y));
        vc += vec3(1.0, 0.78, 0.40) * vw * 1.35 * (1.0 - 0.45 * d_day);
        col = mix(col, vc, clamp(max(vWall, vRoof), 0.0, 1.0));
      }
      col += vec3(1.0, 0.72, 0.32) * exp(-dot(dv, dv) / 0.0012) * 0.14 * (1.0 - 0.5 * d_day);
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
        col += mix(vec3(0.42, 0.48, 0.58), vec3(0.88, 0.90, 0.92), d_day) * smoke * 0.22;
      }
      if (wish_tap.w > 1.5 && wish_tap.z > 0.0 && wish_tap.z < 4.2 && smP.y < 0.02 && smP.y > -0.22 && abs(smP.x) < 0.10) {
        float et = wish_tap.z / 4.2;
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
        vec3 wallCol = mix(vec3(0.024, 0.028, 0.038), vec3(0.24, 0.20, 0.18), d_day);
        // Panoramic lower living-room glass doors + warm upper triangular gable window (like Photo 1!)
        float lowWin = smoothstep(0.036, 0.032, abs(dc.x)) * smoothstep(0.002, 0.006, dc.y) * smoothstep(0.034, 0.030, dc.y);
        float upWin  = smoothstep(0.017, 0.014, abs(dc.x)) * step(roofY + 0.012, dc.y) * smoothstep(-0.006, -0.010, dc.y);
        float mul    = exp(-pow(dc.x / 0.0022, 2.0)) + exp(-pow((abs(dc.x) - 0.018) / 0.0018, 2.0)) * lowWin;
        float winGlow = max(lowWin, upWin) * (1.0 - clamp(mul, 0.0, 0.85));
        wallCol = mix(wallCol, vec3(1.0, 0.72, 0.30) * hearth * 1.35, winGlow);
        col = mix(col, wallCol, inChalet);
      }
      col = mix(col, mix(vec3(0.45, 0.56, 0.74), vec3(0.95, 0.96, 0.98), d_day), inSnowRoof * 0.92);
      // Warm amber hearth light spilling onto the snowy chalet deck
      col += vec3(1.0, 0.66, 0.26) * exp(-dot(dc * vec2(0.85, 1.4), dc * vec2(0.85, 1.4)) / 0.0065) * 0.34 * hearth * (1.0 - 0.45 * d_day);
    }
  } else {
    // Dark frozen alpine lake reflecting the glowing chalet hearth, alpine village & illuminated ski run
    float dy = uv.y - lk;
    float iceTex = fbm2(vec2(cx * 14.0, dy * 34.0));
    vec3 iceN = mix(vec3(0.014, 0.026, 0.056), vec3(0.042, 0.070, 0.120), exp(-dy * 2.8) * (0.68 + 0.32 * iceTex));
    vec3 iceD = mix(vec3(0.50, 0.58, 0.68), vec3(0.76, 0.80, 0.86), exp(-dy * 2.2));
    col = mix(iceN, iceD, d_day);
    float hearth = 0.88 + 0.12 * sin(ph * 1.5) + 0.22 * en;
    // Warm chalet hearth reflection vertically across the frozen ice
    float hRef = exp(-pow(((uv.x - cabUv.x) * aspect) / (0.048 + dy * 0.18), 2.0)) * exp(-dy * 3.0) * (0.72 + 0.28 * iceTex);
    col += vec3(1.0, 0.68, 0.28) * hRef * 0.72 * hearth * (1.0 - 0.45 * d_day);
    // Distant alpine village & cool ice-blue ski-slope reflection on the left-center ice
    float vRef = exp(-pow(((uv.x - 0.37) * aspect) / (0.095 + dy * 0.22), 2.0)) * exp(-dy * 3.8) * (0.7 + 0.3 * iceTex);
    col += mix(vec3(0.45, 0.72, 1.0), vec3(1.0, 0.78, 0.42), 0.45) * vRef * 0.36 * (1.0 - 0.45 * d_day);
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
}

// Helpers for 30 Rain on Penthouse Glass:
// 2-minute Lissajous 3-plane parallax (0.55x distant harbour/mountains/Moon/planes, 1.4x near tower & bokeh, 1.0x glass)
// + 42-orb 3-focal-depth bokeh with aperture-rim brightening + true convex optical "in-drop" clarity.
vec3 penthouseBackdrop(vec2 uv, float aspect, float ph, float en, float d_day, float clarity) {
  // Exact non-repeating 2-minute figure-eight Lissajous drift (freezes cleanly when uMotion = 0)
  float panX = 0.16 * sin(ph * 0.055);
  float panY = 0.052 * sin(ph * 0.037);

  // PLANE 2 (0.55x parallax): Distant harbour skyline, coastal mountains, Earth's live real-phase Moon & blurred aircraft
  vec2 dUv = uv + vec2(panX * 0.55, panY * 0.55);
  float wl = 0.63;
  vec3 bgN = mix(vec3(0.010, 0.016, 0.036), vec3(0.042, 0.062, 0.115), smoothstep(0.05, 0.78, dUv.y));
  vec3 bgD = mix(vec3(0.38, 0.45, 0.54), vec3(0.62, 0.58, 0.54), smoothstep(0.05, 0.78, dUv.y));
  vec3 col = mix(bgN, bgD, d_day);
  // Warm golden-amber atmospheric mist over distant harbour horizon
  col += mix(vec3(0.20, 0.14, 0.08), vec3(0.28, 0.23, 0.18), d_day) * exp(-pow((dUv.y - wl) / 0.21, 2.0)) * 0.68;

  if (dUv.y < wl) {
    // Live Moon + seasonal constellation softly refracted through upper rain pane
    col += celestialSky(dUv, aspect, d_day, vec2(clamp(0.44 + astro.w * 0.22, 0.24, 0.62), 0.20), vec2(clamp(0.66 + astro.z * 0.20, 0.44, 0.80), 0.20), 0.034, mix(0.76, 1.0, clarity));
    // Two soft blurred aircraft gliding across the distant twilight sky (sharper inside raindrops!)
    for (int a = 0; a < 2; a++) {
      float fa = float(a);
      float ap = fract(ph * (fa < 0.5 ? 0.022 : 0.017) + (fa < 0.5 ? 0.31 : 0.74));
      float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
      vec2 apPos = fa < 0.5 ? vec2(mix(0.06, 0.88, ap), mix(0.24, 0.33, ap)) : vec2(mix(0.90, 0.10, ap), mix(0.18, 0.26, ap));
      vec2 dap = (dUv - apPos) * vec2(aspect, 1.0);
      float blurR = mix(0.0115, 0.0046, clarity);
      col += (vec3(1.0, 0.90, 0.72) * exp(-dot(dap, dap) / (blurR * blurR)) * mix(0.58, 0.95, clarity)
            + vec3(1.0, 0.30, 0.24) * exp(-dot(dap - vec2(-0.010, 0.0), dap - vec2(-0.010, 0.0)) / (blurR * blurR)) * 0.45 * (0.5 + 0.5 * sin(ph * 1.8 + fa * 3.0))) * apFade * (1.0 - 0.5 * d_day);
    }
    // Coastal mountain silhouette behind the harbour
    float mtn = wl - (0.095 + 0.050 * sin(dUv.x * 5.2 + 0.4) + 0.026 * cos(dUv.x * 11.4 - 1.0));
    float mEdge = mix(0.028, 0.009, clarity);
    float inMtn = smoothstep(mtn - mEdge, mtn + mEdge, dUv.y);
    col = mix(col, mix(vec3(0.015, 0.022, 0.044), vec3(0.32, 0.36, 0.42), d_day), inMtn * 0.80);
    // Distant misty harbour skyline towers (sharpened inside raindrops!)
    float sbw = 0.052;
    float sid = floor(dUv.x / sbw);
    float sh = h21(vec2(sid, 4.3));
    float sTop = wl - (0.04 + 0.13 * sh);
    float sEdge = mix(0.020, 0.006, clarity);
    float inSkyB = smoothstep(sTop - sEdge, sTop + sEdge, dUv.y);
    col = mix(col, mix(vec3(0.018, 0.028, 0.052), vec3(0.30, 0.34, 0.40), d_day), inSkyB * 0.68);
  } else {
    // Shimmering harbour water reflections below wl
    float dy = dUv.y - wl;
    float rip = sin(dy * 95.0 - ph * 1.1 + dUv.x * 18.0) * 0.012;
    float refBands = exp(-pow(sin((dUv.x + rip) * 19.0), 2.0) * mix(4.0, 8.0, clarity)) * exp(-dy * 3.6);
    col += mix(vec3(1.0, 0.78, 0.42), vec3(0.45, 0.76, 1.0), 0.35 + 0.35 * sin(dUv.x * 12.0)) * refBands * mix(0.24, 0.36, clarity) * (1.0 - 0.5 * d_day);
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
    col += fCol * disc * mix(0.22, 0.42, clarity) * (0.8 + 0.2 * sin(ph * 0.4 + fi)) * (1.0 - 0.45 * d_day);
  }

  // PLANE 1 (1.4x parallax): Dark glass skyscraper RIGHT ACROSS THE STREET (Concept A, right edge)
  vec2 nUv = uv + vec2(panX * 1.40, panY * 1.25);
  {
    float tx = nUv.x - 0.83;
    float tEdge = mix(0.036, 0.012, clarity);
    float inTow = smoothstep(0.18 + tEdge, 0.15, abs(tx)) * smoothstep(0.03, 0.08, nUv.y);
    if (inTow > 0.01) {
      vec3 towCol = mix(vec3(0.014, 0.022, 0.040), vec3(0.26, 0.30, 0.36), d_day);
      float vRib = exp(-pow((abs(tx) - 0.115) / mix(0.016, 0.007, clarity), 2.0)) + exp(-pow((tx + 0.025) / mix(0.014, 0.006, clarity), 2.0)) * 0.65;
      towCol += vec3(0.24, 0.58, 0.96) * vRib * mix(0.28, 0.44, clarity) * (1.0 - 0.45 * d_day);
      // Warm champagne-gold illuminated office floor bands — soft through frosted glass, sharply resolved inside raindrops!
      vec2 wg = vec2((tx + 0.16) * 26.0, nUv.y * 24.0);
      vec2 wi = floor(wg), wf = fract(wg) - 0.5;
      float wh = h21(wi + 6.7);
      float softW = mix(6.5, 22.0, clarity);
      float win = exp(-(wf.x * wf.x * softW + wf.y * wf.y * (softW * 1.5))) * step(0.36, wh) * (0.65 + 0.35 * sin(ph * 0.14 + wh * 28.0));
      towCol += mix(vec3(1.0, 0.80, 0.46), vec3(0.66, 0.88, 1.0), step(0.80, wh)) * win * mix(0.52, 0.88, clarity) * (1.0 + 0.25 * en) * (1.0 - 0.48 * d_day);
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
    col += (vec3(1.0, 0.92, 0.74) * (c1 * 0.44 + c3 * 0.32) + vec3(0.98, 0.30, 0.26) * c2 * 0.38) * mix(1.0, 1.32, clarity) * (1.0 - 0.5 * d_day);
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
    col += bCol * disc * (0.24 + 0.14 * hr) * mix(1.0, 1.24, clarity) * breath * (1.0 - 0.45 * d_day);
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
    col += bCol * disc * (0.20 + 0.14 * hr) * breath * (1.0 - 0.45 * d_day);
  }

  // Frosted condensation veil outside the raindrops (lifts completely inside each convex water droplet!)
  vec3 mistVeil = mix(vec3(0.024, 0.034, 0.056), vec3(0.52, 0.50, 0.48), d_day);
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
  float present = step(mix(0.44, 0.12, weather.x), hc);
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
vec3 penthouseRain(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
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
  vec3 col = penthouseBackdrop(uv - totalNorm * 0.062, aspect, ph, en, d_day, dropMask);
  vec3 N = normalize(vec3(totalNorm * 1.35, 0.84));
  float upperShade = clamp(dot(N, normalize(vec3(-0.20, -0.78, 0.55))), 0.0, 1.0);
  float lowerSpec = pow(clamp(dot(N, normalize(vec3(0.24, 0.78, 0.58))), 0.0, 1.0), 10.0);
  float rimGlint = smoothstep(0.12, 0.55, length(totalNorm)) * dropMask;
  col *= (1.0 - upperShade * dropMask * 0.22) * (1.0 + dropMask * 0.14);
  col += mix(vec3(0.92, 0.96, 1.0), vec3(1.0, 0.86, 0.62), 0.42) * (lowerSpec * 0.68 + rimGlint * 0.16) * dropMask * (0.78 + 0.22 * en);
  return col;
}

float ntBell(float u, float c, float w) {
	float d = abs(u - c);
	d = min(d, 1.0 - d);
	return smoothstep(w, w * 0.35, d);
}

vec3 nightTrain(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float hz = 0.60;
	float cx = (uv.x - 0.5) * aspect;
	float scroll = ph * 0.068;
	float jU = fract(ph / 270.0 + 0.03);
	float wCountry = ntBell(jU, 0.08, 0.14);
	float wOcean   = ntBell(jU, 0.30, 0.14);
	float wCity    = ntBell(jU, 0.54, 0.16);
	float wAlpine  = ntBell(jU, 0.78, 0.13);
	float wForest  = ntBell(jU, 0.94, 0.10);
	float nightMul = 1.0 - 0.55 * d_day;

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
	vec3 col = mix(skyN, skyD, d_day);

	if (wAlpine > 0.02 && uv.y < hz && d_day < 0.6) {
		float aWave = sin(uv.x * 7.5 + ph * 0.11) * 0.045 + sin(uv.x * 13.0 - ph * 0.08) * 0.022;
		float aBand = exp(-pow((uv.y - (0.20 + aWave)) / 0.085, 2.0)) * (0.55 + 0.45 * sin(uv.x * 22.0 + ph * 0.18));
		vec3 aurCol = mix(vec3(0.16, 0.82, 0.62), vec3(0.46, 0.34, 0.86), smoothstep(0.14, 0.28, uv.y));
		col += aurCol * aBand * 0.24 * wAlpine * (1.0 - d_day * 1.5) * (0.8 + 0.25 * en);
	}

	col += celestialSky(uv, aspect, d_day, vec2(clamp(0.28 + astro.w * 0.20, 0.16, 0.44), 0.20), vec2(clamp(0.72 + astro.z * 0.20, 0.56, 0.84), 0.21), 0.030, 0.98);
	col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
	col += shootingStar(uv, aspect, ph, d_day, astro2.y);

	if (uv.y < hz - 0.08) {
		for (int ai = 0; ai < 2; ai++) {
			float fa = float(ai);
			float ap = fract(ph * (fa < 0.5 ? 0.017 : 0.013) + (fa < 0.5 ? 0.18 : 0.64));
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

	float landMask = clamp(wCountry + wForest * 1.1 + (1.0 - clamp(wOcean + wCity + wAlpine, 0.0, 1.0)) * 0.5, 0.0, 1.0);
	if (landMask > 0.01) {
		float hx = cx + scroll * 0.22;
		float hill1 = hz - (0.088 + 0.052 * sin(hx * 1.9 + 0.4) + 0.026 * cos(hx * 4.3 + 1.5)) + (1.0 - landMask) * 0.18;
		float inH1 = smoothstep(hill1 - 0.004, hill1 + 0.004, uv.y) * landMask;
		col = mix(col, mix(vec3(0.020, 0.030, 0.056), vec3(0.35, 0.41, 0.47), d_day), inH1);
		float vx = cx + scroll * 0.56;
		float pineJ = wForest * 0.018 * abs(sin(vx * 36.0)) * (0.5 + 0.5 * cos(vx * 17.0));
		float hill2 = hz + 0.045 - (0.042 + 0.028 * sin(vx * 3.1 + 2.1) + 0.014 * cos(vx * 7.6) + pineJ) + (1.0 - landMask) * 0.16;
		float inH2 = smoothstep(hill2 - 0.004, hill2 + 0.004, uv.y) * landMask;
		col = mix(col, mix(vec3(0.012, 0.018, 0.032), vec3(0.23, 0.28, 0.32), d_day), inH2);
		float sec = floor(vx * 1.1);
		float hasVil = step(0.42, h21(vec2(sec, 3.7)));
		if (hasVil > 0.5 && uv.y > hill2 - 0.008 && uv.y < hz + 0.18) {
			vec2 vg = vec2(vx * 48.0, (uv.y - hill2) * 90.0);
			vec2 vi = floor(vg); vec2 vf = fract(vg) - 0.5;
			float vh = h21(vi + vec2(sec * 11.0, 6.2));
			float vCluster = smoothstep(0.46, 0.12, abs(fract(vx * 1.1) - 0.5));
			float vWin = exp(-dot(vf, vf) * 24.0) * step(0.60, vh) * vCluster * smoothstep(0.15, 0.02, uv.y - hill2);
			col += vec3(1.0, 0.78, 0.42) * vWin * (0.95 + 0.35 * en) * nightMul * landMask;
		}
		if (wForest > 0.05 && uv.y > hz + 0.06 && uv.y < 0.78) {
			float tailP = fract(vx * 0.45 + 0.3);
			vec2 td = vec2((tailP - 0.5) * 1.6, (uv.y - 0.71) * 9.0);
			float tails = exp(-dot(td, td) / 0.0012) * 0.7 + exp(-dot(td - vec2(0.024, 0.0), td - vec2(0.024, 0.0)) / 0.0012) * 0.7;
			col += vec3(1.0, 0.28, 0.22) * tails * wForest * nightMul;
		}
	}

	if (wOcean > 0.01) {
		float seaHz = hz + 0.02;
		if (uv.y > seaHz - 0.005) {
			float wd = clamp((uv.y - seaHz) / (0.82 - seaHz), 0.0, 1.0);
			float wx = cx + scroll * (0.28 + wd * 0.75);
			float swell = sin(wx * 9.0 - ph * 0.65 + wd * 18.0) * 0.5 + cos(wx * 15.0 + ph * 0.42 - wd * 26.0) * 0.5;
			vec3 seaCol = mix(vec3(0.010, 0.018, 0.038), vec3(0.022, 0.042, 0.072), 0.5 + 0.5 * swell);
			seaCol = mix(seaCol, vec3(0.22, 0.36, 0.50), d_day * 0.85);
			float moonX = (clamp(0.28 + astro.w * 0.20, 0.16, 0.44) - 0.5) * aspect;
			float mPath = exp(-pow((cx - moonX) / (0.045 + wd * 0.16), 2.0)) * (0.55 + 0.45 * swell);
			float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
			seaCol += vec3(0.76, 0.86, 1.0) * mPath * (0.14 + 0.36 * illum) * nightMul;
			float seaEdge = smoothstep(seaHz - 0.004, seaHz + 0.005, uv.y);
			col = mix(col, seaCol, seaEdge * wOcean);
		}
		float ocP = clamp((jU - 0.18) / 0.25, 0.0, 1.0);
		float lhX = mix(0.82, -0.78, ocP);
		float lhScale = mix(0.72, 1.08, sin(ocP * 3.14159));
		float headH = 0.075 * lhScale * exp(-pow((cx - lhX) / (0.18 * lhScale), 2.0));
		float inHead = smoothstep(seaHz + 0.005 - headH, seaHz + 0.009 - headH, uv.y) * smoothstep(seaHz + 0.022, seaHz + 0.006, uv.y);
		col = mix(col, mix(vec3(0.014, 0.018, 0.028), vec3(0.18, 0.20, 0.24), d_day), inHead * wOcean);
		float baseY = seaHz - headH * 0.72;
		float twH = 0.155 * lhScale;
		float twTop = baseY - twH;
		float twY = clamp((uv.y - twTop) / max(twH, 0.001), 0.0, 1.0);
		float twW = mix(0.0085, 0.0155, twY) * lhScale;
		float inTow = smoothstep(twW + 0.002, twW - 0.001, abs(cx - lhX)) * step(twTop, uv.y) * step(uv.y, baseY + 0.01);
		if (inTow > 0.02) {
			vec3 tCol = mix(vec3(0.06, 0.07, 0.09), vec3(0.78, 0.78, 0.80), d_day);
			float winDot = exp(-pow((cx - lhX) / (0.003 * lhScale), 2.0)) * (exp(-pow((twY - 0.42) / 0.04, 2.0)) + exp(-pow((twY - 0.74) / 0.04, 2.0)));
			tCol += vec3(1.0, 0.84, 0.48) * winDot * nightMul;
			col = mix(col, tCol, inTow * wOcean);
		}
		float cotX = lhX + 0.036 * lhScale;
		float inCot = step(abs(cx - cotX), 0.024 * lhScale) * step(baseY - 0.026 * lhScale, uv.y) * step(uv.y, baseY + 0.008);
		if (inCot > 0.5) {
			vec3 cCol = mix(vec3(0.025, 0.030, 0.042), vec3(0.45, 0.46, 0.50), d_day);
			float cw = exp(-pow((abs(cx - cotX) - 0.009 * lhScale) / (0.0038 * lhScale), 2.0)) * exp(-pow((uv.y - (baseY - 0.012 * lhScale)) / (0.0045 * lhScale), 2.0));
			cCol += vec3(1.0, 0.82, 0.44) * cw * 1.2 * nightMul;
			col = mix(col, cCol, wOcean);
		}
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
		if (uv.y > seaHz) {
			float lr = exp(-pow((cx - lhX) / (0.032 + (uv.y - seaHz) * 0.18), 2.0)) * exp(-(uv.y - seaHz) * 7.0);
			col += vec3(1.0, 0.84, 0.50) * lr * 0.32 * wOcean * nightMul;
		}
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
			float refM = smoothstep(shY, shY + 0.008, uv.y) * exp(-(uv.y - shY) * 18.0) * (0.65 + 0.35 * sin(uv.y * 160.0 - ph * 2.5));
			float rRef = exp(-pow((cx - (shX - 0.014 * scS)) / 0.009, 2.0)) * refM * 0.65;
			float gRef = exp(-pow((cx - (shX + 0.014 * scS)) / 0.009, 2.0)) * refM * 0.65;
			col += (vec3(1.0, 0.22, 0.20) * (rL + rRef) + vec3(0.20, 0.98, 0.48) * (gL + gRef) + vec3(1.0, 0.94, 0.78) * mL) * wOcean * nightMul;
		}
	}

	if (wCity > 0.01) {
		float cityP = clamp((jU - 0.38) / 0.32, 0.0, 1.0);
		float prox = sin(cityP * 3.14159);
		float cScale = mix(0.30, 1.08, pow(max(prox, 0.0), 0.78));
		float mistAmt = mix(0.62, 0.06, pow(max(prox, 0.0), 0.70));
		float baseLine = hz + 0.14;
		float csx = cx + scroll * 0.36;
		float bIdx = floor(csx * 16.0);
		float bh = 0.07 + 0.22 * pow(h21(vec2(bIdx, 8.3)), 1.45);
		float bTop = baseLine - bh * (0.45 + 0.55 * wCity);
		float inBgTow = step(bTop, uv.y) * step(uv.y, baseLine + 0.04) * wCity;
		if (inBgTow > 0.02) {
			vec3 bgT = mix(vec3(0.016, 0.022, 0.038), vec3(0.30, 0.34, 0.40), d_day);
			vec2 wg = vec2(csx * 120.0, (uv.y - bTop) * 140.0);
			vec2 wi = floor(wg); vec2 wf = fract(wg) - 0.5;
			float wh = h21(wi + bIdx * 5.3);
			float win = exp(-dot(wf, wf) * 28.0) * step(0.64, wh) * smoothstep(0.0, 0.02, uv.y - bTop);
			bgT += mix(vec3(1.0, 0.78, 0.44), vec3(0.38, 0.80, 1.0), step(0.84, wh)) * win * 0.65 * nightMul;
			col = mix(col, bgT, inBgTow * 0.90);
		}
		float pyrX = mix(0.68, -0.78, cityP);
		float pyrH = 0.34 * cScale;
		float pyrY = clamp((baseLine - uv.y) / max(pyrH, 0.001), 0.0, 1.0);
		float pyrHalfW = mix(0.24, 0.078, pyrY) * cScale;
		float dPyr = abs(cx - pyrX);
		float inPyr = smoothstep(pyrHalfW + 0.003, pyrHalfW - 0.002, dPyr) * step(baseLine - pyrH, uv.y) * step(uv.y, baseLine + 0.03);
		if (inPyr > 0.02) {
			vec3 pCol = mix(vec3(0.022, 0.024, 0.036), vec3(0.32, 0.34, 0.38), d_day);
			float rib = exp(-pow(fract((cx - pyrX) / max(0.034 * cScale, 0.002)) - 0.5, 2.0) * 60.0) * 0.25;
			vec2 pwg = vec2((cx - pyrX) / max(0.0075 * cScale, 0.001), (baseLine - uv.y) / max(0.0085 * cScale, 0.001));
			vec2 pwi = floor(pwg); vec2 pwf = fract(pwg) - 0.5;
			float pwh = h21(pwi + 14.2);
			float pWin = exp(-dot(pwf, pwf) * 26.0) * step(0.54, pwh) * (0.72 + 0.28 * sin(ph * 0.22 + pwh * 20.0));
			pCol += vec3(1.0, 0.80, 0.44) * (pWin * 0.72 + rib * 0.45) * nightMul;
			float crown = exp(-pow((uv.y - (baseLine - pyrH)) / (0.006 * cScale), 2.0));
			pCol += vec3(1.0, 0.76, 0.38) * crown * 0.55 * nightMul;
			vec3 cityMist = mix(vec3(0.075, 0.068, 0.088), vec3(0.62, 0.64, 0.68), d_day);
			pCol = mix(pCol, cityMist, mistAmt);
			col = mix(col, pCol, inPyr * wCity);
		}
		float gX = pyrX + 0.31 * cScale;
		float gW = 0.27 * cScale;
		float gH = 0.37 * cScale;
		float gBot = baseLine - 0.055 * cScale;
		float gTop = gBot - gH;
		vec2 emitP = vec2(gX, gBot + 0.045 * cScale);
		if (uv.y < emitP.y && uv.y > gTop) {
			float up = clamp((emitP.y - uv.y) / max(gH, 0.001), 0.0, 1.0);
			float coneW = mix(0.012, 0.14, up) * cScale;
			float cone = exp(-pow((cx - gX) / max(coneW, 0.002), 2.0)) * smoothstep(0.0, 0.15, up) * exp(-up * 2.2);
			col += mix(vec3(0.32, 0.78, 1.0), vec3(1.0, 0.84, 0.48), 0.38) * cone * 0.26 * (1.0 - mistAmt * 0.6) * wCity * nightMul;
		}
		float spU = fract(ph * 0.042 + 0.15);
		float spX = mix(0.76, -0.76, spU);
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
		if (hu >= 0.0 && hu <= 1.0 && hv >= 0.0 && hv <= 1.0 && geisha_ready > 0.5) {
			float fanW = 0.0;
			vec2 gUv = vec2(hu, hv);
			vec3 port = sampleLivingGeisha(vec2(hu, hv), ph, weather.w, spDistT, 1.0, fanW, gUv);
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
			float vis = hAlpha * sFade * partH * (0.82 - mistAmt * 0.48) * wCity * (1.0 - 0.35 * d_day);
			float bgKeep = mix(0.40, 0.76, exp(-spDistT * 8.0));
			col = mix(col, col * bgKeep + holoCol * scan * 1.18, clamp(vis, 0.0, 0.90));
		}
	}

	if (wAlpine > 0.01) {
		float mx = cx + scroll * 0.24;
		float pk1 = hz - (0.22 * abs(sin(mx * 1.65 + 0.7)) + 0.085 * abs(sin(mx * 4.1 - 0.3)) + 0.028 * abs(sin(mx * 9.5))) + (1.0 - wAlpine) * 0.24;
		float inPk1 = smoothstep(pk1 - 0.004, pk1 + 0.004, uv.y) * wAlpine;
		if (inPk1 > 0.01) {
			float snowLine = smoothstep(0.14, 0.02, uv.y - pk1);
			vec3 mtCol = mix(mix(vec3(0.022, 0.034, 0.062), vec3(0.24, 0.32, 0.46), snowLine * 0.85), mix(vec3(0.36, 0.42, 0.50), vec3(0.92, 0.95, 0.98), snowLine), d_day);
			col = mix(col, mtCol, inPk1);
		}
		float sxM = cx + scroll * 0.48;
		float slopeY = hz + 0.05 - (0.095 + 0.065 * sin(sxM * 1.9 + 1.4) + 0.024 * cos(sxM * 5.2)) + (1.0 - wAlpine) * 0.20;
		float inSlope = smoothstep(slopeY - 0.004, slopeY + 0.004, uv.y) * wAlpine;
		if (inSlope > 0.01) {
			col = mix(col, mix(vec3(0.045, 0.072, 0.125), vec3(0.76, 0.82, 0.90), d_day), inSlope);
		}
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
		float chX = skiCtrX + 0.22;
		float chBase = hz + 0.095;
		float roofH = 0.048 * clamp(1.0 - abs(cx - chX) / 0.042, 0.0, 1.0);
		float inCh = step(abs(cx - chX), 0.040) * step(chBase - roofH - 0.016, uv.y) * step(uv.y, chBase);
		if (inCh > 0.5) {
			vec3 chC = mix(vec3(0.020, 0.022, 0.032), vec3(0.32, 0.26, 0.22), d_day);
			float chWin = exp(-pow((cx - chX) / 0.014, 2.0)) * exp(-pow((uv.y - (chBase - 0.016)) / 0.011, 2.0));
			chC += vec3(1.0, 0.72, 0.30) * chWin * 1.45 * nightMul;
			col = mix(col, chC, wAlpine);
		}
		for (int sn = 0; sn < 2; sn++) {
			float fsn = float(sn);
			vec2 sg = vec2((uv.x + ph * (0.045 + fsn * 0.025)) * (26.0 + fsn * 16.0), (uv.y - ph * (0.06 + fsn * 0.03)) * (18.0 + fsn * 10.0));
			vec2 si = floor(sg); vec2 sf = fract(sg) - 0.5;
			float sh = h21(si + fsn * 37.0);
			float flk = exp(-dot(sf, sf) * 42.0) * step(0.82 - 0.14 * weather.x, sh);
			col += vec3(0.92, 0.96, 1.0) * flk * (0.48 - fsn * 0.14) * wAlpine;
		}
	}

	float emb = 0.81 + 0.016 * sin((cx + scroll * 1.4) * 4.5) * (1.0 - max(wOcean, wCity) * 0.8);
	col = mix(col, mix(vec3(0.008, 0.011, 0.018), vec3(0.12, 0.14, 0.17), d_day), smoothstep(emb - 0.006, emb + 0.006, uv.y));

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
		float droop = 4.0 * poleCell * (1.0 - poleCell);
		float w1Y = (poleTopY + 0.030) + 0.062 * droop * poleVis;
		float w2Y = (poleTopY + 0.088) + 0.072 * droop * poleVis;
		float w1 = exp(-pow((uv.y - w1Y) / 0.0021, 2.0));
		float w2 = exp(-pow((uv.y - w2Y) / 0.0021, 2.0)) * smoothstep(0.35, 0.75, poleVis);
		col = mix(col, mix(vec3(0.16, 0.21, 0.30), vec3(0.20, 0.22, 0.26), d_day), clamp(w1 + w2 * 0.85, 0.0, 1.0) * 0.62 * poleVis);
	}

	float sheen = exp(-pow((uv.x * 0.7 - uv.y + 0.28) / 0.16, 2.0)) * 0.030;
	col += vec3(0.75, 0.82, 0.95) * sheen;
	vec2 edge = abs(uv - 0.5) * 2.0;
	float frame = smoothstep(0.89, 1.02, max(edge.x, edge.y));
	col *= (1.0 - frame * 0.58);
	return col;
}

float gigaSeg(vec2 p, vec2 a, vec2 b) {
	vec2 pa = p - a;
	vec2 ba = b - a;
	return length(pa - ba * clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0));
}

float gigaTesla(vec2 q) {
	if (abs(q.x) > 1.02 || abs(q.y) > 0.72) return 0.0;
	float d = 1e5;
	d = min(d, gigaSeg(q, vec2(-0.88, 0.48), vec2(-0.64, 0.48)));
	d = min(d, gigaSeg(q, vec2(-0.76, 0.48), vec2(-0.76, -0.48)));
	d = min(d, gigaSeg(q, vec2(-0.48, 0.48), vec2(-0.48, -0.48)));
	d = min(d, gigaSeg(q, vec2(-0.48, 0.48), vec2(-0.26, 0.48)));
	d = min(d, gigaSeg(q, vec2(-0.48, 0.02), vec2(-0.30, 0.02)));
	d = min(d, gigaSeg(q, vec2(-0.48, -0.48), vec2(-0.26, -0.48)));
	d = min(d, gigaSeg(q, vec2(-0.11, 0.48), vec2(0.11, 0.48)));
	d = min(d, gigaSeg(q, vec2(-0.11, 0.48), vec2(-0.11, 0.02)));
	d = min(d, gigaSeg(q, vec2(-0.11, 0.02), vec2(0.11, 0.02)));
	d = min(d, gigaSeg(q, vec2(0.11, 0.02), vec2(0.11, -0.48)));
	d = min(d, gigaSeg(q, vec2(-0.11, -0.48), vec2(0.11, -0.48)));
	d = min(d, gigaSeg(q, vec2(0.27, 0.48), vec2(0.27, -0.48)));
	d = min(d, gigaSeg(q, vec2(0.27, -0.48), vec2(0.49, -0.48)));
	d = min(d, gigaSeg(q, vec2(0.64, -0.48), vec2(0.76, 0.48)));
	d = min(d, gigaSeg(q, vec2(0.88, -0.48), vec2(0.76, 0.48)));
	d = min(d, gigaSeg(q, vec2(0.69, -0.06), vec2(0.83, -0.06)));
	return smoothstep(0.068, 0.026, d);
}

vec3 cloudSea(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float bankCyc = fract(ph / 90.0);
	float bankDir = mod(floor(ph / 90.0), 2.0) < 0.5 ? 1.0 : -1.0;
	float bankEnv = smoothstep(0.10, 0.24, bankCyc) * smoothstep(0.38, 0.24, bankCyc);
	float bankAng = bankEnv * 0.0436 * bankDir;
	vec2 wuv = vec2(0.5) + (rot2(bankAng) * ((uv - 0.5) * vec2(aspect, 1.0))) / vec2(aspect, 1.0);
	float cx = (wuv.x - 0.5) * aspect;
	float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
	float nightMul = 1.0 - 0.55 * d_day;
	float isDayVista = step(0.35, d_day);
	float nSlots = isDayVista > 0.5 ? 8.0 : 5.0;
	float winPer = 26.0;
	float tapOn = (wish_tap.w >= 2.5 && wish_tap.z > 0.0 && wish_tap.z < 12.0) ? 1.0 : 0.0;
	float tapEnv = tapOn > 0.5 ? smoothstep(0.0, 1.5, wish_tap.z) * smoothstep(12.0, 8.2, wish_tap.z) : 0.0;
	float winSlot = tapEnv > 0.05 ? mod(floor(wish_tap.w - 3.0 + 0.1), nSlots) : mod(floor(ph / winPer), nSlots);
	float winT = tapEnv > 0.05 ? clamp(wish_tap.z / 12.0, 0.0, 1.0) : fract(ph / winPer);
	float openEnv = tapEnv > 0.05 ? tapEnv : smoothstep(0.05, 0.22, winT) * smoothstep(0.96, 0.74, winT);
	float hz = 0.54 + 0.048 * cx * cx;
	vec3 stratN = mix(vec3(0.008, 0.012, 0.030), vec3(0.048, 0.078, 0.165), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.8));
	vec3 stratD = mix(vec3(0.18, 0.40, 0.74), vec3(0.76, 0.87, 0.94), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.45));
	vec3 col = mix(stratN, stratD, d_day);
	float rim = exp(-abs(wuv.y - hz) * 24.0);
	float wideRim = exp(-abs(wuv.y - hz) * 6.5);
	col += mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.90, 0.72), d_day) * rim * (0.72 + 0.28 * en);
	col += mix(vec3(0.32, 0.18, 0.26), vec3(0.42, 0.36, 0.30), d_day) * wideRim * 0.42;
	col += vec3(0.24, 0.80, 0.88) * exp(-abs(wuv.y - hz) * 14.0) * 0.26 * d_day;

	if (wuv.y < hz) {
		vec2 mUv = vec2(clamp(0.32 + astro.w * 0.26, 0.18, 0.52), 0.21);
		col += celestialSky(wuv, aspect, d_day, mUv, vec2(clamp(0.72 + astro.z * 0.22, 0.56, 0.86), 0.22), 0.032, 0.95);
		col += seasonalConstellation(wuv, aspect, d_day, ph, astro2.x);
		col += shootingStar(wuv, aspect, ph, d_day, astro2.y);
		if (astro2.z > 0.01 && d_day < 0.5) {
			float mDist = length((wuv - mUv) * vec2(aspect, 1.0));
			float iceRing = exp(-pow((mDist - 0.125) / 0.014, 2.0)) * astro2.z * (1.0 - d_day * 2.0);
			col += vec3(0.78, 0.86, 1.0) * iceRing * 0.16;
		}
		for (int ai = 0; ai < 2; ai++) {
			float fa = float(ai);
			float ap = fract(ph * (fa < 0.5 ? 0.024 : 0.017) + (fa < 0.5 ? 0.48 : 0.12));
			float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
			vec2 apPos = fa < 0.5
				? vec2(mix(0.10, 0.90, ap), mix(0.36, 0.30, ap))
				: vec2(mix(0.92, 0.08, ap), mix(0.24, 0.31, ap));
			vec2 dap = (wuv - apPos) * vec2(aspect, 1.0);
			float dirS = fa < 0.5 ? -1.0 : 1.0;
			float apCore = exp(-dot(dap, dap) / 0.000016);
			float apNav = exp(-dot(dap - vec2(0.006 * dirS, 0.0), dap - vec2(0.006 * dirS, 0.0)) / 0.000008) * (0.5 + 0.5 * sin(ph * (2.0 + fa * 0.4)));
			float tAlong = dap.x * dirS;
			float trailLen = mix(0.14, 0.32, d_day);
			float trailW = mix(0.0026, 0.0038 + tAlong * 0.012, d_day);
			float contrail = exp(-pow(dap.y / trailW, 2.0)) * smoothstep(trailLen, 0.0, tAlong) * step(0.0, tAlong) * mix(0.22, 0.58, d_day);
			col += (vec3(1.0, 0.96, 0.88) * apCore * 1.1 + (fa < 0.5 ? vec3(1.0, 0.30, 0.24) : vec3(0.26, 0.94, 0.50)) * apNav * 0.85 * (1.0 - 0.55 * d_day) + mix(vec3(0.84, 0.88, 0.96), vec3(0.98, 0.99, 1.0), d_day) * contrail) * apFade;
		}
		if (isDayVista > 0.5 && winSlot > 0.5 && winSlot < 1.5 && openEnv > 0.05) {
			float lu = clamp(winT * 1.15, 0.0, 1.0);
			vec2 rHead = vec2(mix(0.36, 0.62, pow(lu, 1.15)), mix(hz + 0.01, 0.16, pow(lu, 0.78)));
			float curveX = mix(0.36, 0.62, pow(clamp((hz - wuv.y) / max(hz - 0.16, 0.05), 0.0, 1.0), 1.48));
			float belowHead = smoothstep(rHead.y - 0.005, rHead.y + 0.018, wuv.y);
			float plumeW = 0.0035 + max(wuv.y - rHead.y, 0.0) * 0.032;
			float plume = exp(-pow((wuv.x - curveX) / plumeW, 2.0)) * belowHead * smoothstep(0.0, 0.12, lu) * smoothstep(1.0, 0.84, lu);
			col += vec3(0.99, 0.97, 0.94) * plume * 0.62 * openEnv * d_day;
			vec2 drh = (wuv - rHead) * vec2(aspect, 1.0);
			col += vec3(1.0, 0.82, 0.42) * exp(-dot(drh, drh) / 0.000035) * 1.8 * openEnv * d_day * smoothstep(0.95, 0.75, lu);
		}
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
					float relH = clamp((hz - wuv.y) / max(craterFlat, 0.02), 0.0, 1.0);
					float snowLine = 0.56 + 0.09 * sin(dx * 55.0 + 0.8) + 0.05 * cos(dx * 110.0);
					float isSnow = smoothstep(snowLine - 0.06, snowLine + 0.06, relH);
					float sunSide = smoothstep(-0.08, 0.08, dx);
					vec3 rockCol = mix(vec3(0.24, 0.32, 0.48), vec3(0.46, 0.50, 0.60), sunSide * 0.75);
					vec3 snowCol = mix(vec3(0.76, 0.84, 0.94), vec3(1.0, 0.97, 0.90), sunSide * 0.85);
					vec3 fjCol = mix(rockCol, snowCol, isSnow);
					fjCol = mix(vec3(0.84, 0.90, 0.95), fjCol, smoothstep(0.0, 0.32, relH));
					col = mix(col, fjCol, inFuji * openEnv * d_day * 0.95);
				}
			}
		}
	}
	if (wuv.y >= hz) {
		float dy = max(wuv.y - hz, 0.004);
		float z = 0.26 / dy;
		float windBoost = 1.0 + weather.y * 0.45;
		vec2 cp = vec2(cx * z * 0.65, z * 0.45 + ph * 0.14 * windBoost);
		float c1 = fbm2(cp * 0.75);
		float c2 = fbm2(cp * 1.55 + vec2(3.4, -ph * 0.04));
		float height = clamp(c1 * 0.68 + c2 * 0.32, 0.0, 1.0);
		float cBack = fbm2((cp + vec2(0.0, 0.18)) * 0.75);
		float lit = clamp((height - cBack) * 3.2 + 0.45, 0.0, 1.0);
		float nearHoriz = exp(-dy * 4.8);
		vec3 valleyN = vec3(0.018, 0.028, 0.064);
		vec3 crestN = mix(vec3(0.32, 0.42, 0.62) * (0.65 + 0.35 * illum), vec3(1.0, 0.78, 0.48), nearHoriz * 0.85);
		vec3 valleyD = vec3(0.58, 0.67, 0.79);
		vec3 crestD = vec3(1.00, 0.99, 0.96);
		vec3 cloudN = mix(valleyN, crestN, smoothstep(0.24, 0.82, height) * (0.55 + 0.45 * lit));
		vec3 cloudD = mix(valleyD, crestD, smoothstep(0.20, 0.80, height) * (0.62 + 0.38 * lit));
		vec3 cloudCol = mix(cloudN, cloudD, d_day);
		cloudCol += mix(vec3(0.95, 0.68, 0.34), vec3(1.0, 0.93, 0.80), d_day) * nearHoriz * (0.35 + 0.22 * en) * smoothstep(0.35, 0.75, height);

		if (weather.x > 0.04 && d_day < 0.75) {
			float ltSlot = floor(ph / 24.0 + 0.31);
			float ltU = fract(ph / 24.0 + 0.31);
			if (ltU < 0.22) {
				float pulse = sin((ltU / 0.22) * 3.14159);
				float softSheet = pulse * pulse * (0.72 + 0.28 * sin(ltU * 48.0));
				vec2 stormC = vec2(0.22 + 0.56 * h21(vec2(ltSlot, 19.3)), hz + 0.09 + 0.14 * h21(vec2(ltSlot, 7.1)));
				vec2 sd = (wuv - stormC) * vec2(aspect, 1.4);
				float glow = exp(-dot(sd, sd) / 0.028) * (1.0 - height * 0.45) * softSheet * weather.x * (1.0 - d_day * 0.8);
				cloudCol += mix(vec3(0.52, 0.38, 0.82), vec3(1.0, 0.72, 0.46), 0.45 + 0.35 * c2) * glow * 0.55;
			}
		}

		if (openEnv > 0.01 && wuv.y > hz + 0.03) {
			vec2 winC = tapEnv > 0.05 ? vec2(wish_tap.x, clamp(wish_tap.y, hz + 0.08, 0.86)) : vec2(mix(0.46, 0.34, winT), mix(0.71, 0.80, winT));
			vec2 wd = (wuv - winC) * vec2(aspect, 1.0);
			float wWarp = (fbm2(cp * 0.48 + vec2(1.7, 3.1)) - 0.5) * 0.72 + (c1 - 0.5) * 0.46 + (c2 - 0.5) * 0.28;
			float ellip = length(vec2(wd.x / 0.32, wd.y / 0.175)) + wWarp;
			float openRad = mix(0.28, 1.08, openEnv);
			float hole = smoothstep(openRad, openRad - 0.48, ellip) * openEnv * smoothstep(hz + 0.03, hz + 0.12, wuv.y);
			float wisp = smoothstep(0.48, 0.84, c2) * 0.34;
			float holeVis = clamp(hole * (1.0 - wisp), 0.0, 1.0);
			float crestRim = smoothstep(openRad + 0.16, openRad - 0.08, ellip) * smoothstep(openRad - 0.46, openRad - 0.12, ellip) * smoothstep(0.42, 0.78, height) * openEnv * smoothstep(hz + 0.03, hz + 0.12, wuv.y);

			if (holeVis > 0.005) {
				vec2 gp = vec2(wd.x - (winT - 0.5) * 0.08, wd.y + (winT - 0.5) * 0.045);
				vec3 gCol = mix(vec3(0.012, 0.018, 0.032), vec3(0.26, 0.32, 0.38), d_day);

				if (isDayVista > 0.5) {
					if (winSlot < 0.5) {
						if (cloud_vistas_ready > 0.5) {
							vec2 auv = vec2(clamp(0.25 + gp.x * 1.48, 0.008, 0.492), clamp(0.50 + gp.y * 2.55, 0.015, 0.985));
							gCol = texture(cloud_vistas_tex, auv).rgb * vec3(1.03, 1.01, 0.96);
						} else {
							float hills = fbm2(gp * 16.0 + vec2(1.4, 2.7));
							gCol = mix(vec3(0.34, 0.41, 0.28), vec3(0.68, 0.59, 0.44), smoothstep(0.32, 0.74, hills));
							vec2 rp = rot2(-0.16) * (gp - vec2(0.010, -0.014));
							float inGiga = smoothstep(0.003, -0.002, max(max(abs(rp.x) - 0.112, abs(rp.y) - 0.031), (rp.x + rp.y) - 0.126));
							if (inGiga > 0.01) {
								vec3 roofCol = vec3(0.93, 0.92, 0.89);
								float inSolar = smoothstep(0.003, -0.002, max(abs(rp.x) - 0.098, abs(rp.y) - 0.023));
								roofCol = mix(roofCol, vec3(0.13, 0.16, 0.22), inSolar * 0.92);
								roofCol = mix(roofCol, vec3(0.98, 0.96, 0.90), gigaTesla(vec2(rp.x / 0.092, -rp.y / 0.024)) * inSolar);
								gCol = mix(gCol, roofCol, inGiga);
							}
						}
					} else if (winSlot < 1.5) {
						if (cloud_vistas_ready > 0.5) {
							vec2 auv = vec2(clamp(0.75 + gp.x * 1.48, 0.508, 0.992), clamp(0.50 + gp.y * 2.55, 0.015, 0.985));
							gCol = texture(cloud_vistas_tex, auv).rgb * vec3(1.03, 1.01, 0.97);
							float wvS = sin(gp.y * 72.0 - ph * 1.2) * 0.5 + 0.5;
							gCol += vec3(0.06, 0.10, 0.11) * wvS * smoothstep(0.03, 0.10, gp.x);
						} else {
							float coastX = 0.042 + 0.022 * sin(gp.y * 17.0 + 0.5);
							float dSea = gp.x - coastX;
							gCol = dSea > 0.0 ? mix(vec3(0.05, 0.34, 0.48), vec3(0.24, 0.74, 0.74), exp(-dSea * 14.0)) : vec3(0.72, 0.64, 0.50);
							gCol = mix(gCol, vec3(0.96, 0.97, 0.98), clamp(exp(-pow(dSea / 0.0055, 2.0)) * 0.85, 0.0, 0.9));
						}
					} else if (winSlot < 2.5) {
						float hill = fbm2(gp * 16.0 + vec2(4.2, 1.9));
						gCol = mix(vec3(0.20, 0.27, 0.34), vec3(0.38, 0.46, 0.44), smoothstep(0.28, 0.78, hill));
						float radRidge = 0.5 + 0.5 * sin(atan(gp.y + 0.14, gp.x) * 18.0 + hill * 3.0);
						gCol *= (0.86 + 0.24 * radRidge);
						vec2 lk = gp - vec2(0.024, 0.012);
						float lkShape = length(lk * vec2(0.68, 1.45)) + 0.014 * sin(atan(lk.y, lk.x) * 3.0 + 0.8);
						float inLk = smoothstep(0.056, 0.042, lkShape);
						vec3 lkCol = mix(vec3(0.46, 0.62, 0.76), vec3(0.96, 0.94, 0.86), 0.48 + 0.42 * exp(-pow(lk.x / 0.028, 2.0)));
						gCol = mix(gCol, lkCol, inLk);
					} else if (winSlot < 3.5) {
						float strat = fbm2(gp * 18.0 + vec2(2.1, 5.4));
						vec2 hb = gp - vec2(0.015, 0.004);
						float ang = atan(hb.y, hb.x);
						float rLoop = length(hb * vec2(0.92, 1.18));
						float dArc = abs(rLoop - 0.058) + smoothstep(0.4, 1.0, -hb.x / max(rLoop, 0.001)) * 0.06;
						float dArm1 = abs(hb.y + 0.050) + step(0.005, hb.x) * 0.12;
						float dArm2 = abs(hb.y - 0.050) + step(0.005, hb.x) * 0.12;
						float dRiver = min(dArc, min(dArm1, dArm2)) + (strat - 0.5) * 0.009;
						float wall = smoothstep(0.010, 0.034, dRiver);
						float strataBand = 0.5 + 0.5 * sin(wall * 28.0 + strat * 4.5);
						vec3 rimCol = mix(vec3(0.72, 0.40, 0.24), vec3(0.88, 0.58, 0.36), strataBand);
						vec3 chasmCol = mix(vec3(0.26, 0.12, 0.10), vec3(0.50, 0.25, 0.16), smoothstep(0.0, 0.55, hb.x + hb.y + 0.12));
						gCol = mix(chasmCol, rimCol, wall);
						float inColRiv = smoothstep(0.013, 0.007, dRiver);
						vec3 crCol = mix(vec3(0.08, 0.48, 0.46), vec3(0.22, 0.74, 0.66), 0.55 + 0.45 * sin(ang * 4.0 + ph * 0.5));
						gCol = mix(gCol, crCol, inColRiv);
					} else if (winSlot < 4.5) {
						float wvM = sin(gp.x * 52.0 + ph * 0.6) * 0.5 + cos(gp.y * 44.0 - ph * 0.4) * 0.5;
						gCol = mix(vec3(0.02, 0.10, 0.28), vec3(0.03, 0.15, 0.36), 0.5 + 0.5 * wvM);
						for (int at = 0; at < 2; at++) {
							vec2 ac = at == 0 ? vec2(-0.020, 0.006) : vec2(0.092, -0.024);
							float sc = at == 0 ? 1.0 : 0.58;
							vec2 ad = (gp - ac) / sc;
							float aAng = atan(ad.y, ad.x);
							float rAt = length(ad * vec2(0.86, 1.18)) + 0.010 * sin(aAng * 3.0 + float(at) * 2.1) + 0.005 * cos(aAng * 5.0);
							float reefGlow = smoothstep(0.088, 0.056, rAt);
							float lagoon = smoothstep(0.068, 0.044, rAt);
							gCol = mix(gCol, vec3(0.06, 0.48, 0.64), reefGlow * 0.82);
							gCol = mix(gCol, vec3(0.18, 0.84, 0.82), lagoon * 0.90);
							float sandRing = exp(-pow((rAt - 0.050) / 0.0085, 2.0)) * smoothstep(-0.3, 0.6, sin(aAng * 2.0 + 0.6));
							float islCore = smoothstep(0.020, 0.010, length(ad - vec2(-0.010, 0.004)));
							gCol = mix(gCol, vec3(0.98, 0.95, 0.87), clamp(sandRing + smoothstep(0.024, 0.015, length(ad - vec2(-0.010, 0.004))), 0.0, 1.0));
							gCol = mix(gCol, vec3(0.16, 0.44, 0.22), islCore);
							if (at == 0) {
								float pierR = length(ad - vec2(0.016, -0.008));
								float pierArc = exp(-pow((pierR - 0.024) / 0.0022, 2.0)) * step(-0.2, ad.x - 0.010);
								float villas = pierArc * (0.55 + 0.45 * step(0.45, sin(atan(ad.y + 0.008, ad.x - 0.016) * 26.0)));
								gCol = mix(gCol, vec3(0.94, 0.84, 0.66), clamp(villas, 0.0, 1.0));
							}
						}
					} else if (winSlot < 5.5) {
						float fogN = fbm2(gp * 11.0 + vec2(ph * 0.035, -ph * 0.015));
						float fogN2 = fbm2(gp * 21.0 + vec2(-ph * 0.025, 2.3));
						float fogM = clamp(fogN * 0.65 + fogN2 * 0.35, 0.0, 1.0);
						gCol = mix(vec3(0.14, 0.28, 0.42), vec3(0.90, 0.91, 0.94), smoothstep(0.18, 0.62, fogM));
						vec2 bp = rot2(-0.18) * (gp - vec2(0.0, 0.006));
						vec3 ggOrange = vec3(0.84, 0.25, 0.14);
						vec3 ggLit = vec3(0.96, 0.42, 0.22);
						float t1x = -0.056;
						float t2x = 0.056;
						float cableY = -0.048 + 0.044 * (1.0 - pow(clamp(abs(bp.x) / 0.056, 0.0, 1.0), 1.85));
						if (abs(bp.x) > 0.056) {
							float outU = clamp((abs(bp.x) - 0.056) / 0.068, 0.0, 1.0);
							cableY = mix(-0.048, 0.006, pow(outU, 0.72));
						}
						float mainCab = exp(-pow((bp.y - cableY) / 0.0022, 2.0)) * smoothstep(0.13, 0.11, abs(bp.x));
						float deckY = 0.006;
						float deck = smoothstep(0.0036, 0.0014, abs(bp.y - deckY)) * smoothstep(0.14, 0.11, abs(bp.x)) * 0.48;
						float susp = step(cableY, bp.y) * step(bp.y, deckY) * exp(-pow((fract(bp.x * 95.0) - 0.5) * 8.0, 2.0)) * 0.32 * smoothstep(0.12, 0.10, abs(bp.x));
						gCol = mix(gCol, ggOrange, clamp(mainCab + deck + susp, 0.0, 0.90));
						for (int tw = 0; tw < 2; tw++) {
							float tx = tw == 0 ? t1x : t2x;
							float dtx = bp.x - tx;
							float legs = (smoothstep(0.0032, 0.0014, abs(dtx - 0.0055)) + smoothstep(0.0032, 0.0014, abs(dtx + 0.0055))) * step(-0.054, bp.y) * step(bp.y, 0.022);
							float struts = step(abs(dtx), 0.0065) * (smoothstep(0.0025, 0.001, abs(bp.y + 0.048)) + smoothstep(0.0025, 0.001, abs(bp.y + 0.030)) + smoothstep(0.0025, 0.001, abs(bp.y + 0.012)));
							float tMask = clamp(legs + struts, 0.0, 1.0);
							vec3 tCol = mix(ggOrange, ggLit, smoothstep(-0.006, 0.006, -dtx));
							float fogLap = smoothstep(0.004, 0.024, bp.y) * smoothstep(0.35, 0.72, fogM);
							gCol = mix(gCol, tCol, tMask * (1.0 - fogLap * 0.75));
						}
					} else if (winSlot < 6.5) {
						float dune = sin((gp.x * 46.0 + gp.y * 22.0) + fbm2(gp * 14.0) * 4.5) * 0.5 + 0.5;
						gCol = mix(vec3(0.76, 0.56, 0.34), vec3(0.92, 0.75, 0.48), dune);
						float nileEdge = 0.068 + 0.014 * sin(gp.y * 22.0 + 0.5);
						float inGreen = smoothstep(nileEdge - 0.008, nileEdge + 0.008, gp.x);
						gCol = mix(gCol, mix(vec3(0.20, 0.42, 0.22), vec3(0.32, 0.52, 0.28), fbm2(gp * 32.0)), inGreen * 0.92);
						float nileRiv = smoothstep(0.012, 0.006, abs(gp.x - (nileEdge + 0.036 + 0.008 * cos(gp.y * 28.0))));
						gCol = mix(gCol, vec3(0.18, 0.46, 0.58), nileRiv);
						for (int py = 0; py < 3; py++) {
							vec2 pc = py == 0 ? vec2(-0.044, -0.026) : (py == 1 ? vec2(-0.002, 0.006) : vec2(0.028, 0.034));
							float ps = py == 0 ? 0.025 : (py == 1 ? 0.022 : 0.013);
							vec2 pd = rot2(0.12) * (gp - pc);
							float shU = clamp((pd.x - ps * 0.2) / (ps * 2.2), 0.0, 1.0);
							float shY = pd.y + shU * ps * 0.95;
							float inPSh = step(0.0, pd.x + ps * 0.4) * smoothstep(ps * (1.0 - shU), ps * (0.9 - shU), abs(shY)) * step(shU, 0.99);
							gCol *= (1.0 - inPSh * 0.44);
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
						float basalt = fbm2(gp * 24.0 + vec2(1.1, 3.8));
						gCol = mix(vec3(0.055, 0.060, 0.072), vec3(0.13, 0.14, 0.16), basalt);
						float warp1 = fbm2(gp * 12.0 + vec2(0.0, -ph * 0.02)) * 2.6;
						float warp2 = fbm2(gp * 24.0 + vec2(3.7, -ph * 0.03)) * 1.8;
						float b1 = pow(clamp(1.0 - abs(sin(gp.x * 38.0 + warp1 + gp.y * 8.0)), 0.0, 1.0), 7.0);
						float b2 = pow(clamp(1.0 - abs(sin(gp.x * 64.0 - warp2 + gp.y * 14.0)), 0.0, 1.0), 8.0);
						float b3 = pow(clamp(1.0 - abs(sin(gp.x * 26.0 + warp1 * 0.7 - gp.y * 10.0)), 0.0, 1.0), 6.0);
						gCol = mix(gCol, vec3(0.18, 0.72, 0.76), clamp(b1 * 0.92, 0.0, 1.0));
						gCol = mix(gCol, vec3(0.80, 0.56, 0.26), clamp(b3 * 0.82 * (1.0 - b1 * 0.5), 0.0, 1.0));
						gCol = mix(gCol, vec3(0.82, 0.88, 0.94), clamp(b2 * 0.88, 0.0, 1.0));
						float atlY = 0.066 + 0.012 * sin(gp.x * 24.0 + 0.9);
						float inAtl = smoothstep(atlY - 0.004, atlY + 0.005, gp.y);
						float surfLine = exp(-pow((gp.y - atlY) / 0.0045, 2.0));
						gCol = mix(gCol, vec3(0.06, 0.14, 0.24), inAtl);
						gCol = mix(gCol, vec3(0.92, 0.95, 0.98), surfLine * 0.85);
					}
				} else {
					if (winSlot < 0.5) {
						gCol = mix(vec3(0.014, 0.018, 0.034), vec3(0.24, 0.27, 0.33), d_day);
						vec2 ag = gp * vec2(44.0, 62.0);
						vec2 ai = floor(ag); vec2 af = fract(ag) - 0.5;
						float ah = h21(ai + 7.1);
						float avLine = exp(-pow(af.x * 7.0, 2.0)) * 0.35 + exp(-pow(af.y * 7.0, 2.0)) * 0.35;
						float cDot = exp(-dot(af, af) * 20.0) * step(0.45, ah);
						gCol += mix(vec3(1.0, 0.78, 0.42), vec3(0.32, 0.78, 1.0), step(0.76, ah)) * (cDot * 0.75 + avLine * 0.25) * nightMul;
						vec2 pp = gp - vec2(-0.078, 0.012);
						float pBase = max(abs(pp.x) / 0.068, abs(pp.y) / 0.052);
						if (pBase < 1.0) {
							float tier = fract(pBase * 5.0);
							float pStep = exp(-pow((tier - 0.5) * 6.0, 2.0));
							vec3 pyrC = mix(vec3(0.025, 0.026, 0.040), vec3(0.34, 0.35, 0.38), d_day);
							pyrC += vec3(1.0, 0.80, 0.44) * (pStep * 0.58 + exp(-pBase * 3.8) * 0.62) * nightMul;
							gCol = mix(gCol, pyrC, smoothstep(1.0, 0.88, pBase));
						}
						vec2 hp = gp - vec2(0.068, -0.008);
						float hu = (hp.x + 0.058) / 0.116;
						float hv = (hp.y + 0.072) / 0.144;
						if (hu >= 0.0 && hu <= 1.0 && hv >= 0.0 && hv <= 1.0 && geisha_ready > 0.5) {
							float fwC = 0.0; vec2 guC = vec2(hu, hv);
							vec3 port = sampleLivingGeisha(vec2(hu, hv), ph, weather.w, 1.0, 0.0, fwC, guC);
							float luma = dot(port, vec3(0.299, 0.587, 0.114));
							float hA = smoothstep(0.04, 0.22, luma) * smoothstep(0.0, 0.10, hu) * smoothstep(1.0, 0.90, hu) * smoothstep(0.0, 0.10, hv) * smoothstep(1.0, 0.82, hv);
							float scan = 0.72 + 0.28 * sin(hv * 110.0 - ph * 1.4);
							gCol = mix(gCol, gCol * 0.35 + (port * vec3(1.10, 1.02, 0.92) + vec3(0.18, 0.70, 0.95) * 0.15) * scan * 1.25, clamp(hA * 0.92, 0.0, 0.92));
						}
						vec2 sp = gp - vec2(mix(0.14, -0.14, fract(ph * 0.08 + 0.2)), -0.045);
						gCol += vec3(0.65, 0.92, 1.0) * exp(-dot(sp, sp) / 0.00003) * 1.4 * nightMul;
					} else if (winSlot < 1.5) {
						float wv = sin(gp.x * 46.0 - ph * 0.8) * 0.5 + cos(gp.y * 58.0 + ph * 0.5) * 0.5;
						gCol = mix(vec3(0.009, 0.018, 0.040), vec3(0.020, 0.042, 0.075), 0.5 + 0.5 * wv);
						gCol = mix(gCol, vec3(0.20, 0.36, 0.52), d_day * 0.85);
						vec2 hd = gp - vec2(0.088, -0.022);
						float inLand = smoothstep(0.076, 0.052, length(hd * vec2(0.85, 1.35)) + 0.012 * sin(atan(hd.y, hd.x) * 4.0));
						gCol = mix(gCol, mix(vec3(0.018, 0.024, 0.036), vec3(0.28, 0.30, 0.28), d_day), inLand);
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
						float ridge = fbm2(gp * 14.0 + vec2(2.3, 1.7));
						gCol = mix(mix(vec3(0.022, 0.036, 0.068), vec3(0.32, 0.44, 0.62), smoothstep(0.35, 0.78, ridge)), mix(vec3(0.55, 0.62, 0.70), vec3(0.95, 0.97, 1.0), smoothstep(0.30, 0.72, ridge)), d_day);
						float pisteX = -0.025 + 0.055 * sin(gp.y * 26.0 + 0.8);
						float inPiste = exp(-pow((gp.x - pisteX) / 0.017, 2.0)) * smoothstep(0.095, 0.055, abs(gp.y));
						gCol += vec3(0.58, 0.84, 1.0) * inPiste * 0.58 * nightMul;
						for (int sk = 0; sk < 4; sk++) {
							float fsk = float(sk);
							float sku = fract(ph * 0.075 + fsk * 0.25);
							float sky = mix(-0.082, 0.082, sku);
							float skx = -0.025 + 0.055 * sin(sky * 26.0 + 0.8) + 0.007 * sin(sku * 22.0 + fsk);
							vec2 dSk = gp - vec2(skx, sky);
							gCol += vec3(1.0, 0.88, 0.55) * exp(-dot(dSk, dSk) / 0.000018) * 1.65 * nightMul;
						}
						vec2 lakeD = gp - vec2(0.082, 0.026);
						float inLake = smoothstep(0.044, 0.028, length(lakeD * vec2(0.85, 1.35)));
						gCol = mix(gCol, mix(vec3(0.014, 0.026, 0.050), vec3(0.32, 0.46, 0.60), d_day), inLake * 0.90);
						vec2 chD = gp - vec2(0.048, -0.014);
						gCol += vec3(1.0, 0.74, 0.32) * (exp(-dot(chD, chD) / 0.000055) * 1.9 + exp(-dot(chD, chD) / 0.00065) * 0.55) * nightMul;
					} else if (winSlot < 3.5) {
						float canopy = fbm2(gp * 26.0 + vec2(sin(ph * 0.3) * 0.15, 0.0));
						gCol = mix(mix(vec3(0.012, 0.032, 0.028), vec3(0.035, 0.088, 0.065), canopy), mix(vec3(0.14, 0.26, 0.18), vec3(0.28, 0.44, 0.30), canopy), d_day);
						vec2 pd = gp - vec2(0.012, 0.006);
						float inPond = smoothstep(0.068, 0.048, length(pd * vec2(0.82, 1.25)));
						gCol = mix(gCol, mix(vec3(0.008, 0.016, 0.022), vec3(0.16, 0.24, 0.26), d_day), inPond);
						for (int k = 0; k < 2; k++) {
							float ka = ph * (k == 0 ? 0.38 : -0.32) + float(k) * 3.14;
							vec2 kp = pd - vec2(cos(ka) * 0.032, sin(ka) * 0.018);
							gCol += (k == 0 ? vec3(1.0, 0.72, 0.28) : vec3(1.0, 0.90, 0.68)) * exp(-dot(kp, kp) / 0.000028) * 1.7 * inPond;
						}
						vec2 lanD = gp - vec2(-0.062, -0.012);
						gCol += vec3(1.0, 0.78, 0.38) * (exp(-dot(lanD, lanD) / 0.00006) * 1.9 + exp(-dot(lanD, lanD) / 0.0009) * 0.55) * nightMul;
					} else {
						gCol = mix(vec3(0.012, 0.016, 0.026), vec3(0.22, 0.24, 0.28), d_day);
						vec2 rp = rot2(0.26) * gp;
						float r1 = smoothstep(0.014, 0.009, abs(rp.y + 0.024)) * smoothstep(0.16, 0.12, abs(rp.x));
						float r2 = smoothstep(0.014, 0.009, abs(rp.y - 0.026)) * smoothstep(0.16, 0.12, abs(rp.x));
						gCol = mix(gCol, vec3(0.022, 0.026, 0.038), clamp(r1 + r2, 0.0, 1.0));
						float edgeLights = (exp(-pow((abs(rp.y + 0.024) - 0.011) / 0.0022, 2.0)) + exp(-pow((abs(rp.y - 0.026) - 0.011) / 0.0022, 2.0))) * step(0.55, sin(rp.x * 240.0)) * smoothstep(0.155, 0.12, abs(rp.x));
						float centerL = (exp(-pow((rp.y + 0.024) / 0.0018, 2.0)) + exp(-pow((rp.y - 0.026) / 0.0018, 2.0))) * smoothstep(0.15, 0.11, abs(rp.x));
						gCol += (vec3(1.0, 0.84, 0.46) * edgeLights * 1.15 + vec3(0.45, 0.82, 1.0) * centerL * 0.45) * nightMul;
						vec2 jetP = rp - vec2(mix(-0.13, 0.14, winT), -0.024);
						gCol += vec3(1.0, 0.94, 0.78) * exp(-dot(jetP, jetP) / 0.000035) * 1.9 * nightMul;
						vec2 atcP = rp - vec2(-0.01, 0.002);
						vec3 atcCol = sin(ph * 1.8) > 0.0 ? vec3(0.32, 0.98, 0.56) : vec3(1.0, 0.96, 0.88);
						gCol += atcCol * exp(-dot(atcP, atcP) / 0.000045) * (0.6 + 0.6 * abs(sin(ph * 1.8))) * nightMul;
					}
				}

				vec3 aerialHaze = mix(vec3(0.032, 0.052, 0.095), vec3(0.66, 0.76, 0.86), d_day);
				gCol = mix(gCol, aerialHaze, mix(0.16, 0.12, d_day));
				cloudCol = mix(cloudCol, gCol, holeVis);
			}
			cloudCol += mix(vec3(0.58, 0.72, 0.92), vec3(1.0, 0.95, 0.84), d_day) * crestRim * (0.24 + 0.20 * illum);
		}

		col = mix(col, cloudCol, smoothstep(0.004, 0.032, dy));
	}

	{
		float wx = uv.x - 0.62;
		if (wx > -0.05 && uv.y > 0.64) {
			float leadY  = 0.875 - wx * 0.36;
			float trailY = 0.955 - wx * 0.14;
			float inWing = smoothstep(leadY - 0.0035, leadY + 0.0035, uv.y) * smoothstep(trailY + 0.005, trailY - 0.0035, uv.y) * smoothstep(-0.006, 0.014, wx);
			float wlU = clamp((0.892 - uv.y) / 0.185, 0.0, 1.0);
			float wlCenterX = 0.618 + pow(wlU, 1.35) * 0.068;
			float wlHalfW = mix(0.022, 0.0045, pow(wlU, 0.85));
			float inWl = smoothstep(wlHalfW + 0.003, wlHalfW - 0.002, abs(uv.x - wlCenterX)) * smoothstep(0.0, 0.04, wlU) * smoothstep(1.0, 0.94, wlU);
			float wingM = clamp(max(inWing, inWl), 0.0, 1.0);
			if (wingM > 0.01) {
				float shade = clamp((uv.y - leadY) / max(trailY - leadY, 0.02), 0.0, 1.0);
				vec3 wCol = mix(mix(vec3(0.055, 0.065, 0.088), vec3(0.018, 0.022, 0.036), shade), mix(vec3(0.92, 0.91, 0.90), vec3(0.64, 0.67, 0.72), shade), d_day);
				float leadGlint = exp(-pow((uv.y - leadY) / 0.0065, 2.0)) * inWing + exp(-pow((uv.x - (wlCenterX - wlHalfW * 0.65)) / 0.0055, 2.0)) * inWl;
				wCol += mix(vec3(0.76, 0.82, 0.96), vec3(1.0, 0.90, 0.68), 0.55 + 0.45 * d_day) * leadGlint * (0.42 + 0.38 * d_day);
				float sunGrazeWl = exp(-pow((uv.x - (wlCenterX - wlHalfW * 0.35)) / 0.012, 2.0)) * inWl * d_day;
				wCol += vec3(1.0, 0.88, 0.62) * sunGrazeWl * 0.26;
				float accent = exp(-pow((uv.x - (wlCenterX + wlHalfW * 0.45)) / 0.0035, 2.0)) * inWl;
				wCol = mix(wCol, vec3(0.014, 0.016, 0.022), accent * 0.55);
				col = mix(col, wCol, wingM * 0.98);
			}
			vec2 tipPos = vec2(0.684, 0.708);
			vec2 navP = (uv - tipPos) * vec2(aspect, 1.0);
			float navBreath = 0.58 + 0.42 * sin(ph * 1.45);
			float navG = exp(-dot(navP, navP) / 0.000032) * 1.45 + exp(-dot(navP, navP) / 0.00065) * 0.36;
			col += vec3(0.22, 0.98, 0.56) * navG * navBreath * (1.0 - 0.55 * d_day);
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
	{
		vec2 ov = vec2((uv.x - 0.5) / 0.435, (uv.y - 0.5) / 0.415);
		float rOv = length(ov);
		if (rOv > 0.80 && rOv < 0.98 && d_day < 0.85) {
			float frostZone = smoothstep(0.82, 0.94, rOv) * smoothstep(1.01, 0.95, rOv);
			float angF = atan(ov.y, ov.x);
			float fern = fbm2(vec2(angF * 14.0, rOv * 42.0)) * 0.65 + fbm2(vec2(angF * 34.0 + 3.1, rOv * 88.0)) * 0.35;
			float cryst = smoothstep(0.46, 0.78, fern);
			float spark = step(0.84, h21(floor(ov * 240.0))) * (0.6 + 0.4 * sin(ph * 1.4 + angF * 18.0));
			vec3 frostCol = mix(vec3(0.68, 0.86, 1.0), vec3(1.0, 0.88, 0.64), 0.35 + 0.35 * sin(angF * 3.0));
			col += frostCol * frostZone * (cryst * 0.28 + spark * 0.45) * (1.0 - d_day * 1.15);
		}
		if (g800_frame_ready > 0.5) {
			vec4 g800 = texture(g800_frame_tex, uv);
			vec3 cabLit = mix(vec3(0.56, 0.54, 0.52), vec3(1.06, 1.03, 0.98), d_day);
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
				revealCol = mix(revealCol, mix(vec3(0.24, 0.22, 0.20), vec3(0.54, 0.50, 0.46), bevelLight), d_day * 0.72);
				vec3 cabinWall = mix(vec3(0.016, 0.015, 0.017), vec3(0.11, 0.10, 0.095), d_day * 0.65);
				col = mix(col, mix(revealCol, cabinWall, outWall), inBevel);
			}
		}
	}
	return col;
}

float jpRoof(vec2 p, float halfW, float roofH, float flare) {
	float ax = abs(p.x);
	if (ax > halfW || p.y < -roofH || p.y > 0.008) return 0.0;
	float u = clamp(ax / max(halfW, 0.001), 0.0, 1.0);
	float topY = -roofH * pow(1.0 - u, 1.55) - flare * pow(u, 2.6);
	float botY = -flare * 0.85 * pow(u, 2.8) + 0.002;
	return smoothstep(topY - 0.002, topY + 0.002, p.y) * smoothstep(botY + 0.002, botY - 0.002, p.y);
}

vec3 kyotoCourtyard(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float pd = 0.63;
	float cx = (uv.x - 0.5) * aspect;
	float nightMul = 1.0 - 0.48 * d_day;
	vec3 skyN = mix(vec3(0.011, 0.020, 0.032), vec3(0.048, 0.072, 0.082), pow(clamp(uv.y / pd, 0.0, 1.0), 1.5));
	vec3 skyD = mix(vec3(0.50, 0.60, 0.60), vec3(0.86, 0.84, 0.76), pow(clamp(uv.y / pd, 0.0, 1.0), 1.3));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.24, 0.16, 0.07), vec3(0.32, 0.28, 0.20), d_day) * exp(-pow((uv.y - pd + 0.04) / 0.20, 2.0)) * (0.58 + 0.20 * en);

	if (uv.y < pd) {
		if (kyoto_atelier_ready > 0.5) {
			vec3 plateCol = texture(kyoto_atelier_tex, clamp(uv, 0.001, 0.999)).rgb;
			vec3 litMod = mix(vec3(0.84, 0.85, 0.92), vec3(1.22, 1.18, 1.08), d_day);
			col = plateCol * litMod;
			float skyMask = smoothstep(0.42, 0.08, uv.y);
			col += celestialSky(uv, aspect, d_day, vec2(clamp(0.40 + astro.w * 0.16, 0.28, 0.52), 0.18), vec2(clamp(0.68 + astro.z * 0.16, 0.54, 0.80), 0.19), 0.028, 0.88) * skyMask;
			col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x) * skyMask;
			col += shootingStar(uv, aspect, ph, d_day, astro2.y) * skyMask;
			vec2 kpA = (uv - vec2(0.64, 0.45)) * vec2(aspect, 1.0);
			col += vec3(1.0, 0.82, 0.36) * exp(-dot(kpA, kpA) / 0.022) * (0.14 + 0.16 * en + 0.06 * sin(ph * 0.9)) * nightMul;
			vec2 ltA = (uv - vec2(0.905, 0.55)) * vec2(aspect, 1.0);
			float flameA = 0.82 + 0.18 * sin(ph * 2.1 + sin(ph * 4.3)) + 0.22 * en + 0.85 * weather.w;
			col += vec3(1.0, 0.74, 0.28) * (exp(-dot(ltA, ltA) / 0.00025) * 0.75 + exp(-dot(ltA, ltA) / 0.0045) * 0.38) * flameA * nightMul;
		} else {
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.38 + astro.w * 0.18, 0.26, 0.52), 0.19), vec2(clamp(0.68 + astro.z * 0.18, 0.54, 0.80), 0.20), 0.030, 0.92);
		col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
		col += shootingStar(uv, aspect, ph, d_day, astro2.y);

		float hillFar = pd - (0.145 + 0.055 * sin(uv.x * 3.4 + 0.5) + 0.022 * cos(uv.x * 8.2));
		col = mix(col, mix(vec3(0.016, 0.028, 0.032), vec3(0.34, 0.40, 0.38), d_day), smoothstep(hillFar - 0.008, hillFar + 0.006, uv.y) * 0.85);
		float gardenH = pd - (0.068 + 0.030 * sin(uv.x * 4.6 + 1.1) + 0.012 * vnoise(vec2(uv.x * 18.0, 1.4)));
		col = mix(col, mix(vec3(0.013, 0.024, 0.024), vec3(0.24, 0.30, 0.26), d_day), smoothstep(gardenH - 0.006, gardenH + 0.005, uv.y) * 0.94);

		{
			vec2 pg = (uv - vec2(0.25, pd - 0.048)) * vec2(aspect, 1.0);
			if (abs(pg.x) < 0.16 && pg.y < 0.04 && pg.y > -0.38) {
				float pMask = 0.0;
				vec3 pCol = mix(vec3(0.022, 0.022, 0.028), vec3(0.26, 0.24, 0.22), d_day);
				float tierY = 0.0;
				for (int ti = 0; ti < 5; ti++) {
					float ft = float(ti);
					float wWall = mix(0.050, 0.026, ft / 4.0);
					float hWall = mix(0.044, 0.030, ft / 4.0);
					float wRoof = mix(0.088, 0.048, ft / 4.0);
					float hRoof = mix(0.024, 0.017, ft / 4.0);
					float inW = smoothstep(wWall + 0.002, wWall - 0.001, abs(pg.x)) * step(tierY - hWall, pg.y) * step(pg.y, tierY);
					if (inW > 0.02) {
						float shoji = smoothstep(wWall * 0.72, wWall * 0.58, abs(pg.x)) * smoothstep(hWall * 0.34, hWall * 0.20, abs(pg.y - (tierY - hWall * 0.48)));
						float mull = smoothstep(0.18, 0.35, abs(fract(pg.x * 160.0) - 0.5));
						vec3 wc = mix(vec3(0.024, 0.020, 0.022), vec3(0.28, 0.24, 0.20), d_day);
						wc += vec3(1.0, 0.76, 0.36) * shoji * (0.45 + 0.55 * mull) * (0.85 + 0.20 * en) * nightMul;
						pCol = mix(pCol, wc, inW);
						pMask = max(pMask, inW);
					}
					float rM = jpRoof(pg - vec2(0.0, tierY - hWall), wRoof, hRoof, 0.009 - ft * 0.001);
					if (rM > 0.02) {
						vec3 rc = mix(vec3(0.018, 0.022, 0.028), vec3(0.18, 0.20, 0.22), d_day);
						float edgeG = exp(-pow((pg.y - (tierY - hWall - hRoof * 0.55)) / 0.006, 2.0)) * 0.32;
						rc += vec3(0.95, 0.78, 0.44) * edgeG * nightMul;
						pCol = mix(pCol, rc, rM);
						pMask = max(pMask, rM);
					}
					tierY -= (hWall + hRoof * 0.42);
				}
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
			col += vec3(1.0, 0.80, 0.42) * exp(-dot(pg - vec2(0.0, -0.11), pg - vec2(0.0, -0.11)) / 0.022) * 0.15 * nightMul;
		}

		{
			vec2 kp = (uv - vec2(0.525, pd)) * vec2(aspect, 1.0);
			if (abs(kp.x) < 0.24 && kp.y <= 0.008 && kp.y > -0.32) {
				float fnd = smoothstep(0.148, 0.140, abs(kp.x)) * step(-0.018, kp.y) * step(kp.y, 0.005);
				col = mix(col, mix(vec3(0.024, 0.028, 0.026), vec3(0.32, 0.32, 0.30), d_day), fnd * 0.96);
				float t1 = smoothstep(0.128, 0.122, abs(kp.x)) * step(-0.068, kp.y) * step(kp.y, -0.016);
				if (t1 > 0.02) {
					vec3 c1 = mix(vec3(0.042, 0.032, 0.024), vec3(0.36, 0.30, 0.24), d_day);
					float sh1 = smoothstep(0.105, 0.095, abs(kp.x)) * smoothstep(0.018, 0.010, abs(kp.y + 0.042));
					float bar1 = smoothstep(0.12, 0.32, abs(fract(kp.x * 115.0) - 0.5));
					c1 += vec3(1.0, 0.78, 0.38) * sh1 * (0.40 + 0.60 * bar1) * (0.90 + 0.22 * en) * nightMul;
					col = mix(col, c1, t1 * 0.96);
				}
				float r1 = jpRoof(kp - vec2(0.0, -0.066), 0.168, 0.028, 0.013);
				if (r1 > 0.02) {
					vec3 rc1 = mix(vec3(0.026, 0.024, 0.028), vec3(0.20, 0.20, 0.22), d_day);
					rc1 += vec3(0.95, 0.78, 0.42) * exp(-pow((kp.y + 0.072) / 0.006, 2.0)) * 0.28 * nightMul;
					col = mix(col, rc1, r1 * 0.98);
				}
				float t2 = smoothstep(0.102, 0.096, abs(kp.x)) * step(-0.122, kp.y) * step(kp.y, -0.082);
				if (t2 > 0.02) {
					float gShimmer = 0.88 + 0.12 * sin(kp.x * 90.0 + ph * 0.35);
					vec3 goldLeaf = mix(vec3(0.74, 0.56, 0.20), vec3(0.96, 0.78, 0.34), gShimmer) * (0.72 + 0.28 * d_day + 0.16 * en);
					float pil2 = smoothstep(0.12, 0.26, abs(fract(kp.x * 78.0) - 0.5));
					goldLeaf *= (0.76 + 0.24 * pil2);
					float win2 = smoothstep(0.078, 0.070, abs(kp.x)) * smoothstep(0.013, 0.007, abs(kp.y + 0.102)) * smoothstep(0.28, 0.42, abs(fract(kp.x * 54.0) - 0.5));
					goldLeaf += vec3(1.0, 0.88, 0.52) * win2 * 0.55 * nightMul;
					col = mix(col, goldLeaf, t2 * 0.97);
				}
				float r2 = jpRoof(kp - vec2(0.0, -0.120), 0.136, 0.025, 0.012);
				if (r2 > 0.02) {
					vec3 rc2 = mix(vec3(0.028, 0.024, 0.028), vec3(0.22, 0.20, 0.20), d_day);
					rc2 += vec3(1.0, 0.82, 0.42) * exp(-pow((kp.y + 0.126) / 0.005, 2.0)) * 0.35 * nightMul;
					col = mix(col, rc2, r2 * 0.98);
				}
				float t3 = smoothstep(0.068, 0.062, abs(kp.x)) * step(-0.168, kp.y) * step(kp.y, -0.134);
				if (t3 > 0.02) {
					vec3 goldTop = vec3(0.92, 0.74, 0.30) * (0.78 + 0.22 * d_day + 0.18 * en);
					vec2 aw = kp - vec2(0.0, -0.150);
					float archW = smoothstep(0.018, 0.012, length(aw * vec2(1.1, 0.85)));
					goldTop += vec3(1.0, 0.90, 0.58) * archW * 0.65 * nightMul;
					col = mix(col, goldTop, t3 * 0.97);
				}
				float r3 = jpRoof(kp - vec2(0.0, -0.166), 0.104, 0.044, 0.011);
				if (r3 > 0.02) {
					vec3 rc3 = mix(vec3(0.030, 0.026, 0.028), vec3(0.22, 0.20, 0.20), d_day);
					rc3 += vec3(1.0, 0.84, 0.44) * exp(-pow((kp.y + 0.184) / 0.012, 2.0)) * 0.36 * nightMul;
					col = mix(col, rc3, r3 * 0.98);
				}
				vec2 phx = kp - vec2(0.0, -0.220);
				float phxBody = smoothstep(0.009, 0.004, length(phx * vec2(1.0, 1.3)));
				float phxWing = smoothstep(0.018, 0.008, abs(phx.x)) * smoothstep(0.006, 0.002, abs(phx.y + abs(phx.x) * 0.45));
				col = mix(col, vec3(1.0, 0.86, 0.42), clamp(max(phxBody, phxWing), 0.0, 1.0));
				col += vec3(1.0, 0.82, 0.40) * exp(-dot(phx, phx) / 0.00018) * 0.95 * nightMul;
			}
			col += vec3(1.0, 0.80, 0.38) * exp(-dot(kp - vec2(0.0, -0.10), kp - vec2(0.0, -0.10)) / 0.032) * 0.22 * nightMul;
		}

		for (int l = 0; l < 2; l++) {
			float fl = float(l);
			float cols = 9.0 + fl * 7.0;
			float bx = uv.x * aspect * cols;
			float bid = floor(bx);
			float bh = h21(vec2(bid, 3.1 + fl * 5.7));
			float openView = smoothstep(0.29, 0.41, abs(uv.x - 0.51));
			if (bh > 0.34 && openView > 0.05) {
				float sway = (0.04 + 0.05 * fl) * (1.0 + weather.y * 0.8) * sin(ph * (0.42 + 0.22 * bh) + bid * 1.9) * pow(clamp(pd - uv.y, 0.0, 1.0), 1.4);
				float stalkPos = 0.5 + (bh - 0.5) * 0.48 + sway;
				float distS = abs(fract(bx) - stalkPos) / cols;
				float thick = (0.0075 - 0.0025 * fl) * (0.75 + 0.5 * bh);
				float inStalk = smoothstep(thick, thick * 0.45, distS);
				float node = smoothstep(0.08, 0.02, abs(fract(uv.y * (11.0 + fl * 4.0) + bh * 5.0) - 0.5)) * inStalk;
				vec3 bCol = mix(vec3(0.012, 0.024, 0.020), vec3(0.18, 0.28, 0.20), d_day) * (0.75 + 0.25 * fl);
				bCol += vec3(0.28, 0.38, 0.24) * node * 0.35;
				col = mix(col, bCol, inStalk * openView * (0.90 - 0.28 * fl));
			}
		}

		{
			vec2 lp = (uv - vec2(0.775, pd - 0.092)) * vec2(aspect, 1.0);
			float rock = smoothstep(0.068, 0.046, length((lp - vec2(0.0, 0.095)) * vec2(0.82, 1.95)) + 0.006 * sin(lp.x * 70.0));
			col = mix(col, mix(vec3(0.020, 0.032, 0.024), vec3(0.28, 0.32, 0.26), d_day), rock * 0.96);
			float kiso   = smoothstep(0.032, 0.027, abs(lp.x)) * step(0.066, lp.y) * step(lp.y, 0.084);
			float sao    = smoothstep(0.012 + (lp.y - 0.015) * 0.05, 0.009 + (lp.y - 0.015) * 0.05, abs(lp.x)) * step(0.014, lp.y) * step(lp.y, 0.068);
			float chudai = smoothstep(0.028 - max(lp.y - 0.006, 0.0) * 0.8, 0.024 - max(lp.y - 0.006, 0.0) * 0.8, abs(lp.x)) * step(0.004, lp.y) * step(lp.y, 0.018);
			float box    = smoothstep(0.022, 0.018, abs(lp.x)) * step(-0.026, lp.y) * step(lp.y, 0.006);
			float kasa   = jpRoof(lp - vec2(0.0, -0.024), 0.054, 0.026, 0.009);
			float hoju   = smoothstep(0.009, 0.005, length((lp - vec2(0.0, -0.056)) * vec2(1.2, 0.9)));
			float toroM  = clamp(max(max(kiso, sao), max(max(chudai, box), max(kasa, hoju))), 0.0, 1.0);
			if (toroM > 0.01) {
				float gran = 0.88 + 0.12 * vnoise(lp * 180.0);
				vec3 stone = mix(vec3(0.044, 0.048, 0.044), vec3(0.50, 0.49, 0.45), d_day) * gran;
				float underRim = exp(-pow((lp.y + 0.024) / 0.006, 2.0)) * smoothstep(0.048, 0.018, abs(lp.x));
				stone += vec3(1.0, 0.72, 0.30) * underRim * 0.45 * nightMul;
				col = mix(col, stone, toroM * 0.97);
			}
			float flame = 0.84 + 0.16 * sin(ph * 2.1 + sin(ph * 4.3)) + 0.22 * en + 0.65 * weather.w;
			float fWin = smoothstep(0.013, 0.009, abs(lp.x)) * smoothstep(0.012, 0.008, abs(lp.y + 0.010));
			float lat = smoothstep(0.0014, 0.0024, abs(lp.x)) * smoothstep(0.0014, 0.0024, abs(lp.y + 0.010));
			col += vec3(1.0, 0.74, 0.30) * (fWin * (0.55 + 0.95 * lat) + exp(-dot(lp + vec2(0.0, 0.010), lp + vec2(0.0, 0.010)) / 0.0055) * 0.48) * flame * (1.0 - 0.42 * d_day);
		}
		}
	} else {
		float dy = uv.y - pd;
		vec3 pondN = mix(vec3(0.008, 0.016, 0.018), vec3(0.018, 0.032, 0.034), exp(-dy * 3.0));
		vec3 pondD = mix(vec3(0.24, 0.32, 0.30), vec3(0.42, 0.48, 0.44), exp(-dy * 2.5));
		col = mix(pondN, pondD, d_day);
		float ripWave = sin(dy * 95.0 - ph * 1.3 + cx * 14.0) * 0.0085 + cos(dy * 165.0 + ph * 0.9 - cx * 22.0) * 0.0032;
		float flame = 0.84 + 0.16 * sin(ph * 2.1) + 0.20 * en + 0.55 * weather.w;
		if (kyoto_atelier_ready > 0.5) {
			vec2 refUv = vec2(clamp(uv.x + ripWave * (1.1 + dy * 2.4), 0.002, 0.998), clamp(pd - dy * 1.15 + ripWave * 0.55, 0.04, pd - 0.006));
			vec3 refTex = texture(kyoto_atelier_tex, refUv).rgb * mix(vec3(0.72, 0.70, 0.64), vec3(0.95, 0.92, 0.86), d_day);
			float refFade = exp(-dy * 2.8) * (0.68 + 0.16 * sin(dy * 120.0 - ph * 1.5));
			col = mix(col, col * 0.35 + refTex * 0.85, clamp(refFade, 0.0, 0.88));
			float lRefA = exp(-pow(((uv.x - 0.905) * aspect + ripWave) / (0.026 + dy * 0.12), 2.0)) * exp(-dy * 3.2);
			col += vec3(1.0, 0.74, 0.28) * lRefA * 0.55 * flame * nightMul;
		} else {
			float pRefX = (uv.x - 0.525) * aspect + ripWave * 1.2;
			float pavWidth = mix(0.115, 0.042, clamp(dy / 0.24, 0.0, 1.0));
			float pavRef = exp(-pow(pRefX / max(pavWidth, 0.01), 2.0)) * exp(-dy * 4.2) * (0.72 + 0.28 * sin(dy * 130.0 - ph * 1.6));
			col += vec3(0.98, 0.76, 0.30) * pavRef * 0.58 * (0.85 + 0.20 * en) * (1.0 - 0.38 * d_day);
			float pgRefX = (uv.x - 0.25) * aspect + ripWave;
			float pgRef = exp(-pow(pgRefX / (0.045 + dy * 0.08), 2.0)) * exp(-dy * 5.0);
			col += vec3(0.95, 0.72, 0.32) * pgRef * 0.26 * nightMul;
			float lRefX = (uv.x - 0.775) * aspect;
			float lRef = exp(-pow((lRefX + ripWave) / (0.030 + dy * 0.13), 2.0)) * exp(-dy * 3.4);
			col += vec3(1.0, 0.72, 0.28) * lRef * 0.65 * flame * (1.0 - 0.42 * d_day);
		}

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

		for (int r = 0; r < 6; r++) {
			float fr = float(r);
			float cyc = floor(ph * (0.48 + 0.32 * weather.x) + fr * 1.7);
			float age = fract(ph * (0.48 + 0.32 * weather.x) + fr * 1.7);
			vec2 rp = vec2(0.16 + 0.68 * h21(vec2(cyc, fr + 1.3)), pd + 0.04 + 0.26 * h21(vec2(cyc, fr + 5.9)));
			vec2 dr = (uv - rp) * vec2(aspect, 2.6);
			float dist = length(dr);
			float rad = age * 0.14;
			float ring = exp(-pow((dist - rad) / 0.0038, 2.0)) * (1.0 - age) * smoothstep(0.0, 0.08, age);
			col += mix(vec3(0.62, 0.76, 0.80), vec3(1.0, 0.82, 0.52), max(exp(-abs(rp.x - 0.525) * 4.5), exp(-abs(rp.x - 0.775) * 5.0))) * ring * (0.48 + 0.22 * en + 0.25 * weather.x);
		}
	}

	vec2 rp = rot2(-0.07) * vec2(cx, uv.y);
	float rcol = floor(rp.x * 88.0);
	float rh = h21(vec2(rcol, 7.3));
	float fy = fract(rp.y * 2.6 - ph * 0.44 * (0.7 + 0.5 * rh) + rh * 19.0);
	float xd = (fract(rp.x * 88.0) - 0.5) / 88.0;
	float streak = glw(xd, 0.0009) * smoothstep(0.84, 1.0, fy) * step(0.62 - 0.22 * weather.x, rh);
	col += vec3(0.76, 0.84, 0.86) * streak * (0.20 + 0.18 * weather.x) * (1.0 - 0.4 * d_day);

	float eave = smoothstep(0.085, 0.068, uv.y);
  float sill = smoothstep(0.928, 0.942, uv.y);
  float postL = smoothstep(0.048, 0.036, uv.x);
  float postR = smoothstep(0.952, 0.964, uv.x);
  float woodM = clamp(max(max(eave, sill), max(postL, postR)), 0.0, 1.0);
  vec3 woodCol = mix(vec3(0.018, 0.014, 0.012), vec3(0.14, 0.10, 0.08), d_day);
  col = mix(col, woodCol, woodM * 0.95);
  col += vec3(0.95, 0.74, 0.42) * exp(-pow((uv.y - 0.930) / 0.003, 2.0)) * 0.16 * (1.0 - 0.4 * d_day);
  return col;
}

float craterHeight(vec2 q) {
	float h = 0.0;
	for (int oct = 0; oct < 2; oct++) {
		float sc = oct == 0 ? 1.0 : 2.35;
		float amp = oct == 0 ? 1.0 : 0.45;
		vec2 g = q * sc;
		vec2 id = floor(g); vec2 f = fract(g);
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
						float bowl = smoothstep(0.0, 0.92, d) - 1.0;
						float rim  = exp(-pow((d - 0.96) / 0.16, 2.0)) * 0.34;
						float peak = exp(-d * d * 24.0) * 0.22 * step(0.76, ch);
						best += (bowl * 0.62 + rim + peak) * amp;
					}
				}
			}
		}
		h += best;
	}
	return h;
}

vec3 orbitalCupola(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	vec2 p = (uv - vec2(0.5, 0.50)) * vec2(aspect, 1.0);
	vec3 col = vec3(0.004, 0.007, 0.016);

	float worldPer = 36.0;
	float cyc = mod(ph / worldPer, 3.0);
	float dWrap = min(abs(cyc - 0.0), abs(cyc - 3.0));
	float wMars = smoothstep(0.0, 0.18, cyc) * smoothstep(1.12, 0.88, cyc) + smoothstep(0.14, 0.0, dWrap) * 0.5;
	float wMoon = smoothstep(0.88, 1.12, cyc) * smoothstep(2.12, 1.88, cyc);
	float wEarth = smoothstep(1.88, 2.12, cyc) * smoothstep(3.0, 2.86, cyc) + smoothstep(0.14, 0.0, dWrap) * 0.5;
	float wSum = max(wMars + wMoon + wEarth, 0.001);
	wMars /= wSum; wMoon /= wSum; wEarth /= wSum;

	col += realMoon((uv - vec2(clamp(0.28 + astro.w * 0.20, 0.18, 0.44), 0.21)) * vec2(aspect, 1.0), 0.028, astro.x, 0.0) * 0.95 * wEarth;
	col += specialSkyEvents(uv, aspect, ph, 0.0, vec4(sky_event.x, sky_event.y, sky_event.z * (1.0 - wEarth), sky_event.w * (1.0 - wEarth)));
	col += seasonalConstellation(uv, aspect, 0.0, ph, astro2.x);
	col += shootingStar(uv, aspect, ph, 0.0, astro2.y);

	if (wEarth > 0.01) {
		vec2 marsP = p - vec2(0.18, -0.055 - 0.018 * sin(ph * 0.06));
		float mCore = exp(-dot(marsP, marsP) / 0.000014) * 1.85;
		float mHalo = exp(-dot(marsP, marsP) / 0.00018) * 0.48;
		float mCross = (exp(-pow(marsP.x / 0.0011, 2.0)) * exp(-pow(marsP.y / 0.012, 2.0)) + exp(-pow(marsP.y / 0.0011, 2.0)) * exp(-pow(marsP.x / 0.012, 2.0))) * 0.35;
		col += vec3(1.0, 0.54, 0.30) * (mCore + mHalo + mCross) * wEarth;
		if (sky_event.z > 0.01) {
			vec2 limbC = vec2(0.0, 1.24);
			float shellR = 1.192;
			float arcHead = mix(-0.46, 0.56, fract(ph * 0.018 + 0.15));
			for (int sl = 0; sl < 12; sl++) {
				float fsl = float(sl);
				float aS = arcHead - fsl * 0.026;
				if (aS > -0.45 && aS < 0.45) {
					vec2 satP = limbC + vec2(sin(aS), -cos(aS)) * shellR;
					vec2 ds = p - satP;
					float sFade = smoothstep(-0.45, -0.32, aS) * smoothstep(0.45, 0.30, aS);
					float dotS = exp(-dot(ds, ds) / 0.000007) * 1.4 + exp(-dot(ds, ds) / 0.000045) * 0.35;
					col += vec3(0.88, 0.95, 1.0) * dotS * sFade * sky_event.z * wEarth;
				}
			}
		}
	}

	if (wMoon > 0.01) {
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
			float nCities = pow(clamp(fbm2(spUV * 4.5 + 1.9), 0.0, 1.0), 3.4) * landE * (1.0 - sunL) * (1.0 - cld * 0.5);
			vec3 eSurf = dayEarth * (0.04 + 0.96 * sunL) + vec3(1.0, 0.80, 0.40) * nCities * 0.95;
			eSurf += vec3(0.32, 0.74, 1.0) * pow(1.0 - zE, 2.6) * (0.28 + 0.72 * sunL) * 0.95;
			col = mix(col, eSurf, mask * wMoon * 0.98);
			col += vec3(0.24, 0.62, 1.0) * exp(-max(erD - 1.0, 0.0) * 6.5) * smoothstep(0.85, 1.04, erD) * 0.34 * wMoon;
		}
		for (int sat = 0; sat < 6; sat++) {
			float fs = float(sat);
			float su = fract(ph * 0.026 + 0.12 - fs * 0.032);
			float sFade = smoothstep(0.03, 0.14, su) * smoothstep(0.97, 0.84, su);
			vec2 sPos = vec2(mix(-0.46, 0.46, su), -0.08 - 0.10 * sin(su * 3.14159));
			vec2 ds = p - sPos;
			float glint = 0.68 + 0.32 * sin(ph * 2.4 + fs * 1.7);
			float sDot = exp(-dot(ds, ds) / 0.000010) * 1.45;
			float sWing = exp(-pow(ds.y / 0.0014, 2.0)) * exp(-pow(ds.x / 0.0075, 2.0)) * 0.65;
			col += mix(vec3(0.95, 0.97, 1.0), vec3(0.44, 0.78, 1.0), 0.35) * (sDot + sWing) * glint * sFade * wMoon;
		}
		{
			float ru = fract(ph * 0.018 + 0.38);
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
		{
			float shU = fract(ph * 0.022 + 0.24);
			float shFade = smoothstep(0.04, 0.16, shU) * smoothstep(0.96, 0.82, shU);
			vec2 shPos = vec2(mix(-0.24, 0.16, shU), 0.015 - 0.025 * sin(shU * 3.14159));
			vec2 ds = rot2(-0.42) * (p - shPos);
			if (abs(ds.x) < 0.075 && abs(ds.y) < 0.035 && shFade > 0.01) {
				float tBody = clamp((ds.x + 0.042) / 0.084, 0.0, 1.0);
				float hullR = 0.0088 * smoothstep(1.0, 0.68, tBody);
				float inHull = smoothstep(hullR + 0.0014, hullR - 0.0006, abs(ds.y)) * step(-0.042, ds.x) * step(ds.x, 0.042);
				float aftFin = smoothstep(0.0155, 0.0135, abs(ds.y)) * step(0.007, abs(ds.y)) * step(-0.042, ds.x) * step(ds.x, -0.025);
				float fwdFin = smoothstep(0.0125, 0.0105, abs(ds.y)) * step(0.0055, abs(ds.y)) * step(0.014, ds.x) * step(ds.x, 0.026);
				if (inHull > 0.01 || aftFin > 0.01 || fwdFin > 0.01) {
					float sunSide = clamp(0.68 - ds.y * 52.0, 0.16, 1.0);
					vec3 shipC = mix(vec3(0.24, 0.27, 0.34), vec3(0.96, 0.97, 1.0), sunSide);
					float solarBand = step(-0.006, ds.x) * step(ds.x, 0.007);
					shipC = mix(shipC, vec3(0.08, 0.18, 0.34), solarBand * 0.85);
					float crewWin = smoothstep(0.0022, 0.0010, abs(ds.y + 0.001)) * step(0.016, ds.x) * step(ds.x, 0.022);
					shipC += vec3(1.0, 0.86, 0.52) * crewWin * 0.95;
					float mShip = clamp(max(inHull, max(aftFin, fwdFin)), 0.0, 1.0);
					col = mix(col, shipC, mShip * shFade * wMoon * 0.98);
				}
				vec2 pl = ds - vec2(-0.056, 0.0);
				float thr = exp(-pow(pl.y / 0.0045, 2.0)) * exp(-pow(pl.x / 0.018, 2.0)) * step(ds.x, -0.040);
				col += mix(vec3(0.45, 0.82, 1.0), vec3(1.0, 0.86, 0.56), 0.35) * thr * (0.95 + 0.25 * sin(ph * 5.0)) * shFade * wMoon;
			}
		}
	}
	if (wMars > 0.01) {
		vec2 dotE = (uv - vec2(0.70, 0.22)) * vec2(aspect, 1.0);
		col += vec3(0.56, 0.84, 1.0) * (exp(-dot(dotE, dotE) / 0.000018) * 1.4 + exp(-dot(dotE, dotE) / 0.00018) * 0.35) * wMars;
		vec2 phob = (uv - vec2(0.28, 0.25)) * vec2(aspect, 1.0);
		float phD = length(phob * vec2(0.88, 1.15));
		col += vec3(0.68, 0.62, 0.56) * smoothstep(0.012, 0.009, phD) * 0.72 * wMars;
	}

	{
		float ufoCyc = fract(ph / 28.0 + 0.14);
		if (ufoCyc < 0.44) {
			float uu = ufoCyc / 0.44;
			float uFade = smoothstep(0.0, 0.14, uu) * smoothstep(1.0, 0.82, uu);
			vec2 uPos = vec2(mix(-0.56, 0.58, uu), mix(-0.18, -0.05, uu) + 0.038 * sin(uu * 6.28318));
			vec2 du = p - uPos;
			du = rot2(-0.12 + 0.08 * sin(uu * 3.14159)) * du;
			float discD = length(vec2(du.x / 0.052, du.y / 0.0135));
			float inDisc = smoothstep(1.04, 0.92, discD);
			vec2 domeP = du - vec2(0.0, -0.009);
			float domeD = length(vec2(domeP.x / 0.021, domeP.y / 0.013));
			float inDome = smoothstep(1.04, 0.90, domeD) * step(domeP.y, 0.003);
			if (inDisc > 0.01 || inDome > 0.01) {
				float metalShade = clamp(0.65 - du.y * 28.0 - du.x * 5.0, 0.12, 1.0);
				vec3 hullC = mix(vec3(0.16, 0.20, 0.26), vec3(0.84, 0.89, 0.95), metalShade);
				hullC += vec3(1.0, 0.98, 0.94) * exp(-pow((du.y + 0.005) / 0.0035, 2.0)) * smoothstep(0.045, 0.01, abs(du.x)) * 0.45;
				vec3 domeC = mix(vec3(0.24, 0.68, 0.86), vec3(0.86, 0.96, 1.0), clamp(0.7 - domeP.y * 35.0, 0.0, 1.0));
				col = mix(col, hullC, inDisc * uFade * 0.96);
				col = mix(col, domeC, inDome * uFade * 0.82);
			}
			for (int rl = 0; rl < 5; rl++) {
				float angL = ph * 1.4 + float(rl) * 1.2566;
				float lx = sin(angL) * 0.042;
				float ly = cos(angL) * 0.0035 + 0.001;
				float frontVis = smoothstep(-0.3, 0.3, cos(angL));
				vec2 dl = du - vec2(lx, ly);
				vec3 lCol = mod(float(rl), 2.0) < 0.5 ? vec3(0.42, 0.95, 1.0) : vec3(1.0, 0.86, 0.48);
				col += lCol * exp(-dot(dl, dl) / 0.000014) * 1.35 * frontVis * uFade;
			}
			vec2 bel = du - vec2(0.0, 0.012);
			col += vec3(0.32, 0.86, 1.0) * exp(-dot(bel * vec2(0.65, 1.6), bel * vec2(0.65, 1.6)) / 0.0012) * 0.32 * uFade;
		}
	}

	vec2 earthC = vec2(0.0, 1.24);
	float earthR = 1.14;
	float ed = length(p - earthC);
	float hLimb = ed - earthR;

	vec3 atmoEarth = mix(vec3(0.18, 0.62, 1.0), vec3(0.56, 0.88, 1.0), exp(-max(hLimb, 0.0) * 55.0));
	vec3 atmoMars  = mix(vec3(0.86, 0.42, 0.24), vec3(0.48, 0.68, 0.94), exp(-max(hLimb, 0.0) * 42.0));
	vec3 atmoCol = atmoEarth * wEarth + atmoMars * wMars * 0.65;
	float atmoStr = wEarth + wMars * 0.52;
	float atmo = (exp(-max(hLimb, 0.0) * 34.0) * 0.95 + exp(-max(hLimb, 0.0) * 11.0) * 0.34) * atmoStr;
	col += atmoCol * atmo * (0.85 + 0.25 * en) * smoothstep(-0.02, 0.005, hLimb);

	if (wEarth > 0.01 && hLimb > 0.002 && hLimb < 0.18) {
		float angE = atan(p.x, -(p.y - earthC.y));
		float aurWave = 0.026 + 0.016 * sin(angE * 9.0 + ph * 0.22) + 0.008 * cos(angE * 17.0 - ph * 0.16);
		float aurVert = exp(-pow((hLimb - aurWave) / 0.024, 2.0));
		float aurRays = 0.55 + 0.45 * sin(angE * 52.0 + ph * 0.45 + vnoise(vec2(angE * 18.0, hLimb * 30.0)) * 4.0);
		float aurZone = exp(-pow((angE - 0.12) / 0.42, 2.0));
		vec3 aurCol = mix(vec3(0.14, 0.92, 0.58), vec3(0.52, 0.26, 0.88), smoothstep(0.018, 0.065, hLimb));
		col += aurCol * aurVert * aurRays * aurZone * (0.48 + 0.24 * en) * (1.0 - 0.65 * d_day) * wEarth;
	}

	if (hLimb <= 0.006) {
		float inPlanet = smoothstep(0.006, -0.004, hLimb);
		float angE = atan(p.x, -(p.y - earthC.y));
		vec2 gCoord = vec2(angE * 4.5 + ph * 0.022, (earthR - ed) * 6.5 + ph * 0.006);
		vec3 surfCol = vec3(0.0);

		if (wMars > 0.01) {
			vec2 mq = gCoord * 1.45;
			float c0 = craterHeight(mq);
			float cx1 = craterHeight(mq + vec2(0.025, 0.0));
			float cy1 = craterHeight(mq + vec2(0.0, 0.025));
			float sunSlope = clamp(0.56 + (c0 - cx1) * 2.8 + (c0 - cy1) * 1.6, 0.14, 1.35);
			float canyon = exp(-pow((gCoord.y - (0.55 + 0.14 * sin(gCoord.x * 1.6))) / 0.075, 2.0)) * smoothstep(0.3, 0.7, fbm2(gCoord * 2.5));
			float dustVar = fbm2(gCoord * 1.8 + 4.1);
			vec3 marsBase = mix(vec3(0.34, 0.14, 0.08), vec3(0.76, 0.36, 0.20), dustVar);
			marsBase = mix(marsBase, vec3(0.16, 0.06, 0.04), canyon * 0.78);
			float term = smoothstep(-0.42, 0.48, angE + 0.24) * (0.68 + 0.32 * d_day) + 0.24;
			vec3 mCol = marsBase * sunSlope * term;

			vec2 baseC = vec2(mix(0.14, -0.14, clamp(cyc, 0.0, 1.0)), 0.185);
			vec2 bp = p - baseC;
			if (length(bp) < 0.22) {
				vec2 solP = bp - vec2(-0.078, 0.026);
				if (abs(solP.x) < 0.036 && abs(solP.y) < 0.018) {
					float sGrid = smoothstep(0.12, 0.30, abs(fract(solP.x * 180.0) - 0.5)) * smoothstep(0.15, 0.35, abs(fract(solP.y * 240.0) - 0.5));
					mCol = mix(mCol, vec3(0.08, 0.22, 0.46) * (0.65 + 0.55 * sGrid), 0.90);
				}
				float tube1 = smoothstep(0.0038, 0.0015, abs(bp.y - 0.012)) * step(-0.042, bp.x) * step(bp.x, 0.042);
				float tube2 = smoothstep(0.0035, 0.0014, abs(bp.x - 0.004)) * step(-0.026, bp.y) * step(bp.y, 0.024);
				mCol += vec3(0.95, 0.86, 0.68) * clamp(max(tube1, tube2), 0.0, 1.0) * 0.75;
				for (int dm = 0; dm < 3; dm++) {
					vec2 dc = dm == 0 ? vec2(0.0, 0.012) : (dm == 1 ? vec2(-0.036, 0.014) : vec2(0.036, 0.010));
					float dr = dm == 0 ? 0.022 : 0.015;
					vec2 dd = bp - dc;
					float rD = length(dd) / dr;
					if (rD < 1.3) {
						float inDm = smoothstep(1.04, 0.90, rD);
						float geoL = 0.78 + 0.22 * sin(dd.x * 420.0) * cos(dd.y * 420.0);
						vec3 dCol = dm == 1 ? vec3(0.32, 0.92, 0.56) : vec3(1.0, 0.80, 0.44);
						vec3 domeS = mix(vec3(0.62, 0.78, 0.92), dCol, 0.68) * geoL * (0.95 + 0.25 * en);
						mCol = mix(mCol, domeS, inDm * 0.94);
						mCol += dCol * exp(-rD * rD * 2.2) * 0.35;
					}
				}
				for (int st = 0; st < 2; st++) {
					vec2 padC = st == 0 ? vec2(0.088, 0.024) : vec2(0.122, 0.004);
					vec2 sp = bp - padC;
					float padR = length(sp * vec2(1.0, 1.7));
					float inPad = smoothstep(0.018, 0.014, padR);
					mCol = mix(mCol, vec3(0.22, 0.20, 0.20), inPad * 0.85);
					float padRim = exp(-pow((padR - 0.015) / 0.0022, 2.0));
					mCol += vec3(1.0, 0.76, 0.34) * padRim * 0.65;
					float lift = st == 1 ? smoothstep(0.45, 0.92, fract(ph * 0.045)) * 0.055 : 0.0;
					vec2 rP = sp - vec2(0.0, -0.018 - lift);
					float noseT = clamp((rP.y + 0.018) / 0.036, 0.0, 1.0);
					float rW = 0.0042 * smoothstep(0.0, 0.28, noseT);
					float inShip = smoothstep(rW + 0.0012, rW - 0.0005, abs(rP.x)) * step(-0.018, rP.y) * step(rP.y, 0.016);
					if (inShip > 0.02) {
						vec3 shipCol = rP.x < 0.0008 ? vec3(0.92, 0.94, 0.98) : vec3(0.12, 0.13, 0.16);
						mCol = mix(mCol, shipCol, inShip * 0.96);
					}
					if (st == 1 && lift > 0.002) {
						vec2 fP = sp - vec2(0.0, -0.002 - lift * 0.6);
						float plume = exp(-pow(fP.x / 0.0055, 2.0)) * exp(-pow(fP.y / (0.014 + lift * 0.5), 2.0));
						mCol += mix(vec3(1.0, 0.82, 0.44), vec3(0.48, 0.80, 1.0), 0.30) * plume * 1.4;
					}
				}
			}
			mCol += atmoMars * exp(-max(-hLimb, 0.0) * 26.0) * 0.45;
			surfCol += mCol * wMars;
		}

		if (wMoon > 0.01) {
			vec2 lq = gCoord * 1.75;
			float c0 = craterHeight(lq);
			float cx1 = craterHeight(lq + vec2(0.022, 0.0));
			float cy1 = craterHeight(lq + vec2(0.0, 0.022));
			float lShade = clamp(0.50 + (c0 - cx1) * 4.2 + (c0 - cy1) * 2.2, 0.06, 1.45);
			float maria = smoothstep(0.44, 0.62, fbm2(gCoord * 0.95 + 1.8));
			vec3 regolith = mix(vec3(0.18, 0.19, 0.21), vec3(0.56, 0.57, 0.59), maria);
			regolith += vec3(0.14) * max(c0, 0.0);
			float termM = smoothstep(-0.38, 0.42, angE + 0.16) * 0.88 + 0.12;
			vec3 mnCol = regolith * lShade * termM;
			vec2 outP = p - vec2(-0.06, 0.21);
			if (length(outP) < 0.09) {
				float lPad = smoothstep(0.016, 0.012, length(outP * vec2(1.0, 1.7)));
				mnCol = mix(mnCol, vec3(0.32, 0.34, 0.38), lPad * 0.75);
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

		if (wEarth > 0.01) {
			float cont = fbm2(gCoord * 0.85);
			float land = smoothstep(0.46, 0.56, cont);
			float clouds = smoothstep(0.52, 0.82, fbm2(gCoord * 1.65 + vec2(4.2, -ph * 0.005)));
			vec3 surfN = mix(vec3(0.010, 0.022, 0.052), vec3(0.022, 0.030, 0.044), land);
			surfN += vec3(0.06, 0.10, 0.16) * clouds * 0.42;
			vec3 surfD = mix(vec3(0.08, 0.28, 0.56), vec3(0.26, 0.38, 0.28), land);
			surfD = mix(surfD, vec3(0.92, 0.94, 0.97), clouds * 0.78);
			vec3 eCol = mix(surfN, surfD, d_day);
			float cityHub = pow(clamp(fbm2(gCoord * 4.2 + 2.1), 0.0, 1.0), 3.6) * land;
			vec2 cg = gCoord * 28.0;
			vec2 ci = floor(cg); vec2 cf = fract(cg) - 0.5;
			float ch = h21(ci + 3.4);
			float cDot = exp(-dot(cf, cf) * 20.0) * step(0.44, ch) * smoothstep(0.10, 0.34, cityHub);
			eCol += vec3(1.0, 0.78, 0.38) * (cDot * 1.15 + cityHub * 0.55) * (1.0 - clouds * 0.55) * (1.0 - 0.78 * d_day);
			eCol += atmoEarth * exp(-max(-hLimb, 0.0) * 22.0) * 0.65;
			surfCol += eCol * wEarth;
		}

		col = mix(col, surfCol, inPlanet);
	}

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
}

vec3 mistForest(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
  float cx = (uv.x - 0.5) * aspect;
  float hz = 0.72;
  // Deep Black Forest twilight-emerald sky (misty silver-sage morning in Day mode)
  vec3 skyN = mix(vec3(0.008, 0.020, 0.028), vec3(0.036, 0.074, 0.082), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
  vec3 skyD = mix(vec3(0.46, 0.56, 0.58), vec3(0.76, 0.80, 0.76), pow(clamp(uv.y / hz, 0.0, 1.0), 1.3));
  vec3 col = mix(skyN, skyD, d_day);

  // Live Moon, Sun/Moon co-visibility, seasonal constellations & shooting stars above the tall canopy
  vec2 mUv = vec2(clamp(0.64 + astro.w * 0.22, 0.36, 0.84), 0.17);
  col += celestialSky(uv, aspect, d_day, mUv, vec2(clamp(0.32 + astro.z * 0.20, 0.16, 0.56), 0.18), 0.030, 0.90);
  col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
  col += shootingStar(uv, aspect, ph, d_day, astro2.y);

  // Diagonal luminous moonbeams / morning sunbeams slanting softly through the misty forest canopy
  for (int b = 0; b < 3; b++) {
    float fb = float(b);
    float bx = -0.34 + fb * 0.36 + 0.03 * sin(ph * 0.08 + fb * 2.1);
    float slant = (cx - bx) + (uv.y - 0.15) * 0.42;
    float shaft = exp(-pow(slant / (0.065 + uv.y * 0.09), 2.0)) * smoothstep(0.04, 0.36, uv.y) * smoothstep(0.96, 0.58, uv.y);
    vec3 sCol = mix(vec3(0.42, 0.66, 0.72), vec3(0.98, 0.92, 0.74), d_day);
    col += sCol * shaft * (0.12 + 0.08 * en + 0.04 * br);
  }

  // 4 layered depths of tall Black Forest pines receding into luminous drifting fog
  for (int L = 0; L < 4; L++) {
    float fL = float(L);
    float density = 14.0 - fL * 2.4;
    float baseLine = 0.52 + fL * 0.085;
    float sway = 0.008 * sin(ph * (0.22 + fL * 0.06) + cx * 3.0) * (1.0 - uv.y);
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
    col = mix(col, mix(pineN, pineD, d_day), inTree * (0.72 + 0.25 * depth));

    // Rolling luminous mist veil tucked between each forest layer
    float mistH = exp(-pow((uv.y - (baseLine + 0.04)) / (0.13 - fL * 0.012), 2.0));
    float mNoise = smoothstep(0.26, 0.80, fbm2(vec2(cx * (2.0 + fL * 0.7) - ph * (0.028 + fL * 0.012), uv.y * 4.5 + fL * 2.3)));
    vec3 mistC = mix(vec3(0.10, 0.20, 0.23), vec3(0.76, 0.82, 0.80), d_day);
    col = mix(col, mistC, mistH * mNoise * (0.34 - fL * 0.05) * (0.85 + 0.25 * en));
  }

  // Soft mossy forest floor silhouette & warm drifting fireflies (quiet golden-emerald glints at night)
  float floorY = 0.87 + 0.018 * sin(cx * 4.2) + 0.010 * cos(cx * 9.5);
  col = mix(col, mix(vec3(0.005, 0.012, 0.014), vec3(0.08, 0.12, 0.10), d_day), smoothstep(floorY - 0.015, floorY + 0.015, uv.y));
  if (d_day < 0.7) {
    for (int f = 0; f < 10; f++) {
      float ff = float(f);
      float fx = (h21(vec2(ff, 3.1)) - 0.5) * aspect * 1.4 + 0.06 * sin(ph * (0.18 + 0.04 * ff) + ff * 2.3);
      float fy = 0.56 + h21(vec2(ff, 7.9)) * 0.34 + 0.03 * cos(ph * (0.21 + 0.03 * ff) + ff);
      vec2 df = vec2(cx - fx, uv.y - fy);
      float pulse = pow(0.5 + 0.5 * sin(ph * (0.55 + 0.25 * h21(vec2(ff, 1.4))) + ff * 4.1), 3.0);
      float glow = exp(-dot(df, df) / 0.000045) * 1.1 + exp(-dot(df, df) / 0.00065) * 0.24;
      col += vec3(0.95, 0.88, 0.46) * glow * pulse * (1.0 - d_day * 1.3) * (0.75 + 0.35 * en);
    }
  }
  return col;
}

float dhBell(float u, float c, float w) {
	float d = abs(u - c);
	d = min(d, 1.0 - d);
	return smoothstep(w, w * 0.35, d);
}
float mittenButte(vec2 p, float h, float w, float thumbSide) {
	if (p.y > 0.02 || p.y < -h - 0.02 || abs(p.x) > w * 2.6) return 0.0;
	float ty = clamp(-p.y / max(h, 0.001), 0.0, 1.0);
	float baseApron = smoothstep(w * (2.2 - ty * 3.0), w * (1.8 - ty * 3.0), abs(p.x)) * step(ty, 0.38);
	float mainTower = smoothstep(w * (0.72 - ty * 0.14), w * (0.64 - ty * 0.14), abs(p.x + thumbSide * w * 0.18)) * smoothstep(1.02, 0.96, ty);
	float tx = p.x - thumbSide * w * 0.88;
	float thumb = smoothstep(w * (0.28 - ty * 0.18), w * (0.21 - ty * 0.18), abs(tx)) * smoothstep(0.68, 0.62, ty);
	return clamp(max(baseApron, max(mainTower, thumb)), 0.0, 1.0);
}
float saguaro(vec2 p, float h) {
	if (p.y > 0.01 || p.y < -h - 0.02 || abs(p.x) > h * 0.7) return 0.0;
	float r = h * 0.075;
	float trunk = smoothstep(r, r * 0.65, abs(p.x)) * smoothstep(-h, -h + r, p.y) * step(p.y, 0.0);
	vec2 al = p - vec2(-h * 0.22, -h * 0.50);
	float armL_v = smoothstep(r * 0.82, r * 0.5, abs(al.x)) * step(-h * 0.28, al.y) * step(al.y, 0.0);
	float armL_h = smoothstep(r * 0.80, r * 0.5, abs(al.y)) * step(-h * 0.24, p.x) * step(p.x, 0.0);
	vec2 ar = p - vec2(h * 0.20, -h * 0.62);
	float armR_v = smoothstep(r * 0.78, r * 0.48, abs(ar.x)) * step(-h * 0.24, ar.y) * step(ar.y, 0.0);
	float armR_h = smoothstep(r * 0.76, r * 0.48, abs(ar.y)) * step(0.0, p.x) * step(p.x, h * 0.22);
	return clamp(max(trunk, max(max(armL_v, armL_h), max(armR_v, armR_h))), 0.0, 1.0);
}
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
	vec2 p = q - vec2(-0.54, 0.59);
	d = min(d, r66Seg(p, vec2(-w, -h), vec2(-w, h)));
	d = min(d, r66Seg(p, vec2(-w, h), vec2(w * 0.55, h)));
	d = min(d, r66Seg(p, vec2(-w, 0.0), vec2(w * 0.55, 0.0)));
	d = min(d, r66Seg(p, vec2(w * 0.55, h), vec2(w, h * 0.5)));
	d = min(d, r66Seg(p, vec2(w, h * 0.5), vec2(w * 0.55, 0.0)));
	d = min(d, r66Seg(p, vec2(0.0, 0.0), vec2(w, -h)));
	p = q - vec2(-0.27, 0.59);
	d = min(d, abs(length(vec2(p.x / w, p.y / h)) - 1.0) * w);
	p = q - vec2(0.0, 0.59);
	d = min(d, r66Seg(p, vec2(-w, h), vec2(-w, -h * 0.45)));
	d = min(d, r66Seg(p, vec2(w, h), vec2(w, -h * 0.45)));
	d = min(d, r66Seg(p, vec2(-w, -h * 0.45), vec2(-w * 0.45, -h)));
	d = min(d, r66Seg(p, vec2(-w * 0.45, -h), vec2(w * 0.45, -h)));
	d = min(d, r66Seg(p, vec2(w * 0.45, -h), vec2(w, -h * 0.45)));
	p = q - vec2(0.27, 0.59);
	d = min(d, r66Seg(p, vec2(-w, h), vec2(w, h)));
	d = min(d, r66Seg(p, vec2(0.0, h), vec2(0.0, -h)));
	p = q - vec2(0.54, 0.59);
	d = min(d, r66Seg(p, vec2(-w, -h), vec2(-w, h)));
	d = min(d, r66Seg(p, vec2(-w, h), vec2(w, h)));
	d = min(d, r66Seg(p, vec2(-w, 0.0), vec2(w * 0.72, 0.0)));
	d = min(d, r66Seg(p, vec2(-w, -h), vec2(w, -h)));
	return d;
}
vec3 desertHighway(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float cx = (uv.x - 0.5) * aspect;
	float hz = 0.56;
	float nightMul = 1.0 - 0.50 * d_day;
	float jU = fract(ph / 270.0 + 0.02);
	float wArch  = dhBell(jU, 0.10, 0.14);
	float wMon   = dhBell(jU, 0.31, 0.14);
	float wSed   = dhBell(jU, 0.52, 0.13);
	float wCany  = dhBell(jU, 0.72, 0.13);
	float wSag   = dhBell(jU, 0.91, 0.13);

	vec3 skyTopN = vec3(0.006, 0.009, 0.024);
	vec3 skyBotN = vec3(0.044, 0.036, 0.070);
	skyBotN = mix(skyBotN, vec3(0.072, 0.038, 0.056), wMon * 0.8 + wSed * 0.9);
	skyBotN = mix(skyBotN, vec3(0.058, 0.036, 0.078), wCany * 0.85);
	vec3 skyN = mix(skyTopN, skyBotN, pow(clamp(uv.y / hz, 0.0, 1.0), 1.50));
	vec3 skyD = mix(vec3(0.24, 0.44, 0.72), vec3(0.92, 0.66, 0.44), pow(clamp(uv.y / hz, 0.0, 1.0), 1.32));
	vec3 col = mix(skyN, skyD, d_day);

	if (uv.y < hz + 0.02) {
		float mwAxis = (cx * 0.54 + (uv.y - 0.25) * 0.85);
		float mwBand = exp(-mwAxis * mwAxis * 13.0) * smoothstep(hz, hz - 0.22, uv.y);
		float mwDust = smoothstep(0.30, 0.82, fbm2(vec2(cx * 6.5, uv.y * 7.5)));
		col += vec3(0.28, 0.32, 0.48) * mwBand * mwDust * 0.38 * (1.0 - d_day);

		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.70 + astro.w * 0.20, 0.46, 0.86), 0.19), vec2(clamp(0.28 + astro.z * 0.20, 0.16, 0.54), 0.21), 0.032, 0.96);
		col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
		col += shootingStar(uv, aspect, ph, d_day, astro2.y);

		float ap = fract(ph * 0.019 + 0.48);
		float apFade = smoothstep(0.0, 0.10, ap) * smoothstep(1.0, 0.88, ap);
		vec2 apPos = vec2(mix(0.12, 0.88, ap), mix(0.25, 0.17, ap));
		vec2 dap = (uv - apPos) * vec2(aspect, 1.0);
		col += (vec3(1.0, 0.92, 0.78) * exp(-dot(dap, dap) / 0.000018) + vec3(1.0, 0.30, 0.24) * exp(-dot(dap - vec2(-0.007, 0.0), dap - vec2(-0.007, 0.0)) / 0.000009) * (0.5 + 0.5 * sin(ph * 2.0))) * apFade;

		if (weather.x > 0.25 && d_day < 0.5) {
			float ltPulse = pow(max(0.0, sin(ph * 0.38) * sin(ph * 1.17)), 14.0);
			float ltZone = exp(-pow((cx + 0.28) / 0.32, 2.0)) * exp(-pow((uv.y - (hz - 0.04)) / 0.09, 2.0));
			col += vec3(0.62, 0.52, 0.88) * ltZone * ltPulse * 0.42 * weather.x;
		}

		float townGlow = exp(-pow((cx - 0.16) / 0.32, 2.0)) * exp(-pow((uv.y - hz) / 0.062, 2.0));
		col += mix(vec3(1.0, 0.60, 0.30), vec3(1.0, 0.72, 0.42), wSag) * townGlow * (0.30 + 0.22 * wSag + 0.14 * en) * nightMul;

		if (wArch > 0.01) {
			float aP = clamp(jU / 0.22, 0.0, 1.0);
			float aScale = mix(0.62, 1.14, sin(aP * 3.14159));
			float lasal = hz - (0.048 + 0.032 * abs(sin(cx * 3.4 + 0.8)) + 0.015 * abs(sin(cx * 8.2))) * wArch;
			col = mix(col, mix(vec3(0.018, 0.020, 0.040), vec3(0.38, 0.36, 0.44), d_day), smoothstep(lasal - 0.004, lasal + 0.004, uv.y) * wArch * 0.85);
			vec2 archC = vec2(mix(0.28, 0.44, aP), hz + 0.005);
			vec2 apA = (vec2(cx, uv.y) - archC) / max(aScale, 0.2);
			float slick = smoothstep(-0.022 + abs(apA.x) * 0.18, -0.016 + abs(apA.x) * 0.18, apA.y) * smoothstep(0.30, 0.18, abs(apA.x));
			vec2 rpA = apA - vec2(0.0, -0.068);
			float strataW = 0.0045 * sin(apA.y * 120.0) + 0.003 * cos(apA.y * 55.0 + apA.x * 18.0);
			float outerU = length(vec2(rpA.x / (0.098 + strataW), rpA.y / 0.112));
			float innerU = length(vec2((rpA.x + 0.008) / (0.052 - strataW * 0.5), (rpA.y - 0.005) / 0.072));
			float archTop = smoothstep(1.03, 0.94, outerU) * smoothstep(0.92, 1.03, innerU) * step(rpA.y, 0.006);
			float legFlare = max(rpA.y, 0.0) * 0.42;
			float legL = smoothstep(0.026 + legFlare + strataW, 0.018 + legFlare + strataW, abs(rpA.x + 0.074 + legFlare * 0.35)) * step(0.0, rpA.y) * step(rpA.y, 0.075);
			float legR = smoothstep(0.020 + legFlare + strataW, 0.014 + legFlare + strataW, abs(rpA.x - 0.068 - legFlare * 0.30)) * step(0.0, rpA.y) * step(rpA.y, 0.075);
			float inArch = clamp(max(archTop, max(legL, legR)), 0.0, 1.0);
			float archM = clamp(max(slick, inArch), 0.0, 1.0);
			if (archM > 0.02) {
				float strata = 0.84 + 0.16 * sin(apA.y * 165.0 + apA.x * 8.0);
				vec3 redRock = mix(vec3(0.058, 0.024, 0.026), vec3(0.70, 0.31, 0.19), d_day) * strata;
				float topRim = smoothstep(0.86, 1.02, outerU) * step(rpA.y, -0.02) * archTop;
				redRock += vec3(0.95, 0.58, 0.34) * topRim * 0.34 * nightMul;
				col = mix(col, redRock, archM * wArch);
			}
			vec2 brP = (vec2(cx, uv.y) - vec2(mix(-0.28, -0.46, aP), hz)) / max(aScale, 0.2);
			float pedB = smoothstep(0.065 - max(-brP.y, 0.0) * 0.55, 0.058 - max(-brP.y, 0.0) * 0.55, abs(brP.x)) * step(-0.085, brP.y) * step(brP.y, 0.01);
			float capB = smoothstep(0.042, 0.035, length((brP - vec2(0.0, -0.118)) * vec2(0.88, 1.18)));
			float brM = clamp(max(pedB, capB), 0.0, 1.0);
			col = mix(col, mix(vec3(0.034, 0.018, 0.026), vec3(0.56, 0.26, 0.18), d_day), brM * wArch);
		}

		if (wMon > 0.01) {
			float mP = clamp((jU - 0.18) / 0.26, 0.0, 1.0);
			float mScale = mix(0.70, 1.12, sin(mP * 3.14159));
			float m1 = mittenButte((vec2(cx, uv.y) - vec2(mix(-0.26, -0.40, mP), hz)) / mScale, 0.175, 0.072, 1.0);
			float m2 = mittenButte((vec2(cx, uv.y) - vec2(mix( 0.06,  0.14, mP), hz)) / mScale, 0.155, 0.066, -1.0);
			vec2 mkP = (vec2(cx, uv.y) - vec2(mix(0.36, 0.52, mP), hz)) / mScale;
			float m3 = smoothstep(0.115 - max(-mkP.y, 0.0) * 0.45, 0.105 - max(-mkP.y, 0.0) * 0.45, abs(mkP.x)) * step(-0.125, mkP.y) * step(mkP.y, 0.01);
			float monM = clamp(max(m1, max(m2, m3)), 0.0, 1.0);
			if (monM > 0.02) {
				float strata = 0.86 + 0.14 * sin(uv.y * 190.0);
				vec3 monCol = mix(vec3(0.042, 0.018, 0.024), vec3(0.66, 0.27, 0.17), d_day) * strata;
				monCol += vec3(0.92, 0.44, 0.24) * exp(-pow((uv.y - (hz - 0.14 * mScale)) / 0.04, 2.0)) * 0.18 * nightMul;
				col = mix(col, monCol, monM * wMon);
			}
		}

		if (wSed > 0.01) {
			float sP = clamp((jU - 0.39) / 0.25, 0.0, 1.0);
			float sScale = mix(0.72, 1.12, sin(sP * 3.14159));
			vec2 sp = (vec2(cx, uv.y) - vec2(mix(-0.18, -0.34, sP), hz)) / sScale;
			float cathH = 0.065 * smoothstep(0.24, 0.12, abs(sp.x))
				+ 0.135 * exp(-pow((sp.x + 0.095) / 0.028, 2.0))
				+ 0.175 * exp(-pow((sp.x + 0.020) / 0.032, 2.0))
				+ 0.160 * exp(-pow((sp.x - 0.055) / 0.028, 2.0))
				+ 0.115 * exp(-pow((sp.x - 0.115) / 0.024, 2.0));
			float inCath = smoothstep(hz - cathH * sScale - 0.004, hz - cathH * sScale + 0.004, uv.y) * smoothstep(0.28, 0.18, abs(sp.x));
			vec2 br = (vec2(cx, uv.y) - vec2(mix(0.30, 0.46, sP), hz)) / sScale;
			float bellH = 0.135 * exp(-pow(br.x / 0.095, 2.0)) + 0.035 * smoothstep(0.035, 0.020, abs(br.x));
			float inBell = smoothstep(hz - bellH * sScale - 0.004, hz - bellH * sScale + 0.004, uv.y) * smoothstep(0.20, 0.12, abs(br.x));
			float sedM = clamp(max(inCath, inBell), 0.0, 1.0);
			if (sedM > 0.02) {
				float bands = 0.84 + 0.16 * sin(uv.y * 220.0);
				vec3 sedCol = mix(vec3(0.055, 0.018, 0.024), vec3(0.74, 0.25, 0.16), d_day) * bands;
				col = mix(col, sedCol, sedM * wSed);
			}
		}

		if (wCany > 0.01) {
			float cDrift = ph * 0.018;
			for (int cl = 0; cl < 3; cl++) {
				float fcl = float(cl);
				float rx = cx * (1.2 + fcl * 0.4) + cDrift * (0.4 + fcl * 0.35) + fcl * 2.7;
				float mesaStep = floor(0.5 + 3.0 * (0.5 + 0.5 * sin(rx * 2.2) * cos(rx * 4.7))) / 3.0;
				float temple = 0.045 * exp(-pow(fract(rx * 0.35) - 0.5, 2.0) * 55.0);
				float cTop = hz - ((0.145 - fcl * 0.042) * (0.45 + 0.55 * mesaStep) + temple * (1.0 - fcl * 0.25));
				float inCL = smoothstep(cTop - 0.004, cTop + 0.004, uv.y);
				vec3 cColN = mix(vec3(0.045, 0.028, 0.058), vec3(0.018, 0.014, 0.026), fcl / 2.0);
				vec3 cColD = mix(vec3(0.54, 0.34, 0.38), vec3(0.42, 0.20, 0.16), fcl / 2.0);
				col = mix(col, mix(cColN, cColD, d_day), inCL * wCany * (0.78 + 0.10 * fcl));
			}
		}

		float baseRidge = hz - (0.024 + 0.014 * sin(cx * 4.5 + ph * 0.015) + 0.008 * cos(cx * 11.0));
		col = mix(col, mix(vec3(0.016, 0.014, 0.026), vec3(0.32, 0.21, 0.18), d_day), smoothstep(baseRidge - 0.003, baseRidge + 0.003, uv.y) * 0.85);
	} else {
		float dy = max(uv.y - hz, 0.002);
		float z = 0.22 / dy;
		float roadBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - dy / 0.44, 0.0, 1.0), 2.1);
		float rcx = cx - roadBend;
		float roadHalf = 0.020 + dy * 1.12;
		vec3 sandN = mix(vec3(0.024, 0.018, 0.032), vec3(0.010, 0.009, 0.018), smoothstep(0.0, 0.44, dy));
		vec3 sandD = mix(vec3(0.58, 0.39, 0.27), vec3(0.42, 0.28, 0.19), smoothstep(0.0, 0.44, dy));
		float scrub = vnoise(vec2(rcx * z * 1.3, z * 0.85 + ph * 0.34));
		col = mix(sandN, sandD, d_day) * (0.86 + 0.24 * scrub);

		float inRoad = smoothstep(roadHalf + 0.006, roadHalf - 0.004, abs(rcx));
		vec3 asp = mix(vec3(0.015, 0.016, 0.024), vec3(0.18, 0.18, 0.20), d_day);
		float headPool = exp(-pow(rcx / (roadHalf * 0.85), 2.0)) * smoothstep(0.02, 0.38, dy) * 0.16 * nightMul;
		asp += vec3(0.86, 0.78, 0.62) * headPool;
		col = mix(col, asp, inRoad);

		float edgeLine = exp(-pow((abs(rcx) - roadHalf * 0.90) / (0.0022 + dy * 0.014), 2.0));
		float dashPhase = fract(z * 0.52 + ph * 0.22);
		float dash = smoothstep(0.42, 0.46, dashPhase) * smoothstep(0.88, 0.84, dashPhase);
		float centerLine = exp(-pow(rcx / (0.0024 + dy * 0.016), 2.0)) * dash;
		float roadFade = smoothstep(0.002, 0.035, dy);
		col += vec3(0.76, 0.80, 0.86) * edgeLine * 0.42 * roadFade;
		col += vec3(1.0, 0.82, 0.42) * centerLine * (0.85 + 0.20 * en) * roadFade;

		float postPhase = fract(z * 0.26 + ph * 0.11);
		float nearPost = smoothstep(0.055, 0.0, abs(postPhase - 0.5));
		float postX = abs(rcx) - roadHalf * 1.07;
		float postGlow = exp(-pow(postX / (0.004 + dy * 0.024), 2.0)) * nearPost * roadFade;
		col += vec3(1.0, 0.72, 0.32) * postGlow * 0.72 * nightMul;

		float carDy = 0.036 + 0.010 * sin(ph * 0.07);
		float carBend = 0.11 * sin(ph * 0.042) * pow(clamp(1.0 - carDy / 0.44, 0.0, 1.0), 2.1);
		float carX = carBend + 0.012;
		vec2 tcL = vec2(cx - (carX - 0.0055), dy - carDy);
		vec2 tcR = vec2(cx - (carX + 0.0055), dy - carDy);
		float tailGlow = exp(-dot(tcL, tcL) / 0.000014) + exp(-dot(tcR, tcR) / 0.000014);
		float tailHalo = exp(-dot(vec2(cx - carX, dy - carDy), vec2(cx - carX, dy - carDy)) / 0.00026) * 0.35;
		col += vec3(1.0, 0.24, 0.20) * (tailGlow * 1.15 + tailHalo) * nightMul;
	}

	{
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
				float spill = exp(-pow((gp.x + 0.01) / 0.13, 2.0)) * exp(-pow((gp.y - 0.012) / 0.026, 2.0));
				col += vec3(1.0, 0.76, 0.38) * spill * 0.36 * fadeG * nightMul;
				float offB = smoothstep(0.055, 0.050, abs(gp.x + 0.082)) * step(-0.068, gp.y) * step(gp.y, 0.002);
				if (offB > 0.02) {
					vec3 oc = mix(vec3(0.028, 0.032, 0.042), vec3(0.62, 0.58, 0.52), d_day);
					float oWin = smoothstep(0.036, 0.030, abs(gp.x + 0.082)) * smoothstep(0.018, 0.012, abs(gp.y + 0.032));
					oc += vec3(1.0, 0.80, 0.42) * oWin * 1.15 * nightMul;
					col = mix(col, oc, offB * fadeG * 0.96);
				}
				float canRoof = smoothstep(0.115, 0.108, abs(gp.x - 0.010)) * step(-0.086, gp.y) * step(gp.y, -0.068);
				float pil1 = smoothstep(0.007, 0.004, abs(gp.x - 0.085)) * step(-0.070, gp.y) * step(gp.y, 0.002);
				float pil2 = smoothstep(0.007, 0.004, abs(gp.x + 0.020)) * step(-0.070, gp.y) * step(gp.y, 0.002);
				float pmp1 = smoothstep(0.009, 0.006, abs(gp.x - 0.012)) * step(-0.028, gp.y) * step(gp.y, 0.002);
				float pmp2 = smoothstep(0.009, 0.006, abs(gp.x - 0.052)) * step(-0.028, gp.y) * step(gp.y, 0.002);
				float strM = clamp(max(max(canRoof, max(pil1, pil2)), max(pmp1, pmp2)), 0.0, 1.0);
				if (strM > 0.02) {
					col = mix(col, mix(vec3(0.04, 0.045, 0.055), vec3(0.76, 0.74, 0.70), d_day), strM * fadeG * 0.96);
				}
				float nTop = exp(-pow((gp.y + 0.078) / 0.0045, 2.0)) * smoothstep(0.112, 0.098, abs(gp.x - 0.010));
				float nUnder = exp(-pow((gp.y + 0.064) / 0.0055, 2.0)) * smoothstep(0.102, 0.082, abs(gp.x - 0.010));
				col += (vec3(0.24, 0.92, 0.96) * nTop * 1.15 + vec3(1.0, 0.86, 0.56) * nUnder * 0.95) * fadeG * nightMul;
				float pole = smoothstep(0.005, 0.0025, abs(gp.x - 0.132)) * step(-0.175, gp.y) * step(gp.y, 0.004);
				col = mix(col, vec3(0.05, 0.05, 0.06), pole * fadeG * 0.92);
				vec2 sgn = gp - vec2(0.132, -0.175);
				float signBox = smoothstep(0.036, 0.030, abs(sgn.x)) * smoothstep(0.024, 0.019, abs(sgn.y));
				float signRim = exp(-pow((max(abs(sgn.x) / 0.034, abs(sgn.y) / 0.022) - 1.0) / 0.18, 2.0));
				col = mix(col, vec3(0.12, 0.03, 0.04), signBox * fadeG * 0.94);
				col += (vec3(1.0, 0.36, 0.28) * signRim * 1.35 + vec3(1.0, 0.84, 0.44) * signBox * 0.65 + vec3(1.0, 0.40, 0.30) * exp(-dot(sgn, sgn) / 0.0045) * 0.35) * fadeG * nightMul;
			}
		}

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
				float cSpill = exp(-pow(cp.x / 0.16, 2.0)) * exp(-pow((cp.y - 0.015) / 0.032, 2.0));
				col += vec3(1.0, 0.66, 0.36) * cSpill * 0.36 * fadeC * nightMul;
				float hall = smoothstep(0.145, 0.138, abs(cp.x - 0.02)) * step(-0.072, cp.y) * step(cp.y, 0.004);
				float tower = smoothstep(0.056, 0.050, abs(cp.x - 0.02)) * step(-0.145, cp.y) * step(cp.y, -0.068);
				float bldM = clamp(max(hall, tower), 0.0, 1.0);
				if (bldM > 0.02) {
					vec3 bc = mix(vec3(0.032, 0.022, 0.036), vec3(0.58, 0.52, 0.46), d_day);
					float wRib = smoothstep(0.24, 0.40, abs(fract((cp.x - 0.02) * 85.0) - 0.5)) * smoothstep(0.032, 0.022, abs(cp.y + 0.036)) * smoothstep(0.12, 0.10, abs(cp.x - 0.02));
					float tRib = smoothstep(0.22, 0.38, abs(fract((cp.x - 0.02) * 95.0) - 0.5)) * smoothstep(0.032, 0.022, abs(cp.y + 0.106)) * smoothstep(0.044, 0.036, abs(cp.x - 0.02));
					bc += vec3(1.0, 0.80, 0.42) * clamp(wRib + tRib, 0.0, 1.0) * 0.92 * nightMul;
					col = mix(col, bc, bldM * fadeC * 0.96);
				}
				float mq1 = exp(-pow((cp.y + 0.072) / 0.0045, 2.0)) * smoothstep(0.144, 0.130, abs(cp.x - 0.02));
				float mq2 = exp(-pow((cp.y + 0.145) / 0.0045, 2.0)) * smoothstep(0.056, 0.046, abs(cp.x - 0.02));
				float breathC = 0.84 + 0.16 * sin(ph * 1.15);
				col += (vec3(1.0, 0.82, 0.42) * mq1 * 1.25 + vec3(1.0, 0.34, 0.52) * mq2 * 1.20) * breathC * fadeC * nightMul;
				float pylon = smoothstep(0.015, 0.011, abs(cp.x + 0.112)) * step(-0.225, cp.y) * step(cp.y, 0.004);
				col = mix(col, vec3(0.045, 0.026, 0.042), pylon * fadeC * 0.96);
				float bulbY = exp(-pow((cp.x + 0.112) / 0.009, 2.0)) * step(-0.215, cp.y) * step(cp.y, -0.015);
				float bulbDots = 0.55 + 0.45 * sin(cp.y * 190.0 - ph * 1.6);
				col += mix(vec3(0.26, 0.92, 0.96), vec3(1.0, 0.82, 0.42), 0.5 + 0.5 * sin(cp.y * 65.0)) * bulbY * bulbDots * 1.25 * fadeC * nightMul;
				vec2 sb = cp - vec2(-0.112, -0.238);
				float sbAng = atan(sb.y, sb.x);
				float sbR = length(sb);
				float rays = pow(0.5 + 0.5 * cos(sbAng * 8.0 + ph * 0.25), 6.0);
				float star = exp(-sbR / 0.024) * (0.45 + 0.95 * rays) + exp(-dot(sb, sb) / 0.00018) * 1.4;
				col += vec3(1.0, 0.84, 0.46) * star * breathC * fadeC * nightMul;
			}
		}
	}

	float sagAmt = clamp(wSag * 1.15 + 0.48, 0.0, 1.0);
	if (sagAmt > 0.05) {
		for (int sc = 0; sc < 4; sc++) {
			float fsc = float(sc);
			if (sc >= 2 && wSag < 0.05) continue;
			float uS = fract(ph * 0.040 + fsc * 0.25 + 0.18);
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
				vec3 sagCol = mix(vec3(0.026, 0.046, 0.042) + vec3(0.10, 0.08, 0.05) * depthS, vec3(0.16, 0.28, 0.16), d_day);
				col = mix(col, sagCol, inSag * fadeS * 0.96);
			}
			if (sky_event.x > 0.01 && fadeS > 0.02 && abs(sp.x) < sagH * 0.55 && sp.y < 0.01 && sp.y > -sagH * 1.18) {
				float xmasVis = sky_event.x * fadeS * (0.55 + 0.45 * nightMul);
				vec2 stP = sp - vec2(0.0, -sagH * 1.03);
				float stR = length(stP) / max(sagH * 0.10, 0.002);
				float stRay = pow(0.5 + 0.5 * cos(atan(stP.y, stP.x) * 5.0), 4.0);
				float starG = exp(-stR * 1.8) * (0.55 + 0.95 * stRay) + exp(-stR * stR * 4.5) * 1.25;
				col += vec3(1.0, 0.88, 0.46) * starG * 1.15 * xmasVis;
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
				vec3 postCol = mix(vec3(0.09, 0.075, 0.065) + vec3(0.10, 0.08, 0.05) * depthR, vec3(0.26, 0.22, 0.18), d_day);
				col = mix(col, postCol, inPost * fadeR * 0.96);
				vec2 refP = vec2(cx - baseX, uv.y - (baseY - postH * 0.46));
				col += vec3(1.0, 0.68, 0.16) * exp(-dot(refP, refP) / max(sz * sz * 0.008, 0.000004)) * (0.4 + 0.9 * depthR) * fadeR * nightMul;
			}
			float shW = q.y > 0.42 ? mix(0.84, 0.92, clamp((q.y - 0.42) / 0.48, 0.0, 1.0))
					  : q.y > -0.15 ? 0.94 - 0.08 * pow(sin((q.y + 0.15) * 3.8), 2.0)
					  : mix(0.94, 0.02, pow(clamp((-0.15 - q.y) / 0.85, 0.0, 1.0), 1.35));
			float inShield = smoothstep(shW + 0.04, shW - 0.03, abs(q.x)) * smoothstep(0.94, 0.88, q.y) * smoothstep(-1.02, -0.95, q.y);
			if (inShield > 0.01) {
				float retro = mix(0.32 + 0.72 * smoothstep(0.15, 0.85, depthR), 0.92, d_day);
				vec3 faceCol = mix(vec3(0.96, 0.91, 0.80), vec3(0.98, 0.96, 0.91), d_day) * retro;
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
}

vec3 libraryRain(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float nightMul = 1.0 - 0.52 * d_day;
	vec3 skyN = mix(vec3(0.014, 0.022, 0.048), vec3(0.068, 0.058, 0.095), pow(clamp(uv.y, 0.0, 1.0), 1.3));
	vec3 skyD = mix(vec3(0.46, 0.56, 0.68), vec3(0.78, 0.80, 0.82), pow(clamp(uv.y, 0.0, 1.0), 1.1));
	vec3 col = mix(skyN, skyD, d_day);
	col += celestialSky(uv, aspect, d_day, vec2(clamp(0.48 + astro.w * 0.10, 0.42, 0.56), 0.23), vec2(clamp(0.52 + astro.z * 0.10, 0.44, 0.58), 0.24), 0.028, 0.90);
	col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
	col += shootingStar(uv, aspect, ph, d_day, astro2.y);

	vec2 dropOff = vec2(0.0);
	float dropHi = 0.0;
	float rainDens = 0.68 + 0.55 * weather.x;
	for (int layer = 0; layer < 2; layer++) {
		float fl = float(layer);
		vec2 gScale = fl < 0.5 ? vec2(15.0 * aspect, 9.0) : vec2(26.0 * aspect, 15.0);
		vec2 g = uv * gScale;
		g.y -= ph * (fl < 0.5 ? 0.26 : 0.14) * rainDens;
		vec2 id = floor(g);
		vec2 f = fract(g) - 0.5;
		float h = h21(id + fl * 41.3);
		if (h > (0.44 - 0.18 * weather.x)) {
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
	float cityH = 0.56 + 0.04 * sin(bUv.x * 24.0) + 0.03 * step(0.5, fract(bUv.x * 16.0));
	col = mix(col, mix(vec3(0.018, 0.022, 0.036), vec3(0.32, 0.36, 0.42), d_day), smoothstep(cityH - 0.018, cityH + 0.012, bUv.y) * 0.85);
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
	vec2 rp = rot2(-0.10) * vec2((uv.x - 0.5) * aspect, uv.y);
	float rcol = floor(rp.x * 92.0);
	float rh = h21(vec2(rcol, 4.9));
	float rfy = fract(rp.y * 2.8 - ph * 0.62 * rainDens * (0.75 + 0.45 * rh) + rh * 17.0);
	float rxd = (fract(rp.x * 92.0) - 0.5) / 92.0;
	float rStreak = glw(rxd, 0.00095) * smoothstep(0.82, 1.0, rfy) * step(0.56 - 0.22 * weather.x, rh);
	col += vec3(0.80, 0.86, 0.94) * (rStreak * (0.24 + 0.22 * weather.x) + dropHi * 0.42);

	if (library_frame_ready > 0.5) {
		vec4 lib = texture(library_frame_tex, uv);
		float lampPulse = 0.90 + 0.10 * sin(ph * 1.9 + sin(ph * 3.7)) + 0.14 * en + 0.45 * weather.w;
		vec3 studyLit = mix(vec3(0.84, 0.78, 0.72), vec3(1.12, 1.08, 1.02), d_day);
		vec3 intCol = lib.rgb * studyLit;
		vec2 lp = (uv - vec2(0.28, 0.71)) * vec2(aspect, 1.0);
		intCol += vec3(1.0, 0.76, 0.34) * exp(-dot(lp, lp) / 0.032) * 0.28 * lampPulse * nightMul;
		intCol += vec3(0.18, 0.82, 0.46) * exp(-dot(lp + vec2(0.0, 0.025), lp + vec2(0.0, 0.025)) / 0.0045) * 0.24 * lampPulse * nightMul;
		vec2 dg = uv * vec2(32.0 * aspect, 20.0) - vec2(ph * 0.06, -ph * 0.09);
		vec2 di = floor(dg);
		vec2 df = fract(dg) - 0.5;
		float dh = h21(di + 5.7);
		float mote = exp(-dot(df, df) * 58.0) * step(0.88, dh) * exp(-dot(lp, lp) / 0.065);
		intCol += vec3(1.0, 0.88, 0.56) * mote * 0.65 * nightMul;
		col = mix(col, intCol, clamp(lib.a, 0.0, 1.0));
	} else {
		float inArch = step(abs(uv.x - 0.5), 0.16) * step(0.14, uv.y) * step(uv.y, 0.76);
		vec3 wood = mix(vec3(0.07, 0.04, 0.025), vec3(0.24, 0.15, 0.09), d_day);
		col = mix(wood, col, inArch);
	}
	return col;
}

vec3 venetianCanal(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float hz = 0.54;
	float cx = (uv.x - 0.5) * aspect;
	float nightMul = 1.0 - 0.52 * d_day;
	float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
	vec3 skyN = mix(vec3(0.008, 0.014, 0.032), vec3(0.034, 0.044, 0.072), pow(clamp(uv.y / hz, 0.0, 1.0), 1.4));
	vec3 skyD = mix(vec3(0.32, 0.52, 0.78), vec3(0.88, 0.84, 0.76), pow(clamp(uv.y / hz, 0.0, 1.0), 1.3));
	vec3 col = mix(skyN, skyD, d_day);
	if (uv.y < hz) {
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.49 + astro.w * 0.14, 0.36, 0.62), 0.18), vec2(clamp(0.56 + astro.z * 0.14, 0.42, 0.72), 0.20), 0.032, 0.94);
		col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
		col += shootingStar(uv, aspect, ph, d_day, astro2.y);
	}
	float dy = max(uv.y - hz, 0.0);
	float canalHW = 0.135 + dy * 0.96;
	if (uv.y >= hz) {
		float wave = sin(dy * 92.0 - ph * 1.05 + cx * 16.0) * 0.009 + cos(dy * 150.0 + ph * 0.75 - cx * 22.0) * 0.004;
		vec3 watN = mix(vec3(0.007, 0.015, 0.024), vec3(0.018, 0.032, 0.044), exp(-dy * 3.5));
		vec3 watD = mix(vec3(0.10, 0.28, 0.34), vec3(0.24, 0.44, 0.46), exp(-dy * 2.8));
		col = mix(watN, watD, d_day);
		float mPath = exp(-pow((cx + wave * 1.4) / (0.042 + dy * 0.18), 2.0)) * (0.45 + 0.55 * sin(dy * 110.0 - ph * 1.1));
		col += mix(vec3(0.70, 0.78, 0.92) * (0.28 + 0.38 * illum), vec3(1.0, 0.92, 0.74) * 0.45, d_day) * mPath * exp(-dy * 1.5);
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
		float gCyc = fract(ph * 0.022 + 0.18);
		float gFade = smoothstep(0.0, 0.14, gCyc) * smoothstep(1.0, 0.86, gCyc);
		float gDepth = pow(gCyc, 1.45);
		float gY = hz + 0.065 + gDepth * 0.34;
		float gX = -0.02 + 0.045 * sin(gCyc * 3.14159);
		float gSc = 0.30 + gDepth * 0.95;
		vec2 gp = (vec2(cx - gX, uv.y - gY)) / gSc;
		if (uv.y < gY && uv.y > hz + 0.03) {
			float behind = (gY - uv.y) / max(gSc, 0.1);
			float wArm = exp(-pow((abs(gp.x) - behind * 0.52) / (0.012 + behind * 0.08), 2.0)) * exp(-behind * 4.5);
			col += vec3(0.62, 0.74, 0.84) * wArm * 0.24 * gFade;
		}
		if (abs(gp.x) < 0.14 && abs(gp.y) < 0.14 && gFade > 0.01) {
			float hullCurve = 0.018 * pow(gp.x / 0.095, 2.0);
			float inHull = smoothstep(0.095, 0.082, abs(gp.x)) * smoothstep(0.018, 0.010, abs(gp.y + hullCurve));
			float gond = smoothstep(0.0085, 0.005, abs(gp.x - 0.056)) * step(-0.072, gp.y) * step(gp.y, -0.008);
			float hat = smoothstep(0.015, 0.010, abs(gp.x - 0.056)) * smoothstep(0.0045, 0.002, abs(gp.y + 0.072));
			float oar = exp(-pow(((gp.y + 0.035) - (gp.x - 0.056) * 1.15) / 0.0024, 2.0)) * step(0.054, gp.x) * step(gp.x, 0.105);
			float gMask = clamp(max(max(inHull, gond), max(hat, oar)), 0.0, 1.0);
			col = mix(col, vec3(0.012, 0.014, 0.020), gMask * gFade * 0.96);
			vec2 lan = gp - vec2(-0.072, -0.022);
			float gLan = exp(-dot(lan, lan) / 0.00018) * 1.65 + exp(-dot(lan, lan) / 0.0018) * 0.42;
			vec2 lanR = gp - vec2(-0.072, 0.024);
			float gLanR = exp(-dot(lanR * vec2(1.2, 0.45), lanR * vec2(1.2, 0.45)) / 0.00085) * 0.65;
			col += vec3(1.0, 0.78, 0.34) * (gLan + gLanR) * gFade * (0.7 + 0.3 * nightMul);
		}
	}
	{
		float brY = hz + 0.046;
		float brW = 0.195;
		if (abs(cx) < brW && uv.y > brY - 0.088 && uv.y < brY + 0.026) {
			float archTop = brY - 0.066 + 0.036 * pow(cx / brW, 2.0);
			float archUnd = brY + 0.022 - 0.060 * sqrt(max(0.0, 1.0 - pow(cx / (brW * 0.76), 2.0)));
			float inBridge = smoothstep(archTop - 0.003, archTop + 0.003, uv.y) * smoothstep(archUnd + 0.003, archUnd - 0.003, uv.y);
			if (inBridge > 0.01) {
				vec3 stCol = mix(vec3(0.032, 0.032, 0.042), vec3(0.62, 0.58, 0.52), d_day);
				float bal = smoothstep(0.004, 0.001, abs(uv.y - (archTop + 0.012))) * step(0.5, sin(cx * 165.0));
				stCol = mix(stCol, vec3(0.95, 0.78, 0.46), bal * 0.16 * nightMul);
				col = mix(col, stCol, inBridge * 0.98);
			}
		}
	}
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
			vec3 pCol = mix(palN, palD, d_day);
			vec2 wg = vec2(zDist * 18.0, (uv.y - roofY) * 16.0);
			vec2 wi = floor(wg);
			vec2 wf = fract(wg) - 0.5;
			float wh = h21(wi + bIdx * 3.1);
			float archW = smoothstep(0.24, 0.16, abs(wf.x)) * smoothstep(0.32, 0.22, abs(wf.y)) * step(0.15, (uv.y - roofY) * 10.0);
			float litW = step(0.64, wh) * (0.78 + 0.22 * sin(ph * 0.7 + wh * 19.0));
			pCol += vec3(1.0, 0.74, 0.34) * archW * litW * 0.88 * nightMul;
			float lanMask = exp(-pow(wallEdge / 0.028, 2.0)) * exp(-pow((uv.y - (hz + zDist * 0.28 - 0.05)) / 0.045, 2.0)) * step(0.55, sin(zDist * 26.0));
			pCol += vec3(1.0, 0.76, 0.32) * lanMask * (0.75 + 0.25 * weather.w) * nightMul;
			col = mix(col, pCol, inWall * 0.98);
		}
	}
	return col;
}

vec3 abyssalObs(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
	float r = length(p);
	float portR = 0.425;
	vec3 deepN = mix(vec3(0.012, 0.036, 0.088), vec3(0.003, 0.008, 0.024), clamp(uv.y, 0.0, 1.0));
	vec3 deepD = mix(vec3(0.04, 0.24, 0.42), vec3(0.010, 0.055, 0.135), clamp(uv.y, 0.0, 1.0));
	vec3 col = mix(deepN, deepD, d_day);
	float shafts = pow(0.5 + 0.5 * sin((p.x + p.y * 0.35) * 14.0 + ph * 0.18 + fbm2(p * 3.0) * 2.5), 4.0) * smoothstep(0.42, -0.42, p.y);
	col += mix(vec3(0.16, 0.48, 0.74), vec3(0.44, 0.86, 0.96), d_day) * shafts * (0.14 + 0.28 * d_day + 0.08 * en);
	{
		float mu = fract(ph * 0.024 + 0.35);
		float mFade = smoothstep(0.0, 0.16, mu) * smoothstep(1.0, 0.84, mu);
		vec2 mPos = vec2(mix(-0.52, 0.52, mu), -0.10 + 0.06 * sin(mu * 6.28318));
		vec2 dm = p - mPos;
		float flap = 0.018 * sin(ph * 1.6 - abs(dm.x) * 18.0) * abs(dm.x) * 8.0;
		float wing = smoothstep(0.095, 0.01, abs(dm.x)) * smoothstep(0.016, 0.004, abs(dm.y - flap - abs(dm.x) * 0.18));
		float tail = exp(-pow((dm.y - 0.005 * sin(ph * 2.4 + dm.x * 28.0)) / 0.0022, 2.0)) * smoothstep(0.16, 0.02, -dm.x) * step(0.0, -dm.x);
		col = mix(col, vec3(0.006, 0.014, 0.032), clamp(wing + tail * 0.8, 0.0, 1.0) * 0.72 * mFade);
	}
	for (int j = 0; j < 4; j++) {
		float fj = float(j);
		float jSpd = 0.026 + 0.009 * mod(fj, 2.0);
		float jy = fract(0.18 + fj * 0.27 - ph * jSpd) * 1.15 - 0.58;
		float jx = (fj - 1.5) * 0.18 + 0.045 * sin(ph * 0.22 + fj * 2.3);
		float pulse = sin(ph * (1.15 + 0.18 * fj) + fj * 1.7);
		float jSc = 0.78 + 0.26 * mod(fj + 1.0, 2.0);
		vec2 jp = (p - vec2(jx, jy)) / jSc;
		float bellW = 0.056 * (1.0 + 0.14 * pulse + 0.10 * en);
		float bellH = 0.044 * (1.0 - 0.10 * pulse);
		float bellD = length(vec2(jp.x / bellW, (jp.y + 0.012) / bellH));
		float inBell = smoothstep(1.06, 0.78, bellD) * smoothstep(0.016, -0.006, jp.y);
		float bellRim = exp(-pow((bellD - 0.92) / 0.14, 2.0)) * smoothstep(0.016, -0.006, jp.y);
		vec3 jCol = fj < 0.5 ? vec3(0.28, 0.86, 1.0) : (fj < 1.5 ? vec3(0.74, 0.44, 1.0) : (fj < 2.5 ? vec3(1.0, 0.68, 0.42) : vec3(0.32, 0.96, 0.78)));
		float tent = 0.0;
		if (jp.y > -0.005 && jp.y < 0.19 && abs(jp.x) < 0.065) {
			for (int ti = -2; ti <= 2; ti++) {
				float ft = float(ti);
				float tx = ft * 0.014 + 0.009 * sin(jp.y * 34.0 - ph * 1.8 + ft * 1.3 + fj);
				tent += exp(-pow((jp.x - tx) / 0.0022, 2.0)) * smoothstep(0.18, 0.01, jp.y) * smoothstep(-0.004, 0.015, jp.y);
			}
		}
		float bio = (inBell * 0.36 + bellRim * 0.85 + tent * 0.38) * (0.72 + 0.35 * en + 0.25 * br + 0.45 * weather.w);
		col += jCol * bio + jCol * exp(-dot(jp, jp) / 0.0085) * (0.14 + 0.10 * en);
	}
	for (int l = 0; l < 3; l++) {
		float fl = float(l);
		vec2 sg = p * (14.0 + fl * 11.0) + vec2(sin(ph * 0.12 + fl) * 0.4, ph * (0.14 + fl * 0.06));
		vec2 si = floor(sg);
		vec2 sf = fract(sg) - 0.5;
		float sh = h21(si + fl * 29.1);
		float mote = exp(-dot(sf, sf) * 48.0) * step(0.84 - 0.08 * weather.w, sh);
		float tw = 0.6 + 0.4 * sin(ph * 1.4 + sh * 31.0);
		col += mix(vec3(0.68, 0.88, 1.0), vec3(0.98, 0.86, 0.56), step(0.93, sh)) * mote * tw * (0.45 + 0.55 * weather.w);
	}
	float glassSpec = exp(-pow((r - (portR - 0.022)) / 0.018, 2.0)) * smoothstep(0.25, -0.75, p.x + p.y) * 0.14;
	col += vec3(0.74, 0.90, 1.0) * glassSpec * step(r, portR);
	float inFrame = smoothstep(portR - 0.006, portR + 0.006, r);
	if (inFrame > 0.001) {
		float ang = atan(p.y, p.x);
		float rimRing = smoothstep(portR + 0.105, portR + 0.088, r);
		float lightDir = clamp(0.52 - sin(ang) * 0.34 - cos(ang) * 0.24, 0.10, 1.0);
		vec3 brass = mix(vec3(0.14, 0.10, 0.045), vec3(0.72, 0.56, 0.28), pow(lightDir, 1.25)) * mix(0.75, 1.08, d_day);
		brass *= (0.92 + 0.08 * sin(r * 420.0));
		float lip = exp(-pow((r - (portR + 0.014)) / 0.0055, 2.0));
		brass += vec3(0.98, 0.84, 0.50) * lip * (0.35 + 0.45 * lightDir);
		float segA = mod(ang + 3.1415926, 0.5235988) - 0.2617994;
		vec2 rivP = vec2(r - (portR + 0.056), segA * (portR + 0.056));
		float riv = smoothstep(0.015, 0.011, length(rivP));
		float rivHi = smoothstep(0.009, 0.004, length(rivP + vec2(0.003, 0.003)));
		brass = mix(brass, brass * 0.45 + vec3(0.22, 0.16, 0.07) * rivHi, riv);
		vec3 hull = mix(vec3(0.014, 0.016, 0.022), vec3(0.048, 0.046, 0.044), d_day * 0.55);
		col = mix(col, mix(hull, brass, rimRing), inFrame);
	}
	return col;
}

vec3 saharaNomad(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float hz = 0.57;
	float cx = (uv.x - 0.5) * aspect;
	float nightMul = 1.0 - 0.58 * d_day;
	float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
	vec3 skyN = mix(vec3(0.006, 0.009, 0.024), vec3(0.048, 0.036, 0.064), pow(clamp(uv.y / hz, 0.0, 1.0), 1.55));
	vec3 skyD = mix(vec3(0.22, 0.46, 0.78), vec3(0.94, 0.82, 0.64), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.56, 0.30, 0.16), vec3(0.92, 0.76, 0.50), d_day) * exp(-pow((uv.y - hz) / 0.11, 2.0)) * (0.42 + 0.16 * en);
	if (uv.y < hz + 0.04) {
		if (d_day < 0.75) {
			float mwCurve = 0.28 + 0.16 * sin(cx * 1.45 - 0.4) - cx * 0.24;
			float mwD = abs(uv.y - mwCurve);
			float mwBand = exp(-pow(mwD / 0.115, 2.0));
			float dustRift = smoothstep(0.32, 0.72, fbm2(vec2(cx * 5.2 + ph * 0.004, uv.y * 9.5)));
			float fineDust = fbm2(vec2(cx * 14.0, uv.y * 22.0) + 3.1);
			vec3 mwCol = mix(vec3(0.26, 0.34, 0.56), vec3(0.92, 0.80, 0.64), fineDust);
			col += mwCol * mwBand * (0.36 * dustRift + 0.14) * (1.0 - d_day * 1.25);
			vec2 mg = vec2(cx * 56.0, uv.y * 56.0);
			float mh = h21(floor(mg) + 17.3);
			vec2 mf = fract(mg) - 0.5;
			col += vec3(0.96, 0.94, 1.0) * exp(-dot(mf, mf) * 52.0) * step(0.84, mh) * mwBand * 0.65 * (1.0 - d_day * 1.25);
		}
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.30 + astro.w * 0.20, 0.18, 0.48), 0.20), vec2(clamp(0.72 + astro.z * 0.20, 0.56, 0.86), 0.21), 0.032, 0.96);
		col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
		col += shootingStar(uv, aspect, ph, d_day, astro2.y);
	}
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
			vec3 dCol = mix(mix(shadN, litN, litSide), mix(shadD, litD, litSide), d_day) * ripple;
			float crest = exp(-pow((uv.y - ridgeY) / 0.0055, 2.0));
			dCol += mix(vec3(0.84, 0.76, 0.62) * (0.22 + 0.30 * illum), vec3(1.0, 0.90, 0.66) * 0.42, d_day) * crest;
			col = mix(col, dCol, inDune);
		}
		if (di == 2) {
			float campX = 0.24;
			float campY = baseY - amp * (0.5 + 0.5 * sin(campX * freq + phaseD) + 0.22 * cos(campX * freq * 2.1 - phaseD));
			vec2 tp = vec2(cx - campX, uv.y - campY);
			float tRoof = 0.032 * clamp(1.0 - abs(tp.x) / 0.068, 0.0, 1.0);
			float inTent = step(abs(tp.x), 0.065) * step(-tRoof, tp.y) * step(tp.y, 0.005);
			col = mix(col, mix(vec3(0.014, 0.011, 0.016), vec3(0.24, 0.18, 0.14), d_day), inTent * 0.96);
			vec2 lp = tp - vec2(-0.048, -0.007);
			float flick = 0.86 + 0.14 * sin(ph * 2.3 + sin(ph * 5.1)) + 0.20 * en + 0.75 * weather.w;
			float lanCore = exp(-dot(lp, lp) / 0.000045) * 2.1 + exp(-dot(lp, lp) / 0.0008) * 0.65;
			float sandSpill = exp(-dot(lp * vec2(0.55, 1.6), lp * vec2(0.55, 1.6)) / 0.0042) * 0.42;
			col += vec3(1.0, 0.72, 0.28) * (lanCore + sandSpill) * flick * (0.35 + 0.65 * nightMul);
			for (int em = 0; em < 3; em++) {
				float fem = float(em);
				float eu = fract(ph * 0.16 + fem * 0.33);
				vec2 ep = lp - vec2(0.008 * sin(eu * 9.0 + fem), -eu * 0.085);
				col += vec3(1.0, 0.78, 0.34) * exp(-dot(ep, ep) / 0.000009) * (1.0 - eu) * 1.1 * nightMul;
			}
		}
	}
	return col;
}

vec3 sakuraDusk(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float hz = 0.60;
	float cx = (uv.x - 0.5) * aspect;
	float nightMul = 1.0 - 0.50 * d_day;
	vec3 skyN = mix(vec3(0.020, 0.022, 0.056), vec3(0.16, 0.10, 0.17), pow(clamp(uv.y / hz, 0.0, 1.0), 1.35));
	vec3 skyD = mix(vec3(0.52, 0.68, 0.88), vec3(0.96, 0.86, 0.88), pow(clamp(uv.y / hz, 0.0, 1.0), 1.25));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.82, 0.44, 0.52), vec3(1.0, 0.88, 0.86), d_day) * exp(-pow((uv.y - hz + 0.03) / 0.14, 2.0)) * (0.36 + 0.14 * en);
	if (uv.y < hz) {
		col += celestialSky(uv, aspect, d_day, vec2(clamp(0.32 + astro.w * 0.18, 0.20, 0.48), 0.19), vec2(clamp(0.74 + astro.z * 0.16, 0.58, 0.86), 0.20), 0.030, 0.92);
		col += seasonalConstellation(uv, aspect, d_day, ph, astro2.x);
		col += shootingStar(uv, aspect, ph, d_day, astro2.y);
		float fjDx = cx - 0.12;
		float fjH = 0.165 * exp(-pow(abs(fjDx) / 0.24, 1.38));
		float fjTop = hz - min(fjH, 0.152);
		float inFj = smoothstep(fjTop - 0.004, fjTop + 0.004, uv.y);
		if (inFj > 0.01) {
			float relH = clamp((hz - uv.y) / 0.152, 0.0, 1.0);
			float isSnow = smoothstep(0.62 + 0.06 * sin(fjDx * 55.0), 0.68 + 0.06 * sin(fjDx * 55.0), relH);
			vec3 fjCol = mix(mix(vec3(0.055, 0.060, 0.105), vec3(0.46, 0.50, 0.62), d_day), mix(vec3(0.58, 0.54, 0.66), vec3(0.98, 0.96, 0.97), d_day), isSnow);
			col = mix(col, fjCol, inFj * 0.85);
		}
	}
	float m1 = hz - 0.075 - 0.048 * sin(cx * 2.2 + 0.8) - 0.022 * cos(cx * 5.4);
	float m2 = hz + 0.015 - 0.055 * cos(cx * 2.8 - 0.6) - 0.018 * sin(cx * 7.2);
	col = mix(col, mix(vec3(0.028, 0.034, 0.056), vec3(0.32, 0.36, 0.44), d_day), smoothstep(m1 - 0.006, m1 + 0.006, uv.y) * 0.90);
	col = mix(col, mix(vec3(0.018, 0.022, 0.036), vec3(0.22, 0.26, 0.30), d_day), smoothstep(m2 - 0.005, m2 + 0.005, uv.y) * 0.96);
	float rivTop = hz + 0.095;
	if (uv.y >= rivTop) {
		float rdy = uv.y - rivTop;
		vec3 rivN = mix(vec3(0.018, 0.026, 0.048), vec3(0.055, 0.044, 0.072), exp(-rdy * 3.5));
		vec3 rivD = mix(vec3(0.46, 0.56, 0.66), vec3(0.84, 0.80, 0.82), exp(-rdy * 3.0));
		col = mix(col, mix(rivN, rivD, d_day), smoothstep(rivTop, rivTop + 0.025, uv.y));
	}
	float mist = fbm2(vec2(cx * 3.2 - ph * 0.025, uv.y * 8.0));
	col = mix(col, mix(vec3(0.24, 0.22, 0.32), vec3(0.92, 0.88, 0.90), d_day), exp(-pow((uv.y - (hz + 0.06)) / 0.085, 2.0)) * mist * 0.38);
	float brY = hz + 0.035;
	{
		float deck = smoothstep(0.008, 0.004, abs(uv.y - brY));
		float pier = smoothstep(0.015, 0.010, abs(fract((cx + 0.18) * 2.1) - 0.5) / 2.1) * step(brY, uv.y) * step(uv.y, rivTop + 0.03);
		vec3 brCol = mix(vec3(0.035, 0.036, 0.050), vec3(0.56, 0.54, 0.54), d_day);
		col = mix(col, brCol, clamp(max(deck, pier), 0.0, 1.0) * 0.94);
		float tCyc = fract(ph / 44.0 + 0.12);
		if (tCyc < 0.42) {
			float tu = tCyc / 0.42;
			float trainCtr = mix(-1.25, 1.25, tu);
			float dtX = cx - trainCtr;
			float trainLen = 0.36;
			if (abs(dtX) < trainLen && uv.y > brY - 0.022 && uv.y < brY + 0.002) {
				float endT = smoothstep(trainLen, trainLen - 0.035, abs(dtX));
				float roofY = brY - 0.016 * (0.35 + 0.65 * endT);
				float inTr = smoothstep(roofY - 0.0015, roofY + 0.0015, uv.y) * step(uv.y, brY - 0.002) * step(abs(dtX), trainLen);
				if (inTr > 0.01) {
					vec3 trCol = mix(vec3(0.18, 0.20, 0.26), vec3(0.95, 0.96, 0.98), d_day);
					float stripe = smoothstep(0.0022, 0.0008, abs(uv.y - (brY - 0.0055)));
					trCol = mix(trCol, vec3(0.12, 0.42, 0.84), stripe * 0.85);
					float wins = smoothstep(0.0032, 0.0012, abs(uv.y - (brY - 0.010))) * step(0.28, fract(dtX * 52.0)) * smoothstep(trainLen - 0.02, trainLen - 0.04, abs(dtX));
					trCol += vec3(1.0, 0.84, 0.46) * wins * (1.25 * nightMul + 0.25);
					col = mix(col, trCol, inTr * 0.98);
				}
				vec2 hl = vec2(dtX - trainLen, uv.y - (brY - 0.006));
				col += vec3(1.0, 0.94, 0.78) * exp(-dot(hl, hl) / 0.00012) * 1.4 * nightMul;
			}
			if (uv.y >= rivTop) {
				float refM = smoothstep(trainLen, trainLen - 0.06, abs(cx - trainCtr)) * exp(-(uv.y - rivTop) * 8.5) * (0.65 + 0.35 * sin(uv.y * 140.0 - ph * 2.0));
				col += vec3(1.0, 0.80, 0.42) * refM * 0.42 * nightMul;
			}
		}
	}
	for (int b = 0; b < 2; b++) {
		float side = b == 0 ? -1.0 : 1.0;
		float bx = side < 0.0 ? uv.x : (1.0 - uv.x);
		if (bx < 0.34 && uv.y < 0.42) {
			float bCurve = 0.06 + 0.35 * pow(bx, 1.35) + 0.012 * sin(bx * 24.0 + float(b));
			float inBr = smoothstep(0.012 - bx * 0.025, 0.004, abs(uv.y - bCurve)) * smoothstep(0.32, 0.24, bx);
			col = mix(col, vec3(0.025, 0.016, 0.026), inBr * 0.92);
			float blN = fbm2(vec2(bx * 28.0 + float(b) * 4.0, uv.y * 28.0));
			float blCluster = exp(-pow((uv.y - bCurve) / 0.048, 2.0)) * smoothstep(0.33, 0.16, bx) * smoothstep(0.46, 0.76, blN);
			col = mix(col, mix(vec3(0.88, 0.62, 0.72), vec3(1.0, 0.86, 0.90), 0.5 + 0.5 * d_day), blCluster * 0.72);
		}
	}
	float windSpd = 1.0 + weather.y * 0.9;
	for (int pl = 0; pl < 3; pl++) {
		float fpl = float(pl);
		float sc = 10.0 + fpl * 8.0;
		vec2 pg = vec2((uv.x * aspect - ph * (0.045 + 0.022 * fpl) * windSpd) * sc, (uv.y - ph * (0.032 + 0.014 * fpl)) * sc);
		vec2 pi = floor(pg);
		vec2 pf = fract(pg) - 0.5;
		float phh = h21(pi + fpl * 53.7);
		if (phh > (0.76 - 0.10 * weather.w)) {
			vec2 off = vec2(0.18 * sin(ph * 0.9 + phh * 17.0), 0.16 * cos(ph * 0.7 + phh * 23.0));
			vec2 pp = rot2(ph * (0.8 + phh) + phh * 6.28) * (pf - off);
			float pRad = length(vec2(pp.x * 1.15, pp.y * 2.25));
			float petal = smoothstep(0.18, 0.06, pRad);
			vec3 pCol = mix(vec3(0.98, 0.74, 0.82), vec3(1.0, 0.94, 0.96), fract(phh * 9.3));
			col = mix(col, pCol, petal * (0.82 - 0.18 * fpl));
		}
	}
	return col;
}

vec3 medSuperyacht(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float roll = 0.014 * sin(ph * 0.34) * (1.0 + 0.35 * weather.z);
	vec2 wuv = vec2(0.5) + (rot2(roll) * ((uv - 0.5) * vec2(aspect, 1.0))) / vec2(aspect, 1.0);
	float cx = (wuv.x - 0.5) * aspect;
	float hz = 0.49;
	float nightMul = 1.0 - 0.55 * d_day;
	float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
	vec3 skyN = mix(vec3(0.008, 0.016, 0.042), vec3(0.045, 0.065, 0.115), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.45));
	vec3 skyD = mix(vec3(0.16, 0.48, 0.82), vec3(0.84, 0.90, 0.94), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.3));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.76, 0.46, 0.24), vec3(1.0, 0.90, 0.72), d_day) * exp(-pow((wuv.y - hz) / 0.085, 2.0)) * (0.34 + 0.18 * en);
	if (wuv.y < hz) {
		col += celestialSky(wuv, aspect, d_day, vec2(clamp(0.32 + astro.w * 0.22, 0.18, 0.50), 0.19), vec2(clamp(0.74 + astro.z * 0.20, 0.56, 0.88), 0.20), 0.032, 0.94);
		col += seasonalConstellation(wuv, aspect, d_day, ph, astro2.x);
		col += shootingStar(wuv, aspect, ph, d_day, astro2.y);
	}
	float voy = fract(ph / 240.0) * 4.0;
	float chap = floor(voy);
	float cu = fract(voy);
	float islFade = smoothstep(0.0, 0.12, cu) * smoothstep(1.0, 0.88, cu);
	float islX = mix(0.58, -0.58, cu);
	float dx = cx - islX;
	if (wuv.y < hz + 0.015 && abs(dx) < 0.72 && islFade > 0.01) {
		if (chap < 0.5) {
			float cliffH = (0.145 + 0.042 * sin(dx * 5.2 + 0.6) + 0.018 * cos(dx * 13.0)) * smoothstep(0.58, 0.26, abs(dx));
			float cTop = hz - cliffH;
			float inCl = smoothstep(cTop - 0.003, cTop + 0.003, wuv.y);
			if (inCl > 0.01) {
				vec3 clCol = mix(vec3(0.038, 0.026, 0.034), vec3(0.46, 0.34, 0.28), d_day);
				float inVil = smoothstep(cTop + cliffH * 0.38, cTop + cliffH * 0.22, wuv.y) * smoothstep(0.36, 0.14, abs(dx));
				vec3 vilCol = mix(vec3(0.14, 0.15, 0.20), vec3(0.96, 0.95, 0.92), d_day);
				vec2 vg = vec2(dx * 58.0, (wuv.y - cTop) * 85.0);
				float vh = h21(floor(vg) + 3.7);
				vilCol += vec3(1.0, 0.78, 0.38) * exp(-dot(fract(vg) - 0.5, fract(vg) - 0.5) * 18.0) * step(0.58, vh) * 1.15 * nightMul;
				clCol = mix(clCol, vilCol, inVil);
				col = mix(col, clCol, inCl * islFade);
			}
			for (int dm = 0; dm < 3; dm++) {
				float dmx = -0.11 + float(dm) * 0.11;
				float dmy = hz - (0.145 + 0.042 * sin(dmx * 5.2 + 0.6)) - 0.005;
				vec2 dd = vec2(dx - dmx, wuv.y - dmy);
				float dome = smoothstep(0.018, 0.014, length(dd * vec2(0.95, 1.25))) * step(dd.y, 0.003);
				col = mix(col, mix(vec3(0.08, 0.26, 0.56), vec3(0.10, 0.42, 0.86), d_day), dome * islFade);
			}
		} else if (chap < 1.5) {
			float islH = (0.125 + 0.036 * sin(dx * 6.0)) * smoothstep(0.52, 0.20, abs(dx + 0.14));
			float inAm = smoothstep(hz - islH - 0.003, hz - islH + 0.003, wuv.y);
			if (inAm > 0.01) {
				vec3 amCol = mix(vec3(0.026, 0.034, 0.042), vec3(0.32, 0.42, 0.28), d_day);
				vec2 ag = vec2(dx * 52.0, (hz - wuv.y) * 70.0);
				float ah = h21(floor(ag) + 9.2);
				amCol += mix(vec3(1.0, 0.78, 0.40), vec3(0.96, 0.62, 0.44), d_day) * exp(-dot(fract(ag) - 0.5, fract(ag) - 0.5) * 16.0) * step(0.66, ah) * (0.95 * nightMul + 0.25 * d_day);
				col = mix(col, amCol, inAm * islFade);
			}
			vec2 fa = vec2(dx - 0.24, hz - wuv.y);
			float stackH = 0.095 * smoothstep(0.072, 0.015, abs(fa.x));
			float archHole = smoothstep(0.022, 0.016, length(vec2(fa.x, fa.y - 0.008) * vec2(1.0, 0.75)));
			float inStack = step(0.0, fa.y) * smoothstep(stackH + 0.003, stackH - 0.003, fa.y) * (1.0 - archHole);
			col = mix(col, mix(vec3(0.032, 0.036, 0.046), vec3(0.70, 0.66, 0.58), d_day), inStack * islFade);
		} else if (chap < 2.5) {
			float headH = (0.095 + 0.032 * sin(dx * 4.5 + 1.1)) * smoothstep(0.60, 0.22, abs(dx));
			float inRiv = smoothstep(hz - headH - 0.003, hz - headH + 0.003, wuv.y);
			if (inRiv > 0.01) {
				vec3 rvCol = mix(vec3(0.022, 0.034, 0.036), vec3(0.22, 0.36, 0.24), d_day);
				vec2 rg = vec2(dx * 42.0, (hz - wuv.y) * 65.0);
				float rh = h21(floor(rg) + 5.4);
				rvCol += vec3(1.0, 0.80, 0.44) * exp(-dot(fract(rg) - 0.5, fract(rg) - 0.5) * 18.0) * step(0.72, rh) * 1.1 * nightMul;
				float beach = smoothstep(0.014, 0.003, hz - wuv.y) * smoothstep(0.32, 0.14, abs(dx));
				rvCol = mix(rvCol, mix(vec3(0.26, 0.25, 0.24), vec3(0.96, 0.92, 0.82), d_day), beach);
				col = mix(col, rvCol, inRiv * islFade);
			}
		} else {
			float covH = (0.082 + 0.028 * cos(dx * 5.8)) * smoothstep(0.56, 0.20, abs(dx));
			float inCov = smoothstep(hz - covH - 0.003, hz - covH + 0.003, wuv.y);
			if (inCov > 0.01) {
				vec3 cvCol = mix(vec3(0.026, 0.032, 0.040), vec3(0.54, 0.50, 0.44), d_day);
				float whiteSand = smoothstep(0.018, 0.004, hz - wuv.y) * smoothstep(0.38, 0.14, abs(dx));
				cvCol = mix(cvCol, mix(vec3(0.30, 0.29, 0.28), vec3(0.99, 0.96, 0.88), d_day), whiteSand);
				col = mix(col, cvCol, inCov * islFade);
			}
		}
	}
	if (wuv.y >= hz) {
		float dy = max(wuv.y - hz, 0.003);
		float z = 0.20 / dy;
		float swBoost = 1.0 + weather.z * 0.65;
		float w1 = sin(cx * z * 4.5 + z * 3.0 - ph * 1.15 * swBoost);
		float w2 = cos(cx * z * 7.2 - z * 4.2 + ph * 0.85 * swBoost);
		float wave = (w1 * 0.55 + w2 * 0.45);
		float shallow = exp(-dy * 9.5) * smoothstep(0.45, 0.08, abs(dx)) * islFade;
		vec3 seaN = mix(vec3(0.008, 0.024, 0.056), vec3(0.022, 0.058, 0.105), 0.5 + 0.5 * wave);
		vec3 seaD = mix(vec3(0.03, 0.26, 0.46), vec3(0.14, 0.68, 0.72), clamp(shallow * 0.85 + (0.35 + 0.35 * wave) * 0.45, 0.0, 1.0));
		col = mix(seaN, seaD, d_day);
		float glit = exp(-pow((cx - 0.12) / (0.06 + dy * 0.36), 2.0)) * pow(max(0.0, wave), 3.0);
		col += mix(vec3(0.76, 0.84, 0.98) * (0.32 + 0.45 * illum), vec3(1.0, 0.96, 0.84) * 0.75, d_day) * glit;
		float wakeW = 0.045 + dy * 0.32;
		float inWake = exp(-pow(cx / wakeW, 2.0)) * smoothstep(0.02, 0.14, dy);
		float foam = fbm2(vec2(cx * 28.0, z * 1.8 - ph * 1.4));
		col = mix(col, mix(vec3(0.32, 0.44, 0.58), vec3(0.92, 0.97, 0.99), d_day), inWake * smoothstep(0.36, 0.76, foam) * 0.58);
	}
	if (uv.y > 0.76) {
		float railBar = smoothstep(0.0055, 0.0020, abs(uv.y - 0.768));
		float inGlass = step(0.772, uv.y) * step(uv.y, 0.848);
		col = mix(col, col * 0.78 + vec3(0.14, 0.22, 0.28) * (0.20 + 0.25 * d_day), inGlass * 0.55);
		col = mix(col, mix(vec3(0.55, 0.56, 0.62), vec3(0.96, 0.95, 0.92), d_day), railBar * 0.95);
		float inDeck = smoothstep(0.845, 0.852, uv.y);
		if (inDeck > 0.01) {
			float dyD = max(uv.y - 0.848, 0.001);
			float plank = smoothstep(0.06, 0.14, abs(fract((uv.x - 0.5) * (18.0 + dyD * 45.0)) - 0.5));
			vec3 teakN = mix(vec3(0.045, 0.030, 0.018), vec3(0.11, 0.072, 0.042), plank);
			vec3 teakD = mix(vec3(0.28, 0.18, 0.10), vec3(0.58, 0.40, 0.24), plank);
			vec3 dCol = mix(teakN, teakD, d_day);
			float led = exp(-pow((uv.y - 0.854) / 0.0085, 2.0));
			dCol += vec3(1.0, 0.80, 0.44) * led * (0.72 + 0.25 * weather.w) * (0.35 + 0.65 * nightMul);
			col = mix(col, dCol, inDeck);
		}
	}
	return col;
}

vec3 medSchooner(vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	float heel = 0.024 + 0.012 * sin(ph * 0.30) * (1.0 + 0.35 * weather.y);
	vec2 wuv = vec2(0.5) + (rot2(heel) * ((uv - 0.5) * vec2(aspect, 1.0))) / vec2(aspect, 1.0);
	float cx = (wuv.x - 0.5) * aspect;
	float hz = 0.51;
	float nightMul = 1.0 - 0.55 * d_day;
	float illum = 0.5 - 0.5 * cos(astro.x * 6.2831853);
	vec3 skyN = mix(vec3(0.008, 0.018, 0.046), vec3(0.044, 0.068, 0.125), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.4));
	vec3 skyD = mix(vec3(0.14, 0.48, 0.84), vec3(0.84, 0.92, 0.96), pow(clamp(wuv.y / hz, 0.0, 1.0), 1.3));
	vec3 col = mix(skyN, skyD, d_day);
	col += mix(vec3(0.80, 0.50, 0.26), vec3(1.0, 0.92, 0.74), d_day) * exp(-pow((wuv.y - hz) / 0.085, 2.0)) * (0.36 + 0.16 * en);
	if (wuv.y < hz) {
		col += celestialSky(wuv, aspect, d_day, vec2(clamp(0.24 + astro.w * 0.18, 0.14, 0.42), 0.19), vec2(clamp(0.34 + astro.z * 0.18, 0.18, 0.48), 0.21), 0.032, 0.94);
		col += seasonalConstellation(wuv, aspect, d_day, ph, astro2.x);
		col += shootingStar(wuv, aspect, ph, d_day, astro2.y);
	}
	float islU = fract(ph / 95.0 + 0.25);
	float islFade = smoothstep(0.0, 0.14, islU) * smoothstep(1.0, 0.86, islU);
	float islX = mix(0.22, -0.78, islU);
	float dx = cx - islX;
	if (wuv.y < hz + 0.01 && abs(dx) < 0.55 && islFade > 0.01) {
		float islH = (0.115 + 0.034 * sin(dx * 6.5 + 0.8)) * smoothstep(0.46, 0.16, abs(dx));
		float inIsl = smoothstep(hz - islH - 0.003, hz - islH + 0.003, wuv.y);
		if (inIsl > 0.01) {
			vec3 iCol = mix(vec3(0.024, 0.034, 0.044), vec3(0.42, 0.46, 0.34), d_day);
			float sand = smoothstep(0.016, 0.003, hz - wuv.y) * smoothstep(0.28, 0.10, abs(dx));
			iCol = mix(iCol, mix(vec3(0.28, 0.27, 0.26), vec3(0.99, 0.96, 0.88), d_day), sand);
			vec2 vg = vec2(dx * 55.0, (hz - wuv.y) * 75.0);
			float vh = h21(floor(vg) + 6.3);
			iCol += vec3(1.0, 0.80, 0.42) * exp(-dot(fract(vg) - 0.5, fract(vg) - 0.5) * 18.0) * step(0.74, vh) * 1.15 * nightMul;
			col = mix(col, iCol, inIsl * islFade);
		}
		vec2 wm = vec2(dx + 0.08, hz - wuv.y - 0.088);
		if (abs(wm.x) < 0.04 && abs(wm.y) < 0.04) {
			float body = smoothstep(0.011, 0.008, abs(wm.x)) * step(-0.020, wm.y) * step(wm.y, 0.010);
			vec2 vr = rot2(ph * 0.45) * (wm - vec2(0.0, 0.006));
			float vane = (smoothstep(0.0022, 0.0008, abs(vr.x)) + smoothstep(0.0022, 0.0008, abs(vr.y))) * step(length(vr), 0.024);
			col = mix(col, mix(vec3(0.22, 0.24, 0.30), vec3(0.98, 0.96, 0.92), d_day), clamp(max(body, vane), 0.0, 1.0) * islFade);
		}
	}
	if (wuv.y >= hz) {
		float dy = max(wuv.y - hz, 0.003);
		float z = 0.22 / dy;
		float wave = sin(cx * z * 4.8 + z * 3.4 + ph * 1.35) * 0.55 + cos(cx * z * 7.6 - z * 4.0 + ph * 0.95) * 0.45;
		float shallow = exp(-dy * 8.5) * smoothstep(0.42, 0.08, abs(dx)) * islFade;
		vec3 seaN = mix(vec3(0.007, 0.022, 0.054), vec3(0.020, 0.054, 0.102), 0.5 + 0.5 * wave);
		vec3 seaD = mix(vec3(0.03, 0.28, 0.48), vec3(0.16, 0.74, 0.76), clamp(shallow * 0.90 + (0.38 + 0.32 * wave) * 0.42, 0.0, 1.0));
		col = mix(seaN, seaD, d_day);
		float glit = exp(-pow((cx + 0.20) / (0.07 + dy * 0.34), 2.0)) * pow(max(0.0, wave), 3.0);
		col += mix(vec3(0.76, 0.86, 1.0) * (0.30 + 0.44 * illum), vec3(1.0, 0.96, 0.82) * 0.76, d_day) * glit;
		float bowX = 0.16 - dy * 0.95;
		float spray = exp(-pow((cx - bowX) / (0.025 + dy * 0.12), 2.0)) * smoothstep(0.08, 0.28, dy) * smoothstep(0.32, 0.76, fbm2(vec2(cx * 26.0, dy * 38.0 + ph * 1.6)));
		col += mix(vec3(0.24, 0.86, 0.96) * 0.55, vec3(0.95, 0.98, 1.0) * 0.82, d_day) * spray;
	}
	{
		float billow = (0.018 + 0.014 * weather.y) * sin(ph * 0.65 + uv.y * 4.0);
		vec3 sailN = vec3(0.16, 0.17, 0.22);
		vec3 sailD = vec3(0.97, 0.94, 0.87);
		for (int s = 0; s < 3; s++) {
			float mastX = s == 0 ? 0.53 : (s == 1 ? 0.67 : 0.84);
			float topY  = s == 0 ? 0.16 : (s == 1 ? 0.09 : 0.05);
			float botY  = s == 0 ? 0.68 : (s == 1 ? 0.73 : 0.78);
			float footW = s == 0 ? 0.24 : (s == 1 ? 0.20 : 0.23);
			if (uv.y >= topY && uv.y <= botY) {
				float su = (uv.y - topY) / max(botY - topY, 0.01);
				float leftE  = s == 0 ? (mastX - footW * pow(su, 1.12) - billow * sin(su * 3.14159)) : (mastX - footW * pow(su, 0.92) - billow * sin(su * 3.14159));
				float rightE = s == 0 ? (mastX - 0.015 * su + billow * 0.4 * sin(su * 3.14159)) : (mastX + 0.004);
				float inSail = smoothstep(leftE - 0.003, leftE + 0.003, uv.x) * smoothstep(rightE + 0.003, rightE - 0.003, uv.x);
				if (inSail > 0.01) {
					float sFrac = clamp((uv.x - leftE) / max(rightE - leftE, 0.01), 0.0, 1.0);
					float shade = 0.72 + 0.28 * sin(sFrac * 3.14159) + 0.12 * (1.0 - su);
					float batten = smoothstep(0.03, 0.01, abs(fract(su * 6.0) - 0.5)) * 0.06;
					vec3 sc = mix(sailN, sailD, d_day) * (shade - batten);
					float upLit = exp(-pow((uv.x - mastX) / 0.10, 2.0)) * exp(-pow((uv.y - (botY - 0.18)) / 0.26, 2.0));
					sc += vec3(1.0, 0.78, 0.42) * upLit * (0.42 + 0.14 * en) * nightMul;
					col = mix(col, sc, inSail * 0.96);
				}
			}
			if (s > 0) {
				float mLine = smoothstep(0.0048, 0.0018, abs(uv.x - mastX)) * step(topY - 0.02, uv.y) * step(uv.y, 0.86);
				col = mix(col, mix(vec3(0.08, 0.06, 0.05), vec3(0.32, 0.22, 0.14), d_day), mLine * 0.98);
			}
		}
		float deckEdge = 0.80 + (uv.x - 0.68) * -0.26;
		float inBow = smoothstep(deckEdge - 0.005, deckEdge + 0.005, uv.y) * smoothstep(0.24, 0.34, uv.x);
		if (inBow > 0.01) {
			float plank = smoothstep(0.07, 0.15, abs(fract((uv.x - 0.62) * 34.0) - 0.5));
			vec3 teak = mix(mix(vec3(0.05, 0.032, 0.018), vec3(0.12, 0.078, 0.044), plank), mix(vec3(0.32, 0.20, 0.11), vec3(0.62, 0.42, 0.24), plank), d_day);
			float toeRail = exp(-pow((uv.y - deckEdge) / 0.006, 2.0));
			teak += vec3(0.96, 0.82, 0.52) * toeRail * (0.35 + 0.25 * d_day);
			col = mix(col, teak, inBow * 0.98);
		}
	}
	return col;
}

vec3 horizonWorld(float i, vec2 uv, float aspect, float ph, float en, float br, float d_day) {
	if (i < 25.5) return nightRunway(uv, aspect, ph, en, br, d_day);
	if (i < 26.5) return midnightSkyline(uv, aspect, ph, en, br, d_day);
	if (i < 27.5) return neoRainCity(uv, aspect, ph, en, br, d_day);
	if (i < 28.5) return midnightLighthouse(uv, aspect, ph, en, br, d_day);
	if (i < 29.5) return alpineCabin(uv, aspect, ph, en, br, d_day);
	if (i < 30.5) return penthouseRain(uv, aspect, ph, en, br, d_day);
	if (i < 31.5) return nightTrain(uv, aspect, ph, en, br, d_day);
	if (i < 32.5) return cloudSea(uv, aspect, ph, en, br, d_day);
	if (i < 33.5) return kyotoCourtyard(uv, aspect, ph, en, br, d_day);
	if (i < 34.5) return orbitalCupola(uv, aspect, ph, en, br, d_day);
	if (i < 35.5) return mistForest(uv, aspect, ph, en, br, d_day);
	if (i < 36.5) return desertHighway(uv, aspect, ph, en, br, d_day);
	if (i < 37.5) return libraryRain(uv, aspect, ph, en, br, d_day);
	if (i < 38.5) return venetianCanal(uv, aspect, ph, en, br, d_day);
	if (i < 39.5) return abyssalObs(uv, aspect, ph, en, br, d_day);
	if (i < 40.5) return saharaNomad(uv, aspect, ph, en, br, d_day);
	if (i < 41.5) return sakuraDusk(uv, aspect, ph, en, br, d_day);
	if (i < 42.5) return medSuperyacht(uv, aspect, ph, en, br, d_day);
	return medSchooner(uv, aspect, ph, en, br, d_day);
}

float figure(float i, vec2 d, float ph, float en, float br) {
  if (i > 24.5) return 0.0;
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
		if (hg_filigree_ready > 0.5) {
			float cAng = ph * 0.04;
			vec2 cp = vec2(p.x, abs(p.y) - 0.128) * 3.1;
			vec2 rcp = vec2(cos(cAng) * cp.x - sin(cAng) * cp.y, sin(cAng) * cp.x + cos(cAng) * cp.y);
			vec3 caust = texture(hg_filigree_tex, clamp(rcp * 0.5 + 0.5, 0.0, 1.0)).rgb;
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
		if (hg_filigree_ready > 0.5 && inCap > 0.05) {
			vec2 filUv = vec2(0.5 + (p.x / max(capW, 0.01)) * 0.36, clamp(0.16 + ((abs(p.y) - 0.255) / 0.041) * 0.24, 0.05, 0.95));
			float filLum = dot(texture(hg_filigree_tex, filUv).rgb, vec3(0.3, 0.55, 0.15));
			fCol += frameHi * filLum * (0.48 + 0.32 * metShade);
		}
		fCol += frameHi * exp(-pow((abs(p.y) - 0.257) / 0.0028, 2.0)) * smoothstep(capW, capW * 0.85, abs(p.x)) * 0.45;
		col = mix(col, fCol, frameM * op * 0.98);
	}
	return col;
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

	// Sacred figures (crossfading from one to the next) + full-bleed Horizon Worlds (25..27)
	vec2 dg = d / max(fig_size, 0.2);
	float fig = 0.0;
	float gold = 0.0;
	float neon = 0.0;
	float horizon_w = 0.0;
	vec3 horizon_col = vec3(0.0);
	if (geo_amt > 0.001) {
		float wa = 1.0 - geo.z;
		float wb = geo.z;
		if (wa > 0.001) {
			if (isHorizonFig(geo.x)) { horizon_col += horizonWorld(geo.x, uv, aspect, ph, energy, breath, day) * wa; horizon_w += wa; }
			else { fig += figure(geo.x, dg, ph, energy, breath) * wa; }
		}
		if (wb > 0.001) {
			if (isHorizonFig(geo.y)) { horizon_col += horizonWorld(geo.y, uv, aspect, ph, energy, breath, day) * wb; horizon_w += wb; }
			else { fig += figure(geo.y, dg, ph, energy, breath) * wb; }
		}
		gold = (isGoldFig(geo.x) ? wa : 0.0) + (isGoldFig(geo.y) ? wb : 0.0);
		neon = (isNeonFig(geo.x) ? wa : 0.0) + (isNeonFig(geo.y) ? wb : 0.0);
		fig *= geo_amt * (1.0 + 0.4 * hero);
		horizon_w *= clamp(geo_amt, 0.0, 1.0);
	}
	petal *= (1.0 - horizon_w * 0.92);
	hyp *= (1.0 - horizon_w);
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
	vec3 lp_col = line_col * fig * (0.42 + 0.55 * energy) + horizon_col * horizon_w * 0.65 + veil_color * (petal * 0.9 + hyp * 1.6) * (0.5 + 0.6 * energy);   // the small pass that only draws the lines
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
	if (horizon_w > 0.001) {
		float g800_w = (abs(geo.x - 32.0) < 0.5 ? (1.0 - geo.z) : 0.0) + (abs(geo.y - 32.0) < 0.5 ? geo.z : 0.0);
		float g800_mask = 1.0 - clamp(g800_w, 0.0, 1.0) * smoothstep(0.78, 0.86, length(vec2((uv.x - 0.5) / 0.44, (uv.y - 0.5) / 0.43)));
		vec3 sky_stars = vec3(0.85, 0.9, 1.0) * stars * (0.75 + 0.35 * energy) * smoothstep(0.52, 0.14, uv.y) * (1.0 - 0.75 * day) * g800_mask;
		vec3 sky_gas = gas * smoothstep(0.70, 0.12, uv.y) * 0.38 * (1.0 - 0.45 * day) * g800_mask;
		col = mix(col, horizon_col + sky_stars + sky_gas, horizon_w);
	} else {
		col += vec3(0.85, 0.9, 1.0) * stars * (0.8 + 0.4 * energy);
	}
	col += vec3(1.0, 0.8, 0.45) * sand_ln * (0.10 + 0.22 * energy) * (1.0 - horizon_w * 0.9);
	// Vignette
	col *= 1.0 - smoothstep(0.45, 1.05, r) * 0.55 * (1.0 - horizon_w * 0.78);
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
	col = mix(col, day_col, day * (1.0 - horizon_w));
	if (hourglass.x > 0.002 && line_pass < 0.5) {
		col = drawHourglass(col, uv, centre, aspect, ph, energy, day, hourglass);
	}
	// Fine film grain prevents banding in the dark gradients
	col += (h21(uv * 1733.0 + fract(t)) - 0.5) * 0.012;
	COLOR = vec4(max(col, vec3(0.0)), 1.0);
	if (line_pass > 0.5) { COLOR = vec4(lp_col, 1.0); }
}
