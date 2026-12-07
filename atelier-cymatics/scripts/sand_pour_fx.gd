extends Node3D
# Visuals for "Pour All Sand": airborne grains (one billboard quad each, positions come
# straight from the compute simulation) and a small gold hopper that tracks the stream.

var engine: Node
var cloud: MultiMeshInstance3D
var cloud_mat: ShaderMaterial
var hopper: MeshInstance3D
var hopper_mat: StandardMaterial3D

func setup(p_engine: Node) -> void:
	engine = p_engine
	var quad = QuadMesh.new()
	quad.size = Vector2(1.0, 1.0)
	cloud_mat = ShaderMaterial.new()
	cloud_mat.shader = load("res://shaders/grain_air.gdshader")
	cloud_mat.set_shader_parameter("air_tex", engine.air_texture)
	cloud_mat.set_shader_parameter("air_w", engine.AIR_SIZE)
	quad.material = cloud_mat

	var mm = MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = quad
	mm.instance_count = engine.PARTICLE_COUNT
	mm.custom_aabb = AABB(Vector3(-4.0, -1.0, -4.0), Vector3(8.0, 6.0, 8.0))
	cloud = MultiMeshInstance3D.new()
	cloud.multimesh = mm
	cloud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	cloud.extra_cull_margin = 16384.0
	cloud.visible = false
	add_child(cloud)

	hopper_mat = StandardMaterial3D.new()
	hopper_mat.albedo_color = Color(0.96, 0.80, 0.40)
	hopper_mat.metallic = 0.95
	hopper_mat.roughness = 0.30
	hopper_mat.emission_enabled = true
	hopper_mat.emission = Color(0.92, 0.74, 0.32)
	hopper_mat.emission_energy_multiplier = 0.55
	var cone = CylinderMesh.new()
	cone.top_radius = 0.16
	cone.bottom_radius = 0.028
	cone.height = 0.26
	cone.radial_segments = 40
	cone.rings = 1
	hopper = MeshInstance3D.new()
	hopper.mesh = cone
	hopper.material_override = hopper_mat
	hopper.visible = false
	add_child(hopper)

func set_grain_color(c: Color) -> void:
	cloud_mat.set_shader_parameter("grain_color", c)

func _process(_delta: float) -> void:
	if engine == null:
		return
	var active: bool = engine.pour_mode != 0 and engine.sim_enabled
	cloud.visible = active
	var show_hopper: bool = active and engine.pour_mode != engine.POUR_SHOWER and engine.pour_time < engine.pour_dur + 0.4
	hopper.visible = show_hopper
	if show_hopper:
		var hp: Vector2 = engine.hopper_pos()
		hopper.position = Vector3(hp.x * 2.0, engine.drop_h + 0.12, hp.y * 2.0)
