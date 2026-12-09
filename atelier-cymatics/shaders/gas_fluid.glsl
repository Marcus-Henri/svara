#[compute]
#version 450
// Svara (desktop): coloured gas clouds, a slow stable fluid on the GPU.
// The same solver as the web edition (js/gas.js), adapted from WebGL-Fluid-Simulation by Pavel Dobryakov (MIT).
// One shader, one pass per mode. Fields that are read at their neighbours are ping-ponged (the *flip flags say which
// image of a pair holds the current state); everything else is updated in place. Grid y runs downward, like UV.

layout(local_size_x = 8, local_size_y = 8, local_size_z = 1) in;

layout(set = 0, binding = 0, rgba16f) uniform image2D vel0;
layout(set = 0, binding = 1, rgba16f) uniform image2D vel1;
layout(set = 0, binding = 2, rgba16f) uniform image2D pres0;
layout(set = 0, binding = 3, rgba16f) uniform image2D pres1;
layout(set = 0, binding = 4, rgba16f) uniform image2D aux;     // x curl, y divergence
layout(set = 0, binding = 5, rgba16f) uniform image2D dye0;
layout(set = 0, binding = 6, rgba16f) uniform image2D dye1;

// the breathing emitter's settings for this frame (written by scripts/gas_clouds.gd):
// 0 aspect, 1 dt, 2 time, 3 rate, 4 push, 5 kick, 6 lineRate, 7 turb, 8 sink, 9 bandW, 10 ringOff, 11 level, 12 bass, 13 bright,
// 14 hue, 15 sat, 16 shape (0 square, 1 round), 17 lineOn, 18 cx, 19 cy (uv, y down), 20 rx, 21 ry (screen heights), 22 buoy,
// 24..35 pcE (sector energy per pitch class), 36..47 pcH (hue per pitch class)
layout(set = 0, binding = 7, std430) restrict readonly buffer EmitBuf { float e[]; } em;
layout(set = 0, binding = 8) uniform sampler2D lines_tex;      // the figure's line work, drawn small by the backdrop

layout(push_constant, std430) uniform Params {
	float mode, velflip, dyeflip, presflip;
	float dt, dissipation, curl, aspect;
	float px, py, radius, pres_fade;
	float cr, cg, cb, fx;
	float fy, pad1, pad2, pad3;
} pc;

ivec2 SIM;
ivec2 DYE;

vec4 vcur(ivec2 p) { p = clamp(p, ivec2(0), SIM - 1); return pc.velflip < 0.5 ? imageLoad(vel0, p) : imageLoad(vel1, p); }
void vset_cur(ivec2 p, vec4 v) { if (pc.velflip < 0.5) imageStore(vel0, p, v); else imageStore(vel1, p, v); }
void vset_next(ivec2 p, vec4 v) { if (pc.velflip < 0.5) imageStore(vel1, p, v); else imageStore(vel0, p, v); }
vec4 pcur(ivec2 p) { p = clamp(p, ivec2(0), SIM - 1); return pc.presflip < 0.5 ? imageLoad(pres0, p) : imageLoad(pres1, p); }
void pset_cur(ivec2 p, vec4 v) { if (pc.presflip < 0.5) imageStore(pres0, p, v); else imageStore(pres1, p, v); }
void pset_next(ivec2 p, vec4 v) { if (pc.presflip < 0.5) imageStore(pres1, p, v); else imageStore(pres0, p, v); }
vec4 dcur(ivec2 p) { p = clamp(p, ivec2(0), DYE - 1); return pc.dyeflip < 0.5 ? imageLoad(dye0, p) : imageLoad(dye1, p); }
void dset_cur(ivec2 p, vec4 v) { if (pc.dyeflip < 0.5) imageStore(dye0, p, v); else imageStore(dye1, p, v); }
void dset_next(ivec2 p, vec4 v) { if (pc.dyeflip < 0.5) imageStore(dye1, p, v); else imageStore(dye0, p, v); }
float auxc(ivec2 p, int k) { p = clamp(p, ivec2(0), SIM - 1); return imageLoad(aux, p)[k]; }

// bilinear reads at a UV position (texel centres at (i + 0.5) / size)
vec4 vel_at(vec2 uv) {
	vec2 q = uv * vec2(SIM) - 0.5; ivec2 i = ivec2(floor(q)); vec2 f = fract(q);
	return mix(mix(vcur(i), vcur(i + ivec2(1, 0)), f.x), mix(vcur(i + ivec2(0, 1)), vcur(i + ivec2(1, 1)), f.x), f.y);
}
vec4 dye_at(vec2 uv) {
	vec2 q = uv * vec2(DYE) - 0.5; ivec2 i = ivec2(floor(q)); vec2 f = fract(q);
	return mix(mix(dcur(i), dcur(i + ivec2(1, 0)), f.x), mix(dcur(i + ivec2(0, 1)), dcur(i + ivec2(1, 1)), f.x), f.y);
}

