shader_type spatial;
render_mode cull_disabled, depth_draw_always;

uniform sampler2D sand_tex : filter_linear;
uniform float plate_shape = 0.0; // 0 = Square, 1 = Circle
uniform vec3 plate_color : source_color = vec3(0.055, 0.06, 0.07);
uniform vec3 sand_color : source_color = vec3(0.98, 0.80, 0.36);
uniform vec3 bezel_color : source_color = vec3(0.92, 0.74, 0.32);
uniform float sand_metallic = 0.90;
uniform float sand_roughness = 0.20;
uniform float plate_roughness = 0.76;
uniform float wood_grain = 0.0;
uniform float bezel_glow = 0.06;
uniform float glass = 0.6;   // 0 = solid plate, 1 = clear glass over the sacred figure

#include "res://shaders/nodal_blueprint.gdshaderinc"

float hash21(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

void fragment() {
	vec2 centered = UV - 0.5;
	float edge_dist = plate_shape > 0.5 ? length(centered) : max(abs(centered.x), abs(centered.y));
	if (plate_shape > 0.5 && edge_dist > 0.495) {
		discard;
	}

	// Subtle inlaid metallic bezel trim
	float bezel = smoothstep(0.480, 0.489, edge_dist);

	// Optional procedural dark walnut wood grain
	vec3 surface_col = plate_color;
	if (wood_grain > 0.5) {
		float grain = sin(UV.x * 55.0 + sin(UV.y * 12.0) * 1.8) * 0.5 + 0.5;
		float fine = sin(UV.x * 160.0 + UV.y * 8.0) * 0.5 + 0.5;
		surface_col = mix(plate_color * 0.72, plate_color * 1.25, grain * 0.7 + fine * 0.3);
	}

	vec4 data = texture(sand_tex, UV);
	float density = clamp(data.r * 0.78, 0.0, 1.0);
	float shimmer = data.g;

	// Micro-relief normal mapping from sand pile height
	vec2 texel = 1.0 / vec2(textureSize(sand_tex, 0));
	float hL = texture(sand_tex, UV - vec2(texel.x, 0.0)).r;
	float hR = texture(sand_tex, UV + vec2(texel.x, 0.0)).r;
	float hD = texture(sand_tex, UV - vec2(0.0, texel.y)).r;
	float hU = texture(sand_tex, UV + vec2(0.0, texel.y)).r;

	vec3 n = normalize(vec3((hL - hR) * 3.2, (hD - hU) * 3.2, 1.0));
	NORMAL_MAP = n * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = mix(0.0, 2.1, density);

	// Micro-faceted mineral sparkle on individual grains
	float facet = hash21(floor(UV * 640.0));
	float glint = smoothstep(0.86, 0.99, facet) * density;

	float sand_mask = smoothstep(0.04, 0.55, density);
	vec3 grain_col = mix(sand_color * 0.85, sand_color * 1.18, facet);
	vec3 final_albedo = mix(surface_col, grain_col, sand_mask);
	final_albedo = mix(final_albedo, bezel_color, bezel * 0.85);

	// Sacred geometry blueprint etched beneath the sand
	vec3 bp = blueprint_layer(UV * 2.0 - 1.0) * bp_amt;
	final_albedo += bp * 0.22 * (1.0 - sand_mask);

	ALBEDO = final_albedo;
	METALLIC = mix(mix(0.10, sand_metallic, sand_mask), 0.92, bezel);
	float bare = (1.0 - sand_mask) * (1.0 - bezel);
	float glass_amt = glass * bare * (1.0 - smoothstep(0.46, 0.485, edge_dist) * 0.6);
	ROUGHNESS = mix(mix(mix(plate_roughness, 0.14, glass), sand_roughness, sand_mask), 0.18, bezel);
	ALPHA = clamp(1.0 - glass_amt * 0.86, 0.0, 1.0);
	EMISSION = sand_color * (density * 0.10 + shimmer * density * 0.36 + glint * 0.42) + bezel_color * (bezel * bezel_glow) + bp * 0.30 * (1.0 - sand_mask);
}