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

void main() {
	SIM = imageSize(vel0);
	DYE = imageSize(dye0);
	ivec2 p = ivec2(gl_GlobalInvocationID.xy);
	int m = int(pc.mode + 0.5);
	bool on_dye = (m == 1 || m == 9);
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
	}
}
