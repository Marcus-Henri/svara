// Svara Physical-Modeling AudioWorklet (MIT License, original zero-dependency DSP)
// Three real-time acoustic models inspired by CCRMA digital waveguides & modal synthesis:
//   mode 0 = Bowed String (Helmholtz friction waveguide cello/erhu)
//   mode 1 = Friction Singing Bowl (7-mode continuous-excitation bronze modal bank)
//   mode 2 = Resonant Ceramic / Bamboo Tube (breath-jet cylindrical waveguide)

class SvaraPhysicalProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.voices = [];
    this.seed = 2463534242;
    this.port.onmessage = (e) => {
      const m = e.data;
      if (!m || m.cmd !== 'note') return;
      this._spawn(m.mode || 0, m.hz || 220, m.vel || 0.5, m.pan || 0, m.dur || 5.5);
    };
  }

  _rand() {
    let x = this.seed | 0;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.seed = x;
    return ((x >>> 0) / 4294967296) * 2 - 1;
  }

  _spawn(mode, hz, vel, pan, dur) {
    if (this.voices.length >= 10) this.voices.shift();
    const sr = sampleRate;
    const f = Math.max(55, Math.min(1400, hz));
    const p = Math.max(-1, Math.min(1, pan));
    const gL = Math.cos((p + 1) * Math.PI * 0.25);
    const gR = Math.sin((p + 1) * Math.PI * 0.25);
    const totalSamp = Math.floor(sr * (dur + 2.4));

    if (mode === 2) {
      // Ceramic pipe: breath noise ringing four tuned resonances, so it is always in tune
      const modes = [];
      [[1, 1, 130], [2, 0.3, 100], [3, 0.14, 80], [4, 0.06, 70]].forEach(([ratio, amp, q]) => {
        const mf = f * ratio; if (mf > sr * 0.42) return;
        const w = 2 * Math.PI * mf / sr, r = Math.exp(-Math.PI * mf / (q * sr));
        modes.push({ a1: -2 * r * Math.cos(w), a2: r * r, b0: (1 - r) * amp, y1: 0, y2: 0 });
      });
      this.voices.push({ mode: 2, vel, gL, gR, age: 0, total: totalSamp,
        att: Math.floor(sr * 0.45), hold: Math.floor(sr * Math.max(0.8, dur * 0.58)), modes, lp: 0, rubPh: Math.random() * 6.28 });
    } else if (mode === 1) {
      // Modal Singing Bowl: 7 resonant bandpass modes driven by soft leather-mallet friction
      const ratios = [1.0, 2.002, 2.758, 3.98, 5.404, 6.82, 8.93];
      const amps   = [1.0, 0.42, 0.34, 0.16, 0.11, 0.06, 0.03];
      const qs     = [420, 360, 310, 260, 220, 180, 150];
      const modes = [];
      for (let i = 0; i < ratios.length; i++) {
        const mf = f * ratios[i];
        if (mf > sr * 0.42) continue;
        const w = 2 * Math.PI * mf / sr;
        const r = Math.exp(-Math.PI * mf / (qs[i] * sr));
        modes.push({ a1: -2 * r * Math.cos(w), a2: r * r, b0: (1 - r) * amps[i], y1: 0, y2: 0 });
      }
      this.voices.push({
        mode: 1, vel, gL, gR, age: 0, total: totalSamp,
        att: Math.floor(sr * 1.4), hold: Math.floor(sr * Math.max(1.2, dur * 0.55)),
        modes, lp: 0, rubPh: Math.random() * 6.28,
      });
    } else {
      // Digital Waveguide: Bowed String (mode 0) or Ceramic/Bamboo Tube (mode 2)
      const period = sr / f;
      const len = Math.max(8, Math.min(2048, Math.floor(period)));
      const frac = period - len;
      const buf = new Float32Array(len);
      // Gentle initial excitation
      for (let i = 0; i < len; i++) buf[i] = this._rand() * 0.008;
      this.voices.push({
        mode, vel, gL, gR, age: 0, total: totalSamp,
        att: Math.floor(sr * (mode === 0 ? 0.95 : 0.45)),
        hold: Math.floor(sr * Math.max(0.8, dur * 0.58)),
        buf, len, frac, idx: 0, lp: 0, lp2: 0, dcX: 0, dcY: 0, vibPh: Math.random() * 6.28,
      });
    }
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    if (!out || !out[0]) return true;
    const L = out[0], R = out[1] || out[0];
    L.fill(0);
    if (R !== L) R.fill(0);
    if (!this.voices.length) return true;

    const sr = sampleRate;
    for (let vi = this.voices.length - 1; vi >= 0; vi--) {
      const v = this.voices[vi];
      for (let i = 0; i < L.length; i++) {
        v.age++;
        // Smooth raised-cosine envelope so there are zero clicks
        let env = 1;
        if (v.age < v.att) env = 0.5 - 0.5 * Math.cos(Math.PI * v.age / v.att);
        else if (v.age > v.att + v.hold) {
          const rel = Math.max(1, v.total - (v.att + v.hold));
          const u = Math.min(1, (v.age - v.att - v.hold) / rel);
          env = Math.pow(1 - u, 2.2);
        }

        let s = 0;
        if (v.mode !== 0) {
          // Continuous leather-mallet rim friction excitation (slow sinusoidal rub modulation)
          v.rubPh += 2 * Math.PI * 0.35 / sr;
          const n = this._rand();
          v.lp += (n - v.lp) * 0.14;
          const exc = v.lp * env * (0.65 + 0.35 * Math.sin(v.rubPh)) * 0.55;
          for (let k = 0; k < v.modes.length; k++) {
            const md = v.modes[k];
            const y = md.b0 * exc - md.a1 * md.y1 - md.a2 * md.y2;
            md.y2 = md.y1; md.y1 = y;
            s += y;
          }
          s = v.mode === 2 ? Math.tanh(s * 3) * 0.4 * v.vel : Math.tanh(s * 2.2) * 1.0 * v.vel;
        } else if (v.mode === 0) {
          // Bowed Cello/Erhu waveguide with soft Helmholtz bow-table non-linearity
          const i0 = v.idx;
          const i1 = (i0 + 1) % v.len;
          const delayed = v.buf[i0] * (1 - v.frac) + v.buf[i1] * v.frac;
          v.lp += (delayed - v.lp) * 0.32;
          // Bow velocity minus string velocity -> smooth friction curve
          const bowVel = 0.14 * env;
          const dv = bowVel - v.lp;
          const refl = Math.tanh(dv * 3.8) * 0.048 * env;
          const noise = this._rand() * 0.0025 * env;
          const next = Math.tanh((v.lp * 0.994 + refl + noise) * 1.15);
          v.buf[i0] = next;
          v.idx = i1;
          // Warm wooden body low-pass
          v.lp2 += (next - v.lp2) * 0.22;
          const dc = v.lp2 - v.dcX + 0.996 * v.dcY;
          v.dcX = v.lp2; v.dcY = dc;
          s = dc * 0.42 * v.vel * Math.min(1, env * 1.8 + 0.05);
        }

        L[i] += s * v.gL;
        if (R !== L) R[i] += s * v.gR;
      }
      if (v.age >= v.total) this.voices.splice(vi, 1);
    }
    return true;
  }
}

registerProcessor('SvaraPhysical', SvaraPhysicalProcessor);
