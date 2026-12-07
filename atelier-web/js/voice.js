// Voice analysis for "Sing to the sand": a small, dependency-free pitch detector (YIN) and note names.
// Nothing here records or stores audio. The microphone is analysed live in the browser and never leaves it.

const NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export function noteName(hz) {
  const m = Math.round(69 + 12 * Math.log2(hz / 440));
  return NOTES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}

// Returns { hz, rms, conf }. hz is 0 when there is no clear pitch (silence, breath, noise).
export function detectPitch(buf, sr, minHz = 75, maxHz = 900) {
  const n = buf.length;
  let e = 0; for (let i = 0; i < n; i++) e += buf[i] * buf[i];
  const rms = Math.sqrt(e / n);
  if (rms < 0.010) return { hz: 0, rms, conf: 0 };
  const minLag = Math.max(2, Math.floor(sr / maxHz));
  const maxLag = Math.min(Math.floor(sr / minHz), (n >> 1) - 1);
  const w = n >> 1;
  const d = new Float32Array(maxLag + 2);
  for (let tau = 1; tau <= maxLag + 1; tau++) {
    let s = 0;
    for (let i = 0; i < w; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
    d[tau] = s;
  }
  // cumulative mean normalised difference
  const cm = new Float32Array(maxLag + 2); cm[0] = 1;
  let run = 0;
  for (let tau = 1; tau <= maxLag + 1; tau++) { run += d[tau]; cm[tau] = run > 0 ? (d[tau] * tau) / run : 1; }
  let tau = minLag;
  for (; tau <= maxLag; tau++) {
    if (cm[tau] < 0.14) { while (tau + 1 <= maxLag && cm[tau + 1] < cm[tau]) tau++; break; }
  }
  if (tau > maxLag) return { hz: 0, rms, conf: 0 };
  // parabolic interpolation around the dip
  const a = cm[tau - 1], b = cm[tau], c = cm[tau + 1];
  const den = a - 2 * b + c;
  const shift = den !== 0 ? (a - c) / (2 * den) : 0;
  const lag = tau + Math.max(-1, Math.min(1, shift));
  return { hz: sr / lag, rms, conf: 1 - b };
}
