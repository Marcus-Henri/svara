#[compute]
#version 450

layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;

// state: 0 = resting on the plate, 1 = waiting in the bag, 2 = airborne
struct Particle {
	vec2 pos;
	vec2 vel;
	float z;      // height above the plate (world units) while airborne
	float vz;     // vertical velocity (world units / s)
	float state;
	float aux;    // release time while waiting, bounce count while airborne
};

layout(set = 0, binding = 0, std430) buffer ParticleBuffer {
	Particle particles[];
};

layout(set = 0, binding = 1, rgba16f) uniform image2D sand_map;
layout(set = 0, binding = 2, rgba32f) uniform image2D air_map;   // airborne grain world positions

layout(push_constant, std430) uniform Params {
	float dt;
	float time;
	float n_mode;
	float m_mode;
	float amplitude;
	float plate_shape; // 0.0 = Square, 1.0 = Circle
	float scatter_trigger;
	float particle_count;
	float cursor_x;
	float cursor_y;
	float cursor_vx;
	float cursor_vy;
	float tool_mode; // 0 = Orbit/None, 1 = Brush, 2 = Pour, 3 = Tap
	float shock_x;
	float shock_y;
	float shock_radius;
	float shock_strength;
	float n2_mode;     // second tone mode (dual-tone interference)
	float m2_mode;
	float dual_mix;    // 0 = off
	float dual_phase;  // slow beat phase between the two tones
	float pour_cmd;    // >0 on the frame a pour starts: 1 stream, 2 heap, 3 shower
	float pour_mode;   // active pour kind (0 = none)
	float pour_time;   // seconds since the pour began
	float pour_dur;    // seconds over which all grains are released
	float drop_h;      // release height (world units)
	float settle;      // 0..1 crowding / angle-of-repose strength after a pour
	float gravity;
	float air_w;       // air map width (texels)
	float pad8;
	float pad9;
	float pad10;
} params;

const float PI = 3.14159265359;

float hash12(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.x + p3.y) * p3.z);
}

float eval_wave(vec2 p, float n, float m, float shape) {
	if (shape < 0.5) {
		float a = cos(n * PI * p.x) * cos(m * PI * p.y);
		float b = cos(m * PI * p.x) * cos(n * PI * p.y);
		return (a - b) * 0.5;
	} else {
		float r = length(p);
		float theta = atan(p.y, p.x);
		float radial = cos(n * PI * r) * cos(m * theta) - 0.5 * sin(m * PI * r) * sin(n * theta);
		return radial * 0.65;
	}
}

// Wave magnitude field: single mode, or the live 2-tone interference pattern
float wave_field(vec2 p) {
	float w1 = eval_wave(p, params.n_mode, params.m_mode, params.plate_shape);
	if (params.dual_mix < 0.01) return abs(w1);
	float k = params.dual_mix;
	float w2 = eval_wave(p, params.n2_mode, params.m2_mode, params.plate_shape);
	float v = w1 * w1 + k * k * w2 * w2 + 2.0 * k * w1 * w2 * cos(params.dual_phase);
	return sqrt(max(v, 0.0)) / (1.0 + 0.6 * k);
}

// Where the hopper nozzle is at normalised pour time u (0..1); mirrored in cymatics_engine.gd
vec2 hopper_path(float u, float mode) {
	if (mode < 1.5) {
		float a = u * 2.0 * PI * 2.6;
		float r = 0.10 + 0.72 * u;
		return vec2(cos(a), sin(a)) * r;
	}
	return vec2(0.03 * sin(u * 40.0), 0.03 * cos(u * 31.0));
}

void write_air(uint idx, vec4 v) {
	int w = int(params.air_w);
	imageStore(air_map, ivec2(int(idx) % w, int(idx) / w), v);
}

