// Atelier Cymatics — Reference Faust DSP (Modal Crystal Singing Bowl)
// Ready for Faust2Godot GDExtension compilation: https://faust.grame.fr/
import("stdfaust.lib");

freq = hslider("freq", 528, 100, 1200, 0.1) : si.smoo;
gain = hslider("gain", 0.35, 0, 1, 0.01) : si.smoo;
strike = button("strike");

// Quartz modal ratios (1.0, 2.756, 5.404)
mode(r, amp, decay) = os.osc(freq * r) * (amp * (0.4 + 0.6 * en.ar(0.015, decay, strike)));

bowl = (mode(1.0, 1.0, 4.5) + mode(2.756, 0.22, 2.8) + mode(5.404, 0.07, 1.6)) * gain * 0.25;
process = bowl <: dm.zita_light;