// ---- the breathing emitter (the same maths as the web edition's js/gas.js). It works in the web's frame, y up. ----
vec3 hsv3(float h, float s, float v) { vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
float hn(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hn(i), hn(i + vec2(1, 0)), f.x), mix(hn(i + vec2(0, 1)), hn(i + vec2(1, 1)), f.x), f.y); }

void emitter(vec2 uv, out float m, out float mv, out vec3 c, out float boost, out vec2 p, out float outd) {
	float aspect = em.e[0], time = em.e[2], sat = em.e[15], hue = em.e[14], bass = em.e[12], shape = em.e[16];
	vec2 ringR = vec2(em.e[20], em.e[21]);
	p = vec2((uv.x - em.e[18]) * aspect, -(uv.y - em.e[19]));
	vec2 q = p / ringR;
	float rn = shape < 0.5 ? max(abs(q.x), abs(q.y)) : length(q);
	float dist = (rn - 1.0) * 0.5 * (ringR.x + ringR.y);
	outd = (length(q) - 1.0) * 0.5 * (ringR.x + ringR.y);
	float a = atan(q.y, q.x);
	float nz = 0.45 + 1.20 * pow(0.5 + 0.5 * sin(a * 7.0 + time * 0.23 + 1.9 * sin(a * 4.0 - time * 0.13)), 1.3) * (0.75 + 0.25 * sin(a * 2.0 + time * 0.07));
	float x = (dist - em.e[10]) / em.e[9], xv = (dist - em.e[10]) / (em.e[9] * 2.4);
	m = exp(-x * x) * nz; mv = exp(-xv * xv);
	float hh = hue + 0.26 * sin(a * 2.0 + time * 0.11) + 0.14 * sin(a * 3.0 - time * 0.08 + dist * 6.0) + 0.60 * dist;
	c = hsv3(hh, sat, 1.0);
	float wsum = 0.0; vec3 nc = vec3(0.0);
	for (int i = 0; i < 12; i++) {
		float ang = mod(float(i) * 7.0, 12.0) / 12.0 * 6.2832 - 1.5708;
		float da = abs(mod(a - ang + 3.1416, 6.2832) - 3.1416);
		float w = em.e[24 + i] * exp(-da * da / 0.20);
		wsum += w; nc += w * hsv3(em.e[36 + i], sat, 1.0);
	}
	c = mix(c, nc / max(wsum, 1e-4), clamp(wsum * 1.4, 0.0, 0.85));
	c = mix(c, c * vec3(0.75, 0.45, 1.0), clamp(bass * 0.8, 0.0, 0.7));      // bass runs the colour deep and violet
	boost = 1.0 + 1.3 * wsum;
}

