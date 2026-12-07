// Atelier Cymatics - procedural museum studio reflections (shared by liquid + droplets)

uniform vec3 key_dir = vec3(0.384, 0.743, 0.548); // direction toward key light (world)
uniform float env_fill = 1.0;

// Procedural museum studio: overhead softbox, flanking strip lights, key glint.
vec3 studio_env(vec3 d) {
	float up = d.y;
	vec3 col = mix(vec3(0.115, 0.088, 0.060), vec3(0.075, 0.082, 0.102), smoothstep(-0.30, 0.35, up)) * env_fill;
	vec2 q = d.xz / max(d.y, 0.05);
	// Large overhead softbox
	vec2 sb = abs(q - vec2(0.0, -0.5)) - vec2(0.5, 0.5);
	float box = (1.0 - smoothstep(-0.30, 0.18, max(sb.x, sb.y))) * step(0.02, d.y);
	// Slatted ceiling grid: strong parallel light bars make the wave relief legible
	float slats = 0.30 + 0.70 * smoothstep(-0.15, 0.55, sin(q.y * 13.0 + 0.6));
	float cross_bars = 0.75 + 0.25 * smoothstep(-0.4, 0.4, sin(q.x * 9.0));
	col += vec3(1.0, 0.96, 0.88) * box * slats * cross_bars * 2.1;
	// Broad diffuse ceiling wash: keeps flat mirror-like regions from reading as black holes
	float wash = smoothstep(0.05, 0.75, d.y) * (1.0 - 0.45 * clamp(length(q) * 0.5, 0.0, 1.0));
	col += vec3(0.62, 0.55, 0.44) * wash * 0.22 * env_fill;
	// Cool strip lights
	float strip = 0.0;
	for (int i = 0; i < 2; i++) {
		float sx = i == 0 ? -0.64 : 0.64;
		float sw = 1.0 - smoothstep(0.02, 0.07, abs(q.x - sx));
		float sl = 1.0 - smoothstep(0.55, 0.9, abs(q.y + 0.45));
		strip += sw * sl;
	}
	col += vec3(0.70, 0.82, 1.0) * strip * step(0.02, d.y) * 2.2;
	// Warm key glint (follows the studio light as it is orbited)
	float kd = max(dot(d, normalize(key_dir)), 0.0);
	col += vec3(1.0, 0.90, 0.72) * (smoothstep(0.9985, 0.99985, kd) * 14.0 + pow(kd, 48.0) * 0.55);
	return col;
}
