// Atelier Cymatics - Sacred Geometry Blueprint (v1.6)
// Shared by the sand plate and the liquid surface: ultra-fine nodal lines of the
// active standing-wave mode(s) plus faint sacred-geometry scaffolding.

uniform float bp_amt = 0.0;
uniform float bp_n = 3.0;
uniform float bp_m = 5.0;
uniform float bp_n2 = 3.0;
uniform float bp_m2 = 5.0;
uniform float bp_mix = 0.0;
uniform float bp_shape = 0.0;   // 0 = Square, 1 = Circle
uniform float bp_round = 0.0;   // 1 = integer azimuthal orders (liquid surface)
uniform vec3 bp_color : source_color = vec3(0.95, 0.80, 0.45);
uniform vec3 bp_color2 : source_color = vec3(0.55, 0.72, 1.0);

float bp_wave(vec2 p, float n, float m) {
	if (bp_shape < 0.5) {
		float a = cos(n * PI * p.x) * cos(m * PI * p.y);
		float b = cos(m * PI * p.x) * cos(n * PI * p.y);
		return (a - b) * 0.5;
	}
	float r = length(p);
	float theta = atan(p.y, p.x);
	float mt = bp_round > 0.5 ? floor(m + 0.5) : m;
	float nt = bp_round > 0.5 ? floor(n + 0.5) : n;
	return (cos(n * PI * r) * cos(mt * theta) - 0.5 * sin(m * PI * r) * sin(nt * theta)) * 0.65;
}

// Constant-pixel-width line where the field crosses zero
float bp_line(float w) {
	float fw = max(fwidth(w), 1e-5);
	return 1.0 - smoothstep(0.0, 1.35 * fw, abs(w));
}

float bp_thin(float d) {
	float fw = max(fwidth(d), 1e-5);
	return 1.0 - smoothstep(0.0, 1.25 * fw, abs(d));
}

vec3 blueprint_layer(vec2 p) {
	vec3 col = bp_color * bp_line(bp_wave(p, bp_n, bp_m)) * 0.95;
	if (bp_mix > 0.01) {
		col += bp_color2 * bp_line(bp_wave(p, bp_n2, bp_m2)) * 0.65 * min(bp_mix * 1.4, 1.0);
	}
	// Sacred scaffolding: thirds rings + spokes (circle) or diagonals (square)
	float r = length(p);
	float ring = 0.0;
	for (int i = 1; i <= 3; i++) {
		ring = max(ring, bp_thin(r - float(i) / 3.0));
	}
	float spokes;
	if (bp_shape > 0.5) {
		spokes = bp_thin(sin(3.0 * atan(p.y, p.x)) * r * 0.5);
	} else {
		spokes = bp_thin(abs(p.x) - abs(p.y));
	}
	col += bp_color * (ring * 0.20 + spokes * 0.12);
	return col;
}
