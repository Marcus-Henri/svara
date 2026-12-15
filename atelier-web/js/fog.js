// The mist on a rainy window: a finger can wipe it away, and words get written in it. It slowly fogs over again.
// A small picture that the window's drawing reads: red is where the glass has been wiped, green is extra mist (a breath).

const RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
const FONT = '"Cormorant Garamond", Georgia, "Noto Serif", serif';
const WRITE_FROM = 2.4, WRITE_FOR = 5.5;      // seconds after the breath appears; then how long the writing takes

export class Fog {
  constructor() {
    this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d');
    this.dirty = false; this.last = null; this.job = null; this._fade = 0; this.blank = true;
    this.fit();
  }

  // the picture follows the shape of the screen; wiped marks are lost when the screen is turned
  fit() {
    const long = Math.max(innerWidth, innerHeight) || 1, w = Math.max(2, Math.round(innerWidth / long * 900)), h = Math.max(2, Math.round(innerHeight / long * 900));
    if (this.cv.width === w && this.cv.height === h) return;
    this.cv.width = w; this.cv.height = h; this.clear();
  }

  clear() {
    const g = this.g; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
    g.fillStyle = '#000'; g.fillRect(0, 0, this.cv.width, this.cv.height);
    this.job = null; this.last = null; this.dirty = true; this.blank = true;
  }

  // x, y in screen pixels; call with null when the finger lifts
  wipe(x, y) {
    if (x == null) { this.last = null; return; }
    const g = this.g, k = this.cv.width / innerWidth, px = x * k, py = y * k, from = this.last || [px - 0.1, py];
    const tip = Math.min(this.cv.width, this.cv.height) * 0.028;      // a fingertip's line, not a whole hand's
    g.globalCompositeOperation = 'lighter';
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,0,0,0.85)'; g.shadowColor = 'rgba(255,0,0,0.9)'; g.shadowBlur = tip * 0.35; g.lineWidth = tip;
    g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(px, py); g.stroke();
    this.last = [px, py]; this.dirty = true; this.blank = false;
  }

  // breathe on the glass, then write the word in the mist with a fingertip
  write(word) {
    const W = this.cv.width, H = this.cv.height, g = document.createElement('canvas').getContext('2d');
    let size = Math.min(W, H) * 0.19;
    g.font = `italic 500 ${size}px ${FONT}`;
    size *= Math.min(1, W * 0.8 / Math.max(1, g.measureText(word).width));
    g.font = `italic 500 ${size}px ${FONT}`;
    const wide = Math.ceil(g.measureText(word).width + size * 0.6), high = Math.ceil(size * 1.9);
    g.canvas.width = wide; g.canvas.height = high;
    g.font = `italic 500 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.direction = RTL.test(word) ? 'rtl' : 'ltr';
    g.lineJoin = 'round'; g.fillStyle = g.strokeStyle = '#f00'; g.shadowColor = '#f00'; g.shadowBlur = size * 0.06; g.lineWidth = size * 0.045;
    g.strokeText(word, wide / 2, high / 2); g.fillText(word, wide / 2, high / 2);
    // a few drops of the written water run down afterwards
    const drips = Array.from({ length: 3 }, () => ({ x: (W - wide) / 2 + wide * (0.14 + Math.random() * 0.72), y: H / 2 + size * (0.2 + Math.random() * 0.2), len: size * (0.5 + Math.random() * 1.2), at: WRITE_FROM + WRITE_FOR + Math.random() * 4, done: 0 }));
    this.job = { pic: g.canvas, x: Math.round((W - wide) / 2), y: Math.round(H / 2 - high / 2), wide, high, size, rtl: RTL.test(word), t: 0, shown: 0, drips };
    this.blank = false;
  }

  step(dt) {
    const g = this.g, j = this.job;
    if (j) {
      j.t += dt;
      const W = this.cv.width, H = this.cv.height;
      if (j.t < 3.2) {                                                    // the breath blooms on the glass
        const r = Math.max(j.wide * 0.66, j.size * 1.6), m = g.createRadialGradient(0, 0, 0, 0, 0, r);
        const a = Math.min(1, dt * 0.55);
        m.addColorStop(0, `rgba(0,255,0,${a})`); m.addColorStop(0.6, `rgba(0,255,0,${a * 0.7})`); m.addColorStop(1, 'rgba(0,255,0,0)');
        g.save(); g.globalCompositeOperation = 'lighter'; g.shadowBlur = 0; g.translate(W / 2, H / 2); g.scale(1, 0.62); g.fillStyle = m; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
        this.dirty = true;
      }
      const p = Math.max(0, Math.min(1, (j.t - WRITE_FROM) / WRITE_FOR)), upto = Math.round(j.wide * p);
      if (upto > j.shown) {                                               // letter by letter, in the direction the language is read
        const n = upto - j.shown, sx = j.rtl ? j.wide - upto : j.shown;
        g.globalCompositeOperation = 'lighter'; g.shadowBlur = 0;
        g.drawImage(j.pic, sx, 0, n, j.high, j.x + sx, j.y, n, j.high);
        j.shown = upto; this.dirty = true;
      }
      for (const d of j.drips) {
        if (j.t < d.at || d.done >= d.len) continue;
        const to = Math.min(d.len, d.done + dt * j.size * 0.18);
        g.globalCompositeOperation = 'lighter'; g.shadowColor = '#f00'; g.shadowBlur = 3; g.strokeStyle = 'rgba(255,0,0,0.55)'; g.lineCap = 'round'; g.lineWidth = Math.max(2, j.size * 0.035);
        g.beginPath(); g.moveTo(d.x, d.y + d.done); g.lineTo(d.x + Math.sin((d.done + d.x) * 0.09) * 1.2, d.y + to); g.stroke();
        d.done = to; this.dirty = true;
      }
      if (j.t > WRITE_FROM + WRITE_FOR + 14) this.job = null;
    }
    // the glass mists over again, slowly; while a word is being written it holds
    const writing = this.job && this.job.t < WRITE_FROM + WRITE_FOR + 3;
    this._fade += dt;
    if (!writing && !this.blank && this._fade > 0.8) {
      this._fade = 0; g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0;
      g.fillStyle = 'rgba(0,0,0,0.05)'; g.fillRect(0, 0, this.cv.width, this.cv.height);
      this.dirty = true;
    }
  }
}
