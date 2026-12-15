// Svara (web): everything you hear is synthesized live with the Web Audio API.
// No sample files. One small public-domain AudioWorklet (Dattorro plate reverb) is loaded with the audio;
// spatial ambience uses native Web Audio HRTF PannerNodes (zero external bundle, CSP-clean).

import { TUNES } from './tunes.js';

const PLATE_LEVEL = 1.0;     // how loud the plate reverb is against the room slider; set by ear

export const SCALES = [
  { name: 'Major Pentatonic', steps: [0, 2, 4, 7, 9] },
  { name: 'Minor Pentatonic', steps: [0, 3, 5, 7, 10] },
  { name: 'Hirajoshi (Japanese)', steps: [0, 2, 3, 7, 8] },
  { name: 'Pelog (Gamelan)', steps: [0, 1, 3, 7, 8] },
  { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11] },
  { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10] },
  { name: 'Whole Tone', steps: [0, 2, 4, 6, 8, 10] },
  { name: 'Solfeggio Frequencies', hz: [396, 417, 528, 639, 741, 852, 963] },
  { name: 'Slendro (Gamelan)', steps: [0, 2.4, 4.8, 7.2, 9.6] },
];
export const KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
// level of each music style (by number) so that changing style never feels like the volume was turned
const STYLE_TRIM = [1, 0.67, 1.05, 0.72, 0.56, 0.53, 0.95, 0.88, 1, 1.02, 0.7, 1.25, 0.4, 0.72, 1.09, 1.02, 1.48, 1.12, 1.51, 1.03, 1, 1.84, 2.06, 1.57, 1.82, 2.12, 1.71, 2.48, 2.04, 0.47, 0.75, 1.46, 1.28, 1.09, 1.2, 1.11, 1.2, 1.2, 1.25, 1.2, 1.15, 0.88, 0.93, 0.83, 1.07, 1.23, 1.02, 1.11, 1.21, 0.86, 1.48, 2.3, 0.5, 1.07, 1.07, 0.89, 1.3, 1.2, 1.2];
export const STYLES = ['Off (drone only)', 'Arpeggio Garden', 'Rain of Notes', 'Chord Pads', 'Melody Drift', 'Euclidean Pulse',
  'Wind Chimes', 'Bowl Swells', 'Tanpura Drone', 'Lullaby Box', 'Gamelan Dream', 'Gregorian Chant', 'Raga Dawn', 'Nile Evening', 'Neon Nocturne',
  'Piano Nocturne', 'Airports Drift', 'Harbour Nocturne', 'Tears in Rain', 'Winter Hearth', 'Night Train',
  'Mirror Plateaux', 'Orbital Drift', 'Velvet Decay', 'Arctic Stillness',
  'Lucid Stillness', 'Chamber of Dusk', 'Nine Quiet Rooms', 'Black Forest Mist', 'Midnight Highway', 'Danny Boy', 'Winter Carillon',
  'Gymnopédie No. 1', 'Clair de Lune', 'Shenandoah', 'Sakura Sakura',
  'Brahms Lullaby', 'Auld Lang Syne', 'Ave Maria', 'Chopin Prelude in E minor', 'Raindrop Prelude', 'Solace',
  'Träumerei', 'Prelude in C', 'Gnossienne No. 1', 'Arabesque No. 1', 'Nocturne in E-flat', 'Goldberg Aria', 'Après un rêve', 'Prelude in B minor', 'Canon in D', 'Moonlight Sonata', 'Pavane', 'Prelude in A', 'Gnossienne No. 3', 'Brahms Waltz', 'Morning Prayer', 'Old French Song', 'Dolly Berceuse'];
const TUNE_STYLES = { 36: 'brahms', 37: 'auld', 38: 'ave', 39: 'chopin4', 40: 'raindrop', 41: 'solace', 42: 'traumerei', 43: 'preludec', 44: 'gnoss1', 45: 'arabesque', 46: 'nocturne92', 47: 'goldberg', 48: 'apres', 49: 'prelude6', 50: 'canon', 51: 'moonlight', 52: 'pavane', 53: 'prelude7', 54: 'gnoss3', 55: 'waltz15', 56: 'morningprayer', 57: 'oldfrench', 58: 'dolly' };   // styles played from note lists (tunes.js)
const SOFT_TOP = 4200;     // Hz: the music bus rolls off here, so nothing is thin or piercing
export const INSTRUMENTS = ['Crystal Bowl', 'Handpan', 'Kalimba', 'Tubular Chime', 'Glass Pad',
  'Music Box', 'Soft Harp', 'Felt Piano', 'Singing Swell', 'Tanpura', 'Gamelan',
  'Gong', 'Choir', 'Flute', 'Oud', 'Analog Brass', 'Electric Piano',
  'Bowed Cello (Physical)', 'Friction Bowl (Physical)', 'Ceramic Tube (Physical)'];
export const TIMBRES = ['Crystal Singing Bowl', 'Warm Felt Drone', 'Tibetan Bronze Bell', 'Pure Sine'];
export const INTONATIONS = ['Equal (12-TET)', 'Pure Just (5-Limit)', '22-Shruti Raga'];
const JUST = [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8];
// Classical 22-Shruti Hindustani swara ratios (Sa, komal Re, shuddha Re, komal Ga, shuddha Ga, shuddha Ma, tivra Ma, Pa, komal Dha, shuddha Dha, komal Ni, shuddha Ni)
const SHRUTI = [1, 256 / 243, 10 / 9, 32 / 27, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 128 / 81, 27 / 16, 16 / 9, 15 / 8];

