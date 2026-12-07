extends RichTextEffect
# [settle] text effect for the quotes: each word rises into place one after another, arriving warm gold and cooling
# to its own colour; when the line leaves, the words lift away and dissolve. Timing matches the web edition's CSS.

var bbcode := "settle"
var born: float = 0.0                    # seconds (ticks) when the line starts arriving
var gone: float = -1.0                   # seconds (ticks) when it started leaving, or -1
var word_of: PackedInt32Array = PackedInt32Array()   # word index for each character of the plain text
var fixed_index: int = -1                # the by-line settles as one unit at this index
var warm: bool = true                    # tint the words gold at first (off for the gold by-line)

const WARM := Color(1.0, 0.89, 0.60)
const STEP := 0.095                      # seconds between words arriving
const LEAVE_STEP := 0.04

static func words_of(text: String) -> PackedInt32Array:
	var out := PackedInt32Array()
	out.resize(text.length())
	var w: int = -1
	var in_word: bool = false
	for i in text.length():
		var sp: bool = text[i] == " " or text[i] == "\n"
		if not sp and not in_word:
			w += 1
		in_word = not sp
		out[i] = maxi(w, 0)
	return out

func _process_custom_fx(c: CharFXTransform) -> bool:
	var now: float = Time.get_ticks_msec() / 1000.0
	var i: int = c.range.x
	var w: int = fixed_index if fixed_index >= 0 else (word_of[i] if i >= 0 and i < word_of.size() else 0)
	var t: float = now - born - w * STEP
	var k: float = smoothstep(0.0, 2.4, t)
	var rise: float = 1.0 - smoothstep(0.0, 3.2, t)
	var a: float = k
	var dy: float = rise * rise * 9.0
	if warm:
		var base: Color = c.color
		c.color = WARM.lerp(base, smoothstep(0.0, 5.0, t))
		c.color.a = base.a
	if gone >= 0.0:
		var o: float = smoothstep(0.0, 3.4, now - gone - w * LEAVE_STEP)
		a *= 1.0 - o
		dy -= o * 11.0
	c.color.a *= a
	c.offset = Vector2(0.0, dy)
	return true
