extends RefCounted
# Feature flags for the planned freemium edition (mirrors js/features.js on the web).
# Today every feature is unlocked (PREVIEW_ALL = true). When it is time to charge, flip
# PREVIEW_ALL to false and set PLAN from your licence check: pro features lock gently.

const PREVIEW_ALL: bool = true
const PLAN: String = "full"            # "free" or "full"

const FEATURES = {
	"music": "pro",
	"sleep": "pro",
	"packs": "pro",
	"loops": "pro",              # one layer free, four layers Pro
	"voice": "free",
	"chakraSessions": "pro",
	"figures": "pro",
	"focus": "pro",             # every Focus goal and 50/90-minute sessions (Calm Mind and Earth Resonance, 25 min, are free)
	"daily": "free",
	"shareLink": "free",
	"shareCardClean": "pro",
}

static func can(feature: String) -> bool:
	if PREVIEW_ALL:
		return true
	var tier: String = FEATURES.get(feature, "pro")
	return tier == "free" or PLAN == "full"
