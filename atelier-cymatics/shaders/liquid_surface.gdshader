shader_type spatial;
// Atelier Cymatics - Liquid Faraday Wave surface (v1.5)
// Vertex displacement + fully analytical per-pixel normals driven by the same
// n_mode / m_mode / amplitude / shockwave parameters as the GPU sand simulation.

const int MAX_RIPPLES = 16;

uniform float n_mode = 3.0;
uniform float m_mode = 5.0;
uniform float amplitude = 0.65;
uniform float plate_shape = 0.0;   // 0 = Square, 1 = Circle
uniform float wave_phase = 0.0;    // slow-motion phase of the standing wave
uniform float time_s = 0.0;
uniform float height_scale = 0.17;
uniform float ripple_height = 0.05;

// Dual-tone interference
uniform float n2_mode = 3.0;
uniform float m2_mode = 5.0;
uniform float dual_mix = 0.0;
uniform float dual_phase = 0.0;

uniform vec4 ripples[16];          // xy = origin (plate space), z = age (s), w = strength
uniform vec4 shock = vec4(0.0);    // xy = origin, z = radius, w = strength

uniform vec3 body_color : source_color = vec3(0.004, 0.006, 0.009);
uniform vec3 f0_color : source_color = vec3(0.08, 0.085, 0.09);
uniform float metallic_amt = 0.0;
uniform float roughness_amt = 0.04;
uniform float env_gain = 1.6;
uniform float caustic_gain = 0.6;
uniform vec3 caustic_color : source_color = vec3(1.0, 0.93, 0.78);

#include "res://shaders/nodal_blueprint.gdshaderinc"
#include "res://shaders/studio_env.gdshaderinc"

varying vec2 v_p;

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

// Standing-wave eigenmode. Returns (w, dw/dpx, dw/dpy) in plate space [-1, 1].
vec3 standing(vec2 p, float n, float m) {
	if (plate_shape < 0.5) {
		float a = cos(n * PI * p.x) * cos(m * PI * p.y);
		float b = cos(m * PI * p.x) * cos(n * PI * p.y);
		float dax = -n * PI * sin(n * PI * p.x) * cos(m * PI * p.y);
		float day = -m * PI * cos(n * PI * p.x) * sin(m * PI * p.y);
		float dbx = -m * PI * sin(m * PI * p.x) * cos(n * PI * p.y);
		float dby = -n * PI * cos(m * PI * p.x) * sin(n * PI * p.y);
		return 0.5 * vec3(a - b, dax - dbx, day - dby);
	}
	float r = max(length(p), 1e-4);
	float th = atan(p.y, p.x);
	float mi = floor(m + 0.5); // integer azimuthal order keeps the surface seamless
	float ni = floor(n + 0.5);
	float cn = cos(n * PI * r);
	float sn = sin(n * PI * r);
	float cm = cos(m * PI * r);
	float sm = sin(m * PI * r);
	float cmt = cos(mi * th);
	float smt = sin(mi * th);
	float cnt = cos(ni * th);
	float snt = sin(ni * th);
	float val = cn * cmt - 0.5 * sm * snt;
	float dr = -n * PI * sn * cmt - 0.5 * m * PI * cm * snt;
	float dth = -mi * cn * smt - 0.5 * ni * sm * cnt;
	// Soften the singular centre of the polar mode
	float t = clamp(r / 0.24, 0.0, 1.0);
	float tap = t * t * (3.0 - 2.0 * t);
	float dtap = 6.0 * t * (1.0 - t) / 0.24;
	vec2 rhat = p / r;
	vec2 that = vec2(-rhat.y, rhat.x);
	vec2 grad = dr * rhat + (dth / r) * that;
	vec2 g = grad * tap + val * dtap * rhat;
	return 0.65 * vec3(val * tap, g);
}

// Expanding damped ring ripple. Returns (h, dh/dpx, dh/dpy) in plate space.
vec3 ring(vec2 p, vec2 origin, float front, float strength) {
	vec2 d = p - origin;
	float r = max(length(d), 1e-4);
	float u = r - front;
	float w = 0.11;
	float f = 52.0;
	float env = exp(-(u * u) / (w * w));
	float cs = cos(f * u);
	float sn = sin(f * u);
	float g = env * cs;
	float dg = env * (-2.0 * u / (w * w) * cs - f * sn);
	float spread = strength / (1.0 + 3.5 * front);
	return vec3(spread * g, spread * dg * (d / r));
}