// partial tables: [ratio, gain, decay seconds]
const PARTIALS = {
  bowl: { att: 0.02, p: [[1, 1, 8], [2.0, 0.28, 5], [2.76, 0.22, 3.5], [5.4, 0.08, 2]] },
  handpan: { att: 0.004, p: [[1, 1, 2.6], [2, 0.45, 1.7], [3, 0.12, 1.0]], tock: 0.35 },
  kalimba: { att: 0.002, p: [[1, 1, 1.8], [2, 0.12, 0.9], [6.27, 0.16, 0.22]], tock: 0.25 },
  chime: { att: 0.003, p: [[1, 1, 6], [2.76, 0.5, 4.2], [5.4, 0.28, 2.6], [8.93, 0.13, 1.3]] },
  musicbox: { att: 0.002, p: [[1, 1, 2.4], [3.01, 0.16, 0.8], [5.93, 0.07, 0.3]], tock: 0.12 },
  harp: { att: 0.003, p: [[1, 1, 3.6], [2, 0.5, 2.3], [3, 0.26, 1.5], [4, 0.13, 1.0], [5, 0.06, 0.6]], tock: 0.16 },
  piano: { att: 0.006, p: [[1, 1, 4.2], [2, 0.36, 2.8], [3, 0.2, 1.9], [4, 0.08, 1.2], [5.02, 0.04, 0.7]], tock: 0.2 },
  // gamelan: metallophone bars and gongs. Every note is a pair a few cents apart, so it shimmers slowly (the "ombak", the wave)
  gamelan: { att: 0.005, p: [[1, 1, 4.6], [1.0045, 0.75, 4.6], [2.0, 0.17, 3.0], [2.76, 0.13, 2.4], [4.07, 0.05, 1.2]] },
  // the oud: a soft, round, short-necked lute, plucked slowly
  oud: { att: 0.004, p: [[1, 1, 3.4], [2, 0.5, 2.2], [3, 0.26, 1.5], [4, 0.12, 1.0], [5, 0.05, 0.6]], tock: 0.14 },
  gong: { att: 0.04, p: [[1, 1, 10], [1.003, 0.7, 10], [2.03, 0.33, 6.5], [2.74, 0.2, 4.5], [4.1, 0.07, 3]] },
  // the tanpura: a buzzing, harmonic-rich drone string (the jivari), each partial a hair out of tune
  tanpura: { att: 0.012, det: 4, p: [[1, 1, 7], [2, 0.7, 6.4], [3, 0.85, 5.8], [4, 0.55, 5.2], [5, 0.65, 4.6], [6, 0.4, 4.0], [7, 0.34, 3.5], [8, 0.24, 3.0], [9, 0.17, 2.6]] },
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function euclid(k, n) {
  const out = []; let b = 0;
  for (let i = 0; i < n; i++) { b += k; if (b >= n) { b -= n; out.push(1); } else out.push(0); }
  return out;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.onNote = null;       // (hz, vel) => void
    // composer state
    this.scape = 0; this.scapeLevel = 0.6; this._sc = { rain: 0, wind: 0 };
    this.style = 0; this.instrument = 1; this.scaleIdx = 0; this.keyIdx = 0; this.just = false; this.intonation = 0; this.refA = 440;
    this.horizonFig = 0; this.horizonSfx = true; this._hzAt = {}; this.skyEvent = [0, 0, 0, 0];
    this.bpm = 54; this.density = 0.45; this.swing = 0.1; this.volume = 0.75; this.droneBed = 0.55; this.hushed = false;
    this.wander = true;
    // tone state
    this.freq = 528; this.amp = 0.6; this.timbre = 0; this.beat = 0; this.reverbMix = 0.35; this.muted = false;
    this.rainLevel = 0; this.windLevel = 0; this.sandLevel = 0; this.flow = 0; this.drops = 0;
    this._wantSpatial = false;                                    // the 3D headphone effect is opt-in: it is the heaviest part of the ambient sound
    this.energy = 0; this._activeVoices = 0; this._circadianTop = SOFT_TOP; this._breathBoost = 0;
    this.omLevel = 0; this.fIso = false; this._lastFlow = -1; this._lastDroneTarget = -1;
    this._next = 0; this._step = 0; this._arp = 0; this._deg = 2; this._chord = 0; this._motif = [];
    this._pat = null; this._rainClock = 0; this._lastNoteHz = 0; this._fadeOut = 1;
  }

  get ready() { return !!this.ctx; }

  async ensureRunning() {
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      try { await this.ctx.resume(); } catch (e) { return false; }
    }
    return this.ctx.state === 'running';
  }
  async start() {
    if (this.ctx) { await this.ensureRunning(); return; }
    if (this._booting) return this._booting;
    try { await (this._booting = this._boot()); } finally { this._booting = null; }
  }
  async _boot() {
    // Allow sound through iPhone's physical mute switch on iOS 17+ Safari
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* unsupported */ }
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });   // a roomy buffer: no crackle or dropouts when the device is busy (latency does not matter for slow ambient sound)
    const sr = ctx.sampleRate;
    ctx.resume().catch(() => {});                                   // started by the tap that began the audio
    // the plate reverb & physical-modeling worklet; if unavailable, graceful fallback stays active
    let plateNode = null;
    try { await ctx.audioWorklet.addModule('js/vendor/dattorro-reverb.js'); plateNode = new AudioWorkletNode(ctx, 'DattorroReverb', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] }); } catch (e) { plateNode = null; }
    let physNode = null;
    try { await ctx.audioWorklet.addModule('js/vendor/physical-models.js'); physNode = new AudioWorkletNode(ctx, 'SvaraPhysical', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2] }); } catch (e) { physNode = null; }
    this.ctx = ctx;

    this.master = ctx.createGain(); this.master.gain.value = 0.9;
    this.pauseGain = ctx.createGain(); this.pauseGain.gain.setValueAtTime(0, ctx.currentTime); this.pauseGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 5);     // the app opens softly
    this.fade = ctx.createGain(); this.fade.gain.value = 1;
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -14; this.comp.knee.value = 18; this.comp.ratio.value = 5; this.comp.attack.value = 0.01; this.comp.release.value = 0.3;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 1024;
    this.master.connect(this.pauseGain); this.pauseGain.connect(this.fade); this.fade.connect(this.comp); this.comp.connect(this.analyser); this.comp.connect(ctx.destination);
    this._tbuf = new Float32Array(this.analyser.fftSize);

    // reverb: decaying stereo noise, gently darkened (connected dynamically so only one reverb computes at a time)
    const rl = Math.floor(sr * 3.6), ir = ctx.createBuffer(2, rl, sr);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c); let lp = 0;
      for (let i = 0; i < rl; i++) { lp += (rnd(-1, 1) - lp) * 0.38; d[i] = lp * Math.pow(1 - i / rl, 2.6); }
    }
    this.verbIn = ctx.createGain();                                   // everything that wants room sends here
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    this.verbGain = ctx.createGain(); this.verbGain.gain.value = this.reverbMix;
    this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    this.plate = plateNode; this.plateGain = ctx.createGain(); this.plateGain.gain.value = 0;
    if (plateNode) {                                                  // a Dattorro plate: smooth, long and soft
      const P = (n, v) => { plateNode.parameters.get(n).value = v; };
      P('dry', 0); P('wet', 1); P('decay', 0.8); P('damping', 0.3); P('bandwidth', 0.92); P('excursionDepth', 0.35); P('preDelay', Math.round(0.03 * sr));
      plateNode.connect(this.plateGain); this.plateGain.connect(this.master);
    }
    this._verbWired = null;
    this.reverbKind = plateNode && this._wantPlate !== false ? 1 : 0;   // 1 plate, 0 classic
    this._applyVerb();

    // music bus: post-fader reverb send so Music volume = 0 genuinely silences reverb bleed
    this.musicLP = ctx.createBiquadFilter(); this.musicLP.type = 'lowpass'; this.musicLP.frequency.value = SOFT_TOP; this.musicLP.Q.value = 0.3;
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = this.volume;
    this.musicXfade = ctx.createGain(); this.musicXfade.gain.value = 1;
    this.styleTrim = ctx.createGain(); this.styleTrim.gain.value = STYLE_TRIM[this.style] || 1;
    this.musicLP.connect(this.musicXfade); this.musicXfade.connect(this.styleTrim); this.styleTrim.connect(this.musicGain);
    // music and ambience meet here, so that both can circle the listener when that is chosen
    this.around = ctx.createGain(); this.aroundDry = ctx.createGain(); this.musicGain.connect(this.around); this.around.connect(this.aroundDry); this.aroundDry.connect(this.master);
    this.physNode = physNode;
    if (physNode) { physNode.connect(this.musicLP); }
    this.musicSend = ctx.createGain(); this.musicSend.gain.value = 0.55;
    this.musicGain.connect(this.musicSend); this.musicSend.connect(this.verbIn);

    // dedicated ambience bus: bypasses musicLP & musicGain so >4.2 kHz HRTF pinna cues and sand sparkle stay intact
    // inline ambLP sits transparently at 18 kHz until Breath Guide activates the Eyes-Closed Living Breath filter (1.8 kHz <-> 3.6 kHz)
    this.ambBus = ctx.createGain(); this.ambBus.gain.value = 1;
    this.ambLP = ctx.createBiquadFilter(); this.ambLP.type = 'lowpass'; this.ambLP.frequency.value = 18000; this.ambLP.Q.value = 0.45;
    this.ambBus.connect(this.ambLP);
    this.ambLP.connect(this.around);
    this.ambSend = ctx.createGain(); this.ambSend.gain.value = 0.12;
    this.ambLP.connect(this.ambSend); this.ambSend.connect(this.verbIn);

    this._buildDrone();
    this._buildOm();
    this._buildBeds(sr);
    this._placeBeds();
    this._applyCircle();

    this._timer = setInterval(() => this._schedule(), 25);
    // recording tap
    this.recDest = ctx.createMediaStreamDestination();
    this.recGain = ctx.createGain(); this.comp.connect(this.recGain); this.recGain.connect(this.recDest);
    this.setFrequency(this.freq, true);
    if (this.omLevel > 0) this.setOm(this.omLevel);
  }

  async setPaused(on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (on) {
      const now = this.pauseGain.gain.value;
      this.pauseGain.gain.cancelScheduledValues(t); this.pauseGain.gain.setValueAtTime(now, t);
      this.pauseGain.gain.setTargetAtTime(0, t, 0.35);
      clearTimeout(this._suspTO);
      this._suspTO = setTimeout(() => { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }, 1900);
    } else {
      clearTimeout(this._suspTO);
      await this.ensureRunning();
      const t2 = this.ctx.currentTime;
      const from = this.pauseGain.gain.value;
      this.pauseGain.gain.cancelScheduledValues(t2); this.pauseGain.gain.setValueAtTime(from, t2);
      this.pauseGain.gain.linearRampToValueAtTime(1, t2 + 2.5);
    }
  }

  /* -------------------------------------------------------------- drone */
  _buildDrone() {
    const ctx = this.ctx;
    this.droneOut = ctx.createGain(); this.droneOut.gain.value = 0;
    this.droneMod = ctx.createGain(); this.droneMod.gain.value = 1;
    this.droneLP = ctx.createBiquadFilter(); this.droneLP.type = 'lowpass'; this.droneLP.frequency.value = 9000;
    this.merger = ctx.createChannelMerger(2);
    this.merger.connect(this.droneLP); this.droneLP.connect(this.droneMod); this.droneMod.connect(this.droneOut);
    this.droneOut.connect(this.master);
    this.droneSend = ctx.createGain(); this.droneSend.gain.value = this.reverbMix; this.droneOut.connect(this.droneSend); this.droneSend.connect(this.verbIn);
    // partial oscillators: per partial one L and one R oscillator (binaural offset applied only to fundamental <= 300 Hz)
    const ratios = [1, 2, 3, 2.756, 5.404, 0.5];       // the last is a soft octave below, under the higher tones
    this.dp = ratios.map((r) => {
      const gL = ctx.createGain(), gR = ctx.createGain();
      const oL = ctx.createOscillator(), oR = ctx.createOscillator();
      oL.type = oR.type = 'sine';
      oL.connect(gL); oR.connect(gR); gL.connect(this.merger, 0, 0); gR.connect(this.merger, 0, 1);
      oL.start(); oR.start();
      return { r, oL, oR, gL, gR };
    });
    // slow shimmer on dedicated unity-gain droneMod node (never leaks when droneOut = 0, never overmodulates negative)
    this.lfo = ctx.createOscillator(); this.lfo.frequency.value = 0.13;
    this.lfoG = ctx.createGain(); this.lfoG.gain.value = 0.14;
    this.lfo.connect(this.lfoG); this.lfoG.connect(this.droneMod.gain); this.lfo.start();
    this.setTimbre(this.timbre);
  }

  /* Optional subtle "OM" vocal formant sub-layer (A -> U -> M slow morph at folded root 65..130 Hz) */
  _buildOm() {
    const ctx = this.ctx;
    this.omOut = ctx.createGain(); this.omOut.gain.value = 0;
    this.omOut.connect(this.master);
    this.omSend = ctx.createGain(); this.omSend.gain.value = 0.35;
    this.omOut.connect(this.omSend); this.omSend.connect(this.verbIn);
    const mix = ctx.createGain(); mix.gain.value = 0.24;
    this.omOscs = [-5, 0, 6].map((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110; o.detune.value = det;
      o.connect(mix); o.start(); return o;
    });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 950; lp.Q.value = 0.5;
    mix.connect(lp);
    this.omF = [380, 760].map((f, idx) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = idx ? 6 : 4.5;
      const g = ctx.createGain(); g.gain.value = idx ? 0.55 : 0.9;
      lp.connect(bp); bp.connect(g); g.connect(this.omOut);
      return bp;
    });
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 260;
    const wg = ctx.createGain(); wg.gain.value = 0.85;
    lp.connect(warm); warm.connect(wg); wg.connect(this.omOut);
    // slow A -> U -> M vowel drift (~22 s period)
    const mf = ctx.createOscillator(); mf.frequency.value = 0.045;
    const mg1 = ctx.createGain(); mg1.gain.value = 160;
    const mg2 = ctx.createGain(); mg2.gain.value = 220;
    mf.connect(mg1); mg1.connect(this.omF[0].frequency);
    mf.connect(mg2); mg2.connect(this.omF[1].frequency);
    mf.start();
  }
  setOm(v) {
    this.omLevel = clamp(v, 0, 1);
    if (!this.ctx || !this.omOut) return;
    this.omOut.gain.setTargetAtTime(this.muted ? 0 : this.omLevel * 0.14, this.ctx.currentTime, 0.35);
  }

  setTimbre(i) {
    this.timbre = i;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this._voice();
    this.droneLP.frequency.setTargetAtTime(i === 1 ? 1800 : 9000, t, 0.1);
  }

  // How much of each partial: the upper ones thin out as the tone rises, and from about 420 Hz a soft octave
  // below fills in, so a high chakra tone stays round instead of piercing. The pure sine is left pure.
  _voice() {
    if (!this.dp) return;
    const t = this.ctx.currentTime, f = this.freq || 396;
    const table = [
      [1, 0.22, 0.10, 0, 0],            // crystal: pure with a touch of octave and twelfth
      [1, 0.38, 0.18, 0, 0],            // felt: warmer
      [1, 0.12, 0.05, 0.34, 0.16],      // bronze bell: inharmonic partials
      [1, 0, 0, 0, 0],                  // pure sine
    ][this.timbre];
    const soft = Math.min(1, 300 / f), under = this.timbre === 3 ? 0 : clamp((f - 420) / 100, 0, 1) * 0.75;
    const mix = [table[0], table[1] * soft, table[2] * soft, table[3] * soft, table[4] * soft, under];
    this.dp.forEach((p, k) => { p.gL.gain.setTargetAtTime(mix[k] * 0.5, t, 0.08); p.gR.gain.setTargetAtTime(mix[k] * 0.5, t, 0.08); });
  }

  // Where an oscillator's pitch is right now (kept by us: not every browser reports it during a glide)
  _hzNow(p, t) {
    const g = p._g; if (!g) return p.value;
    if (g.dur) { const k = clamp((t - g.t0) / g.dur, 0, 1); return g.from * Math.pow(g.to / g.from, k * k * (3 - 2 * k)); }
    return g.to + (g.from - g.to) * Math.exp(-(t - g.t0) / g.tau);
  }
  // Move one pitch. Over a second or more it follows a gentle S-curve: barely moving at first and at the end.
  _tune(p, to, glide, t, instant) {
    const g = p._g;
    if (!instant && g && g.dur && g.to === to && t < g.t0 + g.dur) return;      // already on its way there
    const from = this._hzNow(p, t);
    p.cancelScheduledValues(t);
    if (instant) { p.setValueAtTime(to, t); p._g = { from: to, to, t0: t, tau: 1 }; return; }
    if (glide >= 1) {
      const c = new Float32Array(128);
      for (let i = 0; i < c.length; i++) { const k = i / (c.length - 1); c[i] = from * Math.pow(to / from, k * k * (3 - 2 * k)); }
      try { p.setValueCurveAtTime(c, t, glide); p._g = { from, to, t0: t, dur: glide }; return; } catch (e) { /* fall through */ }
    }
    const tau = glide >= 1 ? glide / 4 : glide;
    p.setValueAtTime(from, t); p.setTargetAtTime(to, t, tau); p._g = { from, to, t0: t, tau };
  }

  setFrequency(hz, instant, glide = 0.05) {
    this.freq = hz;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const tau = Math.max(0.02, glide || 0.05);
    this._voice(); this._applyDroneLevel();
    // keep binaural offset psychoacoustically valid: apply only to fundamental (folded <= 300 Hz when active)
    this.dp.forEach((p, idx) => {
      let f = hz * p.r;
      const b = (idx === 0 && this.beat > 0) ? this.beat : 0;
      if (b > 0) { while (f > 300) f /= 2; }
      this._tune(p.oL.frequency, f - b * 0.5, tau, t, instant);
      this._tune(p.oR.frequency, f + b * 0.5, tau, t, instant);
    });
    if (this.omOscs) {
      let omHz = hz; while (omHz > 130) omHz /= 2; while (omHz < 65) omHz *= 2;
      this.omOscs.forEach((o) => this._tune(o.frequency, omHz, Math.max(0.15, tau), t, false));
    }
    // reduce mono-summing reverb send on binaural drone so reverb doesn't turn it into a monaural beat
    if (this.droneSend) this.droneSend.gain.setTargetAtTime(this.beat > 0 ? this.reverbMix * 0.18 : this.reverbMix, t, 0.1);
  }
  setBeat(hz) { if (hz > 0 && !this.binauralOK) hz = 0;       // a binaural beat only after the user has agreed to the safety notice
    this.beat = hz; this.setFrequency(this.freq, false); }

  /* -------------------------------------------------------------- Focus: binaural beats on a chakra-tuned carrier
     Two pure tones, carrier - beat/2 in the left ear and carrier + beat/2 in the right; the brain hears the difference
     as a slow beat. On speakers both tones go to both sides instead (monaural beat), or soft raised-cosine isochronic pulses.
     The beat can glide (Meditate, Sleep): from `from` to `to` over `ramp` seconds, and it keeps gliding through retunes. */
  _buildFocus() {
    const ctx = this.ctx;
    this.focusOut = ctx.createGain(); this.focusOut.gain.value = 0; this.focusOut.connect(this.master);
    this.focusIsoG = ctx.createGain(); this.focusIsoG.gain.value = 1; this.focusIsoG.connect(this.focusOut);
    this.fIsoOsc = ctx.createOscillator(); this.fIsoOsc.type = 'sine'; this.fIsoOsc.frequency.value = 10;
    this.fIsoDepth = ctx.createGain(); this.fIsoDepth.gain.value = 0;
    this.fIsoOsc.connect(this.fIsoDepth); this.fIsoDepth.connect(this.focusIsoG.gain);
    this.fIsoOsc.start();
    const m = ctx.createChannelMerger(2); m.connect(this.focusIsoG);
    this.fL = ctx.createOscillator(); this.fR = ctx.createOscillator(); this.fL.type = this.fR.type = 'sine';
    this.fL.frequency.value = 200; this.fR.frequency.value = 200;
    const g = () => ctx.createGain();
    this.fLL = g(); this.fLR = g(); this.fRR = g(); this.fRL = g();
    this.fL.connect(this.fLL); this.fLL.connect(m, 0, 0); this.fL.connect(this.fLR); this.fLR.connect(m, 0, 1);
    this.fR.connect(this.fRR); this.fRR.connect(m, 0, 1); this.fR.connect(this.fRL); this.fRL.connect(m, 0, 0);
    this.fL.start(); this.fR.start();
    this.focusSpeakers(this.fSpk || false);
    this.focusIso(this.fIso || false);
  }
  focusSpeakers(on) {
    this.fSpk = !!on; if (!this.fL) return;
    const t = this.ctx.currentTime, same = on ? 0.5 : 1, cross = on ? 0.5 : 0;
    [this.fLL, this.fRR].forEach((x) => x.gain.setTargetAtTime(same, t, 0.05));
    [this.fLR, this.fRL].forEach((x) => x.gain.setTargetAtTime(cross, t, 0.05));
  }
  focusIso(on) {
    this.fIso = !!on; if (!this.focusIsoG) return;
    const t = this.ctx.currentTime;
    this.focusIsoG.gain.setTargetAtTime(on ? 0.62 : 1, t, 0.08);
    this.fIsoDepth.gain.setTargetAtTime(on ? 0.36 : 0, t, 0.08);
    if (this._f) this._focusSchedule(this._f.carrier);
  }
  focusBeatNow() {
    const f = this._f; if (!f || !this.ctx) return 0;
    const el = Math.max(0, this.ctx.currentTime - f.t0);
    if (f.contour && f.contour.length >= 2 && f.total > 0) {
      const p = clamp(el / f.total, 0, 1);
      for (let i = 1; i < f.contour.length; i++) {
        const [p0, h0] = f.contour[i - 1], [p1, h1] = f.contour[i];
        if (p <= p1 || i === f.contour.length - 1) {
          const u = p1 > p0 ? clamp((p - p0) / (p1 - p0), 0, 1) : 1;
          return h0 + (h1 - h0) * u;
        }
      }
      return f.contour[f.contour.length - 1][1];
    }
    const k = f.ramp > 0 ? Math.min(1, Math.max(0, el / f.ramp)) : 1;
    return f.from + (f.to - f.from) * k;
  }
  _focusSchedule(carrier) {
    const f = this._f, t = this.ctx.currentTime, now = this.focusBeatNow();
    const sep = this.fIso ? 0 : 1;
    const scheduleTrack = (param, fn) => {
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
      param.linearRampToValueAtTime(fn(now), t + 0.6);           // a soft retune, never a jump
      if (f.contour && f.contour.length >= 2 && f.total > 0) {
        for (let i = 0; i < f.contour.length; i++) {
          const [pf, hz] = f.contour[i];
          const wt = f.t0 + pf * f.total;
          if (wt > t + 0.65) param.linearRampToValueAtTime(fn(hz), wt);
        }
      } else {
        const end = f.t0 + f.ramp;
        if (end > t + 0.6) param.linearRampToValueAtTime(fn(f.to), end);
      }
    };
    scheduleTrack(this.fL.frequency, (b) => carrier - 0.5 * sep * b);
    scheduleTrack(this.fR.frequency, (b) => carrier + 0.5 * sep * b);
    if (this.fIsoOsc) scheduleTrack(this.fIsoOsc.frequency, (b) => Math.max(0.5, b));
  }
  focusStart(carrier, from, to, ramp, level, contour = null, total = 0) {
    if (!this.binauralOK) return;
    if (!this.ctx) return;
    if (!this.fL) this._buildFocus();
    const initHz = contour && contour.length ? contour[0][1] : from;
    this._f = { carrier, from: initHz, to, ramp: Math.max(0, ramp), t0: this.ctx.currentTime, contour, total: Math.max(0, total) };
    const t = this.ctx.currentTime;
    const sep = this.fIso ? 0 : 1;
    for (const [o, s] of [[this.fL, -0.5 * sep], [this.fR, 0.5 * sep]]) { o.frequency.cancelScheduledValues(t); o.frequency.value = carrier + s * initHz; }
    this._focusSchedule(carrier);
    this.focusLevel(level, 6);
  }
  focusRetune(carrier) { if (this._f && this.fL) { this._f.carrier = carrier; this._focusSchedule(carrier); } }
  focusLevel(v, secs = 2) { if (this.focusOut) this.focusOut.gain.setTargetAtTime(Math.max(0, v) * 0.16, this.ctx.currentTime, Math.max(0.05, secs / 3)); }
  focusStop(secs = 4) { this.focusLevel(0, secs); this._f = null; }
  // Completely dry left/right ear check straight to master (no reverb bleed to the opposite ear)
  playDryEarTest(pan = -1) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime + 0.01;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 392;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.18, t + 0.02); e.gain.setTargetAtTime(0, t + 0.02, 0.35);
    const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1);
    o.connect(e); e.connect(p); p.connect(this.master);
    o.start(t); o.stop(t + 1.5);
    setTimeout(() => { try { p.disconnect(); } catch (err) { /* gone */ } }, 1700);
  }

  _applyDroneLevel() {
    if (!this.ctx) return;
    const mix = this.style > 0 ? this.droneBed * 0.55 : 1;
    const high = this.freq > 300 ? Math.pow(300 / this.freq, 0.7) : 1;      // even loudness from the lowest tone to the highest
    const target = this.muted ? 0 : this.amp * 0.22 * mix * high;
    if (Math.abs(target - this._lastDroneTarget) < 0.0005) return;
    this._lastDroneTarget = target;
    this.droneOut.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }
  setAmp(a) { this.amp = a; this._applyDroneLevel(); }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.25); this.setOm(this.omLevel); }
  setReverb(v) { this.reverbMix = v; if (this.ctx) { this.droneSend.gain.setTargetAtTime(this.beat > 0 ? v * 0.18 : v, this.ctx.currentTime, 0.1); this._applyVerb(); } }
  setReverbKind(k) { this._wantPlate = !!k; this.reverbKind = k; if (this.ctx) this._applyVerb(); }          // 0 classic, 1 plate
  _applyVerb() {
    const t = this.ctx.currentTime, usePlate = !!this.plate && this.reverbKind === 1;
    const want = usePlate ? 'plate' : 'classic';
    if (this._verbWired !== want) {
      try { this.verbIn.disconnect(); } catch (e) { /* first wire */ }
      this.verbIn.connect(usePlate ? this.plate : this.verb);
      this._verbWired = want;
    }
    this.verbGain.gain.setTargetAtTime(usePlate ? 0 : this.reverbMix, t, 0.15);
    this.plateGain.gain.setTargetAtTime(usePlate ? this.reverbMix * PLATE_LEVEL : 0, t, 0.15);
  }
  /* Native Web Audio HRTF spatialisation: places ambience around the head with smooth AudioParam ramping
     and zero external CSP risk. Routed through ambBus (not musicLP) so >4.2 kHz pinna cues stay intact. */
  _placeBeds() {
    const ctx = this.ctx;
    this._spat = [];
    this.spatialOn = !!this._wantSpatial && typeof ctx.createPanner === 'function';
    if (ctx.listener && ctx.listener.positionX) {
      try {
        ctx.listener.positionX.value = 0; ctx.listener.positionY.value = 0; ctx.listener.positionZ.value = 0;
        ctx.listener.forwardX.value = 0; ctx.listener.forwardY.value = 0; ctx.listener.forwardZ.value = -1;
        ctx.listener.upX.value = 0; ctx.listener.upY.value = 1; ctx.listener.upZ.value = 0;
      } catch (e) { /* older Safari fallback */ }
    }
    // [bed gain, x, y, z, drift x, drift z, drift speed rad/s]
    [[this.rainG, 0, 2.4, -0.6, 0.6, 0.4, 0.05], [this.softG, 0, 2.4, -0.6, 0.6, 0.4, 0.04],
     [this.windG, 0, 0.3, -1.2, 2.8, 2.2, 0.035], [this.sandG, 0, -1.1, -1.4, 0.8, 0.3, 0.06],
     [this.flowG, 1.1, -0.8, -1.4, 0.8, 0.3, 0.05], [this.oceanG, 0, 0, -2.6, 2.0, 0.5, 0.045],
     [this.streamG, -1.7, -0.5, -1.2, 0.5, 0.4, 0.05]].forEach(([g, x, y, z, dx, dz, sp]) => {
      if (!g) return;
      const panner = ctx.createPanner();
      panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse';
      panner.refDistance = 1; panner.maxDistance = 20; panner.rolloffFactor = 0.25;
      panner.positionX ? (panner.positionX.value = x, panner.positionY.value = y, panner.positionZ.value = z) : panner.setPosition(x, y, z);
      panner.connect(this.ambBus);
      this._spat.push({ g, panner, x, y, z, dx, dz, sp, ph: rnd(0, 6.28) });
      try { g.disconnect(); } catch (e) { /* ok */ }
      g.connect(this.spatialOn ? panner : this.ambBus);
    });
    if (this.ambSend) this.ambSend.gain.setTargetAtTime(this.spatialOn ? 0.04 : 0.14, ctx.currentTime, 0.2);
    this._spatT = setInterval(() => {
      if (!this.spatialOn || document.hidden || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      this._spat.forEach((b) => {
        if (b.g.gain.value < 0.002) return;
        b.ph += b.sp * 0.24;
        const nx = b.x + b.dx * Math.sin(b.ph), nz = b.z + b.dz * Math.cos(b.ph);
        if (b.panner.positionX) { b.panner.positionX.setTargetAtTime(nx, t, 0.18); b.panner.positionZ.setTargetAtTime(nz, t, 0.18); }
        else b.panner.setPosition(nx, b.y, nz);
      });
    }, 240);
  }
  // 0 off, 1 the ambience drifts gently around you, 2 everything but the steady tone makes a slow full circle
  setSpatial(mode) {
    const m = Number(mode) || 0, on = m === 1;
    this._wantSpatial = on; this._wantCircle = m === 2;
    this._applyCircle();
    if (!this._spat || !this._spat.length || on === this.spatialOn) return;
    this.spatialOn = on;
    const t = this.ctx.currentTime;
    this.ambBus.gain.setTargetAtTime(0.0001, t, 0.1);
    setTimeout(() => {
      this._spat.forEach((b) => { try { b.g.disconnect(); } catch (e) { /* ok */ } b.g.connect(on ? b.panner : this.ambBus); });
      if (this.ambSend) this.ambSend.gain.setTargetAtTime(on ? 0.04 : 0.14, this.ctx.currentTime, 0.2);
      this.ambBus.gain.setTargetAtTime(1, this.ctx.currentTime, 0.4);
    }, 450);
  }
  _applyCircle() {
    const ctx = this.ctx; if (!ctx || !this.around) return;
    const want = !!this._wantCircle && typeof ctx.createPanner === 'function';
    if (want && !this._circle) {
      const pan = ctx.createPanner(); if (!pan.positionX) return;
      pan.panningModel = 'HRTF'; pan.rolloffFactor = 0;
      const wet = ctx.createGain(); wet.gain.value = 0;
      const sway = ctx.createStereoPanner();     // adds a clear left-to-right travel to the sense of front and back
      this.around.connect(pan); pan.connect(sway); sway.connect(wet); wet.connect(this.master);
      // driven on the audio clock, so it stays smooth with the screen off. One turn takes 40 seconds, starting in front.
      const spin = (param, re, size) => {
        const o = ctx.createOscillator(); o.setPeriodicWave(ctx.createPeriodicWave(new Float32Array([0, re]), new Float32Array([0, 1 - re])));
        o.frequency.value = 1 / 40; const g = ctx.createGain(); g.gain.value = size; o.connect(g); g.connect(param); return o;
      };
      const osc = [spin(pan.positionX, 0, 2), spin(pan.positionZ, 1, -2), spin(sway.pan, 0, 0.45)], t0 = ctx.currentTime + 0.05;
      osc.forEach((o) => o.start(t0));
      this._circle = { pan, wet, osc };
    }
    if (!this._circle) return;
    clearTimeout(this._circleTO);
    const t = ctx.currentTime;
    this._circle.wet.gain.setTargetAtTime(want ? 1 : 0, t, 1);
    this.aroundDry.gain.setTargetAtTime(want ? 0.08 : 1, t, 1);
    if (!want) this._circleTO = setTimeout(() => {
      const c = this._circle; if (!c || this._wantCircle) return;
      this._circle = null; c.osc.forEach((o) => o.stop());
      try { this.around.disconnect(c.pan); c.wet.disconnect(); } catch (e) { /* already gone */ }
    }, 7000);
  }
  _cosineCurve(from, to, n = 48) {
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = 0.5 - 0.5 * Math.cos(Math.PI * (i / (n - 1)));
      out[i] = from + (to - from) * k;
    }
    return out;
  }
  // Velvet crossfade. Your own taps: 1.5 s out, a breath, 3 s in, and the tone glides over 6 s.
  // When the app changes by itself (opts.slow): 10 s out, 12 s in, the old music keeps playing while it fades,
  // it only dips to a whisper, and the tone glides once across the whole change (opts.toHz).
  crossfadeMusic(fn, opts = {}) {
    if (!this.ctx || !this.musicXfade || !this.ready) { fn(); return; }
    const slow = !!opts.slow;
    const fadeOut = opts.fadeOut ?? 1.5;
    const hold = opts.hold ?? 0.35;
    const fadeIn = (opts.fadeIn ?? 1.5) * (slow ? 1 : 2);
    const floor = slow ? 0.12 : 0.0005;
    const gen = (this._xfGen = (this._xfGen || 0) + 1);
    clearTimeout(this._xfTO); clearTimeout(this._xfHushTO);
    this._transitioning = !slow;                     // a quick change stops new notes at once
    this._slowPending = slow;
    const g = this.musicXfade.gain, t = this.ctx.currentTime;
    const cur = clamp(g.value, 0.0005, 1);
    const effOut = Math.max(0.18, fadeOut * cur);
    try {
      g.cancelScheduledValues(t);
      g.setValueAtTime(cur, t);
      g.setValueCurveAtTime(this._cosineCurve(cur, floor), t, effOut);
    } catch (e) {
      g.setTargetAtTime(floor, t, effOut / 3.5);
    }
    const was = this.freq;
    if (slow) {
      this._xfHushTO = setTimeout(() => { if (gen === this._xfGen) this._transitioning = true; }, Math.max(0, effOut - 2) * 1000);
      if (opts.toHz) this.setFrequency(opts.toHz, false, effOut + hold + fadeIn);
    }
    this._xfTO = setTimeout(() => {
      if (gen !== this._xfGen) return;
      clearTimeout(this._xfHushTO);
      this._slowPending = false;
      const t2 = this.ctx.currentTime;
      if (!opts.guard || opts.guard()) {
        this._xfGlide = slow ? fadeIn : 6;
        this._slow = slow; if (slow) this._slowUntil = t2 + fadeIn;
        try { fn(); } finally { this._xfGlide = 0; this._slow = false; }
      } else if (opts.toHz && this.freq === opts.toHz) this.setFrequency(was, false, 6);   // called off: go back
      this._transitioning = false;
      this._next = t2 + 0.06;
      try {
        g.cancelScheduledValues(t2);
        g.setValueAtTime(floor, t2);
        g.setValueCurveAtTime(this._cosineCurve(floor, 1.0), t2, fadeIn);
      } catch (e) {
        g.setTargetAtTime(1.0, t2, fadeIn / 3.5);
      }
    }, Math.round((effOut + hold) * 1000));
  }
  // You chose a tone while the app was part-way through changing by itself: your choice wins, the change is dropped
  dropSlowChange() {
    if (!this._slowPending) return;
    this._slowPending = false;
    this._xfGen++; clearTimeout(this._xfTO); clearTimeout(this._xfHushTO);
    const g = this.musicXfade.gain, t = this.ctx.currentTime, cur = clamp(g.value, 0.0005, 1);
    g.cancelScheduledValues(t); g.setValueAtTime(cur, t); g.linearRampToValueAtTime(1, t + 2);
    if (this._transitioning) { this._transitioning = false; this._next = t + 0.06; }
  }
  _applyMusicFilter() {
    if (!this.ctx || !this.musicLP) return;
    const t = this.ctx.currentTime;
    if (this._breathActive) {
      // Eyes-Closed "Living Breath" Acoustic Filter: breathe BOTH ambient pad (musicLP) and rain/nature bed (ambLP)
      // smoothly across 1.8 kHz (exhale stillness) <-> 3.6 kHz (inhale bloom) so you can meditate with eyes closed
      const breathHz = 1800 * Math.pow(2, clamp(this._breathRaw || 0, 0, 1));
      if (Math.abs(breathHz - (this._lastLP || 0)) >= 10) {
        this._lastLP = breathHz;
        this.musicLP.frequency.setTargetAtTime(breathHz, t, 0.16);
      }
      if (this.ambLP && Math.abs(breathHz - (this._lastAmbLP || 0)) >= 10) {
        this._lastAmbLP = breathHz;
        this.ambLP.frequency.setTargetAtTime(breathHz, t, 0.16);
      }
      return;
    }
    const base = this.hushed ? Math.min(2600, this._circadianTop) : this._circadianTop;
    const hz = clamp(base, 1400, 5200);
    if (Math.abs(hz - (this._lastLP || 0)) >= 18) {
      this._lastLP = hz;
      this.musicLP.frequency.setTargetAtTime(hz, t, 0.25);
    }
    if (this.ambLP && Math.abs(18000 - (this._lastAmbLP || 0)) >= 50) {
      this._lastAmbLP = 18000;
      this.ambLP.frequency.setTargetAtTime(18000, t, 0.32);
    }
  }
  setCircadianTop(hz) { this._circadianTop = clamp(hz, 2200, 4400); this._applyMusicFilter(); }
  setBreathSwell(lvl, active = false) {
    this._breathActive = !!active;
    this._breathRaw = clamp(lvl, 0, 1);
    this._breathBoost = this._breathRaw - 0.5;
    this._applyMusicFilter();
  }
  // The zen bell, the same voice as the one in Icon Dance: a soft strike, a bright ring and a long fading hum,
  // seven partials with slightly detuned pairs for the slow shimmer of real bronze.
  playZenBell(vol = 0.8) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.ctx.resume().catch(() => {});
    const ctx = this.ctx, t0 = ctx.currentTime + 0.03, base = 392;
    const P = [[0.5, 0.35, 5.5, 0], [1.0, 1.0, 4.8, 0.6], [2.0, 0.55, 3.4, 0.9], [2.41, 0.28, 2.6, 1.1], [3.02, 0.22, 2.0, 0], [4.18, 0.12, 1.3, 0], [5.43, 0.07, 0.8, 0]];
    const total = P.reduce((s, q) => s + q[1], 0), norm = total * 0.62 * 1.6;
    const secs = Math.max(...P.filter((q) => q[1] > total * 0.001).map((q) => q[2] * Math.log(q[1] / (total * 0.001)))) + 0.5;
    const out = ctx.createGain(); out.gain.value = Math.max(0.05, Math.min(1, vol)) * 0.3; out.connect(this.master);
    P.forEach(([r, amp, dec, dt]) => {
      (dt ? [[base * r, amp], [base * r + dt, amp * 0.6]] : [[base * r, amp]]).forEach(([f, am]) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(am / norm, t0 + 0.004); g.gain.setTargetAtTime(0, t0 + 0.004, dec);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + secs);
      });
    });
    setTimeout(() => { try { out.disconnect(); } catch (e) { /* already gone */ } }, (secs + 1) * 1000);
  }
  setVolume(v) { this.volume = v; if (this.ctx) this.musicGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }
  setHush(on) { this.hushed = on; this._applyMusicFilter(); }
  setDroneBed(v) { this.droneBed = v; this._applyDroneLevel(); }
  setFade(g, tc = 0.2) { if (this.ctx) this.fade.gain.setTargetAtTime(g, this.ctx.currentTime, tc); }

  strike() {
    if (!this.ctx) return;
    this._applyDroneLevel();
    this.playNote(this.freq > 700 ? this.freq / 2 : this.freq, 0.9, 0, 0, true);
  }

  /* -------------------------------------------------------------- notes */
  setIntonation(mode) {
    this.intonation = clamp(Math.round(mode || 0), 0, 2);
    this.just = this.intonation > 0;
  }
  setHorizonFig(fig) {
    if (this.horizonFig === fig) return;
    this.horizonFig = fig || 0;
    this._hzAt = {};
  }
  rootHz() { return this.refA * Math.pow(2, (60 + this.keyIdx - 69) / 12); }
  _ratioForSemi(semi) {
    const mode = this.intonation || (this.just ? 1 : 0);
    if (mode === 1 && Number.isInteger(semi)) return JUST[((semi % 12) + 12) % 12];
    if (mode === 2 && Number.isInteger(semi)) return SHRUTI[((semi % 12) + 12) % 12];
    return Math.pow(2, semi / 12);
  }
  scaleHz(degree, octave = 0) {
    const sc = SCALES[this.scaleIdx];
    if (sc.hz) {
      const n = sc.hz.length; const o = Math.floor(degree / n); const i = ((degree % n) + n) % n;
      return sc.hz[i] * Math.pow(2, o + octave - 1);
    }
    const n = sc.steps.length; const o = Math.floor(degree / n); const i = ((degree % n) + n) % n;
    const semi = sc.steps[i];
    const root = this.rootHz();
    return root * this._ratioForSemi(semi) * Math.pow(2, o + octave);
  }

  playNote(hz, vel = 0.7, inst = -1, pan = 0, silentVisual = false, when = 0) {
    const ctx = this.ctx; if (!ctx) return;
    if (this._activeVoices > 36 && vel < 0.5) return;     // soft polyphony ceiling to prevent mobile CPU overload
    this._activeVoices++;
    if (inst < 0) inst = this.instrument;
    const shownHz = hz;
    while (hz > 740) hz /= 2;               // keep every note in a warm register without breaking mid-phrase arcs
    const t = Math.max(when || 0, ctx.currentTime + 0.005);
    const out = ctx.createGain(); out.gain.value = 1;
    const pn = ctx.createStereoPanner(); pn.pan.value = clamp(pan, -1, 1);
    out.connect(pn); pn.connect(this.musicLP);
    const kinds = ['bowl', 'handpan', 'kalimba', 'chime', 'pad', 'musicbox', 'harp', 'piano', 'swell', 'tanpura', 'gamelan', 'gong', 'chant', 'flute', 'oud', 'brass', 'epiano', 'phys_cello', 'phys_bowl', 'phys_tube'];
    const kind = kinds[inst] || 'bowl';
    let life = 3;
    if (kind === 'phys_cello' || kind === 'phys_bowl' || kind === 'phys_tube') {
      const mode = kind === 'phys_cello' ? 0 : kind === 'phys_bowl' ? 1 : 2;
      const dur = kind === 'phys_bowl' ? 6.8 : kind === 'phys_cello' ? 5.2 : 4.2;
      if (this.physNode) {
        this.physNode.port.postMessage({ cmd: 'note', mode, hz, vel: vel * 0.9, pan, dur });
        life = dur + 1.5;
      } else {
        life = mode === 1 ? this._swell(out, hz, vel, t) : mode === 0 ? this._brass(out, hz, vel, t) : this._flute(out, hz, vel, t);
      }
    } else if (kind === 'pad') {
      life = this._pad(out, hz, vel, t);
    } else if (kind === 'swell') {
      life = this._swell(out, hz, vel, t);
    } else if (kind === 'chant') {
      life = this._chant(out, hz, vel, t);
    } else if (kind === 'flute') {
      life = this._flute(out, hz, vel, t);
    } else if (kind === 'brass') {
      life = this._brass(out, hz, vel, t);
    } else if (kind === 'epiano') {
      life = this._epiano(out, hz, vel, t);
    } else {
      const d = PARTIALS[kind];
      let longest = 0;
      d.p.forEach(([ratio, g, dec], idx) => {
        const f = hz * ratio; if (f > 2400) return;
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        if (d.det) o.detune.value = rnd(-d.det, d.det);
        const e = ctx.createGain();
        // velocity-to-brightness mapping: softer strikes stay warmer, louder strikes open upper partials
        const vScale = Math.pow(clamp(vel, 0.05, 1), 1 + 0.32 * idx);
        const peak = g * vScale * 0.34;
        e.gain.setValueAtTime(0, t);
        e.gain.linearRampToValueAtTime(peak, t + d.att);
        e.gain.setTargetAtTime(0, t + d.att, dec / 4);
        o.connect(e); e.connect(out); o.start(t); o.stop(t + d.att + dec * 1.75);
        longest = Math.max(longest, dec * 1.75);
      });
      if (d.tock) this._tock(out, t, d.tock * vel, kind === 'handpan' ? 420 : kind === 'piano' ? 700 : kind === 'harp' ? 1100 : kind === 'musicbox' ? 1300 : 1400);
      life = longest + 0.2;
    }
    setTimeout(() => { this._activeVoices = Math.max(0, this._activeVoices - 1); try { out.disconnect(); pn.disconnect(); } catch (e) { /* gone */ } }, (life + 0.5) * 1000);
    this._kick(vel);
    if (!silentVisual && this.onNote) this.onNote(shownHz, vel);
  }

  _tock(out, t, g, f) {
    const ctx = this.ctx;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2.2;
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g * 0.5, t + 0.003); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    s.connect(bp); bp.connect(e); e.connect(out); s.start(t, rnd(0, 2)); s.stop(t + 0.08);
  }

  _pad(out, hz, vel, t) {
    const ctx = this.ctx;
    const dur = 7.5, att = 1.7, rel = 3.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = clamp(hz * 3.2, 500, 3200); lp.Q.value = 0.5;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.14 * vel, t + att);
    e.gain.setValueAtTime(0.14 * vel, t + dur); e.gain.setTargetAtTime(0, t + dur, rel / 4);
    [-6, 5].forEach((c, k) => {
      const o = ctx.createOscillator(); o.type = k ? 'triangle' : 'sawtooth'; o.frequency.value = hz; o.detune.value = c;
      const g = ctx.createGain(); g.gain.value = k ? 0.7 : 0.35;
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + rel * 1.4);
    });
    const sub = ctx.createOscillator(); sub.frequency.value = hz * 0.5; const sg = ctx.createGain(); sg.gain.value = 0.35;
    sub.connect(sg); sg.connect(lp); sub.start(t); sub.stop(t + dur + rel * 1.4);
    lp.connect(e); e.connect(out);
    return dur + rel * 1.4;
  }

  // a cantor singing one long vowel: four slightly detuned voices through the formants of "ah", "oh", "oo" or "eh",
  // with a slow onset, a vibrato that arrives late, and a breath of air. Always low and soft, as in a stone chapel.
  _chant(out, hz, vel, t) {
    const ctx = this.ctx, fx = this._fx || {}; this._fx = null;
    const dur = fx.dur || 3, vowel = (fx.vowel || 0) % 4;
    while (hz > 360) hz /= 2; while (hz < 80) hz *= 2;
    const att = 0.45, rel = 1.2, total = dur + rel * 1.7;
    const F = [[690, 1080, 2450], [500, 840, 2400], [350, 720, 2400], [520, 1500, 2500]][vowel];
    const mix = ctx.createGain(); mix.gain.value = 0.3;
    const vib = ctx.createOscillator(); vib.frequency.value = 4.6 + rnd(-0.3, 0.3);
    const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + 0.6); vg.gain.linearRampToValueAtTime(6, t + 1.8);
    vib.connect(vg); vib.start(t); vib.stop(t + total + 0.2);
    [-9, -2, 5, 11].forEach((c, k) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.detune.value = c;
      vg.connect(o.detune);
      const g = ctx.createGain(); g.gain.value = k < 3 ? 0.3 : 0.18;
      o.connect(g); g.connect(mix); o.start(t); o.stop(t + total + 0.2);
    });
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(0.9 * vel, t + att);
    env.gain.setValueAtTime(0.9 * vel, t + dur); env.gain.setTargetAtTime(0, t + dur, rel / 4);
    [[F[0], 1.0, 9], [F[1], 0.62, 11], [F[2], 0.16, 13]].forEach(([f, g, q]) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(f * 0.95, t); bp.frequency.linearRampToValueAtTime(f, t + 0.6); bp.Q.value = q;
      const gg = ctx.createGain(); gg.gain.value = g * 2.2;
      mix.connect(bp); bp.connect(gg); gg.connect(env);
    });
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 420; warm.Q.value = 0.4;
    const wg = ctx.createGain(); wg.gain.value = 0.9; mix.connect(warm); warm.connect(wg); wg.connect(env);
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 1600; nb.Q.value = 0.7;
    const ng = ctx.createGain(); ng.gain.value = 0.012;
    n.connect(nb); nb.connect(ng); ng.connect(env); n.start(t, rnd(0, 1.5)); n.stop(t + total + 0.2);
    env.connect(out);
    return total + 0.3;
  }

  // a bamboo flute (the bansuri) or a reed flute (the ney): a breathy sine with a slow, late vibrato and a glide into the note
  _flute(out, hz, vel, t) {
    const ctx = this.ctx, fx = this._fx || {}; this._fx = null;
    const dur = fx.dur || 2.5, from = fx.from || hz, ney = !!fx.ney;
    const att = ney ? 0.3 : 0.22, rel = 1.0, total = dur + rel * 1.7;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(0.42 * vel, t + att);
    env.gain.setValueAtTime(0.42 * vel, t + dur); env.gain.setTargetAtTime(0, t + dur, rel / 4);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = ney ? 1800 : 2600; lp.Q.value = 0.5;
    const vib = ctx.createOscillator(); vib.frequency.value = 5.0 + rnd(-0.4, 0.4);
    const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + 0.8); vg.gain.linearRampToValueAtTime(ney ? 8 : 5, t + 2.0);
    vib.connect(vg); vib.start(t); vib.stop(t + total + 0.2);
    [[1, 1, 'sine'], [2, ney ? 0.12 : 0.16, 'sine'], [3, ney ? 0.18 : 0.05, 'triangle']].forEach(([m, g, type]) => {
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(from * m, t); o.frequency.exponentialRampToValueAtTime(hz * m, t + Math.min(0.8, dur * 0.6));
      vg.connect(o.detune);
      const og = ctx.createGain(); og.gain.value = g;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + total + 0.2);
    });
    const n = ctx.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true;
    const nb = ctx.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = hz * 2.4; nb.Q.value = 1.2;
    const ng = ctx.createGain(); ng.gain.value = ney ? 0.07 : 0.045;
    n.connect(nb); nb.connect(ng); ng.connect(lp); n.start(t, rnd(0, 1.5)); n.stop(t + total + 0.2);
    lp.connect(env); env.connect(out);
    return total + 0.3;
  }

  // an analog brass pad of the early eighties: detuned saws through a lowpass that opens slowly and then settles, a vibrato
  // that arrives late, and (for a lead) a glide in from the last note. A long release, so it blooms in the reverb.
  _brass(out, hz, vel, t) {
    const ctx = this.ctx, fx = this._fx || {}; this._fx = null;
    const dur = fx.dur || 4, lead = !!fx.lead, sub = !!fx.sub;
    let from = fx.from || hz; while (from > 660) from /= 2;
    if (from / hz > 1.6 || from / hz < 0.6) from = hz;
    const att = lead ? 0.5 : 1.6, rel = lead ? 2.2 : 3.5, total = dur + rel * 1.7;
    const lvl = (sub ? 0.075 : lead ? 0.2 : 0.1) * vel;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(lvl, t + att);
    env.gain.setValueAtTime(lvl, t + dur); env.gain.setTargetAtTime(0, t + dur, rel / 4);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = sub ? 0.5 : 1.6;
    const fc = sub ? 260 : clamp(hz * 2.2, 400, 1800);
    lp.frequency.setValueAtTime(fc * 0.35, t);
    lp.frequency.linearRampToValueAtTime(fc * (lead ? 1.8 : 1.5), t + att * 1.1);
    lp.frequency.setTargetAtTime(fc, t + att * 1.1, 1.2);
    lp.frequency.setTargetAtTime(fc * 0.5, t + dur, rel / 3);
    const vib = ctx.createOscillator(); vib.frequency.value = 4.8 + rnd(-0.3, 0.3);
    const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(0, t + 1.0); vg.gain.linearRampToValueAtTime(lead ? 9 : 3, t + 2.4);
    vib.connect(vg); vib.start(t); vib.stop(t + total + 0.2);
    const dets = sub ? [0] : lead ? [-7, 0, 7] : [-9, 3, 11];
    dets.forEach((c) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.detune.value = c;
      o.frequency.setValueAtTime(from, t);
      if (from !== hz) o.frequency.exponentialRampToValueAtTime(hz, t + Math.min(0.5, dur * 0.4));
      vg.connect(o.detune);
      const g = ctx.createGain(); g.gain.value = 1 / dets.length;
      o.connect(g); g.connect(lp); o.start(t); o.stop(t + total + 0.2);
    });
    if (sub) {
      const s2 = ctx.createOscillator(); s2.frequency.value = hz;
      const sg = ctx.createGain(); sg.gain.value = 0.6;
      s2.connect(sg); sg.connect(env); s2.start(t); s2.stop(t + total + 0.2);
    }
    lp.connect(env); env.connect(out);
    return total + 0.3;
  }

  // a soft electric piano: a sine bell with a touch of FM that mellows as the note rings, two voices a hair apart, a slow tremolo
  _epiano(out, hz, vel, t) {
    const ctx = this.ctx, dec = 3.2;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.2 * vel, t + 0.006); e.gain.setTargetAtTime(0, t + 0.006, dec / 4);
    const trem = ctx.createGain(); trem.gain.value = 1;
    const to = ctx.createOscillator(); to.frequency.value = 3.1; const tg = ctx.createGain(); tg.gain.value = 0.15;
    to.connect(tg); tg.connect(trem.gain); to.start(t); to.stop(t + dec * 1.6);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000; lp.Q.value = 0.4;
    [0, 6].forEach((c, k) => {
      const car = ctx.createOscillator(); car.frequency.value = hz; car.detune.value = c;
      const mod = ctx.createOscillator(); mod.frequency.value = hz; mod.detune.value = c;
      const mg = ctx.createGain(); mg.gain.setValueAtTime(hz * 1.1, t); mg.gain.setTargetAtTime(hz * 0.15, t, 0.35);
      mod.connect(mg); mg.connect(car.frequency);
      const g = ctx.createGain(); g.gain.value = k ? 0.45 : 0.55;
      car.connect(g); g.connect(e);
      car.start(t); mod.start(t); car.stop(t + dec * 1.6); mod.stop(t + dec * 1.6);
    });
    e.connect(trem); trem.connect(lp); lp.connect(out);
    return dec * 1.6 + 0.2;
  }

  // a mode laid on the key's root, kept in a comfortable register for a voice or a flute (respects Just & 22-Shruti intonation)
  _modeHz(steps, deg, oct = 0, lo = 147, hi = 294) {
    let b = this.rootHz(); while (b >= hi) b /= 2; while (b < lo) b *= 2;
    const n = steps.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n;
    const semi = steps[i];
    return b * this._ratioForSemi(semi) * Math.pow(2, o + oct);
  }

  // a singing bowl being rubbed: two sines a hair apart beat slowly, with a long rise and an even longer fall
  _swell(out, hz, vel, t) {
    const ctx = this.ctx;
    const att = rnd(3.2, 5), hold = rnd(1.5, 3), rel = rnd(6, 9);
    const peak = 0.1 * vel, end = t + att + hold + rel * 1.5;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(peak, t + att);
    e.gain.setValueAtTime(peak, t + att + hold); e.gain.setTargetAtTime(0, t + att + hold, rel / 4);
    const beat = rnd(0.35, 1.3);
    [[1, 0, 1], [1, beat, 0.9], [2.0, beat * 1.7, 0.16], [2.76, -beat * 0.6, 0.09]].forEach(([r, db, g]) => {
      if (hz * r > 2400) return;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz * r + db;
      const og = ctx.createGain(); og.gain.value = g;
      o.connect(og); og.connect(e); o.start(t); o.stop(end);
    });
    e.connect(out);
    return end - t;
  }

  _lullPhrase() {
    const out = []; let d = pick([2, 4, 4, 5]);
    for (let i = 0; i < 16; i++) {
      if (i === 15 || (i % 4 === 3 && Math.random() < 0.55) || (i > 0 && Math.random() < 0.14)) { out.push(null); continue; }
      d = clamp(d + pick([-2, -1, -1, 0, 1, 1, 2]), 0, 9); out.push(d);
    }
    out[14] = pick([0, 2, 4]);
    return out;
  }

  _kick(vel) { this.energy = Math.min(1.0, this.energy + vel * 0.28); }

  playDrop(size = 0.5) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + 0.002;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(450, 1100) * (1.15 - size * 0.4); bp.Q.value = 0.8;
    const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.05 + size * 0.07, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.7, 0.7);
    s.connect(bp); bp.connect(e); e.connect(p); p.connect(this.musicLP); s.start(t, rnd(0, 2)); s.stop(t + 0.12);
  }

  /* -------------------------------------------------------------- ASMR beds
     Each bed has its volume control made at the start, but its sound (the noise it is made from, its filters and slow movements)
     is made only when something asks for it (_bedWake), and is stopped again after a minute of silence (_bedSweep).
     So nothing idles in the background: the app starts lighter and quicker, and a phone does less work. */
  _buildBeds(sr) {
    const ctx = this.ctx;
    const xfadeLoop = (buf, fadeSecs) => {
      const fade = Math.min(Math.floor(sr * fadeSecs), Math.floor(buf.length / 4));
      const out = ctx.createBuffer(buf.numberOfChannels, buf.length - fade, sr);
      for (let c = 0; c < buf.numberOfChannels; c++) {
        const s = buf.getChannelData(c), d = out.getChannelData(c);
        d.set(s.subarray(0, out.length));
        for (let i = 0; i < fade; i++) {
          const x = i / fade;
          d[i] = s[i] * Math.sin(x * Math.PI / 2) + s[out.length + i] * Math.cos(x * Math.PI / 2);
        }
      }
      return out;
    };
    // shared noise: the short one is always there (the drops, thunder and laps use it); the long ones are made the first time they are needed
    const nb = ctx.createBuffer(1, sr * 4, sr); const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = rnd(-1, 1);
    this.noiseBuf = nb;
    const memo = {}, once = (k, f) => memo[k] || (memo[k] = f());
    const pinkB = () => once('pink', () => {
      const rawPink = ctx.createBuffer(1, sr * 7, sr); const pd = rawPink.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < pd.length; i++) {
        const w = rnd(-1, 1);
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856; b4 = 0.55000 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.0168980;
        pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      }
      return xfadeLoop(rawPink, 1.0);
    });
    // sand: sparse crackles (whisper) and dense crackles (pour/brush), seamlessly crossfaded
    const crackle = (density) => {
      const buf = ctx.createBuffer(1, sr * 4.5, sr); const d = buf.getChannelData(0);
      const n = Math.floor(4.5 * density);
      for (let k = 0; k < n; k++) {
        const at = Math.floor(rnd(0, d.length - 400)); const g = rnd(0.2, 1);
        for (let i = 0; i < 300; i++) d[at + i] += (rnd(-1, 1)) * g * Math.exp(-i / 40) * Math.min(1, i / 48);     // no hard edge
      }
      return xfadeLoop(buf, 0.5);
    };
    // every source made while a bed is being built is noted, so the bed can be stopped later
    let rec = null; const track = (n) => { if (rec) rec.push(n); return n; };
    const loop = (buf, filters, gainNode) => {
      const s = track(ctx.createBufferSource()); s.buffer = buf; s.loop = true;
      let node = s; filters.forEach((f) => { node.connect(f); node = f; }); node.connect(gainNode); s.start(0, rnd(0, 1));
      return s;
    };
    const mkG = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const bq = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const lfo = (f, amount, target) => { const o = track(ctx.createOscillator()); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = amount; o.connect(g); g.connect(target); o.start(); return o; };
    // crossfaded 20 second stereo pink noise so stream, hum, and soft rain never thump at loop boundaries
    const makePink = (secs) => {
      const b = ctx.createBuffer(2, Math.floor(sr * (secs + 1.5)), sr);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c); let p0 = 0, p1 = 0, p2 = 0, p3 = 0, p4 = 0, p5 = 0, p6 = 0;
        for (let i = 0; i < d.length; i++) {
          const w = rnd(-1, 1);
          p0 = 0.99886 * p0 + w * 0.0555179; p1 = 0.99332 * p1 + w * 0.0750759; p2 = 0.96900 * p2 + w * 0.1538520;
          p3 = 0.86650 * p3 + w * 0.3104856; p4 = 0.55000 * p4 + w * 0.5329522; p5 = -0.7616 * p5 - w * 0.0168980;
          d[i] = (p0 + p1 + p2 + p3 + p4 + p5 + p6 + w * 0.5362) * 0.11; p6 = w * 0.115926;
        }
      }
      return xfadeLoop(b, 1.5);
    };
    const lpinkB = () => once('lpink', () => makePink(20));

    // the volume controls: all there from the start, all at nothing
    for (const [prop, name] of [['rainG', 'rain'], ['windG', 'wind'], ['sandG', 'sand'], ['flowG', 'flow'], ['oceanG', 'ocean'], ['streamG', 'stream'], ['humG', 'hum'],
      ['stickG', 'stick'], ['leafG', 'leaf'], ['chimeG', 'chime'], ['caveG', 'cave'], ['lakeG', 'lake'], ['softG', 'soft'], ['brownG', 'brown']]) { this[prop] = mkG(0); this[prop].connect(this.ambBus); }
    // garden wind chimes: nothing sounds until they are chosen, so there is nothing to build
    const chimeRoom = mkG(0.55); this.chimeG.connect(chimeRoom); chimeRoom.connect(this.verbIn);
    this._stickAt = 0; this._stickN = 0; this._lapAt = 0; this._callAt = 0; this._callN = 0;

    const make = {};
    make.rain = () => loop(pinkB(), [bq('highpass', 900), bq('lowpass', 7800)], this.rainG);
    // wind: LFO modulates dedicated windMod (always positive 0.46..0.98) BEFORE windG so Wind = 0 is 100% silent
    make.wind = () => {
      this.windMod = mkG(0.72); this.windFilter = bq('lowpass', 420, 0.9);
      const wsrc = track(ctx.createBufferSource()); wsrc.buffer = pinkB(); wsrc.loop = true;
      wsrc.connect(this.windFilter); this.windFilter.connect(this.windMod); this.windMod.connect(this.windG); wsrc.start(0, 1.3);
      const wl = track(ctx.createOscillator()); wl.frequency.value = 0.07; const wlg = ctx.createGain(); wlg.gain.value = 260; wl.connect(wlg); wlg.connect(this.windFilter.frequency); wl.start();
      const wl2 = track(ctx.createOscillator()); wl2.frequency.value = 0.043; const wlg2 = ctx.createGain(); wlg2.gain.value = 0.26; wl2.connect(wlg2); wlg2.connect(this.windMod.gain); wl2.start();
    };
    make.sand = () => loop(crackle(180), [bq('bandpass', 2300, 0.6), bq('lowpass', 3400, 0.5)], this.sandG);
    make.flow = () => loop(crackle(2600), [bq('bandpass', 2600, 0.6), bq('highpass', 900), bq('lowpass', 4200, 0.5)], this.flowG);
    // soundscapes: ocean swells (foam swells cleanly at 1x wave rate, never negative)
    make.ocean = () => {
      const swell = mkG(0.54); const oLP = bq('lowpass', 700, 0.6);
      const os = track(ctx.createBufferSource()); os.buffer = pinkB(); os.loop = true; os.connect(oLP); oLP.connect(swell); swell.connect(this.oceanG); os.start(0, 2.1);
      const o1 = track(ctx.createOscillator()); o1.frequency.value = 0.105; const o1g = ctx.createGain(); o1g.gain.value = 0.42; o1.connect(o1g); o1g.connect(swell.gain); o1.start();
      const o2 = track(ctx.createOscillator()); o2.frequency.value = 0.071; const o2g = ctx.createGain(); o2g.gain.value = 500; o2.connect(o2g); o2g.connect(oLP.frequency); o2.start();
      const foam = mkG(0.065); const fHP = bq('highpass', 2400, 0.5);
      const fs = track(ctx.createBufferSource()); fs.buffer = nb; fs.loop = true; fs.connect(fHP); fHP.connect(foam); foam.connect(this.oceanG); fs.start(0, 0.7);
      const o3 = track(ctx.createOscillator()); o3.frequency.value = 0.105; const o3p = ctx.createGain(); o3p.gain.value = 0.06; o3.connect(o3p); o3p.connect(foam.gain); o3.start(ctx.currentTime + 1.4);
    };
    // gentle stream: two bands of water, wandering on unrelated slow cycles, plus the odd bubble
    make.stream = () => {
      const lpink = lpinkB();
      const ss = track(ctx.createBufferSource()); ss.buffer = lpink; ss.loop = true;
      const sHP = bq('highpass', 350, 0.5), sBP = bq('bandpass', 1400, 0.45), sLvl = mkG(0.8);
      ss.connect(sHP); sHP.connect(sBP); sBP.connect(sLvl); sLvl.connect(this.streamG); ss.start(0, rnd(0, 14));
      lfo(0.17, 520, sBP.frequency); lfo(0.071, 380, sBP.frequency); lfo(0.23, 0.22, sLvl.gain);
      const ss2 = track(ctx.createBufferSource()); ss2.buffer = lpink; ss2.loop = true;
      const s2BP = bq('bandpass', 3300, 1.1), s2L = mkG(0.25);
      ss2.connect(s2BP); s2BP.connect(s2L); s2L.connect(this.streamG); ss2.start(0, rnd(0, 14));
      lfo(0.31, 900, s2BP.frequency); lfo(0.13, 0.12, s2L.gain);
    };
    // deep night hum: low noise and a handful of drones that each swell and sink on their own cycle
    make.hum = () => {
      const hs = track(ctx.createBufferSource()); hs.buffer = lpinkB(); hs.loop = true;
      const hLP = bq('lowpass', 220, 0.5), hLvl = mkG(1.3);
      hs.connect(hLP); hLP.connect(hLvl); hLvl.connect(this.humG); hs.start(0, rnd(0, 14));
      lfo(0.029, 60, hLP.frequency);
      [[55, 0, 0.07, 0.021], [55, 0.27, 0.07, 0.034], [82.41, -0.19, 0.05, 0.017], [110, 0.33, 0.04, 0.041], [164.81, -0.4, 0.02, 0.027], [220.4, 0.21, 0.01, 0.053]].forEach(([f, db, g, lf]) => {
        const o = track(ctx.createOscillator()); o.type = 'sine'; o.frequency.value = f + db;
        const og = mkG(g); o.connect(og); og.connect(this.humG); o.start();
        lfo(lf, g * 0.6, og.gain);
      });
    };
    // three quiet ones, made to be slept to: nothing in them clicks, crackles or rises above a soft treble
    // rainstick (keeps handcrafted stereo L-to-R sweep direct to ambBus so HRTF doesn't collapse it to mono)
    // Each turn of the stick is its own short buffer; _tickRainstick() plays one, then rests for 16 to 30 seconds
    make.stick = () => once('stick', () => {
      const turn = (dir) => {
        const dur = rnd(9, 10.5), rsb = ctx.createBuffer(2, Math.ceil(sr * (dur + 0.2)), sr), rL = rsb.getChannelData(0), rR = rsb.getChannelData(1);
        let tt = 0;
        while (tt < dur) {
          // each tilt thins out and falls quiet over its last 45%, so it never stops mid-pour
          const tail = (u) => { const x = Math.min(1, Math.max(0, (u / dur - 0.55) / 0.45)); return Math.pow(Math.cos(x * Math.PI / 2), 2); };
          const env = (1 - Math.exp(-tt / 0.5)) * Math.exp(-tt / (dur * 0.6)) * tail(tt);
          tt += -Math.log(1 - Math.random()) / (30 * tail(tt) + 1100 * env + 2);
          const f = rnd(1100, 3000) * (1 - 0.2 * tt / dur), a = rnd(0.25, 1) * (0.35 + 0.65 * env) * 0.3 * tail(tt);
          const len = Math.floor(sr * rnd(0.005, 0.014)), at = Math.floor(tt * sr);
          const pan = Math.max(-1, Math.min(1, dir * (-0.7 + 1.4 * tt / dur) + rnd(-0.2, 0.2)));
          const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4), w = 2 * Math.PI * f / sr;
          for (let i = 0; i < len && at + i < rL.length; i++) {
            const s = Math.sin(w * i) * Math.pow(Math.sin(Math.PI * i / len), 2) * Math.exp(-3 * i / len) * a;
            rL[at + i] += s * gl; rR[at + i] += s * gr;
          }
        }
        return rsb;
      };
      this._stickBufs = [turn(1), turn(-1), turn(1), turn(-1)];
      const stLP = bq('lowpass', 3200, 0.5), stBody = bq('peaking', 1500, 0.8); stBody.gain.value = 3;
      stBody.connect(stLP); stLP.connect(this.stickG);
      this.stickIn = stBody;
      return true;
    });
    // quiet forest: leaves stirring overhead, a breath at a time, a little different in each ear
    make.leaf = () => {
      const lpink = lpinkB();
      [[-0.55, 0.113, 0.047], [0.55, 0.087, 0.061]].forEach(([side, a1, a2]) => {
        const src = track(ctx.createBufferSource()); src.buffer = lpink; src.loop = true;
        const gust = mkG(0.5), pan = ctx.createStereoPanner(); pan.pan.value = side;
        src.connect(bq('highpass', 700, 0.5)).connect(bq('bandpass', 1900, 0.5)).connect(bq('lowpass', 3600, 0.5)).connect(gust);
        gust.connect(pan); pan.connect(this.leafG); src.start(0, rnd(0, 18));
        lfo(a1, 0.26, gust.gain); lfo(a2, 0.2, gust.gain);
      });
    };
    // cave drips: single tuned drops with a long echo (made once; there is no steady sound in it)
    make.cave = () => once('cave', () => {
      const caveRoom = mkG(0.6); this.caveG.connect(caveRoom); caveRoom.connect(this.verbIn);
      this.caveIn = mkG(1); this.caveIn.connect(this.caveG);
      const ce = ctx.createDelay(1); ce.delayTime.value = 0.47; const cf = mkG(0.36);
      this.caveIn.connect(ce); ce.connect(bq('lowpass', 2000, 0.5)).connect(cf); cf.connect(ce); cf.connect(this.caveG);
      return true;
    });
    // lake at dusk: still water underneath; _tickLake() adds the laps and, now and then, a loon or a dove
    make.lake = () => {
      once('lake', () => {
        const lakeRoom = mkG(0.35); this.lakeG.connect(lakeRoom); lakeRoom.connect(this.verbIn);
        // calls come from across the water: softened, with one faint echo off the far shore
        this.lakeCall = mkG(1);
        const far = bq('lowpass', 2400, 0.5), echo = ctx.createDelay(1.5), back = mkG(0.28);
        echo.delayTime.value = 0.62;
        this.lakeCall.connect(far); far.connect(this.lakeG);
        far.connect(echo); echo.connect(back); back.connect(echo); back.connect(this.lakeG);
        return true;
      });
      const lk = track(ctx.createBufferSource()); lk.buffer = lpinkB(); lk.loop = true;
      const lkLvl = mkG(0.18); lk.connect(bq('highpass', 90, 0.5)).connect(bq('lowpass', 380, 0.5)).connect(lkLvl); lkLvl.connect(this.lakeG); lk.start(0, rnd(0, 14));
      lfo(0.087, 0.06, lkLvl.gain);
    };
    // soft rain: the steady hush of rain on leaves, with the sharp top taken off and no thunder
    make.soft = () => {
      const sr2 = track(ctx.createBufferSource()); sr2.buffer = lpinkB(); sr2.loop = true;
      const srHP = bq('highpass', 320, 0.5), srLP = bq('lowpass', 2300, 0.5), srLvl = mkG(1.0);
      sr2.connect(srHP); srHP.connect(srLP); srLP.connect(srLvl); srLvl.connect(this.softG); sr2.start(0, rnd(0, 14));
      lfo(0.037, 320, srLP.frequency); lfo(0.053, 0.12, srLvl.gain);
    };
    // brown noise: deep, even and still; the ends of the loop are blended so it never thumps when it comes round
    make.brown = () => {
      const bnb = once('brown', () => {
        const BN = 20, bn = ctx.createBuffer(2, sr * BN, sr);
        for (let c = 0; c < 2; c++) {
          const d = bn.getChannelData(c); let b = 0, peak = 0;
          for (let i = 0; i < d.length; i++) { b = b * 0.9985 + rnd(-1, 1) * 0.04; d[i] = b; peak = Math.max(peak, Math.abs(b)); }
          for (let i = 0; i < d.length; i++) d[i] *= 0.5 / (peak || 1);
        }
        return xfadeLoop(bn, 2.0);
      });
      const bns = track(ctx.createBufferSource()); bns.buffer = bnb; bns.loop = true;
      const bnLP = bq('lowpass', 520, 0.5), bnLvl = mkG(1.0);
      bns.connect(bnLP); bnLP.connect(bnLvl); bnLvl.connect(this.brownG); bns.start(0, rnd(0, 10));
      lfo(0.021, 0.08, bnLvl.gain);
    };
    this._bedMake = (name) => { if (!make[name]) return []; rec = []; const made = rec; try { make[name](); } finally { rec = null; } return made; };
    this._beds = {}; this._bedZeroAt = {};
    this._sc = { rain: 0, wind: 0 };
  }
  // A bed is made when it is wanted (its volume is above nothing) and noted as quiet when it is not
  _bedWake(name, want, now) {
    if (want > 0.0005) { this._bedZeroAt[name] = 0; if (!this._beds[name] && this._bedMake) this._beds[name] = this._bedMake(name); }
    else if (this._beds[name] && !this._bedZeroAt[name]) this._bedZeroAt[name] = now;
  }
  // A bed that has been silent for a minute is stopped, and made again if it is wanted later
  _bedSweep(now) {
    if (now < (this._bedSweepAt || 0)) return;
    this._bedSweepAt = now + 5;
    for (const k of Object.keys(this._beds || {})) {
      const z = this._bedZeroAt[k];
      if (z && now - z > 60) {
        for (const n of this._beds[k]) { try { n.stop(); } catch (e) { /* already stopped */ } try { n.disconnect(); } catch (e) { /* already apart */ } }
        delete this._beds[k]; this._bedZeroAt[k] = 0;
      }
    }
  }

  /* Soundscapes: 0 off, 1 rain and thunderstorm, 2 ocean waves, 3 forest and birdsong, 4 summer night (retired),
     5 fireplace (retired), 6 gentle stream, 7 deep night hum, 8 rainstick, 9 soft rain, 10 brown noise, 11 lake at dusk */
  setScape(i, level) {
    if (!this._slow) this._slowUntil = 0;                       // your own choice answers at the usual speed
    if (i !== undefined && i !== this.scape) { this._stickAt = 0; this._lapAt = 0; this._callAt = 0; this._gustT = 0; this._dripT = 0; }
    if (i !== undefined) this.scape = i;
    if (level !== undefined) this.scapeLevel = level;
    const L = this.scapeLevel, k = this.scape;
    const A = this._ambLevel(L);
    this._sc = { rain: k === 1 ? 0.75 * A : 0, wind: k === 1 ? 0.4 * A : k === 2 ? 0.12 * A : k === 3 ? 0.16 * L : k === 4 ? 0.08 * L : k === 6 ? 0.04 * L : k === 12 ? 0.1 * L : 0 };
    this._thunderAt = 0; this._birdAt = 0; this._bubAt = 0;
    this._bedLevels();
  }
  // Rain, ocean, stream, hum and soft rain play at half strength up to most of the slider; the very top is still full
  _ambLevel(L) { return L <= 0.8 ? L * 0.5 : 0.4 + (L - 0.8) * 3; }
  /* Thunder from far away: no crack. A low roll that creeps in, swells twice and dies away. */
  playThunder(power = 1) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + 0.02;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(), lp2 = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), midG = ctx.createGain();
    lp.type = lp2.type = 'lowpass'; lp.Q.value = lp2.Q.value = 0.5;
    [lp, lp2].forEach((f) => { f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(90, t + 10); });
    mid.type = 'bandpass'; mid.frequency.value = 320; mid.Q.value = 0.7; midG.gain.value = 0.16;     // so small speakers can carry it too
    const g = ctx.createGain(), a = 0.7 * power;
    const swell = new Float32Array(64); for (let i = 0; i < 64; i++) swell[i] = a * Math.pow(i / 63, 2);
    g.gain.setValueCurveAtTime(swell, t, 2.2);
    g.gain.linearRampToValueAtTime(0.5 * a, t + 3.6);
    g.gain.linearRampToValueAtTime(0.8 * a, t + 5.0);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 11);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.6, 0.6);
    src.connect(lp); lp.connect(lp2); lp2.connect(g); src.connect(mid); mid.connect(midG); midG.connect(g);
    g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 11.2);
  }
  playBubble() {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + 0.002;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rnd(260, 620); bp.Q.value = 0.9;
    const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(rnd(0.05, 0.09), t + 0.012); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.8, 0.8);
    s.connect(bp); bp.connect(e); e.connect(p); p.connect(this.ambBus); s.start(t, rnd(0, 2)); s.stop(t + 0.16);
  }
  /* Rainstick: one slow turn, a long rest, another turn. In every other rest there is one very soft extra sound,
     a distant bowl tuned to the current tone or a few drops of water, taking turns. */
  _tickRainstick(now) {
    if (this.scape !== 8 || !this.stickIn) { this._stickAt = 0; return; }
    if (!this._stickAt) this._stickAt = now + 1.2;
    if (now < this._stickAt) return;
    const n = this._stickN++, buf = this._stickBufs[n % this._stickBufs.length];
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.connect(this.stickIn); s.start(now + 0.02);
    const rest = rnd(16, 30), end = now + buf.duration;
    this._stickAt = end + rest;
    if (n % 4 === 1) this._playRestBowl(end + rest * rnd(0.35, 0.5));
    else if (n % 4 === 3) this._playRestDrops(end + rest * rnd(0.4, 0.6));
  }
  _playRestBowl(at) {
    const ctx = this.ctx;
    let f = this.freq || 220; while (f >= 392) f /= 2; while (f < 196) f *= 2;
    [[1, 0.022], [1.003, 0.015], [2.76, 0.005]].forEach(([r, g]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * r;
      const e = ctx.createGain(); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + 1.2); e.gain.exponentialRampToValueAtTime(0.0001, at + 9);
      o.connect(e); e.connect(this.stickG); o.start(at); o.stop(at + 9.1);
    });
  }
  _playRestDrops(at) {
    const ctx = this.ctx; let t = at;
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(); o.type = 'sine';
      const f = rnd(520, 760); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.07);
      const e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(rnd(0.05, 0.08), t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.6, 0.6);
      o.connect(e); e.connect(p); p.connect(this.stickG); o.start(t); o.stop(t + 0.25);
      t += rnd(0.9, 2.4);
    }
  }
  /* Lake at dusk: water laps every few seconds; a loon or a dove calls now and then, never both at once */
  // a breeze now and then stirs a few chimes, tuned to the current tone, and leaves a long quiet
  _tickChimes(now) {
    if (this.scape !== 12 || !this.chimeG) return;
    if (!this._gustT) { this._gustT = now + 1.2; return; }
    if (now < this._gustT) return;
    let f = this.freq || 528; while (f >= 1320) f /= 2; while (f < 660) f *= 2;
    let at = now + 0.05;
    const count = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < count; i++) {
      this._playChime(at, f * pick([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2]), rnd(0.03, 0.065), rnd(-0.8, 0.8));
      at += rnd(0.12, 0.8);
    }
    this._gustT = at + rnd(6, 13);
  }
  _playChime(at, hz, level, pan) {
    const ctx = this.ctx, p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(this.chimeG);
    [[1, 1, 3.6], [2.76, 0.22, 1.4], [5.4, 0.06, 0.6]].forEach(([r, amp, dec]) => {
      if (hz * r > 7000) return;
      const o = ctx.createOscillator(); o.frequency.value = hz * r;
      const e = ctx.createGain(); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(level * amp, at + 0.008); e.gain.setTargetAtTime(0, at + 0.008, dec / 4);
      o.connect(e); e.connect(p); o.start(at); o.stop(at + dec * 1.75);
    });
  }
  // water finding its way down in a cave: single tuned drops with a long echo
  _tickCave(now) {
    if (this.scape !== 13 || !this.caveIn) return;
    if (!this._dripT) { this._dripT = now + 0.8; return; }
    if (now < this._dripT) return;
    const ctx = this.ctx, at = now + 0.05;
    let f = this.freq || 440; while (f >= 880) f /= 2; while (f < 440) f *= 2;
    f *= pick([1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]) * (Math.random() < 0.25 ? 2 : 1);
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(f * 0.82, at); o.frequency.exponentialRampToValueAtTime(f * 1.18, at + 0.07);
    const e = ctx.createGain(); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(rnd(0.06, 0.13), at + 0.006); e.gain.exponentialRampToValueAtTime(0.0002, at + 0.42);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.75, 0.75);
    o.connect(e); e.connect(p); p.connect(this.caveIn); o.start(at); o.stop(at + 0.45);
    this._dripT = at + rnd(1.3, 4.6);
  }
  _tickLake(now) {
    if (this.scape !== 11 || !this.lakeCall) { this._lapAt = 0; this._callAt = 0; return; }
    if (!this._lapAt) this._lapAt = now + 0.4;
    if (now >= this._lapAt) { this._playLap(now + 0.03); this._lapAt = now + rnd(2.2, 5.2); }
    if (!this._callAt) { this._callAt = now + rnd(5, 8); this._callN = 0; }
    if (now >= this._callAt) {
      if (this._callN++ % 2 === 0) this._playLoon(now + 0.05); else this._playDove(now + 0.05);
      this._callAt = now + rnd(22, 40);
    }
  }
  _playLap(at) {
    const ctx = this.ctx, small = Math.random() < 0.4;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    const f = rnd(360, 620), up = rnd(0.2, 0.4), down = rnd(0.9, 1.7);
    bp.frequency.setValueAtTime(f, at); bp.frequency.exponentialRampToValueAtTime(f * 0.55, at + up + down);
    const e = ctx.createGain(); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(rnd(0.34, 0.62) * (small ? 0.55 : 1), at + up);
    e.gain.exponentialRampToValueAtTime(0.001, at + up + down);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.6, 0.6);
    s.connect(bp); bp.connect(e); e.connect(p); p.connect(this.lakeG); s.start(at, rnd(0, 2)); s.stop(at + up + down + 0.05);
    if (small) {                                                  // a little hollow "gluk" under the bank
      const o = ctx.createOscillator(); o.type = 'sine'; const t = at + up, g0 = rnd(240, 340);
      o.frequency.setValueAtTime(g0, t); o.frequency.exponentialRampToValueAtTime(g0 * 1.6, t + 0.09);
      const oe = ctx.createGain(); oe.gain.setValueAtTime(0, t); oe.gain.linearRampToValueAtTime(0.035, t + 0.012); oe.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(oe); oe.connect(p); o.start(t); o.stop(t + 0.2);
    }
  }
  // one smooth voice: points are [seconds, pitch] and [seconds, loudness]
  _lakeVoice(at, pitch, loud, pan, level) {
    const ctx = this.ctx, end = at + loud[loud.length - 1][0];
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    const vib = ctx.createOscillator(); vib.frequency.value = rnd(4.6, 5.6);
    const depth = ctx.createGain(); depth.gain.value = pitch[0][1] * 0.006; vib.connect(depth); vib.start(at); vib.stop(end + 0.1);
    [[1, 1], [2, 0.07]].forEach(([r, amp]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; depth.connect(o.frequency);
      pitch.forEach(([t, f], i) => { if (i === 0) o.frequency.setValueAtTime(f * r, at + t); else o.frequency.linearRampToValueAtTime(f * r, at + t); });
      const e = ctx.createGain();
      loud.forEach(([t, v], i) => { if (i === 0) e.gain.setValueAtTime(0, at + t); else e.gain.linearRampToValueAtTime(v * amp * level, at + t); });
      o.connect(e); e.connect(p); o.start(at); o.stop(end + 0.1);
    });
    p.connect(this.lakeCall);
  }
  _playLoon(at) {
    let f = this.freq || 440; while (f >= 880) f /= 2; while (f < 440) f *= 2;       // the loon sings in tune with the tone
    const pan = rnd(0.25, 0.7) * (Math.random() < 0.5 ? -1 : 1);
    const call = (t, level, side) => this._lakeVoice(t,
      [[0, f * 0.9], [0.45, f], [1.05, f], [1.2, f * 1.5], [2.15, f * 1.5], [2.65, f * 1.3348], [3.4, f * 1.3348]],
      [[0, 0], [0.4, 0.8], [1.0, 0.7], [1.35, 1], [2.2, 0.75], [2.8, 0.5], [3.4, 0]], side, level);
    call(at, 0.06, pan);
    if (Math.random() < 0.5) call(at + rnd(4.2, 5.5), 0.025, -pan);                   // another answers from the far side
  }
  _playDove(at) {
    let f = this.freq || 440; while (f >= 660) f /= 2; while (f < 330) f *= 2;
    const pan = rnd(-0.6, 0.6);
    [[0, 0.3, 0.94, 1.26, 0.6], [0.34, 0.8, 1.26, 1, 1], [1.4, 0.55, 1, 0.97, 0.75], [2.2, 0.55, 1, 0.97, 0.65], [3.0, 0.65, 1, 0.95, 0.5]].forEach(([t, d, a, b, v]) =>
      this._lakeVoice(at + t, [[0, f * a], [d, f * b]], [[0, 0], [0.09, v], [d * 0.65, v * 0.75], [d, 0]], pan, 0.05));
  }
  playBird() { /* intentionally silent: synthetic chirps sounded like a droid, not a forest */ }

  setBeds(rain, wind, sand) {
    this.rainLevel = rain; this.windLevel = wind; this.sandLevel = sand;
    this._bedLevels();
  }
  _bedLevels() {
    if (!this.ctx || !this.caveG) return;
    const t = this.ctx.currentTime, sc = this._sc || { rain: 0, wind: 0 }, L = this.scapeLevel || 0, k = this.scape || 0;
    const x = t < (this._slowUntil || 0) ? 3.5 : 1;            // 3.5 times longer while the app is changing by itself
    const A = this._ambLevel(L);
    // rainstick is a background sound: a quarter of full at the usual slider setting (0.6), still full at the top
    const stick = L <= 0.6 ? L * (0.25 / 0.6) : 0.25 + (L - 0.6) * (0.75 / 0.4);
    // cave drips too: a tenth of full at the usual slider setting, still full at the top
    const cave = L <= 0.6 ? L * (0.1 / 0.6) : 0.1 + (L - 0.6) * (0.9 / 0.4);
    // [bed, its volume control, its level, how slowly it follows]; a bed with a level above nothing is made now if it was not already
    [['rain', this.rainG, Math.max(this.rainLevel, sc.rain) * 0.55, 1.45], ['wind', this.windG, Math.max(this.windLevel, sc.wind) * 0.9, 1.45], ['sand', this.sandG, this.sandLevel * 1.2, 0.8],
      ['ocean', this.oceanG, k === 2 ? 1.1 * A : 0, 1.45], ['stream', this.streamG, k === 6 ? 1.0 * A : 0, 1.45], ['hum', this.humG, k === 7 ? 0.85 * A : 0, 1.8],
      ['stick', this.stickG, k === 8 ? stick : 0, 1.5], ['soft', this.softG, k === 9 ? 0.9 * A : 0, 1.5], ['brown', this.brownG, k === 10 ? 0.8 * L : 0, 1.8],
      ['lake', this.lakeG, k === 11 ? 1.5 * L : 0, 1.6], ['leaf', this.leafG, k === 3 ? 0.45 * L : 0, 1.6], ['chime', this.chimeG, k === 12 ? 2.4 * L : 0, 1.6],
      ['cave', this.caveG, k === 13 ? 2.8 * cave : 0, 1.6]].forEach(([name, g, level, tc]) => { this._bedWake(name, level, t); g.gain.setTargetAtTime(level, t, tc * x); });
  }
  setFlow(v) {
    this.flow = v;
    if (!this.ctx || Math.abs(v - this._lastFlow) < 0.005) return;
    this._lastFlow = v;
    this._bedWake('flow', v, this.ctx.currentTime);
    this.flowG.gain.setTargetAtTime(v * 0.28, this.ctx.currentTime, 0.12);
  }
  setDrops(v) { this.drops = v; }

  /* -------------------------------------------------------------- composer */
  setStyle(i) {
    if (this.styleTrim) this.styleTrim.gain.setTargetAtTime(STYLE_TRIM[i] || 1, this.ctx.currentTime, 0.8);
    this.style = i; this._step = 0; this._next = 0; this._arp = 0; this._chord = 0; this._motif = []; this._pat = null;
    this._gustAt = 0; this._swAt = 0; this._lull = null; this._gam = null; this._chn = null; this._rag = null; this._nile = null; this._neon = null; this._noc = null; this._air = null; this._harb = null; this._tears = null; this._wint = null; this._trn = null;
    this._mir = null; this._orb = null; this._dec = null; this._arc = null;
    this._luc = null; this._chm = null; this._nin = null; this._gas = null; this._hwy = null; this._dan = null; this.dannyLyricIdx = 0; this._wcar = null;
    this._gym = null; this._clair = null; this._shen = null; this._sak = null;
    this._applyDroneLevel();
  }

  /* -------------------------------------------------------------- Horizon spatial micro-sounds (pure procedural DSP) */
  _tickHorizonSfx(now) {
    if (!this.horizonSfx || this.muted || this.hushed || !this.ctx) return;
    const f = this.horizonFig;
    if (f === 28) { // Midnight Lighthouse: barely-there distant harmonic low-brass foghorn (~48-72s)
      if (!this._hzAt.fog) { this._hzAt.fog = now + rnd(12, 22); return; }
      if (now >= this._hzAt.fog) { this._playFoghorn(); this._hzAt.fog = now + rnd(48, 72); }
    } else if (f === 31) { // Night Train: slow, hypnotic velvety wooden-sleeper rail cadence (da-dum... da-dum)
      if (!this._hzAt.rail) { this._hzAt.rail = now + 1.0; return; }
      if (now >= this._hzAt.rail) { this._playRailClick(); this._hzAt.rail = now + rnd(2.15, 2.48); }
    } else if (f === 25) { // Airports Lounge: ultra-subtle distant high-altitude jet-wash air swell
      if (!this._hzAt.jet) { this._hzAt.jet = now + rnd(8, 16); return; }
      if (now >= this._hzAt.jet) { this._playJetWash(); this._hzAt.jet = now + rnd(34, 54); }
    } else if (f === 27) { // 2049 Rain: ultra-quiet low-passed hover-spinner pass (~29s) + faint distant off-world airship drone (~52s)
      if (!this._hzAt.spin) { this._hzAt.spin = now + rnd(6, 12); }
      else if (now >= this._hzAt.spin) { this._playSpinnerPass(); this._hzAt.spin = now + rnd(27, 34); }
      if (!this._hzAt.blimp) { this._hzAt.blimp = now + rnd(16, 26); }
      else if (now >= this._hzAt.blimp) { this._playAirshipDrone(); this._hzAt.blimp = now + rnd(44, 62); }
    } else if (f === 30 || f === 37) { // Penthouse Rain & Library in the Rain: delicate panned glass-tap raindrop micro-transients
      if (!this._hzAt.tap) { this._hzAt.tap = now + rnd(0.6, 1.4); return; }
      if (now >= this._hzAt.tap) { this._playGlassTap(); this._hzAt.tap = now + rnd(0.9, 2.6); }
    } else if (f === 39) { // Abyssal Observatory: ultra-soft distant deep-sea harmonic whale/sonar sigh (~34-56s)
      if (!this._hzAt.abyss) { this._hzAt.abyss = now + rnd(9, 18); return; }
      if (now >= this._hzAt.abyss) { this._playAbyssSigh(); this._hzAt.abyss = now + rnd(34, 56); }
    } else if (f === 38 || f === 42 || f === 43) { // Venetian Canal, Mediterranean Superyacht & Aegean Schooner: quiet hull water-lap shimmer
      if (!this._hzAt.lap) { this._hzAt.lap = now + rnd(2.2, 4.5); return; }
      if (now >= this._hzAt.lap) { this._playWaterLap(f === 38 ? 0.65 : 1.0); this._hzAt.lap = now + rnd(5.0, 10.5); }
    }
    // Holiday Pack & SpaceX ultra-quiet spatial accents (calm, low-passed, zero startle)
    const ev = this.skyEvent;
    if (f >= 25 && ev) {
      if (ev[0] > 0.5) {
        if (!this._hzAt.xmas) this._hzAt.xmas = now + rnd(6, 12);
        else if (now >= this._hzAt.xmas) { this._playSleighShimmer(); this._hzAt.xmas = now + rnd(34, 42); }
      } else this._hzAt.xmas = 0;
      if (ev[1] > 0.5) {
        if (!this._hzAt.hanabi) this._hzAt.hanabi = now + rnd(4, 8);
        else if (now >= this._hzAt.hanabi) { this._playHanabiBloom(); this._hzAt.hanabi = now + rnd(8, 13); }
      }
      if (ev[3] > 0.5) {
        if (!this._hzAt.starship) this._hzAt.starship = now + rnd(10, 18);
        else if (now >= this._hzAt.starship) { this._playStarshipRumble(); this._hzAt.starship = now + rnd(68, 80); }
      } else this._hzAt.starship = 0;
    }
  }
  setSkyEvent(ev) { this.skyEvent = ev || [0, 0, 0, 0]; }
  playCloudEcho(slot, isDay = false) {
    if (!this.horizonSfx || this.muted || this.hushed || !this.ctx) return;
    if (isDay) {
      const s = ((Math.round(slot) % 8) + 8) % 8;
      if (s === 0) this.playNote(this.scaleHz(4, 1), 0.20, 4, rnd(-0.3, 0.3), true);
      else if (s === 1) this._playStarshipRumble();
      else if (s === 2) this.playNote(this.scaleHz(2, 0), 0.24, 6, rnd(-0.3, 0.3), true);
      else if (s === 3) this.playNote(this.scaleHz(0, 1), 0.22, 8, rnd(-0.35, 0.35), true);
      else if (s === 4) this.playWaterRipple(this.scaleHz(3, 1), rnd(-0.3, 0.3));
      else if (s === 5) this._playFoghorn();
      else if (s === 6) this.playNote(this.scaleHz(0, 0), 0.26, 2, rnd(-0.25, 0.25), true);
      else this.playSkyChime(this.scaleHz(5, 1), rnd(-0.4, 0.4));
      return;
    }
    const s = ((Math.round(slot) % 5) + 5) % 5;
    if (s === 0) this._playSpinnerPass();
    else if (s === 1) this._playFoghorn();
    else if (s === 2) this.playNote(this.scaleHz(4, 1), 0.22, 3, rnd(-0.4, 0.4), true);
    else if (s === 3) this.playNote(this.scaleHz(2, 0), 0.26, 6, rnd(-0.35, 0.35), true);
    else this._playJetWash();
  }
  _playSleighShimmer() {
    const ctx = this.ctx, t = ctx.currentTime + 0.04;
    const p = ctx.createStereoPanner(); p.pan.setValueAtTime(0.65, t); p.pan.linearRampToValueAtTime(-0.65, t + 4.5);
    p.connect(this.ambBus); p.connect(this.verbIn);
    [2093, 2637, 3136, 4186].forEach((hz, k) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz;
      const g = ctx.createGain(); const ts = t + k * 0.22;
      g.gain.setValueAtTime(0, ts); g.gain.linearRampToValueAtTime(0.0085, ts + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ts + 1.4);
      o.connect(g); g.connect(p); o.start(ts); o.stop(ts + 1.5);
    });
  }
  _playHanabiBloom() {
    const ctx = this.ctx, t = ctx.currentTime + 0.03;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 195; lp.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.042, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0002, t + 1.8);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.6, 0.6);
    src.connect(lp); lp.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 2.0);
  }
  _playStarshipRumble() {
    const ctx = this.ctx, t = ctx.currentTime + 0.05;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 108; lp.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 3.2); g.gain.exponentialRampToValueAtTime(0.0002, t + 10.5);
    const p = ctx.createStereoPanner(); p.pan.setValueAtTime(-0.45, t); p.pan.linearRampToValueAtTime(0.35, t + 10.0);
    src.connect(lp); lp.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 10.8);
  }
  _playFoghorn() {
    const ctx = this.ctx, t = ctx.currentTime + 0.04;
    let f0 = this.freq || 110; while (f0 > 110) f0 /= 2; while (f0 < 58) f0 *= 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 1.8);
    g.gain.setValueAtTime(0.055, t + 3.4); g.gain.exponentialRampToValueAtTime(0.0002, t + 7.2);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = 1.4;
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.65, 0.65);
    [1, 1.003, 2.0].forEach((r, idx) => {
      const o = ctx.createOscillator(); o.type = idx < 2 ? 'sawtooth' : 'sine'; o.frequency.value = f0 * r;
      const og = ctx.createGain(); og.gain.value = idx < 2 ? 0.35 : 0.2;
      o.connect(og); og.connect(lp); o.start(t); o.stop(t + 7.5);
    });
    lp.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
  }
  _playRailClick() {
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    [0, 0.30].forEach((off, k) => {
      const t = t0 + off;
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const lp = ctx.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = k ? 135 : 165; lp.Q.value = 1.6;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(k ? 0.27 : 0.36, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0002, t + 0.14);
      const p = ctx.createStereoPanner(); p.pan.value = k ? 0.14 : -0.14;
      src.connect(lp); lp.connect(g); g.connect(p); p.connect(this.ambBus);
      src.start(t, rnd(0, 2)); src.stop(t + 0.18);
    });
  }
  _playJetWash() {
    const ctx = this.ctx, t = ctx.currentTime + 0.05;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(240, t); bp.frequency.exponentialRampToValueAtTime(520, t + 4.5); bp.frequency.exponentialRampToValueAtTime(180, t + 11.0);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.042, t + 4.2); g.gain.exponentialRampToValueAtTime(0.0002, t + 11.2);
    const p = ctx.createStereoPanner();
    const dir = Math.random() < 0.5 ? -1 : 1;
    p.pan.setValueAtTime(-0.7 * dir, t); p.pan.linearRampToValueAtTime(0.7 * dir, t + 11.0);
    src.connect(bp); bp.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 11.6);
  }
  _playSpinnerPass() {
    const ctx = this.ctx, t = ctx.currentTime + 0.04;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.6;
    lp.frequency.setValueAtTime(140, t); lp.frequency.exponentialRampToValueAtTime(245, t + 4.0); lp.frequency.exponentialRampToValueAtTime(115, t + 9.5);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(76, t); o.frequency.exponentialRampToValueAtTime(64, t + 9.5);
    const og = ctx.createGain(); og.gain.value = 0.022;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.036, t + 3.8); g.gain.exponentialRampToValueAtTime(0.0002, t + 9.8);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(-0.72, t); p.pan.linearRampToValueAtTime(0.72, t + 9.5);
    src.connect(lp); lp.connect(g); o.connect(og); og.connect(p); g.connect(p);
    p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 10.2); o.start(t); o.stop(t + 10.2);
  }
  _playAirshipDrone() {
    const ctx = this.ctx, t = ctx.currentTime + 0.05;
    const o1 = ctx.createOscillator(); o1.type = 'sine';
    o1.frequency.setValueAtTime(54, t); o1.frequency.exponentialRampToValueAtTime(51, t + 14.0);
    const o2 = ctx.createOscillator(); o2.type = 'triangle';
    o2.frequency.setValueAtTime(108, t); o2.frequency.exponentialRampToValueAtTime(102, t + 14.0);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 145; lp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.024, t + 5.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 14.5);
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(-0.68, t); p.pan.linearRampToValueAtTime(0.28, t + 14.0);
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(p);
    p.connect(this.ambBus); p.connect(this.verbIn);
    o1.start(t); o1.stop(t + 14.8); o2.start(t); o2.stop(t + 14.8);
  }
  _playGlassTap() {
    const ctx = this.ctx, t = ctx.currentTime + 0.01;
    const o = ctx.createOscillator(); o.type = 'sine';
    const f = rnd(1400, 3100);
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.045);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(rnd(0.012, 0.026), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.85, 0.85);
    o.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    o.start(t); o.stop(t + 0.07);
  }
  _playAbyssSigh() {
    const ctx = this.ctx, t = ctx.currentTime + 0.05;
    const root = clamp(this.freq * 0.25, 58, 128);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(root * 1.12, t);
    o.frequency.exponentialRampToValueAtTime(root * 0.94, t + 5.8);
    const o2 = ctx.createOscillator(); o2.type = 'sine';
    o2.frequency.setValueAtTime(root * 2.24, t);
    o2.frequency.exponentialRampToValueAtTime(root * 1.88, t + 5.8);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.028, t + 2.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 6.4);
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.65, 0.65);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(p);
    p.connect(this.ambBus); p.connect(this.verbIn);
    o.start(t); o.stop(t + 6.6); o2.start(t); o2.stop(t + 6.6);
  }
  _playWaterLap(scale = 1.0) {
    const ctx = this.ctx, t = ctx.currentTime + 0.03;
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(rnd(260, 420), t);
    bp.frequency.exponentialRampToValueAtTime(rnd(140, 220), t + 1.4);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11 * scale, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 1.7);
    const p = ctx.createStereoPanner(); p.pan.value = rnd(-0.75, 0.75);
    src.connect(bp); bp.connect(g); g.connect(p); p.connect(this.ambBus); p.connect(this.verbIn);
    src.start(t, rnd(0, 2)); src.stop(t + 1.85);
  }

  /* Interactive "Play the Sky" touch/click harmonics */
  playSkyChime(hz, pan = 0) {
    const f = clamp(hz * 2, 340, 1480);
    this.playNote(f, 0.34, 3, pan, false); // crystalline tubular chime
  }
  playWaterRipple(hz, pan = 0) {
    const f = clamp(hz * 0.5, 130, 440);
    this.playNote(f, 0.42, 0, pan, false); // warm resonant bowl
    this.playDrop(0.32);
  }
  playSkySwell(hz, pan = 0) {
    this.playNote(clamp(hz, 160, 520), 0.24, 4, pan, true); // soft glass pad swell
  }

  _schedule() {
    const ctx = this.ctx; if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    this._bedSweep(now);                                       // beds that have been silent for a minute are stopped
    // rain-drop chimes (independent of the composer)
    if (this.drops > 0) {
      this._dropAcc = (this._dropAcc || 0) + 0.025 * this.drops * 4;
      if (Math.random() < this._dropAcc * 0.05) { this._dropAcc = 0; this.playDrop(rnd(0.2, 0.8)); }
    }
    if (this.rainLevel > 0.02 && Math.random() < 0.05 * this.rainLevel) this.playDrop(rnd(0.1, 0.4));
    if (this.scape === 1 && now > (this._thunderAt || 0)) { if (this._thunderAt) this.playThunder(0.5 + this.scapeLevel * 0.7); this._thunderAt = now + rnd(11, 34) / (0.6 + this.scapeLevel); }
    if (this.scape === 6 && now > (this._bubAt || 0)) { if (this._bubAt) this.playBubble(); this._bubAt = now + rnd(0.3, 2.6) / (0.4 + this.scapeLevel); }
    if (this.scape === 3 && now > (this._birdAt || 0)) { if (this._birdAt) this.playBird(); this._birdAt = now + rnd(0.7, 5.5) / (0.5 + this.scapeLevel); }
    this._tickRainstick(now);
    this._tickLake(now);
    this._tickChimes(now);
    this._tickCave(now);
    this._tickHorizonSfx(now);
    this.energy *= 0.99;
    if (this.style === 0 || this._transitioning) return;
    // Continuous non-grid ambient engines (16..24)
    if (this.style === 16) { this._tickAirports(now); return; }
    if (this.style === 17) { this._tickHarbour(now); return; }
    if (this.style === 18) { this._tickTears(now); return; }
    if (this.style === 19) { this._tickWinter(now); return; }
    if (this.style === 20) { this._tickTrain(now); return; }
    if (this.style === 21) { this._tickMirror(now); return; }
    if (this.style === 22) { this._tickOrbital(now); return; }
    if (this.style === 23) { this._tickDecay(now); return; }
    if (this.style === 24) { this._tickArctic(now); return; }
    if (this.style === 25) { this._tickLucid(now); return; }
    if (this.style === 26) { this._tickChamber(now); return; }
    if (this.style === 27) { this._tickNineRooms(now); return; }
    if (this.style === 28) { this._tickForestMist(now); return; }
    if (this.style === 29) { this._tickHighway(now); return; }
    if (this.style === 30) { this._tickDannyBoy(now); return; }
    if (this.style === 31) { this._tickWinterCarillon(now); return; }
    if (this.style === 32) { this._tickGymnopedie(now); return; }
    if (this.style === 33) { this._tickClairDeLune(now); return; }
    if (this.style === 34) { this._tickShenandoah(now); return; }
    if (this.style === 35) { this._tickSakura(now); return; }
    if (TUNE_STYLES[this.style]) { this._tickTune(now, TUNE_STYLES[this.style]); return; }
    if (this._next < now) this._next = now + 0.05;
    const stepLen = 60 / this.bpm / 2;      // eighth notes
    while (this._next < now + 0.18) {
      const swingOff = (this._step % 2 === 1) ? stepLen * this.swing * 0.6 : 0;
      this._tick(this._next + swingOff, this._step, stepLen);
      this._next += stepLen; this._step++;
    }
  }

  _tick(t, step, len) {
    // density ebbs and flows on two slow, unrelated cycles, so a phrase never repeats the same way twice
    const d = clamp(this.density * (0.82 + 0.3 * Math.sin(t / 41) * Math.sin(t / 97 + 1.3)), 0, 1);
    const inst = this.instrument;
    switch (this.style) {
      case 1: {   // Arpeggio Garden: a pattern that climbs and falls through the scale
        if (Math.random() > 0.35 + d * 0.65) return;
        const n = (SCALES[this.scaleIdx].steps || SCALES[this.scaleIdx].hz).length;
        const span = n * 2, i = this._arp % (span * 2 - 2); const idx = i < span ? i : span * 2 - 2 - i;
        this._arp++;
        if (step % 16 === 0 && Math.random() < 0.4) this._arp += Math.floor(rnd(0, 3));
        this.playNote(this.scaleHz(idx, 0), rnd(0.35, 0.65), inst, Math.sin(step * 0.4) * 0.6, false, t);
        break;
      }
      case 2: {   // Rain of Notes: random, sparse, floating
        if (Math.random() > d * 0.55) return;
        const deg = Math.floor(rnd(-2, 12));
        this.playNote(this.scaleHz(deg, 0), rnd(0.2, 0.55), pick([inst, inst, 3, 2]), rnd(-0.9, 0.9), false, t + rnd(0, len));
        break;
      }
      case 3: {   // Chord Pads: slow chord changes with a soft bowl root (scale-length aware)
        if (step % 16 === 0) {
          const n = (SCALES[this.scaleIdx].steps || SCALES[this.scaleIdx].hz).length;
          const prog = n === 5 ? [0, 3, 2, 4] : [0, 5, 3, 4];
          const root = prog[this._chord % prog.length] % n;
          this._chord++;
          [0, 2, 4].forEach((o, k) => this.playNote(this.scaleHz(root + o, 0), 0.5 - k * 0.07, 4, (k - 1) * 0.5, false, t + k * 0.15));
          this.playNote(this.scaleHz(root, -1), 0.5, 0, 0, false, t);
        } else if (step % 4 === 0 && Math.random() < d) {
          this.playNote(this.scaleHz(Math.floor(rnd(2, 9)), 1), rnd(0.2, 0.4), 3, rnd(-0.7, 0.7), false, t);
        }
        break;
      }
      case 4: {   // Melody Drift: a wandering line that remembers a motif
        if (Math.random() > 0.3 + d * 0.5) return;
        if (this._motif.length > 0 && step % 32 > 15 && Math.random() < 0.55) {
          const deg = this._motif[(step >> 1) % this._motif.length];
          this.playNote(this.scaleHz(deg, 0), rnd(0.4, 0.6), inst, -0.2, false, t);
        } else {
          this._deg = clamp(this._deg + pick([-2, -1, -1, 0, 1, 1, 2]), -3, 11);
          this.playNote(this.scaleHz(this._deg, 0), rnd(0.4, 0.65), inst, rnd(-0.4, 0.4), false, t);
          this._motif.push(this._deg); if (this._motif.length > 8) this._motif.shift();
        }
        if (step % 24 === 0) this.playNote(this.scaleHz(0, -1), 0.4, 0, 0, false, t);
        break;
      }
      case 5: {   // Euclidean Pulse
        if (!this._pat || step % 64 === 0) {
          const k = [3, 5, 7][Math.floor(rnd(0, 3))], n = [8, 8, 12][Math.floor(rnd(0, 3))];
          this._pat = { a: euclid(k, n), b: euclid(Math.max(2, k - 1), 16), na: n };
        }
        const a = this._pat.a[step % this._pat.na], b = this._pat.b[step % 16];
        if (a && Math.random() < 0.55 + d * 0.45) this.playNote(this.scaleHz(pick([0, 2, 4, 5]), 0), rnd(0.45, 0.7), inst, -0.4, false, t);
        if (b && Math.random() < 0.3 + d * 0.5) this.playNote(this.scaleHz(pick([7, 9, 11, 12]), 0), rnd(0.25, 0.45), inst === 1 ? 2 : inst, 0.5, false, t);
        if (step % 16 === 0) this.playNote(this.scaleHz(0, -1), 0.5, 0, 0, false, t);
        break;
      }
      case 6: {   // Wind Chimes: a breeze sets a few chimes ringing, then long quiet
        if (t < (this._gustAt || 0) || Math.random() > 0.07 + d * 0.2) return;
        const n = 2 + Math.floor(rnd(0, 6)); let when = t, v = rnd(0.35, 0.6); const pan0 = rnd(-0.8, 0.8);
        const ins = pick([3, 3, 3, 5]);
        for (let k = 0; k < n; k++) {
          this.playNote(this.scaleHz(Math.floor(rnd(5, 14)), 0), v, ins, clamp(pan0 + rnd(-0.25, 0.25), -1, 1), false, when);
          when += rnd(0.12, 0.55); v *= rnd(0.75, 0.95);
        }
        this._gustAt = when + rnd(3, 9);
        break;
      }
      case 7: {   // Bowl Swells: long, overlapping singing bowls that rise and fall like breath
        if (t < (this._swAt || 0)) return;
        const n = 1 + (Math.random() < 0.45 ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0);
        for (let k = 0; k < n; k++) {
          this.playNote(this.scaleHz(pick([0, 0, 2, 3, 4]), Math.random() < 0.35 ? -1 : 0), rnd(0.4, 0.7), 8, rnd(-0.6, 0.6), false, t + k * rnd(1.5, 3.5));
        }
        this._swAt = t + rnd(8, 18) / (0.5 + d);
        break;
      }
      case 8: {   // Tanpura Drone: Pa, Sa, Sa, low Sa, round and round, with a rare soft note above
        if (step % 2) return;
        const c = (step >> 1) % 4;
        const root = this.rootHz();
        this.playNote(root * [0.75, 1, 1, 0.5][c], c === 3 ? 0.5 : 0.42, 9, c % 2 ? 0.25 : -0.25, false, t);
        if (c === 3 && Math.random() < 0.16 + d * 0.25) this.playNote(this.scaleHz(pick([2, 3, 4, 5, 7]), 0), rnd(0.2, 0.35), 6, rnd(-0.5, 0.5), false, t + len * rnd(0.6, 1.8));
        break;
      }
      case 9: {   // Lullaby Box: a small tune on a music box, four phrases A A' B A, remade every so often
        if (step % 2) return;
        const slot = (step >> 1) % 16, bar = (step >> 5) % 4;
        if (!this._lull || (step % 128 === 0 && slot === 0)) this._lull = { A: this._lullPhrase(), B: this._lullPhrase() };
        const ph = bar === 2 ? this._lull.B : this._lull.A;
        let deg = ph[slot];
        if (bar === 1 && deg != null && Math.random() < 0.3) deg += pick([-1, 1]);
        if (slot % 8 === 0 && Math.random() < 0.7) this.playNote(this.scaleHz(0, -1), 0.3, 6, -0.3, false, t);
        if (deg == null) return;
        this.playNote(this.scaleHz(deg, 1), rnd(0.32, 0.5), 5, rnd(-0.3, 0.3), false, t);
        break;
      }
      case 10: {  // Gamelan Dream: a slow colotomic cycle. A deep gong closes each 32-step cycle, a smaller gong marks the middle,
                  // a kenong answers on the half-phrases, a soft melody walks the slendro or pelog notes, and now and then
                  // the players echo it an octave higher.
        const G = this._gam || (this._gam = { deg: 2, tun: Math.random() < 0.5 ? 0 : 1, cyc: 0 });
        const SL = [[0, 2.4, 4.8, 7.2, 9.6], [0, 1.2, 2.7, 6.7, 8.0]][G.tun];
        const gh = (deg, oct = 0) => { const n = SL.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n; return this.rootHz() * Math.pow(2, (SL[i] + 12 * (o + oct)) / 12); };
        const slot = step % 32;
        if (slot === 0) {
          this.playNote(gh(0, -2), 0.5, 11, 0, false, t);
          G.cyc++; if (G.cyc % 4 === 0 && Math.random() < 0.3) G.tun = 1 - G.tun;
        } else if (slot === 16) this.playNote(gh(3, -2), 0.32, 11, -0.2, false, t);
        if (slot % 8 === 4) this.playNote(gh(pick([1, 2, 4]), -1), 0.26, 10, 0.3, false, t);
        if (slot % 4 === 0) {
          G.deg = slot === 0 ? 0 : slot === 28 ? pick([0, 4]) : clamp(G.deg + pick([-2, -1, -1, 0, 1, 1, 2]), 0, 9);
          if (slot === 0 || Math.random() < 0.9) this.playNote(gh(G.deg, -1), rnd(0.34, 0.5), 10, rnd(-0.15, 0.15), false, t);
        } else if (slot % 2 === 0 && Math.random() < 0.12 + d * 0.35) {
          this.playNote(gh(G.deg + (Math.random() < 0.5 ? 5 : 0), 0), rnd(0.14, 0.26), 10, rnd(-0.7, 0.7), false, t);
        }
        if (slot === 24 && Math.random() < d * 0.5) {
          for (let k = 0; k < 4; k++) this.playNote(gh(G.deg + 4 - k, 0), rnd(0.12, 0.2), 10, rnd(-0.5, 0.5), false, t + k * len * 0.5);
        }
        break;
      }
      case 11: {  // Gregorian Chant: a cantor in the Dorian mode, mostly by step, each phrase settling on the final;
                  // now and then a second voice follows a fifth below, as in the earliest organum. Long rests between phrases.
        const C = this._chn || (this._chn = { deg: 0, n: 0, next: 0, vowel: 0, org: false });
        const DO = [0, 2, 3, 5, 7, 9, 10];
        const hz = (deg) => this._modeHz(DO, deg, 0, 98, 196);
        if (t < C.next) return;
        if (C.n === 0) { C.n = 5 + Math.floor(rnd(0, 5)); C.deg = pick([0, 2, 4]); C.vowel = Math.floor(rnd(0, 4)); C.org = Math.random() < 0.55; }
        const last = C.n === 1;
        C.deg = last ? 0 : clamp(C.deg + pick([-1, -1, 0, 1, 1, 2, -2]), 0, 6);
        const dur = last ? rnd(5, 7) : rnd(1.4, 3.0) * (Math.random() < 0.2 ? 1.6 : 1);
        this._fx = { dur, vowel: C.vowel };
        this.playNote(hz(C.deg), rnd(0.5, 0.62), 12, -0.15, false, t);
        if (C.org) { this._fx = { dur, vowel: (C.vowel + 1) % 4 }; this.playNote(hz(C.deg) * 2 / 3, 0.36, 12, 0.18, true, t + 0.05); }
        C.n--; C.next = t + dur * 0.95 + (last ? rnd(5, 10) : 0);
        break;
      }
      case 12: {  // Raga Dawn: a tanpura turning round, and a bansuri finding its way through Bhoopali in slow phrases that glide from note
                  // to note and settle on Sa, with a temple bowl at the close.
        const R = this._rag || (this._rag = { deg: 0, n: 0, next: 0 });
        const BH = [0, 2, 4, 7, 9];
        const hz = (deg) => this._modeHz(BH, deg, 0);
        if (step % 4 === 0) { const c = (step >> 2) % 4; this.playNote(this.rootHz() * [0.75, 1, 1, 0.5][c], c === 3 ? 0.3 : 0.26, 9, c % 2 ? 0.25 : -0.25, true, t); }
        if (t < R.next) return;
        if (R.n === 0) { R.n = 3 + Math.floor(rnd(0, 4)); R.deg = pick([0, 2, 4]); }
        const prev = R.deg, last = R.n === 1;
        R.deg = last ? pick([0, 0, 2]) : clamp(R.deg + pick([-2, -1, -1, 1, 1, 2]), 0, 6);
        const dur = last ? rnd(4, 6.5) : rnd(1.6, 3.2);
        this._fx = { dur, from: hz(prev) };
        this.playNote(hz(R.deg), rnd(0.42, 0.55), 13, 0.1, false, t);
        if (last && Math.random() < 0.5 + d * 0.3) this.playNote(this.rootHz() * 0.5, 0.3, 0, -0.2, true, t + dur * 0.8);
        R.n--; R.next = t + dur * 0.92 + (last ? rnd(4, 8) : 0);
        break;
      }
      case 13: {  // Nile Evening: a slow oud in Maqam Hijaz, its low tonic and fifth like a heartbeat, runs that descend home, and now and then a ney breathing over them.
        const N = this._nile || (this._nile = { deg: 4, n: 0, next: 0, ney: false });
        const HJ = [0, 1, 4, 5, 7, 8, 10];
        const hz = (deg) => this._modeHz(HJ, deg, 0);
        if (step % 8 === 0) this.playNote(this._modeHz(HJ, 0, -1), 0.34, 14, -0.2, true, t);
        if (step % 8 === 4 && Math.random() < 0.6) this.playNote(this._modeHz(HJ, 4, -1), 0.24, 14, 0.2, true, t);
        if (t < N.next) return;
        if (N.n === 0) { N.n = 4 + Math.floor(rnd(0, 4)); N.deg = pick([4, 5, 6]); N.ney = Math.random() < 0.55; }
        const last = N.n === 1;
        N.deg = last ? 0 : clamp(N.deg + pick([-1, -1, -1, 0, 1]), 0, 7);
        this.playNote(hz(N.deg), rnd(0.34, 0.5), 14, rnd(-0.3, 0.3), false, t);
        if (N.n === 3 && N.ney) { this._fx = { dur: rnd(4, 6), ney: true }; this.playNote(hz(pick([0, 4])), 0.42, 13, 0.1, true, t + 0.2); }
        N.n--; N.next = t + (last ? rnd(5, 9) : rnd(0.7, 1.5));
        break;
      }
      case 14: {  // Neon Nocturne: slow analog brass swelling through a minor progression over a deep bass, a lead voice that glides
                  // between long notes, and soft electric-piano bells drifting through the chord. Unhurried, like rain at night.
        const N = this._neon || (this._neon = { c: -1, deg: 4, n: 0, next: 0 });
        const AE = [0, 2, 3, 5, 7, 8, 10];
        const PROG = [0, 5, 3, 6];
        const slot = step % 32;
        if (slot === 0) {
          N.c = (N.c + 1) % PROG.length;
          const r = PROG[N.c], dur = len * 32 + 1.5;
          [0, 2, 4, 7].forEach((o, k) => { this._fx = { dur: dur - k * 0.6 }; this.playNote(this._modeHz(AE, r + o, 0, 110, 220), 0.42 - k * 0.05, 15, (k - 1.5) * 0.35, k > 0, t + k * 0.35); });
          this._fx = { dur, sub: true }; this.playNote(this._modeHz(AE, r, -1, 110, 220), 0.45, 15, 0, true, t);
        }
        const r = PROG[Math.max(N.c, 0)];
        if (slot % 4 === 2 && Math.random() < 0.16 + d * 0.3) this.playNote(this._modeHz(AE, r + pick([0, 2, 4, 7]), 0, 196, 392), rnd(0.18, 0.3), 16, rnd(-0.7, 0.7), true, t);
        if (t < N.next) return;
        if (N.n === 0) N.n = 3 + Math.floor(rnd(0, 3));
        const last = N.n === 1, prev = N.deg;
        N.deg = last ? clamp(r + pick([0, 2, 4]), 0, 8) : clamp(N.deg + pick([-2, -1, -1, 1, 1, 2, 3]), 0, 8);
        const dur = last ? rnd(4.5, 7) : rnd(2.2, 4.2);
        this._fx = { dur, from: this._modeHz(AE, prev, 0, 147, 294), lead: true };
        this.playNote(this._modeHz(AE, N.deg, 0, 147, 294), rnd(0.42, 0.55), 15, rnd(-0.2, 0.2), false, t);
        N.n--; N.next = t + dur * 0.9 + (last ? rnd(6, 12) : 0);
        break;
      }
      case 15: {  // Piano Nocturne: a felt piano in no hurry (scale-length aware across 5-, 6-, and 7-note scales)
        const n = (SCALES[this.scaleIdx].steps || SCALES[this.scaleIdx].hz).length;
        const P = this._noc || (this._noc = { c: -1, deg: n, rest: 0 });
        const PROG = n === 5 ? [0, 3, 2, 4, 0, 2, 3, 4] : [0, 5, 3, 4, 0, 3, 5, 4];
        const slot = step % 16;
        if (slot === 0) P.c = (P.c + 1) % PROG.length;
        const r = PROG[Math.max(P.c, 0)] % n;
        const fifth = Math.max(2, Math.round(n * 0.58));
        const third = Math.max(1, Math.round(n * 0.3));
        const LH = { 0: [r, -1, 0.42], 3: [r + fifth, -1, 0.3], 6: [r + third, 0, 0.27], 10: [r + fifth, 0, 0.22] };
        if (LH[slot]) { const [dg, oc, v] = LH[slot]; this.playNote(this.scaleHz(dg, oc), v * rnd(0.9, 1.05), 7, -0.25 + slot * 0.02, false, t + rnd(0, 0.03)); }
        if (slot % 2 || t < P.rest) return;
        if (Math.random() > 0.22 + d * 0.35) return;
        const tones = [r, r + third, r + fifth, r + n];
        P.deg = Math.random() < 0.6 ? pick(tones) + n : clamp(P.deg + pick([-1, 1]), n - 1, n * 2);
        this.playNote(this.scaleHz(P.deg, 0), rnd(0.28, 0.42), 7, rnd(0.1, 0.4), false, t + rnd(0, 0.04));
        if (Math.random() < 0.18) P.rest = t + len * rnd(6, 14);      // a breath between phrases
        break;
      }
      default: break;
    }
  }

  // Airports Drift (Style 16): homage to Brian Eno's incommensurable tape-loop ambient architecture.
  // Six non-divisible loops (17.3 s, 23.1 s, 29.7 s, 37.4 s, 43.9 s, 53.2 s) drift endlessly in and out of phase
  // over non-resolving Lydian intervals with subtle analog tape-wow drift (±4 cents) and breathing dynamics.
  _tickAirports(now) {
    const LYD = [0, 2, 4, 6, 7, 9, 11];
    // Subtle analog reel-to-reel tape wow (±4 cents) so timbre and tuning gently breathe over long sessions
    const wow = 1 + 0.0022 * Math.sin(now * 0.17) + 0.0011 * Math.sin(now * 0.071 + 1.4);
    const hz = (deg, oct = 0, lo = 130, hi = 520) => this._modeHz(LYD, deg, oct, lo, hi) * wow;
    if (!this._air) {
      this._air = {
        loops: [
          { len: 17.3, next: now + 0.25, cyc: 0 },   // 0: Felt Piano sparse motif A (3 notes + open air)
          { len: 23.1, next: now + 4.1, cyc: 0 },    // 1: Felt Piano questioning interval B
          { len: 29.7, next: now + 6.8, cyc: 0 },    // 2: Wordless choir vowel 'ah' (upper airy)
          { len: 37.4, next: now + 11.4, cyc: 0 },   // 3: Wordless choir vowel 'oh' (warm mid)
          { len: 43.9, next: now + 15.8, cyc: 0 },   // 4: Deep warm analog glass pad breath
          { len: 53.2, next: now + 23.5, cyc: 0 },   // 5: Distant sunlit bell shimmer
        ],
      };
    }
    const L = this._air.loops;
    const dyn = 0.86 + 0.14 * Math.sin(now * 0.043);
    if (now >= L[0].next) {
      L[0].next = now + L[0].len * rnd(0.96, 1.04); L[0].cyc++;
      const phrase = L[0].cyc % 3 === 0 ? [9, 6, 4] : [7, 4, 2];
      const t0 = now + 0.04;
      this.playNote(hz(phrase[0], 0, 220, 480), rnd(0.24, 0.34) * dyn, 7, -0.34, false, t0);
      this.playNote(hz(phrase[1], 0, 220, 480), rnd(0.20, 0.29) * dyn, 7, -0.22, true, t0 + rnd(1.5, 1.9));
      this.playNote(hz(phrase[2], 0, 220, 480), rnd(0.18, 0.26) * dyn, 7, -0.14, true, t0 + rnd(3.7, 4.3));
    }
    if (now >= L[1].next) {
      L[1].next = now + L[1].len * rnd(0.96, 1.04); L[1].cyc++;
      const pair = L[1].cyc % 2 === 0 ? [11, 7] : [4, 0];
      const t0 = now + 0.04;
      this.playNote(hz(pair[0], 0, 200, 460), rnd(0.20, 0.30) * dyn, 7, 0.36, false, t0);
      this.playNote(hz(pair[1], 0, 180, 420), rnd(0.18, 0.26) * dyn, 7, 0.24, true, t0 + rnd(2.5, 3.1));
    }
    if (now >= L[2].next) {
      L[2].next = now + L[2].len * rnd(0.96, 1.04); L[2].cyc++;
      const deg = pick([4, 7, 9]);
      this._fx = { dur: rnd(6.8, 8.6), vowel: L[2].cyc % 3 === 0 ? 2 : 0 };
      this.playNote(hz(deg, 0, 174, 349), rnd(0.24, 0.32) * dyn, 12, -0.44, false, now + 0.05);
    }
    if (now >= L[3].next) {
      L[3].next = now + L[3].len * rnd(0.96, 1.04); L[3].cyc++;
      const deg = pick([0, 2, 6]);
      this._fx = { dur: rnd(7.6, 9.4), vowel: 1 };
      this.playNote(hz(deg, 0, 146, 294), rnd(0.24, 0.32) * dyn, 12, 0.46, true, now + 0.05);
    }
    if (now >= L[4].next) {
      L[4].next = now + L[4].len * rnd(0.96, 1.04); L[4].cyc++;
      const t0 = now + 0.05;
      this.playNote(hz(0, -1, 110, 220), rnd(0.22, 0.30) * dyn, 4, -0.18, true, t0);
      this.playNote(hz(4, -1, 130, 260), rnd(0.16, 0.24) * dyn, 4, 0.18, true, t0 + 0.45);
    }
    if (now >= L[5].next) {
      L[5].next = now + L[5].len * rnd(0.96, 1.04); L[5].cyc++;
      this.playNote(hz(pick([6, 9, 11]), 1, 349, 660), rnd(0.15, 0.22) * dyn, 8, rnd(-0.5, 0.5), true, now + 0.05);
    }
  }

  // Harbour Nocturne (Style 17): inspired by Ryuichi Sakamoto & Hiroshi Yoshimura's nocturnal architectural ambient.
  // Intimate felt-piano maj9 / add9 voicings hanging in quiet air over a warm glass pad, with delicate harp & music-box
  // harmonics glistening like city windows reflected on dark harbour water.
  _tickHarbour(now) {
    const LYD = [0, 2, 4, 6, 7, 9, 11];
    const PROG = [0, 5, 3, 1, 4, 2]; // Imaj9 -> VIm9 -> IVmaj9 -> IIm9 -> Vadd9 -> IIIm7
    const hz = (deg, oct = 0, lo = 110, hi = 560) => this._modeHz(LYD, deg, oct, lo, hi);
    if (!this._harb) {
      this._harb = { c: -1, nextChord: now + 0.2, nextSpark: now + 3.2, nextMel: now + 4.8, deg: 4 };
    }
    const H = this._harb;
    if (now >= H.nextChord) {
      H.c = (H.c + 1) % PROG.length;
      const r = PROG[H.c], t0 = now + 0.05;
      // Soft left-hand open fifth + gently rolled upper 9th & 3rd on Felt Piano
      this.playNote(hz(r, -1, 110, 220), rnd(0.30, 0.38), 7, -0.28, false, t0);
      this.playNote(hz(r + 4, -1, 146, 294), rnd(0.22, 0.29), 7, -0.10, true, t0 + rnd(0.65, 0.95));
      this.playNote(hz(r + 8, 0, 240, 520), rnd(0.24, 0.32), 7, 0.16, true, t0 + rnd(1.5, 2.0));
      this.playNote(hz(r + 6, 0, 220, 480), rnd(0.18, 0.25), 7, 0.32, true, t0 + rnd(2.8, 3.6));
      // Warm breathing Glass Pad on alternate bars
      if (H.c % 2 === 0) {
        this.playNote(hz(r, -1, 98, 196), 0.22, 4, -0.22, true, t0 + 0.25);
        this.playNote(hz(r + 2, 0, 196, 392), 0.15, 4, 0.22, true, t0 + 0.9);
      }
      H.nextChord = now + rnd(10.5, 14.5);
    }
    const r = PROG[Math.max(H.c, 0)];
    if (now >= H.nextMel) {
      H.deg = Math.random() < 0.55 ? pick([r + 2, r + 4, r + 6, r + 8]) : clamp(H.deg + pick([-2, -1, 1, 2]), 0, 12);
      const t0 = now + 0.05;
      this.playNote(hz(H.deg, 0, 260, 560), rnd(0.20, 0.30), 7, rnd(-0.1, 0.45), false, t0);
      if (Math.random() < 0.45) this.playNote(hz(H.deg + pick([-1, 1, 2]), 0, 260, 560), rnd(0.15, 0.24), 7, rnd(0.0, 0.5), true, t0 + rnd(1.8, 2.8));
      H.nextMel = now + rnd(6.5, 11.5);
    }
    if (now >= H.nextSpark) {
      const sparkInst = Math.random() < 0.6 ? 6 : 5; // Soft Harp or Music Box harbour light shimmer
      this.playNote(hz(r + pick([4, 6, 8, 11]), 1, 330, 650), rnd(0.12, 0.20), sparkInst, rnd(-0.68, 0.68), true, now + 0.04);
      H.nextSpark = now + rnd(4.5, 9.5) / (0.6 + this.density * 0.8);
    }
  }

  // Tears in Rain (Style 18): contemplative homage to Vangelis's Blade Runner (Blade Runner Blues, Rachel's Song,
  // Memories of Green, Tears in Rain). Colossal CS-80 brass swells over sub-bass, aching slow ribbon-glissando lead,
  // ethereal wordless choir veil, and sparse electric-piano raindrops echoing in long plate reverb.
  _tickTears(now) {
    const AE = [0, 2, 3, 5, 7, 8, 10]; // Aeolian minor gravity
    const PROG = [0, 5, 3, 4];         // i -> VI(maj7) -> iv(9) -> v(sus)
    const hz = (deg, oct = 0, lo = 98, hi = 440) => this._modeHz(AE, deg, oct, lo, hi);
    if (!this._tears) {
      this._tears = { c: -1, nextPad: now + 0.2, nextLead: now + 4.5, nextChoir: now + 9.5, nextEp: now + 2.8, deg: 4 };
    }
    const T = this._tears;
    if (now >= T.nextPad) {
      T.c = (T.c + 1) % PROG.length;
      const r = PROG[T.c], dur = rnd(13.5, 17.5), t0 = now + 0.06;
      // Colossal slow-opening CS-80 brass chord (4 staggered voices + deep sub-octave analog bass)
      [0, 2, 4, 6].forEach((o, k) => {
        this._fx = { dur: dur - k * 0.7 };
        this.playNote(hz(r + o, 0, 110, 240), (0.34 - k * 0.045), 15, (k - 1.5) * 0.40, k > 0, t0 + k * 0.55);
      });
      this._fx = { dur: dur + 1.0, sub: true };
      this.playNote(hz(r, -1, 73, 146), 0.44, 15, 0, true, t0);
      T.nextPad = now + dur * 0.92;
    }
    const r = PROG[Math.max(T.c, 0)];
    // Expressive crying CS-80 solo ribbon-glissando phrase, then long rainy silence
    if (now >= T.nextLead) {
      const prev = T.deg;
      T.deg = Math.random() < 0.55 ? pick([r, r + 2, r + 4, r + 6]) : clamp(T.deg + pick([-2, -1, 1, 2, 3]), 0, 9);
      const dur = rnd(5.2, 8.4), t0 = now + 0.05;
      this._fx = { dur, from: hz(prev, 0, 174, 349), lead: true };
      this.playNote(hz(T.deg, 0, 174, 349), rnd(0.34, 0.46), 15, rnd(-0.22, 0.22), false, t0);
      T.nextLead = now + dur + rnd(6.5, 13.5);
    }
    // Ethereal Rachel's Song wordless vowel choir floating gently above the brass
    if (now >= T.nextChoir) {
      const dur = rnd(7.5, 10.5);
      this._fx = { dur, vowel: pick([0, 1, 2]) };
      this.playNote(hz(r + pick([2, 4, 7]), 0, 165, 330), rnd(0.20, 0.28), 12, rnd(-0.5, 0.5), true, now + 0.06);
      T.nextChoir = now + rnd(18.0, 28.0);
    }
    // Memories of Green glassy electric-piano bell droplets echoing through the fog
    if (now >= T.nextEp) {
      this.playNote(hz(r + pick([0, 2, 4, 6, 7]), 1, 260, 520), rnd(0.14, 0.24), 16, rnd(-0.72, 0.72), true, now + 0.04);
      T.nextEp = now + rnd(3.2, 7.2) / (0.55 + this.density * 0.9);
    }
  }

  // Winter Hearth (Style 19): Satie × Ólafur Arnalds intimate snowy felt piano.
  // Slow breathing waltz-like left-hand root + open triad over warm glass pad, with high crystal music-box snowfall.
  _tickWinter(now) {
    const MAJ = [0, 2, 4, 5, 7, 9, 11];
    const PROG = [0, 4, 5, 3, 1, 4, 2, 5];
    const hz = (deg, oct = 0, lo = 110, hi = 560) => this._modeHz(MAJ, deg, oct, lo, hi);
    if (!this._wint) this._wint = { c: -1, nextBar: now + 0.2, nextFlake: now + 2.8, deg: 7 };
    const W = this._wint;
    if (now >= W.nextBar) {
      W.c = (W.c + 1) % PROG.length;
      const r = PROG[W.c], t0 = now + 0.05, beat = rnd(1.55, 1.85);
      // Warm gymnopedie-style 3-beat sway on Felt Piano
      this.playNote(hz(r, -1, 98, 196), rnd(0.32, 0.40), 7, -0.26, false, t0);
      this.playNote(hz(r + 2, 0, 196, 392), rnd(0.22, 0.28), 7, 0.10, true, t0 + beat);
      this.playNote(hz(r + 4, 0, 220, 440), rnd(0.20, 0.26), 7, 0.22, true, t0 + beat * 1.04);
      this.playNote(hz(r + 6, 0, 240, 480), rnd(0.16, 0.22), 7, 0.16, true, t0 + beat * 2.02);
      if (Math.random() < 0.72) {
        W.deg = Math.random() < 0.5 ? pick([r + 4, r + 6, r + 7, r + 9]) : clamp(W.deg + pick([-2, -1, 1, 2]), 4, 12);
        this.playNote(hz(W.deg, 0, 280, 560), rnd(0.20, 0.30), 7, rnd(-0.1, 0.35), false, t0 + beat * rnd(1.3, 2.2));
      }
      if (W.c % 2 === 0) this.playNote(hz(r, -1, 98, 196), 0.20, 4, 0, true, t0 + 0.2);
      W.nextBar = now + beat * 3.1;
    }
    if (now >= W.nextFlake) {
      const r = PROG[Math.max(W.c, 0)];
      this.playNote(hz(r + pick([4, 6, 7, 9, 11]), 1, 360, 650), rnd(0.10, 0.18), 5, rnd(-0.7, 0.7), true, now + 0.04);
      W.nextFlake = now + rnd(3.6, 8.2) / (0.6 + this.density * 0.8);
    }
  }

  // Night Train (Style 20): hypnotic, velvety sleeper-train rail cadence.
  // Soft muted handpan + felt piano 6/8 nocturnal sway gliding over slow harmonic pad changes.
  _tickTrain(now) {
    const DOR = [0, 2, 3, 5, 7, 9, 10];
    const PROG = [0, 3, 5, 4];
    const hz = (deg, oct = 0, lo = 110, hi = 520) => this._modeHz(DOR, deg, oct, lo, hi);
    if (!this._trn) this._trn = { step: 0, c: 0, nextStep: now + 0.15, nextPad: now + 0.25 };
    const T = this._trn;
    if (now >= T.nextPad) {
      T.c = (T.c + 1) % PROG.length;
      const r = PROG[T.c], t0 = now + 0.04;
      this.playNote(hz(r, -1, 98, 196), 0.26, 4, -0.30, true, t0);
      this.playNote(hz(r + 4, 0, 196, 392), 0.20, 4, 0.30, true, t0 + 0.4);
      T.nextPad = now + rnd(13.0, 17.0);
    }
    if (now >= T.nextStep) {
      const r = PROG[T.c], s = T.step % 6;
      const stepDur = 60 / clamp(this.bpm, 36, 78) * 0.42;
      const pat = [0, 4, 2, 4, 6, 4];
      const accent = s === 0 ? 0.28 : s === 3 ? 0.22 : 0.14;
      // Soft muted rail pulse: Handpan on beat 0/3, quiet Felt Piano / Kalimba in between
      if (s === 0 || s === 3 || Math.random() < 0.45 + this.density * 0.45) {
        const ins = (s === 0 || s === 3) ? 1 : (Math.random() < 0.65 ? 7 : 2);
        const oct = s === 0 ? -1 : 0;
        this.playNote(hz(r + pat[s], oct, 130, 460), accent * rnd(0.88, 1.08), ins, (s - 2.5) * 0.16, s !== 0, now + 0.03);
      }
      // Occasional distant high chime passing like a station light
      if (s === 4 && Math.random() < 0.14 + this.density * 0.18) {
        this.playNote(hz(r + pick([7, 9, 11]), 1, 330, 620), rnd(0.12, 0.20), 6, rnd(-0.6, 0.6), true, now + 0.05);
      }
      T.step++;
      T.nextStep = now + stepDur * (s % 3 === 0 ? 1.04 : 0.98);
    }
  }

  // Mirror Plateaux (Style 21): homage to Harold Budd & Brian Eno (The Plateaux of Mirror).
  // Cavernous soft-pedal felt piano chords suspended in shimmering mirror fifths and slow harp halo echoes.
  _tickMirror(now) {
    const LYD = [0, 2, 4, 6, 7, 9, 11];
    const PROG = [0, 3, 5, 2, 4, 1];
    const hz = (deg, oct = 0, lo = 110, hi = 560) => this._modeHz(LYD, deg, oct, lo, hi);
    if (!this._mir) this._mir = { c: -1, nextChord: now + 0.2, nextEcho: now + 4.4, deg: 4 };
    const M = this._mir;
    if (now >= M.nextChord) {
      M.c = (M.c + 1) % PROG.length;
      const r = PROG[M.c], t0 = now + 0.05;
      // Sparse luminous chord: deep root + slow rolled 5th, 9th, #11 shimmer
      this.playNote(hz(r, -1, 98, 196), rnd(0.28, 0.36), 7, -0.22, false, t0);
      this.playNote(hz(r + 4, 0, 196, 392), rnd(0.22, 0.28), 7, 0.08, true, t0 + rnd(0.85, 1.35));
      this.playNote(hz(r + 8, 0, 240, 520), rnd(0.20, 0.26), 7, 0.26, true, t0 + rnd(2.1, 2.9));
      // Mirror reflection: quiet high electric-piano halo answering 3 seconds later
      this.playNote(hz(r + 6, 1, 310, 620), rnd(0.14, 0.21), 16, -0.35, true, t0 + rnd(3.2, 4.2));
      if (M.c % 2 === 0) this.playNote(hz(r, -1, 98, 196), 0.18, 8, 0, true, t0 + 0.3);
      M.nextChord = now + rnd(12.0, 16.5);
    }
    if (now >= M.nextEcho) {
      const r = PROG[Math.max(M.c, 0)];
      M.deg = Math.random() < 0.6 ? pick([r + 2, r + 4, r + 6, r + 8]) : clamp(M.deg + pick([-1, 1, 2]), 0, 11);
      this.playNote(hz(M.deg, 0, 240, 540), rnd(0.16, 0.25), 6, rnd(-0.55, 0.55), true, now + 0.05);
      M.nextEcho = now + rnd(6.0, 10.5) / (0.6 + this.density * 0.7);
    }
  }

  // Orbital Drift (Style 22): homage to Steve Roach (Structures from Silence).
  // Vast, weightless slow-blooming poly-brass and glass-pad stasis unfolding over 18-26 second harmonic cycles.
  _tickOrbital(now) {
    const MAJ = [0, 2, 4, 7, 9, 11];
    const PROG = [0, 3, 4, 1];
    const hz = (deg, oct = 0, lo = 82, hi = 440) => this._modeHz(MAJ, deg, oct, lo, hi);
    if (!this._orb) this._orb = { c: -1, nextWave: now + 0.2, nextStar: now + 7.5 };
    const O = this._orb;
    if (now >= O.nextWave) {
      O.c = (O.c + 1) % PROG.length;
      const r = PROG[O.c], dur = rnd(18.0, 24.0), t0 = now + 0.06;
      [0, 3, 4, 6].forEach((o, k) => {
        this._fx = { dur: dur - k * 1.1 };
        this.playNote(hz(r + o, k === 0 ? -1 : 0, 82, 260), 0.30 - k * 0.04, 15, (k - 1.5) * 0.42, k > 0, t0 + k * 0.9);
      });
      this.playNote(hz(r + 3, 0, 174, 349), 0.22, 4, 0, true, t0 + 1.8);
      O.nextWave = now + dur * 0.88;
    }
    if (now >= O.nextStar) {
      const r = PROG[Math.max(O.c, 0)];
      this.playNote(hz(r + pick([3, 4, 5, 6]), 1, 320, 640), rnd(0.12, 0.20), 8, rnd(-0.6, 0.6), true, now + 0.05);
      O.nextStar = now + rnd(9.5, 16.0);
    }
  }

  // Velvet Decay (Style 23): homage to William Basinski (The Disintegration Loops).
  // A warm nostalgic 11.4 s orchestral tape-loop phrase with subtle analog pitch drift and organic generational softening.
  _tickDecay(now) {
    const DOR = [0, 2, 3, 5, 7, 9, 10];
    const wow = 1 + 0.0032 * Math.sin(now * 0.23) + 0.0014 * Math.sin(now * 0.09 + 2.1);
    const hz = (deg, oct = 0, lo = 98, hi = 420) => this._modeHz(DOR, deg, oct, lo, hi) * wow;
    if (!this._dec) {
      this._dec = { cyc: 0, nextLoop: now + 0.2, motif: [0, 4, 3, 2, 0] };
    }
    const D = this._dec;
    if (now >= D.nextLoop) {
      const t0 = now + 0.05, loopLen = 11.4;
      // Gentle entropy arc over 12 cycles then quiet rebirth
      const age = (D.cyc % 12) / 11;
      const keep = 1.0 - age * 0.48;
      // Warm analog tape brass bed + melancholic descending phrase
      this._fx = { dur: loopLen * 0.86 };
      this.playNote(hz(0, -1, 98, 196), 0.28 * (0.7 + 0.3 * keep), 15, -0.22, false, t0);
      this._fx = { dur: loopLen * 0.78 };
      this.playNote(hz(4, -1, 130, 260), 0.22 * (0.65 + 0.35 * keep), 15, 0.24, true, t0 + 0.45);
      D.motif.forEach((dg, k) => {
        // Organic tape drop-outs increase softly across cycles, then reset cleanly
        if (Math.random() < keep + 0.25) {
          this.playNote(hz(dg, 0, 196, 392), rnd(0.18, 0.26) * (0.68 + 0.32 * keep), k % 2 ? 7 : 4, (k - 2) * 0.18, k > 0, t0 + k * 2.05 + rnd(-0.04, 0.04));
        }
      });
      D.cyc++;
      if (D.cyc % 12 === 0) D.motif = pick([[0, 4, 3, 2, 0], [0, 5, 4, 2, 0], [2, 4, 6, 4, 0]]);
      D.nextLoop = now + loopLen * rnd(0.99, 1.01);
    }
  }

  // Arctic Stillness (Style 24): homage to Biosphere (Substrata).
  // Frostbound sub-zero harmonic drone with vast silences and crystalline ice-bell partials drifting across stereo space.
  _tickArctic(now) {
    const MIN = [0, 2, 3, 7, 10];
    const hz = (deg, oct = 0, lo = 82, hi = 560) => this._modeHz(MIN, deg, oct, lo, hi);
    if (!this._arc) this._arc = { nextDrone: now + 0.2, nextIce: now + 4.2, c: 0 };
    const A = this._arc;
    if (now >= A.nextDrone) {
      const roots = [0, 0, 3, 2];
      const r = roots[A.c % roots.length], t0 = now + 0.05;
      this.playNote(hz(r, -1, 82, 164), 0.28, 8, -0.18, false, t0);
      this.playNote(hz(r + 3, -1, 110, 220), 0.20, 4, 0.22, true, t0 + 1.2);
      this._fx = { dur: rnd(8.5, 11.5), vowel: 2 };
      this.playNote(hz(r + 1, 0, 146, 294), 0.16, 12, rnd(-0.35, 0.35), true, t0 + 2.8);
      A.c++;
      A.nextDrone = now + rnd(15.0, 21.0);
    }
    if (now >= A.nextIce) {
      const ins = Math.random() < 0.6 ? 3 : 5;
      this.playNote(hz(pick([0, 2, 3, 4, 6]), 1, 330, 660), rnd(0.12, 0.22), ins, rnd(-0.8, 0.8), true, now + 0.04);
      A.nextIce = now + rnd(5.2, 11.5) / (0.55 + this.density * 0.8);
    }
  }

  // Lucid Stillness (Style 25): homage to Aphex Twin – Selected Ambient Works Volume II.
  // Beatless nocturnal drift in pure 5-limit Just Intonation (Dorian): three ultra-slow detuned pad/swell arcs
  // overlapping at prime periods (19.1 s, 29.3 s, 37.7 s) plus distant warm fog-like harmonic swells.
  _tickLucid(now) {
    const DOR = [0, 2, 3, 5, 7, 9, 10];
    const justHz = (deg, oct = 0, lo = 98, hi = 392) => {
      let b = this.rootHz(); while (b >= hi) b /= 2; while (b < lo) b *= 2;
      const n = DOR.length, o = Math.floor(deg / n), i = ((deg % n) + n) % n;
      return b * JUST[DOR[i]] * Math.pow(2, o + oct);
    };
    if (!this._luc) {
      this._luc = {
        a: { len: 19.1, next: now + 0.25, cyc: 0 },
        b: { len: 29.3, next: now + 6.4, cyc: 0 },
        c: { len: 37.7, next: now + 13.8, cyc: 0 },
        fog: now + 22.0,
      };
    }
    const L = this._luc;
    const det = 1 + 0.0018 * Math.sin(now * 0.11);
    if (now >= L.a.next) {
      L.a.next = now + L.a.len * rnd(0.96, 1.04); L.a.cyc++;
      const d0 = pick([0, 2, 4, 6]);
      this.playNote(justHz(d0, -1, 82, 180) * det, rnd(0.24, 0.32), 4, -0.34, false, now + 0.05);
      this.playNote(justHz(d0 + 4, 0, 165, 340) / det, rnd(0.16, 0.24), 4, 0.28, true, now + 0.7);
    }
    if (now >= L.b.next) {
      L.b.next = now + L.b.len * rnd(0.96, 1.04); L.b.cyc++;
      const d1 = pick([0, 3, 5, 7]);
      this.playNote(justHz(d1, 0, 146, 320), rnd(0.22, 0.30), 8, 0.38, true, now + 0.06);
    }
    if (now >= L.c.next) {
      L.c.next = now + L.c.len * rnd(0.96, 1.04); L.c.cyc++;
      this._fx = { dur: rnd(10.5, 14.0), vowel: 2 };
      this.playNote(justHz(pick([0, 2, 4]), 0, 130, 260), rnd(0.16, 0.23), 12, rnd(-0.4, 0.4), true, now + 0.06);
    }
    if (now >= L.fog) {
      L.fog = now + rnd(26.0, 42.0);
      this._fx = { dur: rnd(11.0, 15.0) };
      this.playNote(justHz(pick([0, 4]), -1, 73, 146), rnd(0.20, 0.28), 15, rnd(-0.25, 0.25), true, now + 0.08);
    }
  }

  // Chamber of Dusk (Style 26): homage to Stars of the Lid – And Their Refinement of the Decline.
  // Glacial F Lydian chamber drone: bowed low cello harmonics, muted French horn fifths, and warm choral 'oo'
  // formants shifting imperceptibly once every 24-38 seconds with zero percussion.
  _tickChamber(now) {
    const LYD = [0, 2, 4, 6, 7, 9, 11];
    const PROG = [0, 4, 3, 5, 2, 1];
    const hz = (deg, oct = 0, lo = 82, hi = 392) => this._modeHz(LYD, deg, oct, lo, hi);
    if (!this._chm) this._chm = { c: -1, nextChord: now + 0.2, nextChoir: now + 8.5 };
    const C = this._chm;
    if (now >= C.nextChord) {
      C.c = (C.c + 1) % PROG.length;
      const r = PROG[C.c], dur = rnd(24.0, 36.0), t0 = now + 0.08;
      // Bowed cello root + muted French-horn fifth + warm upper third blooming slowly
      this._fx = { dur: dur * 0.96, sub: true };
      this.playNote(hz(r, -1, 65, 130), 0.34, 15, -0.22, false, t0);
      this._fx = { dur: dur * 0.88 };
      this.playNote(hz(r + 4, -1, 110, 220), 0.28, 15, 0.24, true, t0 + 1.8);
      this._fx = { dur: dur * 0.80 };
      this.playNote(hz(r + 2, 0, 174, 349), 0.22, 15, -0.35, true, t0 + 4.2);
      this.playNote(hz(r + 6, 0, 220, 440), 0.18, 4, 0.35, true, t0 + 6.5);
      C.nextChord = now + dur * 0.84; // deep overlap so chord boundaries vanish
    }
    if (now >= C.nextChoir) {
      const r = PROG[Math.max(C.c, 0)];
      this._fx = { dur: rnd(12.0, 16.5), vowel: 2 }; // warm 'oo' choral veil
      this.playNote(hz(r + pick([0, 2, 4, 6]), 0, 146, 294), rnd(0.20, 0.27), 12, rnd(-0.45, 0.45), true, now + 0.06);
      C.nextChoir = now + rnd(16.0, 25.0);
    }
  }

  // Nine Quiet Rooms (Style 27): homage to Hiroshi Yoshimura – Music for Nine Post Cards (kankyō ongaku).
  // Intimate electric bell piano, delicate glass marimba/kalimba & soft harp leaving ~60% open air for quiet stillness.
  _tickNineRooms(now) {
    const HIRA = [0, 2, 4, 7, 9];
    const wow = 1 + 0.0018 * Math.sin(now * 0.15);
    const hz = (deg, oct = 0, lo = 165, hi = 580) => this._modeHz(HIRA, deg, oct, lo, hi) * wow;
    if (!this._nin) this._nin = { nextMotif: now + 0.35, nextPad: now + 1.2, deg: 2 };
    const N = this._nin;
    if (now >= N.nextPad) {
      const root = pick([0, 3, 2, 4]);
      this.playNote(hz(root, -1, 130, 260), 0.16, 4, rnd(-0.25, 0.25), true, now + 0.05);
      N.nextPad = now + rnd(16.0, 24.0);
    }
    if (now >= N.nextMotif) {
      // Sparse 2-3 note poetic vignette on Rhodes-like epiano + glass kalimba, then generous open air
      const len = Math.random() < 0.55 ? 2 : 3;
      let t0 = now + 0.04;
      for (let k = 0; k < len; k++) {
        N.deg = clamp(N.deg + pick([-2, -1, 1, 2]), 0, 8);
        const ins = k === 0 ? 16 : (Math.random() < 0.55 ? 2 : 16);
        this.playNote(hz(N.deg, 0, 220, 560), rnd(0.18, 0.28), ins, rnd(-0.48, 0.48), k > 0, t0);
        t0 += rnd(0.95, 2.1);
      }
      if (Math.random() < 0.35) this.playNote(hz(N.deg + 2, 1, 349, 640), rnd(0.11, 0.18), 6, rnd(-0.6, 0.6), true, t0 + rnd(0.8, 1.8));
      N.nextMotif = t0 + rnd(5.5, 11.5) / (0.65 + this.density * 0.7);
    }
  }

  // Ultra-soft muffled sub-pulse (<95 Hz) like distant footsteps on damp Black Forest moss (for Black Forest Mist)
  _playMossPulse(t) {
    const ctx = this.ctx; if (!ctx || this.muted) return;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(64, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 92; lp.Q.value = 0.5;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0002, t + 0.34);
    o.connect(lp); lp.connect(g); g.connect(this.musicGain);
    o.start(t); o.stop(t + 0.38);
  }

  // Black Forest Mist (Style 28): homage to Gas – Pop.
  // Blurred, deeply reverberated warm string-cloud chords in A minor floating above a barely audible 58 BPM moss sub-pulse.
  _tickForestMist(now) {
    const AE = [0, 2, 3, 5, 7, 8, 10];
    const PROG = [0, 5, 3, 4];
    const hz = (deg, oct = 0, lo = 98, hi = 420) => this._modeHz(AE, deg, oct, lo, hi);
    if (!this._gas) this._gas = { c: -1, nextCloud: now + 0.2, nextPulse: now + 0.3, beat: 0 };
    const G = this._gas;
    if (now >= G.nextCloud) {
      G.c = (G.c + 1) % PROG.length;
      const r = PROG[G.c], dur = rnd(14.5, 19.5), t0 = now + 0.06;
      [0, 2, 4, 6].forEach((o, k) => {
        this._fx = { dur: dur - k * 0.6 };
        this.playNote(hz(r + o, k === 0 ? -1 : 0, 98, 320), 0.24 - k * 0.03, 15, (k - 1.5) * 0.42, k > 0, t0 + k * 0.45);
      });
      this.playNote(hz(r + 2, 0, 196, 392), 0.18, 4, rnd(-0.3, 0.3), true, t0 + 1.4);
      G.nextCloud = now + dur * 0.82;
    }
    // Gentle 58 BPM muffled heartbeat sub-pulse (<95 Hz), ebbing smoothly in and out across 40 s misty waves
    const pulseLen = 60 / 58;
    if (now >= G.nextPulse) {
      const wave = 0.5 + 0.5 * Math.sin(now * 0.15);
      if (wave > 0.28) this._playMossPulse(now + 0.03);
      G.beat++;
      G.nextPulse = now + pulseLen;
    }
  }

  // Midnight Highway (Style 29): homage to The KLF – Chill Out.
  // 2 AM desert road-trip drift: gliding pedal-steel-like harmonic sixths, warm analog pad horizons,
  // quiet overtone choir breath, and distant velvety nocturnal rail/road cadence.
  _tickHighway(now) {
    const MIXO = [0, 2, 4, 5, 7, 9, 10];
    const PROG = [0, 6, 3, 0, 4, 3];
    const hz = (deg, oct = 0, lo = 98, hi = 460) => this._modeHz(MIXO, deg, oct, lo, hi);
    if (!this._hwy) this._hwy = { c: -1, nextHorizon: now + 0.2, nextSteel: now + 2.6, nextChoir: now + 9.0, deg: 4 };
    const H = this._hwy;
    if (now >= H.nextHorizon) {
      H.c = (H.c + 1) % PROG.length;
      const r = PROG[H.c], dur = rnd(14.0, 19.0), t0 = now + 0.05;
      this.playNote(hz(r, -1, 82, 164), 0.28, 4, -0.25, false, t0);
      this.playNote(hz(r + 4, 0, 165, 330), 0.20, 4, 0.25, true, t0 + 0.6);
      H.nextHorizon = now + dur * 0.88;
    }
    const r = PROG[Math.max(H.c, 0)];
    // Swelling pedal-steel-like gliding sixths (using smooth pitch-gliding flute/lead harmonics)
    if (now >= H.nextSteel) {
      const prev = H.deg;
      H.deg = pick([r, r + 2, r + 4, r + 5, r + 7]);
      const dur = rnd(4.2, 6.8), t0 = now + 0.05, pan = rnd(-0.42, 0.42);
      this._fx = { dur, from: hz(prev, 0, 196, 392) };
      this.playNote(hz(H.deg, 0, 196, 392), rnd(0.28, 0.38), 13, pan, false, t0);
      // Warm harmonic 6th/3rd shadow gliding alongside
      this._fx = { dur: dur * 0.92, from: hz(prev + 2, 0, 240, 460) };
      this.playNote(hz(H.deg + 2, 0, 240, 460), rnd(0.18, 0.25), 13, -pan * 0.7, true, t0 + 0.14);
      H.nextSteel = now + dur + rnd(4.5, 9.5);
    }
    // Whisper-quiet harmonic overtone choir fading softly in the desert night wind
    if (now >= H.nextChoir) {
      this._fx = { dur: rnd(8.5, 12.5), vowel: pick([0, 1, 2]) };
      this.playNote(hz(r + pick([0, 4]), 0, 130, 260), rnd(0.15, 0.22), 12, rnd(-0.5, 0.5), true, now + 0.06);
      H.nextChoir = now + rnd(17.0, 28.0);
    }
  }

  // Danny Boy (Style 30): Traditional Londonderry Air (1855, public domain) paired with Frederic Weatherly's 1913 lyrics.
  // Expressive rubato Irish air with Felt Piano / Bowed Cello lead, rolled Celtic Harp accompaniment, and synchronized lyric phrases.
  _tickDannyBoy(now) {
    const MAJ = [0, 2, 4, 5, 7, 9, 11];
    // [scaleDegree, beats, chordRootOrNull, coupletTagOrNull]
    const SCORE = [
      // Couplet 0: "Oh, Danny boy, the pipes, the pipes are calling, from glen to glen, and down the mountain side."
      [-1, 0.78, null, 0], [0, 0.78, null, null], [1, 0.88, null, null],
      [2, 2.25, 0, null], [1, 0.72, null, null], [2, 0.74, null, null], [5, 0.98, 3, null], [4, 0.86, null, null], [2, 0.76, null, null], [1, 0.72, null, null],
      [0, 1.32, null, null], [-2, 1.85, 3, null],
      [0, 0.78, null, null], [2, 0.78, null, null], [3, 0.84, null, null],
      [4, 2.15, 0, null], [5, 0.88, 5, null], [4, 0.82, null, null], [2, 0.76, null, null], [0, 0.76, null, null], [2, 0.88, null, null],
      [1, 2.75, 4, null],
      // Couplet 1: "The summer's gone, and all the roses falling, it's you, it's you must go and I must bide."
      [-1, 0.78, null, 1], [0, 0.78, null, null], [1, 0.88, null, null],
      [2, 2.25, 0, null], [1, 0.72, null, null], [2, 0.74, null, null], [5, 0.98, 3, null], [4, 0.86, null, null], [2, 0.76, null, null], [1, 0.72, null, null],
      [0, 1.32, null, null], [-2, 1.85, 3, null],
      [-1, 0.78, null, null], [0, 0.78, null, null], [1, 0.86, null, null],
      [2, 1.55, 0, null], [3, 0.78, null, null], [2, 0.86, 3, null], [1, 0.78, 4, null], [0, 0.78, null, null], [-2, 0.88, 4, null],
      [0, 2.95, 0, null],
      // Couplet 2: "But come ye back when summer's in the meadow, or when the valley's hushed and white with snow."
      [4, 0.78, null, 2], [5, 0.78, null, null], [6, 0.88, null, null],
      [7, 2.30, 3, null], [6, 0.78, null, null], [5, 0.78, null, null], [4, 0.88, 0, null], [2, 0.78, null, null], [0, 0.78, null, null],
      [4, 2.25, 5, null],
      [4, 0.78, null, null], [5, 0.78, null, null], [6, 0.88, null, null],
      [7, 2.15, 3, null], [6, 0.78, null, null], [5, 0.78, null, null], [4, 0.88, 0, null], [2, 0.88, null, null],
      [1, 2.75, 4, null],
      // Couplet 3: "It's I'll be here in sunshine or in shadow — oh, Danny boy, oh Danny boy, I love you so!"
      [4, 0.80, null, 3], [4, 0.80, null, null], [4, 0.90, null, null],
      [9, 2.65, 0, null], [8, 0.84, null, null], [8, 0.78, null, null], [7, 0.98, 3, null], [5, 0.88, null, null], [4, 0.82, null, null], [2, 0.78, null, null], [0, 0.78, null, null],
      [-2, 2.20, 3, null],
      [-1, 0.80, null, null], [0, 0.80, null, null], [1, 0.88, null, null],
      [2, 1.85, 0, null], [3, 0.80, null, null], [2, 0.80, null, null], [1, 0.84, 4, null], [0, 0.88, null, null], [-2, 0.88, null, null],
      [-3, 0.90, 4, null], [-1, 1.02, null, null],
      [0, 4.40, 0, null],
    ];
    if (!this._dan) {
      const starts = SCORE.map((e, k) => (k > 0 && e[3] != null ? k : -1)).filter((k) => k > 0);   // the start of each line of the song
      this._dan = { i: 0, verse: 0, nextAt: now + 0.25, starts, P: this._newPass('dan', starts, true) };
    }
    const D = this._dan;
    if (now < D.nextAt) return;
    let tonic = this.rootHz();
    while (tonic > 345) tonic *= 0.5;
    while (tonic < 210) tonic *= 2.0;
    tonic *= Math.pow(2, D.P.shift / 12);
    const degHz = (deg) => {
      const oct = Math.floor(deg / 7);
      const idx = ((deg % 7) + 7) % 7;
      const st = MAJ[idx];
      const ratio = this.intonation === 1 ? JUST[st] : this.intonation === 2 ? SHRUTI[st] : Math.pow(2, st / 12);
      return tonic * Math.pow(2, oct) * ratio;
    };
    const [deg, beats, ch, coup] = SCORE[D.i];
    if (coup != null) this.dannyLyricIdx = (D.verse % 2) * 4 + coup;
    const beatSec = 60 / clamp(this.bpm || 52, 36, 72) / D.P.tempo;
    const dur = beats * beatSec * rnd(0.97, 1.04); // gentle living rubato
    const t0 = now + 0.04;
    const leadHz = degHz(deg);
    const vel = (beats >= 2.0 ? 0.44 : beats >= 1.2 ? 0.36 : 0.29) * (deg >= 7 ? 1.12 : 1.0);
    // Warm Felt Piano lead + expressive Bowed Cello / Celtic Flute bloom on sustained melodic peaks
    const passing = ch == null && coup == null && beats < 1.1 && Math.random() < D.P.drop;   // a light passing note may be left out
    if (!passing) this.playNote(leadHz, vel, 7, rnd(-0.14, 0.14), false, t0);
    if (beats >= 1.45) {
      this._fx = { dur: Math.min(dur * 1.15, 5.2) };
      this.playNote(leadHz * (D.verse % 2 === 1 && deg >= 7 ? 1.0 : 0.5), vel * 0.62, D.verse % 2 === 1 ? 17 : 13, rnd(-0.22, 0.22), true, t0 + 0.05);
    }
    // Lush rolled Celtic Harp broken chord + whisper-soft warm Pad breath on harmonic changes
    if (ch != null) {
      const voicing = ch === 0 ? [-7, -3, 0, 2] : ch === 3 ? [-4, 0, 3, 5] : ch === 4 ? [-3, 1, 4, 6] : [-2, 2, 5, 7];
      voicing.forEach((vd, k) => {
        this.playNote(degHz(vd), 0.19 - k * 0.022, 6, -0.38 + k * 0.25, true, t0 + k * 0.11);
      });
      this._fx = { dur: Math.max(4.5, dur * 2.2) };
      this.playNote(degHz(ch - 7), 0.17, 4, rnd(-0.25, 0.25), true, t0 + 0.08);
    }
    D.i++;
    let rest = 0;
    if (D.i >= SCORE.length) {
      D.verse = (D.verse + 1) % 2;
      D.P = this._newPass('dan', D.starts);
      D.i = D.P.start; rest = D.P.rest;
    }
    D.nextAt = now + dur + rest;
  }

  // Winter Carillon (Style 31): Whisper-slow music-box / celesta & harp ambient meditation in pure 5-limit Just Intonation.
  // Subtly weaves spacious fragments of public-domain 1818 Silent Night (Gruber) and 1580 Greensleeves intervals into deep cavern reverb.
  _tickWinterCarillon(now) {
    // Pure 5-limit Just Intonation semitone ratios (beatless, crystalline winter bell overtones)
    const J5 = [1, 16 / 15, 9 / 8, 6 / 5, 5 / 4, 4 / 3, 45 / 32, 3 / 2, 8 / 5, 5 / 3, 9 / 5, 15 / 8];
    // Spacious recognizable fragments (semitones from tonic):
    // 0: Silent Night opening (G-A-G-E), 1: Silent Night high arch (D-D-B / C-C-G), 2: Silent Night gentle cadence (A-A-C-B-A-G-A-G-E),
    // 3: Greensleeves wistful rise (A-C-D-E-F-E-D-B), 4: Greensleeves gentle fall (G-A-B-C-A-A-G#-A)
    const FRAGS = [
      [[7, 2.2], [9, 1.0], [7, 1.5], [4, 4.2]],
      [[14, 2.4], [14, 1.2], [11, 4.0], [12, 2.2], [12, 1.2], [7, 4.4]],
      [[9, 2.0], [9, 1.2], [12, 2.0], [11, 1.1], [9, 1.2], [7, 2.2], [9, 1.1], [7, 1.4], [4, 4.5]],
      [[0, 1.8], [3, 2.4], [5, 1.4], [7, 2.2], [8, 1.1], [7, 1.4], [5, 2.4], [2, 3.8]],
      [[3, 2.0], [2, 1.2], [0, 2.4], [-1, 1.6], [0, 4.6]],
    ];
    if (!this._wcar) this._wcar = { frag: 0, idx: 0, nextNote: now + 0.35, nextPad: now + 0.1 };
    const W = this._wcar;
    let tonic = this.rootHz();
    while (tonic > 340) tonic *= 0.5;
    while (tonic < 220) tonic *= 2.0;
    const jHz = (semi) => {
      const oct = Math.floor(semi / 12);
      const s = ((semi % 12) + 12) % 12;
      return tonic * Math.pow(2, oct) * J5[s];
    };
    if (now >= W.nextPad) {
      const isMinor = W.frag >= 3;
      const rootS = isMinor ? 0 : pick([0, 5, 7]);
      const thirdS = isMinor ? 3 : 4;
      this._fx = { dur: rnd(13.0, 18.0) };
      this.playNote(jHz(rootS - 12), 0.18, 4, -0.32, false, now + 0.05);
      this.playNote(jHz(rootS + 7 - 12), 0.14, 4, 0.32, true, now + 0.8);
      this.playNote(jHz(rootS + thirdS), 0.12, 6, rnd(-0.4, 0.4), true, now + 1.6);
      W.nextPad = now + rnd(11.5, 16.5);
    }
    if (now >= W.nextNote) {
      const fr = FRAGS[W.frag];
      const [semi, beats] = fr[W.idx];
      const beatSec = 60 / clamp(this.bpm || 42, 30, 58);
      const dur = beats * beatSec * rnd(0.96, 1.08);
      const pan = rnd(-0.48, 0.48);
      // Crystalline Music Box / Celesta bell whisper + occasional octave Soft Harp halo
      this.playNote(jHz(semi + 12), rnd(0.20, 0.30), 5, pan, false, now + 0.04);
      if (beats >= 2.2) {
        this.playNote(jHz(semi), rnd(0.16, 0.24), 6, -pan * 0.65, true, now + 0.09);
      }
      W.idx++;
      if (W.idx >= fr.length) {
        W.idx = 0;
        W.frag = (W.frag + 1 + (Math.random() < 0.35 ? 1 : 0)) % FRAGS.length;
        // Generous snowfall silence between subtle melodic fragments so it breathes like ambient art
        W.nextNote = now + dur + rnd(4.5, 8.5);
      } else {
        W.nextNote = now + dur;
      }
    }
  }

  // Helper: tuned pitch by semitone offset from tonic (respects 12-TET, Pure 5-Limit Just Intonation, and 22-Shruti)
  _semiHz(semi, lo = 210, hi = 360) {
    semi += this._pshift || 0;      // the key of the pass being played (see _newPass)
    let tonic = this.rootHz();
    while (tonic > hi) tonic *= 0.5;
    while (tonic < lo) tonic *= 2.0;
    const oct = Math.floor(semi / 12);
    const s = ((semi % 12) + 12) % 12;
    const ratio = this.intonation === 1 ? JUST[s] : this.intonation === 2 ? SHRUTI[s] : Math.pow(2, s / 12);
    return tonic * Math.pow(2, oct) * ratio;
  }

  // The old tunes are fixed, so each pass through one is dressed a little differently: another key, another speed,
  // sometimes starting part-way in, a few light notes left out, and a long quiet before the next pass.
  // The first pass is always the tune as written.
  _newPass(key, starts, first) {
    const passes = this._passes || (this._passes = {}), prev = passes[key];
    if (first || !prev) return (passes[key] = { shift: 0, tempo: 1, drop: 0, start: 0, rest: rnd(5, 9) });
    let shift; do { shift = pick([-3, -2, 0, 0, 2, 3]); } while (shift === prev.shift);
    return (passes[key] = { shift, tempo: rnd(0.92, 1.1), drop: rnd(0.02, 0.12), start: starts.length && Math.random() < 0.55 ? pick(starts) : 0, rest: rnd(8, 24) });
  }

  // Tunes from note lists (styles 36 to 41; see tunes.js): the tune on its own instrument, harmony rolled softly under it,
  // a quiet bass note. Each pass is dressed a little differently (_newPass) and followed by a long quiet.
  _tickTune(now, key) {
    const T = TUNES[key], ev = T.ev;
    const all = this._tunes || (this._tunes = {});
    let st = all[key];
    if (!st) {
      const hasTune = (e) => { for (let c = 2; c < e.length; c++) if ((e[c] & 3) === 0) return true; return false; };
      let starts = [];
      for (let i = 1; i < ev.length; i++) if (ev[i][0] >= 6 && ev[i][0] - ev[i - 1][0] >= 1.4 && hasTune(ev[i])) starts.push(i);
      if (starts.length < 2) for (const f of [0.34, 0.67]) { const i = ev.findIndex((e) => e[0] >= T.beats * f && hasTune(e)); if (i > 0) starts.push(i); }
      if (starts.length > 5) { const step = Math.ceil(starts.length / 5); starts = starts.filter((_, k) => k % step === 0); }
      st = all[key] = { i: 0, nextAt: now + 0.3, starts, P: this._newPass('t_' + key, starts, true) };
    }
    if (st.nextAt < now - 1) st.nextAt = now;                     // after a pause (a background tab), carry on from here
    const lo = T.lo, hi = lo * 1.99;
    const sp = T.bpmSpread || 0.25;                                // how far the tempo control may move this tune (Solace is kept near 45 so the whole piece lasts six to seven minutes)
    const bpm = clamp(this.bpm || T.bpm, T.bpm * (1 - sp), T.bpm * (1 + sp));
    const beatSec = 60 / bpm / st.P.tempo;
    while (st.nextAt < now + 0.12) {
      this._pshift = st.P.shift;
      const e = ev[st.i], t0 = Math.max(st.nextAt, now) + 0.01;
      if (T.lines) { let ln = 0; while (ln + 1 < T.lines.length && T.lines[ln + 1] <= e[0] + 0.01) ln++; this.tuneLyricIdx = ((st.verse || 0) % 5) * 4 + ln; }   // which line of the song is sounding (Auld Lang Syne's words are shown with it)
      const hz = (s) => this._semiHz(s, lo, hi);
      let k = 0;
      for (let c = 2; c < e.length; c++) {
        const semi = (e[c] >> 2) - 40, role = e[c] & 3;
        if (role === 0) {
          if (!e[1] && st.i > 0 && Math.random() < st.P.drop) continue;          // a light passing note, left out this time
          this.playNote(hz(semi), (T.vel || 0.32) * rnd(0.9, 1.08), T.li, rnd(-0.14, 0.14), false, t0);
          if (T.li2 != null) this.playNote(hz(semi), (T.vel || 0.32) * 0.5, T.li2, rnd(-0.1, 0.1), true, t0 + 0.012);
          if (e[1]) { this._fx = { dur: beatSec * 3.4 }; this.playNote(hz(semi), 0.1, 4, 0.2, true, t0 + 0.05); }
        } else if (role === 1) {
          this.playNote(hz(semi), (T.harm || 0.14) * rnd(0.9, 1.1), T.ai, -0.4 + 0.18 * k, true, t0 + 0.03 * k++);
        } else {
          this.playNote(hz(semi), (T.bass || 0.18) * rnd(0.92, 1.06), T.bi, -0.22, true, t0);
        }
      }
      const next = ev[st.i + 1];
      if (next) { st.i++; st.nextAt += (next[0] - e[0]) * beatSec * rnd(0.985, 1.02); }
      else {
        st.P = this._newPass('t_' + key, st.starts); st.i = st.P.start; st.verse = (st.verse || 0) + 1;
        st.nextAt += beatSec * 2 + st.P.rest;
      }
    }
  }

  // Gymnopédie No. 1 (Style 32): Erik Satie (1888, public domain) — Lent et douloureux.
  // Ultra-slow rubato 3/4 Felt Piano waltz: iconic pendular Gmaj7 <-> Dmaj7 left-hand cradle beneath Satie's luminous floating melody.
  _tickGymnopedie(now) {
    // Semitones from tonic D (0=D, 2=E, 4=F#, 5=G, 7=A, 9=B, 11=C#, 12=D5, 14=E5, 16=F#5)
    // Each bar: [bassSemi, chordSemis, melodyBeats ([beat0..2] -> semi or null)]
    const GM7 = [-19, [-3, 0, 4]];       // G2 bass, B3-D4-F#4 chord
    const DM7 = [-12, [-5, -1, 4]];      // D3 bass, A3-C#4-F#4 chord
    const FSM = [-20, [-3, 0, 4]];       // F#2 bass, B3/A3-C#4-F#4 colour
    const BM7 = [-15, [-3, 0, 4]];       // B2 bass, B3-D4-F#4
    const EM7 = [-10, [-5, -3, 2]];      // E3 bass, A3-B3-E4
    const A13 = [-17, [-5, -1, 4]];      // A2 bass, A3-C#4-F#4
    const BARS = [
      // 4 quiet bars of iconic pendular Gmaj7 - Dmaj7 introduction
      [GM7, [null, null, null]], [DM7, [null, null, null]],
      [GM7, [null, null, null]], [DM7, [null, null, null]],
      // First phrase: F# - A - G - F# - C# - B - C# - D - A (held)
      [GM7, [null, 16, 19]], [DM7, [17, 16, 11]],
      [GM7, [9, 11, 12]],    [DM7, [7, null, null]],
      // Gentle answer floating through F#m7 -> Bm7 -> Em7 -> Dmaj7
      [FSM, [16, null, null]], [BM7, [null, 16, 19]],
      [EM7, [17, 16, 11]],     [A13, [9, 11, 12]],
      [DM7, [7, null, null]],  [GM7, [null, 12, 16]],
      [DM7, [14, 12, 7]],      [GM7, [4, null, null]],
      [DM7, [null, null, null]], [GM7, [null, null, null]],
    ];
    if (!this._gym) this._gym = { bar: 0, beat: 0, nextAt: now + 0.3, P: this._newPass('gym', [4, 8], true) };
    const G = this._gym;
    if (now < G.nextAt) return;
    this._pshift = G.P.shift;
    const [harm, mel] = BARS[G.bar];
    const [bass, chord] = harm;
    const beatSec = 60 / clamp(this.bpm || 46, 30, 64) * 1.18 / G.P.tempo; // unhurried Lent et douloureux 3/4 pulse
    const t0 = now + 0.04;
    if (G.beat === 0) {
      // Beat 1: deep warm Felt Piano bass note + whisper-soft harmonic pad on bar 1 of every pair
      this.playNote(this._semiHz(bass, 240, 340), rnd(0.30, 0.37), 7, -0.26, false, t0);
      if (G.bar % 2 === 0) {
        this._fx = { dur: beatSec * 5.8 };
        this.playNote(this._semiHz(bass, 240, 340), 0.12, 4, -0.18, true, t0 + 0.06);
      }
    } else if (G.beat === 1) {
      // Beat 2: gently rolled Satie left-hand triad
      chord.forEach((cs, k) => {
        this.playNote(this._semiHz(cs, 240, 340), rnd(0.17, 0.22) - k * 0.015, 7, -0.12 + k * 0.14, true, t0 + k * 0.032);
      });
    }
    // Right-hand floating melody
    const ms = mel[G.beat];
    const heldNote = (G.beat === 0 && mel[1] == null && mel[2] == null);
    if (ms != null && (heldNote || Math.random() >= G.P.drop)) {
      const held = heldNote;
      this.playNote(this._semiHz(ms, 240, 340), held ? rnd(0.32, 0.39) : rnd(0.25, 0.33), 7, rnd(0.06, 0.28), false, t0 + 0.012);
      if (held) {
        this._fx = { dur: beatSec * 3.1 };
        this.playNote(this._semiHz(ms, 240, 340), 0.11, 4, 0.22, true, t0 + 0.05);
      }
    }
    G.beat++;
    let extra = 0;
    if (G.beat >= 3) {
      G.beat = 0;
      G.bar = (G.bar + 1) % BARS.length;
      if (G.bar === 0) { G.P = this._newPass('gym', [4, 8]); G.bar = G.P.start; extra = G.P.rest; } // a long breath, then the waltz returns a little changed
    }
    G.nextAt = now + beatSec * rnd(0.96, 1.07) + extra;
  }

  // Clair de Lune — Opening Nocturne (Style 33): Claude Debussy (1890, public domain) — Andante très expressif.
  // Luminous moonlit Harp & Felt Piano drifting in floating parallel thirds and impressionist arpeggiated stillness.
  _tickClairDeLune(now) {
    // Semitones from tonic Db (0=Db, 2=Eb, 4=F, 5=Gb, 7=Ab, 9=Bb, 11=C, 12=Db5, 14=Eb5, 16=F5)
    // Each event: [upperSemi, lowerSemiOrNull, beats, arpBassOrNull]
    const SCORE = [
      // Iconic moonlit opening sigh (F5/Db5 -> Db5/Bb4 -> Eb5/C5 -> Db5/Bb4 -> C5/Ab4)
      [16, 12, 3.2, -12], [12, 9, 2.2, null],
      [14, 11, 1.1, null], [12, 9, 1.1, null], [11, 7, 3.0, -7],
      // Descending silvery thirds
      [12, 9, 1.2, null], [11, 7, 1.2, null], [9, 5, 2.8, -10],
      [11, 7, 1.1, null], [9, 5, 1.1, null], [7, 4, 3.2, -8],
      // Warm inner-voice suspension
      [5, 2, 1.3, null], [7, 4, 1.2, null], [5, 2, 1.2, null], [4, 0, 3.0, -12],
      [2, -1, 1.2, null], [4, 0, 1.2, null], [2, -1, 1.2, null], [0, -3, 3.4, -15],
      // Luminous rising moonlight harp wave back up to F5/Db5
      [-5, -12, 1.0, null], [0, -8, 1.0, null], [4, -5, 1.2, null], [7, 0, 1.4, null],
      [12, 4, 2.8, -12], [16, 12, 4.4, null],
    ];
    if (!this._clair) this._clair = { i: 0, nextAt: now + 0.3, P: this._newPass('clair', [5, 11, 19], true) };
    const C = this._clair;
    if (now < C.nextAt) return;
    this._pshift = C.P.shift;
    const [hi, lo, beats, bass] = SCORE[C.i];
    const beatSec = 60 / clamp(this.bpm || 44, 30, 62) / C.P.tempo;
    const dur = beats * beatSec * rnd(0.95, 1.09); // Debussy impressionist rubato
    const t0 = now + 0.04;
    const vel = beats >= 2.6 ? rnd(0.32, 0.39) : rnd(0.22, 0.29);
    const pan = rnd(-0.24, 0.34);
    // Felt Piano melody + delicate Soft Harp double on parallel third
    const light = bass == null && beats < 1.5 && Math.random() < C.P.drop;   // a light passing note, left out this time
    if (!light) this.playNote(this._semiHz(hi, 230, 320), vel, 7, pan, false, t0);
    if (lo != null && !light) {
      this.playNote(this._semiHz(lo, 230, 320), vel * 0.78, 7, pan - 0.12, true, t0 + 0.025);
      this.playNote(this._semiHz(hi, 230, 320), vel * 0.56, 6, -pan * 0.6, true, t0 + 0.06);
    }
    // Sweeping moonlight harp arpeggio & velvety pad under harmonic anchors
    if (bass != null) {
      const arp = [bass, bass + 7, bass + 12, bass + 16];
      arp.forEach((as, k) => {
        this.playNote(this._semiHz(as, 230, 320), 0.16 - k * 0.018, 6, -0.45 + k * 0.28, true, t0 + k * 0.14);
      });
      this._fx = { dur: Math.max(5.5, dur * 2.2) };
      this.playNote(this._semiHz(bass, 230, 320), 0.15, 4, -0.25, true, t0 + 0.1);
    }
    C.i++;
    let pause = 0;
    if (C.i >= SCORE.length) { C.P = this._newPass('clair', [5, 11, 19]); C.i = C.P.start; pause = C.P.rest; }
    C.nextAt = now + dur + pause;
  }

  // Shenandoah (Style 34): Traditional 19th-century American river air (public domain).
  // Wide open fifths, expressive physical Bowed Cello lead, and warm rolling Harp/Piano currents.
  _tickShenandoah(now) {
    const MAJ = [0, 2, 4, 5, 7, 9, 11];
    // [scaleDegree, beats, chordRootOrNull] (0=I, 3=IV, 4=V, 5=vi)
    const SCORE = [
      // "Oh Shenandoah, I long to see you..."
      [-3, 1.1, null], [0, 1.8, 0], [0, 0.78, null], [0, 0.78, null],
      [1, 0.85, null], [2, 0.92, null], [3, 1.05, 3], [5, 1.45, null], [4, 2.95, 0],
      // "Away, you rolling river..."
      [7, 1.05, 5], [6, 1.25, null], [5, 1.15, 3], [4, 1.85, 0],
      [5, 0.92, null], [4, 0.92, null], [2, 0.98, null], [4, 2.75, 4],
      // "Oh Shenandoah, I long to hear you..."
      [2, 0.95, null], [4, 1.55, 0], [4, 0.82, null], [4, 0.82, null],
      [2, 0.95, 5], [0, 1.15, null], [1, 0.95, 3], [2, 2.35, 0],
      // "Away, I'm bound away, 'cross the wide Missouri."
      [0, 1.05, null], [2, 1.65, 3], [4, 2.15, 0], [2, 1.05, null],
      [0, 1.45, 4], [-1, 1.05, null], [1, 1.05, 4], [0, 4.40, 0],
    ];
    if (!this._shen) this._shen = { i: 0, nextAt: now + 0.3, P: this._newPass('shen', [9, 17, 25], true) };
    const S = this._shen;
    if (now < S.nextAt) return;
    this._pshift = S.P.shift;
    const degHz = (deg) => {
      const oct = Math.floor(deg / 7);
      const idx = ((deg % 7) + 7) % 7;
      return this._semiHz(MAJ[idx] + oct * 12, 195, 310);
    };
    const [deg, beats, ch] = SCORE[S.i];
    const beatSec = 60 / clamp(this.bpm || 48, 32, 66) / S.P.tempo;
    const dur = beats * beatSec * rnd(0.97, 1.05);
    const t0 = now + 0.04;
    const leadHz = degHz(deg);
    const vel = beats >= 1.8 ? 0.42 : beats >= 1.15 ? 0.34 : 0.27;
    // Physical Bowed Cello (17) singing the river melody + gentle Felt Piano harmonic anchor
    if (!(ch == null && beats < 1.3 && Math.random() < S.P.drop)) {   // a light passing note may be left out
      this._fx = { dur: Math.min(dur * 1.12, 5.4) };
      this.playNote(leadHz * 0.5, vel * 0.82, 17, rnd(-0.18, 0.18), false, t0);
      this.playNote(leadHz, vel * 0.62, 7, rnd(-0.12, 0.16), true, t0 + 0.02);
    }
    // Wide open American fifths (root + fifth + ninth) on Soft Harp & warm Glass Pad
    if (ch != null) {
      const open5 = [ch - 7, ch - 3, ch, ch + 4];
      open5.forEach((od, k) => {
        this.playNote(degHz(od), 0.18 - k * 0.02, 6, -0.44 + k * 0.29, true, t0 + k * 0.12);
      });
      this._fx = { dur: Math.max(5.0, dur * 2.4) };
      this.playNote(degHz(ch - 7), 0.18, 4, -0.22, true, t0 + 0.06);
      this.playNote(degHz(ch - 3), 0.13, 4, 0.22, true, t0 + 0.24);
    }
    S.i++;
    let pause = 0;
    if (S.i >= SCORE.length) { S.P = this._newPass('shen', [9, 17, 25]); S.i = S.P.start; pause = S.P.rest; }
    S.nextAt = now + dur + pause;
  }

  // Sakura Sakura (Style 35): Traditional Edo-period Japanese Hirajoshi / In-sen air (public domain).
  // Sparse contemplative Koto/Harp plucks over quiet open fifths and occasional Shakuhachi breath.
  _tickSakura(now) {
    // Authentic Japanese In-scale semitones from tonic E (0=E, 1=F, 5=A, 7=B, 8=C; -4=C, -5=B)
    // [semi, beats, droneRootOrNull]
    const SCORE = [
      // Sa-ku-ra, sa-ku-ra
      [5, 1.45, 0], [5, 1.45, null], [7, 2.75, 0],
      [5, 1.45, null], [5, 1.45, null], [7, 2.75, 0],
      // Ya-yo-i no so-ra wa
      [5, 1.25, 5], [7, 1.25, null], [8, 1.25, null], [7, 1.25, null],
      [5, 1.25, null], [7, 0.85, null], [5, 0.90, null], [1, 2.75, 0],
      // Mi-wa-ta-su ka-gi-ri
      [0, 1.35, 0], [-4, 1.35, null], [0, 1.35, null], [1, 1.45, null],
      [0, 1.35, null], [0, 0.85, null], [-4, 0.90, null], [-5, 2.75, -5],
      // Ka-su-mi ka ku-mo ka
      [5, 1.25, 5], [7, 1.25, null], [8, 1.25, null], [7, 1.25, null],
      [5, 1.25, null], [7, 0.85, null], [5, 0.90, null], [1, 2.75, 0],
      // Ni-o-i zo i-zu-ru
      [0, 1.35, 0], [-4, 1.35, null], [0, 1.35, null], [1, 1.45, null],
      [0, 1.35, null], [0, 0.85, null], [-4, 0.90, null], [-5, 2.75, -5],
      // I-za ya, i-za ya, mi ni yu-kan
      [5, 1.50, 0], [5, 1.50, null], [7, 2.75, null],
      [5, 1.50, 5], [5, 1.50, null], [7, 2.75, null],
      [0, 1.60, 0], [1, 1.60, null], [7, 1.45, null], [5, 1.45, null],
      [1, 1.85, null], [0, 4.50, 0],
    ];
    if (!this._sak) this._sak = { i: 0, nextAt: now + 0.35, P: this._newPass('sak', [6, 14, 22, 38], true) };
    const K = this._sak;
    if (now < K.nextAt) return;
    this._pshift = K.P.shift;
    const [semi, beats, dr] = SCORE[K.i];
    const beatSec = 60 / clamp(this.bpm || 46, 30, 64) / K.P.tempo;
    const dur = beats * beatSec * rnd(0.95, 1.08);
    const t0 = now + 0.04;
    const hz = this._semiHz(semi, 240, 355);
    const vel = beats >= 2.4 ? rnd(0.32, 0.40) : rnd(0.24, 0.32);
    const pan = rnd(-0.34, 0.34);
    // Crisp Koto / Soft Harp pluck (6) + subtle octave harmonic shimmer on phrase rests
    if (!(dr == null && beats < 2 && Math.random() < K.P.drop)) this.playNote(hz, vel, 6, pan, false, t0);   // a light passing note may be left out
    if (beats >= 2.5) {
      this.playNote(hz * 2.0, vel * 0.34, 6, -pan * 0.65, true, t0 + 0.14);
      // Occasional airy Ceramic Tube / Shakuhachi breath on held Hirajoshi notes
      if (Math.random() < 0.55) {
        this._fx = { dur: Math.min(dur * 1.05, 4.4) };
        this.playNote(hz, vel * 0.48, 19, -pan * 0.5, true, t0 + 0.08);
      }
    }
    // Sparse low temple koto fifths (root & fifth below)
    if (dr != null) {
      this.playNote(this._semiHz(dr - 12, 240, 355), 0.21, 6, -0.35, true, t0 + 0.03);
      this.playNote(this._semiHz(dr - 5, 240, 355), 0.14, 6, 0.32, true, t0 + 0.26);
    }
    K.i++;
    let pause = 0;
    if (K.i >= SCORE.length) { K.P = this._newPass('sak', [6, 14, 22, 38]); K.i = K.P.start; pause = K.P.rest; }
    K.nextAt = now + dur + pause;
  }

  /* -------------------------------------------------------------- metering */
  level() {
    if (!this.ctx) return 0;
    this.analyser.getFloatTimeDomainData(this._tbuf);
    let s = 0; for (let i = 0; i < this._tbuf.length; i++) s += this._tbuf[i] * this._tbuf[i];
    return Math.sqrt(s / this._tbuf.length);
  }
  getEnergy() { return clamp(this.energy + this.level() * 3.5, 0, 1.4); }
  getWeatherLevels() {
    const L = this.scapeLevel || 0, k = this.scape || 0;
    const rain = clamp(Math.max(this.rainLevel, (k === 1 || k === 9) ? L : 0), 0, 1);
    const wind = clamp(Math.max(this.windLevel, k === 1 ? 0.5 * L : k === 3 ? 0.4 * L : k === 2 ? 0.25 * L : 0), 0, 1);
    const ocean = clamp(k === 2 ? L : 0, 0, 1);
    return [rain, wind, ocean];
  }

  /* -------------------------------------------------------------- recording */
  // fade a saved clip in, and out again if its length is known
  recFade(total) {
    if (!this.recGain) return;
    const g = this.recGain.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(1, t + 1.5);
    if (total) { g.setValueAtTime(1, t + total - 2); g.linearRampToValueAtTime(0, t + total - 0.15); g.setValueAtTime(1, t + total + 0.5); }
  }
  startRecording() {
    if (!this.ctx || this._rec || typeof window.MediaRecorder === 'undefined') return false;
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    const mt = types.find((t) => MediaRecorder.isTypeSupported(t));
    this._chunks = [];
    this.recFade();
    this._rec = new MediaRecorder(this.recDest.stream, mt ? { mimeType: mt } : undefined);
    this._rec.ondataavailable = (e) => { if (e.data.size) this._chunks.push(e.data); };
    // Avoid timeslice on Safari MP4 (fragmented timeslices corrupt iOS m4a output)
    if (mt && mt.includes('mp4')) this._rec.start(); else this._rec.start(1000);
    return true;
  }
  stopRecording() {
    return new Promise((resolve) => {
      if (!this._rec) return resolve(null);
      const r = this._rec; this._rec = null;
      r.onstop = () => resolve(new Blob(this._chunks, { type: r.mimeType || 'audio/webm' }));
      const g = this.recGain.gain, t = this.ctx.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + 1.5);
      setTimeout(() => { r.stop(); g.setValueAtTime(1, this.ctx.currentTime + 0.2); }, 1600);
    });
  }
}
