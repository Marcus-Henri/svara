extends Node
# Records short looping GIF clips of the scene (HUD-free, rendered off-screen) and
# encodes them on a worker thread. Also drives "sweep films".

signal finished(path: String, ok: bool)
signal progress(text: String)

const W: int = 480
const H: int = 270
const FPS: int = 12

var main: Node
var vp: SubViewport
var cam: Camera3D
var frames: Array = []
var recording: bool = false
var duration: float = 6.0
var elapsed: float = 0.0
var _acc: float = 0.0
var _thread: Thread
var _out_path: String = ""
var _enc_bytes: PackedByteArray

func start(p_main: Node, secs: float, path: String) -> bool:
	if recording or _thread != null:
		return false
	main = p_main
	duration = secs
	_out_path = path
	frames.clear()
	elapsed = 0.0
	_acc = 1.0 / FPS
	vp = SubViewport.new()
	vp.size = Vector2i(W, H)
	vp.world_3d = main.get_world_3d()
	vp.msaa_3d = Viewport.MSAA_2X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	cam = Camera3D.new()
	vp.add_child(cam)
	main.backdrop.clone_for(vp)
	add_child(vp)
	cam.current = true
	_sync_camera()
	recording = true
	return true

func _sync_camera() -> void:
	cam.global_transform = main.camera.global_transform
	cam.global_position += main.cam_pivot.global_transform.basis.x * (-main.cam_pivot.position.x)
	cam.fov = main.camera.fov

func _process(delta: float) -> void:
	if recording:
		_sync_camera()
		elapsed += delta
		_acc += delta
		if _acc >= 1.0 / FPS and elapsed > 0.3:   # the first frames of a fresh viewport are blank
			_acc -= 1.0 / FPS
			var img: Image = vp.get_texture().get_image()
			if img != null and not img.is_empty():
				img.convert(Image.FORMAT_RGB8)
				frames.append(img.get_data())
		progress.emit("Filming  %d%%" % int(clampf(elapsed / duration, 0.0, 1.0) * 100.0))
		if elapsed >= duration:
			recording = false
			vp.queue_free()
			vp = null
			_thread = Thread.new()
			_thread.start(_encode.bind(frames.duplicate()))
			progress.emit("Encoding GIF…")
	elif _thread != null and not _thread.is_alive():
		_thread.wait_to_finish()
		_thread = null
		var ok: bool = false
		if not _enc_bytes.is_empty():
			var f = FileAccess.open(_out_path, FileAccess.WRITE)
			if f != null:
				f.store_buffer(_enc_bytes)
				ok = true
		_enc_bytes = PackedByteArray()
		frames.clear()
		finished.emit(_out_path, ok)

func is_busy() -> bool:
	return recording or _thread != null

func _exit_tree() -> void:
	recording = false
	if _thread != null:
		_thread.wait_to_finish()
		_thread = null

func _encode(fr: Array) -> void:
	_enc_bytes = load("res://scripts/gif_encoder.gd").encode(fr, W, H, int(round(100.0 / FPS)))
