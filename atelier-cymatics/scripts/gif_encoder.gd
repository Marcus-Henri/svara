extends RefCounted
# Minimal animated-GIF writer (fixed 3-3-2 palette with ordered dithering, LZW).
# Written from scratch so the whole stack stays free of third-party code.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

# frames: Array of PackedByteArray (RGB8, w*h*3).  delay_cs: delay per frame in 1/100 s.
static func encode(frames: Array, w: int, h: int, delay_cs: int) -> PackedByteArray:
	var out = PackedByteArray()
	out.append_array("GIF89a".to_ascii_buffer())
	_u16(out, w)
	_u16(out, h)
	out.append(0xF7)   # global colour table, 256 entries
	out.append(0)
	out.append(0)
	for i in range(256):
		var r: int = ((i >> 5) & 7) * 255 / 7
		var g: int = ((i >> 2) & 7) * 255 / 7
		var b: int = (i & 3) * 255 / 3
		out.append(r)
		out.append(g)
		out.append(b)
	# Loop forever
	out.append_array(PackedByteArray([0x21, 0xFF, 0x0B]))
	out.append_array("NETSCAPE2.0".to_ascii_buffer())
	out.append_array(PackedByteArray([0x03, 0x01, 0x00, 0x00, 0x00]))
	for f in frames:
		out.append_array(PackedByteArray([0x21, 0xF9, 0x04, 0x00]))
		_u16(out, delay_cs)
		out.append(0)
		out.append(0)
		out.append(0x2C)
		_u16(out, 0)
		_u16(out, 0)
		_u16(out, w)
		_u16(out, h)
		out.append(0)
		out.append(8)
		_lzw(out, _quantize(f, w, h))
	out.append(0x3B)
	return out

static func _u16(b: PackedByteArray, v: int) -> void:
	b.append(v & 255)
	b.append((v >> 8) & 255)

static func _quantize(rgb: PackedByteArray, w: int, h: int) -> PackedByteArray:
	var idx = PackedByteArray()
	idx.resize(w * h)
	var p: int = 0
	for y in range(h):
		var by: int = (y & 3) * 4
		for x in range(w):
			var t: int = BAYER[by + (x & 3)]
			var r: int = rgb[p] + (t * 2 - 15) * 2
			var g: int = rgb[p + 1] + (t * 2 - 15) * 2
			var b: int = rgb[p + 2] + (t * 2 - 15) * 4
			p += 3
			r = clampi(r, 0, 255) * 7 / 255
			g = clampi(g, 0, 255) * 7 / 255
			b = clampi(b, 0, 255) * 3 / 255
			idx[y * w + x] = (r << 5) | (g << 2) | b
	return idx

static func _lzw(out: PackedByteArray, pixels: PackedByteArray) -> void:
	# GDScript lambdas capture ints by value, so the writer state lives in an Array
	var st: Array = [0, 0, 9]   # bit buffer, bit count, current code size
	var block = PackedByteArray()
	var next_code: int = 258
	var dict: Dictionary = {}
	var emit = func(code: int) -> void:
		st[0] = st[0] | (code << st[1])
		st[1] += st[2]
		while st[1] >= 8:
			block.append(st[0] & 255)
			st[0] = st[0] >> 8
			st[1] -= 8
			if block.size() == 255:
				out.append(255)
				out.append_array(block)
				block.clear()
	emit.call(256)
	var prefix: int = pixels[0]
	for i in range(1, pixels.size()):
		var c: int = pixels[i]
		var key: int = (prefix << 8) | c
		if dict.has(key):
			prefix = dict[key]
		else:
			emit.call(prefix)
			dict[key] = next_code
			next_code += 1
			if next_code > (1 << st[2]) and st[2] < 12:
				st[2] += 1
			if next_code >= 4095:
				emit.call(256)
				dict.clear()
				next_code = 258
				st[2] = 9
			prefix = c
	emit.call(prefix)
	emit.call(257)
	if st[1] > 0:
		block.append(st[0] & 255)
	if block.size() > 0:
		out.append(block.size())
		out.append_array(block)
	out.append(0)
