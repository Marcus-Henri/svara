shader_type spatial;
// Airborne sand grains: one camera-facing quad per grain, positioned from the compute
// simulation's air map (resting grains are parked off-screen).
render_mode unshaded, cull_disabled, depth_draw_opaque, fog_disabled;

uniform sampler2D air_tex : filter_nearest;
uniform vec3 grain_color : source_color = vec3(0.98, 0.80, 0.36);
uniform float grain_size = 0.013;
uniform int air_w = 512;

varying float v_glint;

void vertex() {
	ivec2 c = ivec2(INSTANCE_ID % air_w, INSTANCE_ID / air_w);
	vec4 a = texelFetch(air_tex, c, 0);
	if (a.w < 0.5) {
		POSITION = vec4(2.0, 2.0, 2.0, 1.0);
		v_glint = 0.0;
	} else {
		vec4 vp = VIEW_MATRIX * vec4(a.xyz, 1.0);
		float h = fract(sin(float(INSTANCE_ID) * 12.9898) * 43758.5453);
		vp.xy += VERTEX.xy * grain_size * (0.7 + 0.7 * h);
		POSITION = PROJECTION_MATRIX * vp;
		v_glint = h;
	}
}

void fragment() {
	ALBEDO = grain_color * (0.75 + 0.75 * v_glint);
}
