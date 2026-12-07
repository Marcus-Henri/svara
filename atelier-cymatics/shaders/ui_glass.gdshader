shader_type canvas_item;
// Frosted obsidian glass: blurs whatever is rendered behind the control.

uniform sampler2D screen_tex : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform vec4 tint : source_color = vec4(0.035, 0.04, 0.055, 0.66);
uniform vec4 edge : source_color = vec4(0.93, 0.78, 0.42, 1.0);
uniform float edge_strength = 0.30;
uniform float radius = 20.0;
uniform vec2 rect_size = vec2(344.0, 800.0);
uniform float blur_lod = 3.5;

void fragment() {
	vec2 px = UV * rect_size;
	vec2 q = abs(px - rect_size * 0.5) - (rect_size * 0.5 - vec2(radius));
	float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
	float a = 1.0 - smoothstep(-1.0, 0.6, d);

	vec3 bg = textureLod(screen_tex, SCREEN_UV, blur_lod).rgb;
	vec3 col = mix(bg * 0.6, tint.rgb, tint.a);
	// soft top-lit sheen
	col += vec3(0.075, 0.065, 0.045) * pow(1.0 - UV.y, 2.2) * 0.8;
	// inner hairline edge
	float border = smoothstep(-1.6, -0.6, d) * (1.0 - smoothstep(-0.6, 0.6, d));
	col = mix(col, edge.rgb, border * edge_strength);
	COLOR = vec4(col, a);
}
