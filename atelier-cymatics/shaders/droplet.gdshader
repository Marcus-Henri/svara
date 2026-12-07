shader_type spatial;
// Liquid droplet: a tiny curved mirror of the same studio the surface reflects.

#include "res://shaders/studio_env.gdshaderinc"

uniform vec3 body_color : source_color = vec3(0.01, 0.012, 0.02);
uniform vec3 f0_color : source_color = vec3(0.10, 0.105, 0.115);
uniform float env_gain = 2.6;

void fragment() {
	float ndv = clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 fres = f0_color + (vec3(1.0) - f0_color) * pow(1.0 - ndv, 5.0);
	vec3 rv = reflect(-VIEW, NORMAL);
	vec3 rw = normalize((INV_VIEW_MATRIX * vec4(rv, 0.0)).xyz);
	ALBEDO = body_color;
	METALLIC = 0.0;
	ROUGHNESS = 0.04;
	SPECULAR = 0.6;
	EMISSION = studio_env(rw) * (fres + vec3(0.12)) * env_gain * 1.5;
}