// Total surface: returns (height, dh/dx, dh/dz) in world units; crest in [-1, 1].
vec3 surface(vec2 p, out float crest) {
	float kmag = sqrt(n_mode * n_mode + m_mode * m_mode);
	float amp_h = height_scale * amplitude / (0.6 + 0.12 * kmag);
	// Slightly sharpened crests (second temporal harmonic)
	float tm = cos(wave_phase) + 0.12 * cos(2.0 * wave_phase + 1.05);
	vec3 s = tm * standing(p, n_mode, m_mode);
	float norm = 1.0;
	if (dual_mix > 0.01) {
		float ph2 = wave_phase + dual_phase;
		float tm2 = cos(ph2) + 0.12 * cos(2.0 * ph2 + 1.05);
		s += dual_mix * tm2 * standing(p, n2_mode, m2_mode);
		norm = 1.0 / (1.0 + 0.6 * dual_mix);
	}
	s *= norm;
	vec3 res = amp_h * s;
	crest = clamp(s.x / 0.65, -1.0, 1.0) * clamp(amplitude * 1.6, 0.0, 1.0);

	for (int i = 0; i < MAX_RIPPLES; i++) {
		vec4 rp = ripples[i];
		if (rp.w > 0.001) {
			res += ripple_height * ring(p, rp.xy, rp.z * 0.9, rp.w);
		}
	}
	if (shock.w > 0.01) {
		res += ripple_height * 1.3 * ring(p, shock.xy, shock.z, shock.w);
	}
	// plate space -> world space (plate spans 4 world units for 2 plate units)
	return vec3(res.x, res.y * 0.5, res.z * 0.5);
}

vec2 micro_ripples(vec2 p) {
	float t = time_s;
	float a = sin(p.x * 140.0 + t * 3.1 + sin(p.y * 90.0 + t)) ;
	float b = sin(p.y * 130.0 - t * 2.7 + sin(p.x * 110.0 - t * 0.8));
	return vec2(a, b) * 0.0006 * clamp(amplitude, 0.0, 1.0);
}

void vertex() {
	v_p = VERTEX.xz * 0.5;
	float crest;
	vec3 s = surface(v_p, crest);
	VERTEX.y += s.x;
}

void fragment() {
	if (plate_shape > 0.5 && length(v_p) > 1.0) {
		discard;
	}
	float crest;
	vec3 s = surface(v_p, crest);
	vec2 mg = micro_ripples(v_p);
	vec3 n_local = normalize(vec3(-(s.y + mg.x), 1.0, -(s.z + mg.y)));
	NORMAL = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(n_local, 0.0)).xyz);

	float ndv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 fres = f0_color + (vec3(1.0) - f0_color) * pow(1.0 - ndv, 5.0);
	vec3 rv = reflect(-VIEW, NORMAL);
	vec3 rw = normalize((INV_VIEW_MATRIX * vec4(rv, 0.0)).xyz);
	vec3 env = studio_env(rw);

	// Shimmering specular caustics: light focuses along crests and curvature bands
	float shimmer = 0.62 + 0.38 * sin(time_s * 4.2 + v_p.x * 37.0 + v_p.y * 29.0 + sin(v_p.y * 53.0 + time_s) * 2.0);
	float bq = (abs(crest) - 0.42) / 0.09;
	float band = exp(-bq * bq);
	float focus = pow(max(crest, 0.0), 3.0) * 0.9 + band * 0.4;
	vec3 caustic = caustic_color * caustic_gain * focus * shimmer;

	// Blueprint seen through / etched beneath the liquid (slightly refracted)
	vec3 bp = blueprint_layer(v_p + vec2(s.y, s.z) * 0.3) * bp_amt;
	float see_through = 1.0 - clamp(metallic_amt * 0.45, 0.0, 1.0);

	ALBEDO = body_color;
	METALLIC = metallic_amt;
	ROUGHNESS = roughness_amt;
	SPECULAR = 0.5;
	EMISSION = env * fres * env_gain + caustic + bp * 0.55 * see_through * (1.0 - fres);
}
