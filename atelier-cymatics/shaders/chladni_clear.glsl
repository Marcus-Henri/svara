#[compute]
#version 450

layout(local_size_x = 16, local_size_y = 16, local_size_z = 1) in;

layout(set = 0, binding = 0, rgba16f) uniform image2D sand_map;

layout(push_constant, std430) uniform Params {
    float fade;
    float pad1;
    float pad2;
    float pad3;
} params;

void main() {
    ivec2 coord = ivec2(gl_GlobalInvocationID.xy);
    ivec2 size = imageSize(sand_map);
    if (coord.x >= size.x || coord.y >= size.y) return;

    vec4 prev = imageLoad(sand_map, coord);
    imageStore(sand_map, coord, vec4(prev.r * params.fade, prev.g * 0.5, 0.0, 1.0));
}