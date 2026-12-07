extends RefCounted
# Saved scenes (user://atelier_presets.json) and compact share codes.

const PATH: String = "user://atelier_presets.json"
const PREFIX: String = "ATLR1"

static func load_all() -> Dictionary:
	if not FileAccess.file_exists(PATH):
		return {}
	var f = FileAccess.open(PATH, FileAccess.READ)
	if f == null:
		return {}
	var parsed = JSON.parse_string(f.get_as_text())
	return parsed if parsed is Dictionary else {}

static func save_all(all: Dictionary) -> bool:
	var f = FileAccess.open(PATH, FileAccess.WRITE)
	if f == null:
		return false
	f.store_string(JSON.stringify(all, "\t"))
	return true

# A share code is the scene as deflated JSON in base64:  ATLR1.<raw length>.<payload>
static func encode(state: Dictionary) -> String:
	var raw: PackedByteArray = JSON.stringify(state).to_utf8_buffer()
	var comp: PackedByteArray = raw.compress(FileAccess.COMPRESSION_DEFLATE)
	return "%s.%d.%s" % [PREFIX, raw.size(), Marshalls.raw_to_base64(comp)]

static func decode(code: String) -> Dictionary:
	var parts: PackedStringArray = code.strip_edges().split(".")
	if parts.size() != 3 or parts[0] != PREFIX:
		return {}
	var size: int = int(parts[1])
	if size <= 0 or size > 65536:
		return {}
	var comp: PackedByteArray = Marshalls.base64_to_raw(parts[2])
	if comp.is_empty():
		return {}
	var raw: PackedByteArray = comp.decompress(size, FileAccess.COMPRESSION_DEFLATE)
	if raw.is_empty():
		return {}
	var parsed = JSON.parse_string(raw.get_string_from_utf8())
	return parsed if parsed is Dictionary else {}