void main() {
	uint idx = gl_GlobalInvocationID.x;
	if (idx >= uint(params.particle_count)) return;

	Particle pt = particles[idx];

	// Scatter cancels any pour in progress
	if (params.scatter_trigger > 0.5) {
		pt.state = 0.0;
		pt.z = 0.0;
		pt.vz = 0.0;
	}

	// ---- Begin a pour: every grain goes back into the bag with a random release time
	if (params.pour_cmd > 0.5) {
		pt.state = 1.0;
		pt.aux = hash12(vec2(float(idx) * 0.00137, params.time * 3.1 + 5.0)) * params.pour_dur;
		pt.z = 0.0;
		pt.vz = 0.0;
		pt.vel = vec2(0.0);
		particles[idx] = pt;
		write_air(idx, vec4(0.0));
		return;
	}

	// ---- Grains in the bag wait for their release time, then fall
	if (pt.state > 0.5 && pt.state < 1.5) {
		if (params.pour_time >= pt.aux && params.pour_mode > 0.5) {
			float u = pt.aux / max(params.pour_dur, 0.01);
			float h1 = hash12(vec2(float(idx) * 0.0113, pt.aux * 91.7));
			float h2 = hash12(vec2(float(idx) * 0.0271, pt.aux * 53.3 + 2.0));
			float h3 = hash12(vec2(float(idx) * 0.0419, pt.aux * 17.9 + 7.0));
			if (params.pour_mode < 2.5) {
				float nr = 0.022 * sqrt(h1);
				float na = h2 * 2.0 * PI;
				pt.pos = hopper_path(u, params.pour_mode) + vec2(cos(na), sin(na)) * nr;
				pt.vel = vec2(cos(na + 1.3), sin(na + 1.3)) * 0.05 * h3;
				pt.vz = -0.5 - 0.5 * h3;
			} else {
				float rr = sqrt(h1) * 0.92;
				float ra = h2 * 2.0 * PI;
				pt.pos = (params.plate_shape < 0.5) ? vec2(h1 * 1.84 - 0.92, h2 * 1.84 - 0.92) : vec2(cos(ra), sin(ra)) * rr;
				pt.vel = vec2(cos(ra), sin(ra)) * 0.03 * h3;
				pt.vz = -0.2 - 0.4 * h3;
			}
			pt.z = params.drop_h;
			pt.state = 2.0;
			pt.aux = 0.0;
		} else {
			particles[idx] = pt;
			write_air(idx, vec4(0.0));
			return;
		}
	}

	// ---- Airborne: ballistic flight under gravity with drag, then bounce and settle
	if (pt.state > 1.5) {
		float dt = params.dt;
		pt.vz -= params.gravity * dt;
		pt.vz *= 1.0 - 0.35 * dt;
		pt.z += pt.vz * dt;
		pt.vel *= 1.0 - 0.8 * dt;
		float flutter = hash12(vec2(float(idx) * 0.0007, params.time * 9.0));
		pt.vel += vec2(cos(flutter * 6.283), sin(flutter * 6.283)) * 0.012 * dt;
		pt.pos += pt.vel * dt;
		if (pt.z <= 0.0) {
			float impact = -pt.vz;
			pt.z = 0.0;
			float r1 = hash12(vec2(float(idx) * 0.0191, params.time * 23.0));
			float r2 = hash12(vec2(float(idx) * 0.0377, params.time * 29.0 + 3.0));
			if (impact > 0.9 && pt.aux < 2.0) {
				// Inelastic bounce: lose most of the energy, scatter sideways
				pt.vz = impact * (0.16 + 0.14 * r1);
				float ang = r2 * 2.0 * PI;
				pt.vel = pt.vel * 0.5 + vec2(cos(ang), sin(ang)) * impact * 0.045 * (0.4 + r1);
				pt.aux += 1.0;
			} else {
				// Come to rest: hand the leftover sideways speed to the resting-grain physics
				pt.state = 0.0;
				pt.vel = pt.vel * 0.012;
				pt.vz = 0.0;
			}
		}
		// Plate walls
		if (params.plate_shape < 0.5) {
			if (abs(pt.pos.x) > 0.97) { pt.pos.x = clamp(pt.pos.x, -0.97, 0.97); pt.vel.x *= -0.3; }
			if (abs(pt.pos.y) > 0.97) { pt.pos.y = clamp(pt.pos.y, -0.97, 0.97); pt.vel.y *= -0.3; }
		} else {
			float dd = length(pt.pos);
			if (dd > 0.96) { pt.pos = pt.pos / dd * 0.96; pt.vel *= -0.3; }
		}
		particles[idx] = pt;
		if (pt.state > 1.5) {
			write_air(idx, vec4(pt.pos.x * 2.0, pt.z + 0.012, pt.pos.y * 2.0, 1.0));
			return; // airborne grains are drawn as 3D points, not splatted into the sand map
		}
	}
	write_air(idx, vec4(0.0));

	// Scatter reset
	if (params.scatter_trigger > 0.5) {
		float r1 = hash12(vec2(float(idx) * 0.013, params.time + 1.7));
		float r2 = hash12(vec2(float(idx) * 0.029, params.time + 9.3));
		if (params.plate_shape < 0.5) {
			pt.pos = vec2(r1 * 1.92 - 0.96, r2 * 1.92 - 0.96);
		} else {
			float rad = sqrt(r1) * 0.94;
			float ang = r2 * 2.0 * PI;
			pt.pos = vec2(cos(ang) * rad, sin(ang) * rad);
		}
		pt.vel = vec2(0.0);
	}

	// Tool 2: Pour fresh sand stream at cursor
	if (params.tool_mode > 1.5 && params.tool_mode < 2.5) {
		float pick = hash12(vec2(float(idx) * 0.071, params.time * 13.7));
		if (pick < 0.012) {
			float r1 = hash12(vec2(float(idx) * 0.19, params.time * 7.3));
			float r2 = hash12(vec2(float(idx) * 0.31, params.time * 5.1));
			float rad = sqrt(r1) * 0.09;
			float ang = r2 * 2.0 * PI;
			pt.pos = vec2(params.cursor_x, params.cursor_y) + vec2(cos(ang), sin(ang)) * rad;
			pt.vel = vec2(cos(ang), sin(ang)) * 0.008;
		}
	}

	// Standing-wave acoustic vibration
	float w = wave_field(pt.pos);
	float energy = pow(w, 1.15) * params.amplitude;
	float ang = hash12(pt.pos * 137.3 + vec2(params.time * 17.1, float(idx) * 0.001)) * 2.0 * PI;
	float kick = hash12(pt.pos * 241.7 + vec2(float(idx) * 0.003, params.time * 11.3));

	vec2 jitter = vec2(cos(ang), sin(ang)) * energy * (0.4 + 0.6 * kick) * 2.4;
	pt.vel = pt.vel * 0.80 + jitter * params.dt;

	// Freshly poured sand slumps outward like a real heap (angle of repose)
	if (params.settle > 0.01) {
		ivec2 msz = imageSize(sand_map);
		ivec2 mc = ivec2(clamp((pt.pos * 0.5 + 0.5) * vec2(msz - 1), vec2(0.0), vec2(msz - 1)));
		float dc = imageLoad(sand_map, mc).r;
		float dl = imageLoad(sand_map, clamp(mc + ivec2(-5, 0), ivec2(0), msz - 1)).r;
		float dr = imageLoad(sand_map, clamp(mc + ivec2(5, 0), ivec2(0), msz - 1)).r;
		float dd2 = imageLoad(sand_map, clamp(mc + ivec2(0, -5), ivec2(0), msz - 1)).r;
		float du = imageLoad(sand_map, clamp(mc + ivec2(0, 5), ivec2(0), msz - 1)).r;
		vec2 grad = vec2(dr - dl, du - dd2);
		float crowd = smoothstep(1.2, 3.0, dc);
		pt.vel += -grad * 0.00055 * params.settle * (0.25 + crowd);
	}

	// Tool 1: Finger / Brush interaction
	if (params.tool_mode > 0.5 && params.tool_mode < 1.5) {
		vec2 to_pt = pt.pos - vec2(params.cursor_x, params.cursor_y);
		float d = length(to_pt);
		if (d < 0.22 && d > 0.0001) {
			float falloff = 1.0 - (d / 0.22);
			vec2 push_dir = to_pt / d;
			pt.vel += (push_dir * 0.032 + vec2(params.cursor_vx, params.cursor_vy) * 0.45) * falloff;
		}
	}

	// Expanding Radial Shockwave Ring (Acoustic Tap)
	if (params.shock_strength > 0.01) {
		vec2 from_shock = pt.pos - vec2(params.shock_x, params.shock_y);
		float sd = length(from_shock);
		float ring_dist = abs(sd - params.shock_radius);
		if (ring_dist < 0.14 && sd > 0.0001) {
			float wave_force = (1.0 - ring_dist / 0.14) * params.shock_strength;
			pt.vel += (from_shock / sd) * wave_force * 0.045;
		}
	}

	pt.pos += pt.vel;

	// Enforce plate boundaries
	if (params.plate_shape < 0.5) {
		if (abs(pt.pos.x) > 0.97) { pt.pos.x = clamp(pt.pos.x, -0.97, 0.97); pt.vel.x *= -0.4; }
		if (abs(pt.pos.y) > 0.97) { pt.pos.y = clamp(pt.pos.y, -0.97, 0.97); pt.vel.y *= -0.4; }
	} else {
		float dist = length(pt.pos);
		if (dist > 0.96) {
			pt.pos = (pt.pos / dist) * 0.96;
			pt.vel *= -0.4;
		}
	}

	particles[idx] = pt;

	// Splat grain onto 1024x1024 height/shimmer map
	ivec2 size = imageSize(sand_map);
	vec2 uv = pt.pos * 0.5 + 0.5;
	ivec2 coord = ivec2(clamp(uv * vec2(size - 1), vec2(0.0), vec2(size - 1)));

	float speed = clamp(length(pt.vel) * 85.0, 0.0, 1.0);
	vec4 cur = imageLoad(sand_map, coord);
	float new_density = min(cur.r + 0.45, params.settle > 0.01 ? 7.0 : 3.0);
	float new_shimmer = max(cur.g, speed);
	imageStore(sand_map, coord, vec4(new_density, new_shimmer, 0.0, 1.0));
}