void main() {
	SIM = imageSize(vel0);
	DYE = imageSize(dye0);
	ivec2 p = ivec2(gl_GlobalInvocationID.xy);
	int m = int(pc.mode + 0.5);
	bool on_dye = (m == 1 || m == 9 || m == 10);
	ivec2 size = on_dye ? DYE : SIM;
	if (p.x >= size.x || p.y >= size.y) return;
	vec2 uv = (vec2(p) + 0.5) / vec2(size);

	if (m == 0) {            // splat: a push of velocity
		vec2 d = uv - vec2(pc.px, pc.py); d.x *= pc.aspect;
		float k = exp(-dot(d, d) / pc.radius);
		vset_cur(p, vcur(p) + vec4(pc.fx, pc.fy, 0.0, 0.0) * k);
	} else if (m == 1) {     // splat: a puff of colour
		vec2 d = uv - vec2(pc.px, pc.py); d.x *= pc.aspect;
		float k = exp(-dot(d, d) / (pc.radius * 1.6));
		dset_cur(p, dcur(p) + vec4(pc.cr, pc.cg, pc.cb, 0.0) * k);
	} else if (m == 2) {     // curl
		float L = vcur(p - ivec2(1, 0)).y, R = vcur(p + ivec2(1, 0)).y, T = vcur(p + ivec2(0, 1)).x, B = vcur(p - ivec2(0, 1)).x;
		vec4 a = imageLoad(aux, p); a.x = 0.5 * (R - L - T + B);
		imageStore(aux, p, a);
	} else if (m == 3) {     // vorticity confinement: a little swirl, more when the bass swells
		float L = auxc(p - ivec2(1, 0), 0), R = auxc(p + ivec2(1, 0), 0), T = auxc(p + ivec2(0, 1), 0), B = auxc(p - ivec2(0, 1), 0), C = auxc(p, 0);
		vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
		force /= length(force) + 0.0001; force *= pc.curl * C; force.y *= -1.0;
		vec4 v = vcur(p); v.xy = clamp(v.xy + force * pc.dt, vec2(-1000.0), vec2(1000.0));
		vset_cur(p, v);
	} else if (m == 4) {     // divergence, with closed walls
		vec2 C = vcur(p).xy;
		float L = p.x == 0 ? -C.x : vcur(p - ivec2(1, 0)).x;
		float R = p.x == SIM.x - 1 ? -C.x : vcur(p + ivec2(1, 0)).x;
		float T = p.y == SIM.y - 1 ? -C.y : vcur(p + ivec2(0, 1)).y;
		float B = p.y == 0 ? -C.y : vcur(p - ivec2(0, 1)).y;
		vec4 a = imageLoad(aux, p); a.y = 0.5 * (R - L + T - B);
		imageStore(aux, p, a);
	} else if (m == 5) {     // let the old pressure fade
		pset_cur(p, pcur(p) * pc.pres_fade);
	} else if (m == 6) {     // one Jacobi step of the pressure solve
		float L = pcur(p - ivec2(1, 0)).x, R = pcur(p + ivec2(1, 0)).x, T = pcur(p + ivec2(0, 1)).x, B = pcur(p - ivec2(0, 1)).x;
		pset_next(p, vec4((L + R + B + T - auxc(p, 1)) * 0.25, 0.0, 0.0, 1.0));
	} else if (m == 7) {     // subtract the pressure gradient: the flow stays smooth and swirling
		float L = pcur(p - ivec2(1, 0)).x, R = pcur(p + ivec2(1, 0)).x, T = pcur(p + ivec2(0, 1)).x, B = pcur(p - ivec2(0, 1)).x;
		vec4 v = vcur(p); v.xy -= vec2(R - L, T - B);
		vset_cur(p, v);
	} else if (m == 8) {     // carry the flow along itself
		vec2 back = uv - pc.dt * vcur(p).xy / vec2(SIM);
		vset_next(p, vel_at(back) / (1.0 + pc.dissipation * pc.dt));
	} else if (m == 9) {     // carry the colour along the flow, fading slowly
		vec2 back = uv - pc.dt * vel_at(uv).xy / vec2(SIM);
		dset_next(p, dye_at(back) / (1.0 + pc.dissipation * pc.dt));
	} else if (m == 10) {    // breathe colour out of the rim and off the figure's lines
		float mm, mv, boost, outd; vec3 c; vec2 pw;
		emitter(uv, mm, mv, c, boost, pw, outd);
		float dt = em.e[1], rate = em.e[3], lineRate = em.e[6], level = em.e[11], kick = em.e[5];
		vec3 dye = dcur(p).rgb;
		float lv = (0.55 + 0.9 * level) * (1.0 + 0.7 * kick);                  // a beat breathes out a little more
		dye += max(vec3(0.0), c * (rate * lv * mm * boost) - dye) * min(1.0, 1.8 * dt);
		if (em.e[17] > 0.5) {
			vec3 lc = textureLod(lines_tex, uv, 0.0).rgb; float ll = max(lc.r, max(lc.g, lc.b));
			vec3 lcol = mix(lc / max(ll, 1e-3), c, 0.85);
			float lt = min(ll * lineRate, 0.7);
			dye += max(vec3(0.0), lcol * (lt * rate * lv * (0.55 + 0.45 * boost)) - dye) * min(1.0, 1.4 * dt);
		}
		float eg = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y));
		dye *= 1.0 - min(1.0, dt * em.e[8] * max(smoothstep(0.22, 0.52, outd), 1.0 - smoothstep(0.02, 0.10, eg)));
		dset_cur(p, vec4(dye, 1.0));
	} else if (m == 11 || m == 12) {   // the air round the emitters: turbulence and buoyancy before the pressure step, the outward drift after it
		float mm, mv, boost, outd; vec3 c; vec2 pw;
		emitter(uv, mm, mv, c, boost, pw, outd);
		float dt = em.e[1], time = em.e[2], lineRate = em.e[6];
		vec4 v4 = vcur(p);
		vec2 v = vec2(v4.x, -v4.y);                                          // to the web's y-up frame
		float lm = em.e[17] > 0.5 ? clamp(textureLod(lines_tex, uv, 0.0).r * lineRate, 0.0, 1.0) : 0.0;
		if (m == 12) {
			vec2 dir = pw / (length(pw) + 1e-4);
			float spd = em.e[4] * (0.45 + 0.9 * em.e[11] + 1.2 * em.e[12] + 1.5 * em.e[5]);
			vec2 perp = vec2(-dir.y, dir.x);
			float sw = 2.0 * vn(vec2(atan(pw.y, pw.x) * 2.2 + 6.0, time * 0.12)) - 1.0;      // swings clockwise and anticlockwise along the rim, so the smoke rolls into curls
			v = mix(v, dir * spd + perp * spd * 1.1 * sw, clamp(3.0 * dt * (mv + 0.5 * lm), 0.0, 0.6));
		} else {
			vec2 tp = pw * (2.2 + 3.0 * em.e[13]) + time * 0.10;
			v += em.e[7] * (vec2(vn(tp), vn(tp + 17.3)) - 0.5) * (mv + 1.0 * lm) * dt;
			vec3 dd = dye_at(uv).rgb;
			v.y += em.e[22] * max(dd.r, max(dd.g, dd.b)) * 3.0 * dt;
		}
		vset_cur(p, vec4(v.x, -v.y, 0.0, 1.0));
	}
}
