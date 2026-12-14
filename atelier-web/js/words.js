// Kind words from many languages, woven into the kaleidoscopes: two faint rings that turn very slowly, one word at a
// time in the middle with its language and meaning, a sacred figure behind it, and a water crystal that grows round
// each word, its shape drawn from the word itself (art in homage to Masaru Emoto, not a claim about water).
// Each entry: [word, language, meaning]

export const WORDS = {
  root: [['home', 'English', 'home'], ['hogar', 'Spanish', 'hearth and home'], ['Geborgenheit', 'German', 'feeling safe and held'], ['घर', 'Hindi', 'home'], ['أرض', 'Arabic', 'earth'], ['אדמה', 'Hebrew', 'soil, earth'], ['whenua', 'Māori', 'land that holds us'], ['ardhi', 'Swahili', 'earth'], ['บ้าน', 'Thai', 'home'], ['家', 'Chinese', 'home, family'], ['γη', 'Greek', 'earth'], ['дом', 'Russian', 'home'], ['trygghet', 'Swedish', 'security'], ['집', 'Korean', 'home']],
  sacral: [['joy', 'English', 'joy'], ['alegría', 'Spanish', 'joy'], ['joie', 'French', 'joy'], ['gioia', 'Italian', 'joy'], ['Freude', 'German', 'joy'], ['喜び', 'Japanese', 'delight'], ['ख़ुशी', 'Hindi', 'happiness'], ['furaha', 'Swahili', 'joy'], ['χαρά', 'Greek', 'joy'], ['فرح', 'Arabic', 'joy'], ['שמחה', 'Hebrew', 'joy'], ['สุข', 'Thai', 'happiness'], ['harikoa', 'Māori', 'joyful'], ['기쁨', 'Korean', 'gladness'], ['радость', 'Russian', 'joy']],
  solar: [['courage', 'English', 'courage'], ['valentía', 'Spanish', 'bravery'], ['coraggio', 'Italian', 'courage'], ['Mut', 'German', 'courage'], ['sisu', 'Finnish', 'quiet grit'], ['勇气', 'Chinese', 'courage'], ['साहस', 'Hindi', 'courage'], ['ujasiri', 'Swahili', 'courage'], ['θάρρος', 'Greek', 'courage'], ['شجاعة', 'Arabic', 'courage'], ['אומץ', 'Hebrew', 'courage'], ['กล้าหาญ', 'Thai', 'brave'], ['용기', 'Korean', 'courage'], ['смелость', 'Russian', 'boldness']],
  heart: [['love', 'English', 'love'], ['amor', 'Spanish', 'love'], ['amour', 'French', 'love'], ['amore', 'Italian', 'love'], ['Liebe', 'German', 'love'], ['愛', 'Japanese', 'love'], ['प्रेम', 'Hindi', 'love'], ['محبة', 'Arabic', 'loving affection'], ['אהבה', 'Hebrew', 'love'], ['αγάπη', 'Greek', 'selfless love'], ['любовь', 'Russian', 'love'], ['사랑', 'Korean', 'love'], ['ความรัก', 'Thai', 'love'], ['upendo', 'Swahili', 'love'], ['aloha', 'Hawaiian', 'love, warmly given'], ['aroha', 'Māori', 'love and compassion'], ['அன்பு', 'Tamil', 'love, kindness'], ['cariad', 'Welsh', 'love, darling'], ['grá', 'Irish', 'love'], ['ìfẹ́', 'Yoruba', 'love'], ['मैत्री', 'Sanskrit', 'loving-kindness']],
  throat: [['truth', 'English', 'truth'], ['verdad', 'Spanish', 'truth'], ['vérité', 'French', 'truth'], ['Wahrheit', 'German', 'truth'], ['सत्य', 'Sanskrit', 'truth'], ['真', 'Chinese', 'what is true'], ['ukweli', 'Swahili', 'truth'], ['αλήθεια', 'Greek', 'truth'], ['صدق', 'Arabic', 'truthfulness'], ['אמת', 'Hebrew', 'truth'], ['歌', 'Japanese', 'song'], ['waiata', 'Māori', 'song'], ['เพลง', 'Thai', 'song'], ['canto', 'Italian', 'singing']],
  brow: [['wisdom', 'English', 'wisdom'], ['sabiduría', 'Spanish', 'wisdom'], ['sagesse', 'French', 'wisdom'], ['Weisheit', 'German', 'wisdom'], ['प्रज्ञा', 'Sanskrit', 'deep knowing'], ['智慧', 'Chinese', 'wisdom'], ['σοφία', 'Greek', 'wisdom'], ['حكمة', 'Arabic', 'wisdom'], ['חכמה', 'Hebrew', 'wisdom'], ['hekima', 'Swahili', 'wisdom'], ['ปัญญา', 'Thai', 'insight'], ['지혜', 'Korean', 'wisdom'], ['夢', 'Japanese', 'dream'], ['мудрость', 'Russian', 'wisdom']],
  crown: [['light', 'English', 'light'], ['luz', 'Portuguese', 'light'], ['lumière', 'French', 'light'], ['luce', 'Italian', 'light'], ['光', 'Japanese', 'light'], ['प्रकाश', 'Hindi', 'light'], ['نور', 'Arabic', 'light'], ['אור', 'Hebrew', 'light'], ['φως', 'Greek', 'light'], ['свет', 'Russian', 'light'], ['mwanga', 'Swahili', 'light'], ['แสง', 'Thai', 'light'], ['빛', 'Korean', 'light'], ['ljós', 'Icelandic', 'light'], ['आनंद', 'Sanskrit', 'bliss']],
  om: [['ॐ', 'Sanskrit', 'the first sound'], ['together', 'English', 'together'], ['ubuntu', 'Zulu', 'I am because we are'], ['umoja', 'Swahili', 'unity'], ['एकता', 'Hindi', 'oneness'], ['unité', 'French', 'unity'], ['Einheit', 'German', 'unity'], ['معًا', 'Arabic', 'together'], ['יחד', 'Hebrew', 'together'], ['kotahitanga', 'Māori', 'unity'], ['ʻohana', 'Hawaiian', 'family'], ['สามัคคี', 'Thai', 'harmony among people'], ['함께', 'Korean', 'together'], ['unidad', 'Spanish', 'unity']],
  deep: [['rest', 'English', 'rest'], ['descanso', 'Spanish', 'rest'], ['repos', 'French', 'rest'], ['Ruhe', 'German', 'stillness'], ['安らぎ', 'Japanese', 'peace of mind'], ['आराम', 'Hindi', 'ease'], ['pumziko', 'Swahili', 'rest'], ['راحة', 'Arabic', 'rest, comfort'], ['מנוחה', 'Hebrew', 'rest'], ['покой', 'Russian', 'calm'], ['hygge', 'Danish', 'cosy contentment'], ['สบาย', 'Thai', 'at ease'], ['suaimhneas', 'Irish', 'tranquillity'], ['huzur', 'Turkish', 'inner peace'], ['bình yên', 'Vietnamese', 'peaceful'], ['ginhawa', 'Tagalog', 'relief and ease']],
  moon: [['moon', 'English', 'moon'], ['luna', 'Italian', 'moon'], ['rêve', 'French', 'dream'], ['sueño', 'Spanish', 'sleep, dream'], ['Mond', 'German', 'moon'], ['月', 'Chinese', 'moon'], ['चाँद', 'Hindi', 'moon'], ['قمر', 'Arabic', 'moon'], ['ירח', 'Hebrew', 'moon'], ['φεγγάρι', 'Greek', 'moon'], ['mwezi', 'Swahili', 'moon'], ['จันทร์', 'Thai', 'moon'], ['달', 'Korean', 'moon'], ['mahina', 'Hawaiian', 'moon'], ['marama', 'Māori', 'moon, light']],
  moss: [['renewal', 'English', 'renewal'], ['sanar', 'Spanish', 'to heal'], ['guérison', 'French', 'healing'], ['Heilung', 'German', 'healing'], ['癒し', 'Japanese', 'soothing, healing'], ['شفاء', 'Arabic', 'healing'], ['רפואה', 'Hebrew', 'healing'], ['uponyaji', 'Swahili', 'healing'], ['ora', 'Māori', 'life and wellbeing'], ['ζωή', 'Greek', 'life'], ['आरोग्य', 'Sanskrit', 'health'], ['florecer', 'Spanish', 'to bloom'], ['치유', 'Korean', 'healing'], ['tumaini', 'Swahili', 'hope'], ['أمل', 'Arabic', 'hope']],
  rose: [['beauty', 'English', 'beauty'], ['belleza', 'Spanish', 'beauty'], ['beauté', 'French', 'beauty'], ['Schönheit', 'German', 'beauty'], ['和', 'Japanese', 'harmony'], ['सुंदर', 'Hindi', 'beautiful'], ['جمال', 'Arabic', 'beauty'], ['יופי', 'Hebrew', 'beauty'], ['ομορφιά', 'Greek', 'beauty'], ['uzuri', 'Swahili', 'beauty, goodness'], ['thank you', 'English', 'gratitude'], ['gracias', 'Spanish', 'thank you'], ['merci', 'French', 'thank you'], ['धन्यवाद', 'Hindi', 'thank you'], ['ขอบคุณ', 'Thai', 'thank you'], ['ありがとう', 'Japanese', 'thank you'], ['mahalo', 'Hawaiian', 'gratitude'], ['asante', 'Swahili', 'thank you']],
  peace: [['peace', 'English', 'peace'], ['paz', 'Spanish', 'peace'], ['paix', 'French', 'peace'], ['Frieden', 'German', 'peace'], ['平和', 'Japanese', 'peace'], ['शांति', 'Sanskrit', 'peace'], ['سلام', 'Arabic', 'peace'], ['שלום', 'Hebrew', 'peace, wholeness'], ['ειρήνη', 'Greek', 'peace'], ['평화', 'Korean', 'peace'], ['สันติ', 'Thai', 'peace'], ['amani', 'Swahili', 'peace'], ['rauha', 'Finnish', 'peace'], ['maluhia', 'Hawaiian', 'peace and calm'], ['rangimārie', 'Māori', 'peace'], ['ሰላም', 'Amharic', 'peace'], ['damai', 'Indonesian', 'peace']],
};

const FONT = "'Cormorant Garamond', Georgia, 'Noto Serif', serif";
const TAU = Math.PI * 2;

/* ---------- sacred figures, drawn as fine lines of light round the middle */
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const poly = (g, n, r, turn = 0) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = turn + (i / n) * TAU - Math.PI / 2; g[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } g.stroke(); };
function petals(g, n, inner, outer) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2, h = Math.PI / n;
    g.beginPath(); g.moveTo(inner * Math.cos(a - h), inner * Math.sin(a - h));
    g.quadraticCurveTo(outer * Math.cos(a - h * 0.75), outer * Math.sin(a - h * 0.75), outer * 1.06 * Math.cos(a), outer * 1.06 * Math.sin(a));
    g.quadraticCurveTo(outer * Math.cos(a + h * 0.75), outer * Math.sin(a + h * 0.75), inner * Math.cos(a + h), inner * Math.sin(a + h));
    g.stroke();
  }
}
function hexCircles(g, rings, r) {
  for (let q = -rings; q <= rings; q++) for (let w = -rings; w <= rings; w++) {
    if (Math.abs(q + w) > rings) continue;
    circle(g, r * (q + w / 2), r * w * Math.sqrt(3) / 2, r);
  }
}
const chakraYantra = (count, middle) => (g, R) => { circle(g, 0, 0, R * 0.72); petals(g, count, R * 0.72, R * 0.93); middle(g, R * 0.66); };
const FIGURES = {
  root: chakraYantra(4, (g, r) => { poly(g, 4, r, Math.PI / 4); poly(g, 3, r * 0.6, Math.PI); }),
  sacral: chakraYantra(6, (g, r) => { circle(g, 0, 0, r * 0.82); g.beginPath(); g.arc(0, -r * 0.12, r * 0.62, 0.12 * Math.PI, 0.88 * Math.PI); g.arc(0, -r * 0.42, r * 0.66, 0.76 * Math.PI, 0.24 * Math.PI, true); g.stroke(); }),
  solar: chakraYantra(10, (g, r) => { poly(g, 3, r, Math.PI); poly(g, 3, r * 0.5, Math.PI); }),
  heart: chakraYantra(12, (g, r) => { poly(g, 3, r); poly(g, 3, r, Math.PI); circle(g, 0, 0, r * 0.5); }),
  throat: chakraYantra(16, (g, r) => { poly(g, 3, r, Math.PI); circle(g, 0, 0, r * 0.48); }),
  brow: (g, R) => { circle(g, 0, 0, R * 0.56); for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * R * 0.54, -R * 0.14); g.quadraticCurveTo(d * R * 1.15, -R * 0.5, d * R * 1.1, 0); g.quadraticCurveTo(d * R * 1.15, R * 0.5, d * R * 0.54, R * 0.14); g.stroke(); } poly(g, 3, R * 0.5, Math.PI); },
  crown: (g, R) => { petals(g, 48, R * 0.84, R * 0.95); petals(g, 36, R * 0.68, R * 0.8); petals(g, 24, R * 0.52, R * 0.64); circle(g, 0, 0, R * 0.52); },
  om: (g, R) => { for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; circle(g, R * 0.48 * Math.cos(a), R * 0.48 * Math.sin(a), R * 0.48); } },
  deep: (g, R) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; circle(g, R * 0.5 * Math.cos(a), R * 0.5 * Math.sin(a), R * 0.5); } circle(g, 0, 0, R); circle(g, 0, 0, R * 0.5); },
  moon: (g, R) => { circle(g, 0, 0, R * 0.66); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, x = R * 0.86 * Math.cos(a), y = R * 0.86 * Math.sin(a); circle(g, x, y, R * 0.11); if (i && i !== 4) { g.beginPath(); g.ellipse(x, y, R * 0.11 * Math.abs(Math.cos((i / 8) * TAU)) + 0.5, R * 0.11, 0, -Math.PI / 2, Math.PI / 2, i > 4); g.stroke(); } } },
  moss: (g, R) => { hexCircles(g, 1, R * 0.46); circle(g, 0, 0, R * 0.95); circle(g, 0, 0, R); },
  rose: (g, R) => { hexCircles(g, 2, R / 3); circle(g, 0, 0, R); circle(g, 0, 0, R * 1.04); },
  peace: (g, R) => {
    const r = R / 5, pts = [[0, 0]];
    for (const d of [2 * r, 4 * r]) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU - Math.PI / 2; pts.push([d * Math.cos(a), d * Math.sin(a)]); }
    pts.forEach(([x, y]) => circle(g, x, y, r * 0.96));
    g.globalAlpha = 0.45; g.beginPath(); for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { g.moveTo(...pts[i]); g.lineTo(...pts[j]); } g.stroke(); g.globalAlpha = 1;
  },
};

/* ---------- a six-fold crystal; the same word always grows the same one */
function crystalFor(word) {
  let h = 2166136261;
  for (const ch of word) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  const rnd = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 10000) / 10000; };
  const lines = [];                                      // [when, x0, y0, x1, y1, width] along one arm, pointing up
  const arm = 1, spurs = 4 + Math.floor(rnd() * 4), lean = Math.PI / 3;
  for (let i = 0; i < 10; i++) lines.push([i / 14, 0, -0.42 - i * 0.058, 0, -0.42 - (i + 1) * 0.058, 1.5]);
  for (let k = 0; k < spurs; k++) {
    const at = 0.46 + (k + rnd() * 0.6) * (0.5 / spurs), len = (0.07 + 0.17 * rnd()) * (1.15 - (at - 0.46));
    const when = 0.2 + at * 0.45;
    for (const side of [-1, 1]) {
      const dx = side * Math.sin(lean), dy = -Math.cos(lean);
      lines.push([when, 0, -at * arm, dx * len, -at + dy * len, 1]);
      const twigs = Math.floor(rnd() * 3);
      for (let t = 1; t <= twigs; t++) {
        const f = t / (twigs + 1), x = dx * len * f, y = -at + dy * len * f, l = len * (0.22 + 0.2 * rnd());
        lines.push([when + 0.18, x, y, x, y - l, 0.7]);
        lines.push([when + 0.22, x, y, x + side * Math.sin(lean * 2) * l, y - Math.cos(lean * 2) * l, 0.7]);
      }
    }
  }
  return { lines, tip: 0.02 + 0.03 * rnd(), hex: 0.3 + 0.1 * rnd() };
}
function drawCrystal(g, c, R, p) {
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate((i / 6) * TAU);
    for (const [when, x0, y0, x1, y1, w] of c.lines) {
      const k = Math.min(1, (p - when) / 0.16);
      if (k <= 0) continue;
      g.lineWidth = w * R * 0.009; g.beginPath(); g.moveTo(x0 * R, y0 * R); g.lineTo((x0 + (x1 - x0) * k) * R, (y0 + (y1 - y0) * k) * R); g.stroke();
    }
    if (p > 0.95) { g.lineWidth = R * 0.008; g.beginPath(); g.arc(0, -1.0 * R, c.tip * R, 0, TAU); g.stroke(); }
    g.restore();
  }
}

export class KalWords {
  constructor(after) {
    const box = document.createElement('div');
    box.id = 'kalwords'; box.setAttribute('aria-hidden', 'true');
    box.innerHTML = '<canvas class="kw-sym"></canvas><canvas class="kw-crystal"></canvas><canvas class="kw-ring kw-a"></canvas><canvas class="kw-ring kw-b"></canvas><div class="kw-word"><b></b><i></i></div>';
    after.insertAdjacentElement('afterend', box);
    this.box = box;
    [this.sym, this.ice, this.a, this.b] = box.querySelectorAll('canvas');
    this.word = box.querySelector('.kw-word');
    this.theme = null; this.opt = {}; this.on = false; this.queue = []; this.seen = null;
    this.mine = []; this.mineQueue = []; this.turn = false;
    addEventListener('resize', () => { if (this.on) { clearTimeout(this._rz); this._rz = setTimeout(() => this._draw(), 300); } });
  }

  // your own words take every other turn, and lead the rings
  setMine(list) {
    this.mine = list; this.mineQueue = []; this.turn = false;
    if (this.on) this._draw();
  }

  // opt: rings (mirrored pictures), words, symbols, write (a window: the word is written in the mist instead)
  show(theme, tint, opt) {
    const list = WORDS[theme]; if (!list || !(opt.words || opt.symbols)) { this.hide(); return; }
    const fresh = theme !== this.theme || !this.on || opt.words !== this.opt.words || !!opt.write !== !!this.opt.write;
    this.theme = theme; this.tint = tint; this.opt = opt; this.on = true;
    this.box.classList.add('on'); this.box.classList.toggle('well', !!opt.symbols); this.box.classList.toggle('writing', !!opt.write);
    this._draw();
    if (fresh) {
      clearTimeout(this._t); this.queue = []; this.word.classList.remove('show'); this.ice.classList.remove('show'); this.sym.classList.remove('quiet');
      if (opt.words) this._t = setTimeout(() => this._next(), opt.write ? 3500 : 5000);
    }
  }

  hide() {
    this.on = false; clearTimeout(this._t); cancelAnimationFrame(this._raf);
    this.box.classList.remove('on'); this.word.classList.remove('show'); this.ice.classList.remove('show');
  }

  _next() {
    if (!this.on) return;
    const shuffled = (list) => [...list].sort(() => Math.random() - 0.5);
    this.turn = !this.turn;
    let entry;
    if (this.mine.length && this.turn) {
      if (!this.mineQueue.length) this.mineQueue = shuffled(this.mine);
      entry = [this.mineQueue.pop(), '', ''];
    } else {
      if (!this.queue.length) this.queue = shuffled(WORDS[this.theme]);
      entry = this.queue.pop();
    }
    const [w, lang, meaning] = entry;
    const b = this.word.querySelector('b'), i = this.word.querySelector('i');
    const write = this.opt.write;
    b.textContent = write ? '' : w; b.dir = 'auto';
    i.textContent = !lang ? '' : (lang === 'English' ? lang : `${lang} · ${meaning}`);
    if (write) {                                    // the finger writes it; the meaning follows once it is there
      write(w);
      this._t = setTimeout(() => {
        this.word.classList.add('show');
        this._t = setTimeout(() => { this.word.classList.remove('show'); this._t = setTimeout(() => this._next(), 9000); }, 11000);
      }, 8200);
      return;
    }
    this.word.classList.add('show'); this.sym.classList.add('quiet');      // the figure steps back while a word is here
    if (this.opt.symbols) this._grow(w);
    this._t = setTimeout(() => {
      this.word.classList.remove('show'); this.ice.classList.remove('show'); this.sym.classList.remove('quiet');
      this._t = setTimeout(() => this._next(), 5500);
    }, 11000);
  }

  _grow(word) {
    const c = crystalFor(word), g = this.ice.getContext('2d'), side = this.side, dpr = this.dpr, t0 = performance.now();
    this.ice.classList.add('show');
    let last = 0;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 7500);
      if (now - last > 40 || p === 1) {
        last = now;
        g.setTransform(dpr, 0, 0, dpr, side * dpr / 2, side * dpr / 2); g.clearRect(-side, -side, side * 2, side * 2);
        g.strokeStyle = '#e8f6ff'; g.shadowColor = 'rgba(170,215,255,.95)'; g.shadowBlur = 9; g.lineCap = 'round';
        drawCrystal(g, c, side * 0.34, p);
      }
      if (p < 1 && this.on) this._raf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(this._raf); this._raf = requestAnimationFrame(step);
  }

  _size(cv) {
    cv.width = cv.height = Math.round(this.side * this.dpr); cv.style.width = cv.style.height = this.side + 'px';
    const g = cv.getContext('2d'); g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    return g;
  }

  _draw() {
    const side = this.side = Math.round(Math.min(innerWidth, innerHeight) * 0.98); this.dpr = Math.min(devicePixelRatio || 1, 2);
    this._size(this.ice);
    const s = this._size(this.sym);
    this.sym.style.display = this.opt.symbols ? '' : 'none';
    if (this.opt.symbols && FIGURES[this.theme]) {
      s.translate(side / 2, side / 2); s.strokeStyle = this.tint || '#fff3d0'; s.lineWidth = Math.max(1.3, side * 0.0030); s.shadowColor = this.tint || '#ffdca0'; s.shadowBlur = side * 0.014;
      FIGURES[this.theme](s, side * 0.255);
      FIGURES[this.theme](s, side * 0.255);
    }
    for (const [cv, radius, from] of [[this.a, 0.30, 0], [this.b, 0.445, 7]]) {
      const g = this._size(cv), R = side * radius, size = Math.max(11.5, side * 0.026);
      const wanted = this.opt.rings && this.opt.words;
      cv.style.display = wanted ? '' : 'none';
      if (!wanted) continue;
      g.font = `italic ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = this.tint || '#fff3d0'; g.shadowColor = '#000'; g.shadowBlur = 7;
      // as many words as fit once round the circle, spread evenly; each stays whole so every script joins properly
      const list = [...this.mine.map((w) => [w]), ...WORDS[this.theme]], gap = size * 2.1, picked = [];
      let used = 0;
      for (let n = 0; n < list.length * 3; n++) {
        const w = list[(n + from) % list.length][0], wide = g.measureText(w).width;
        if (used + wide + gap > TAU * R) break;
        picked.push([w, wide]); used += wide + gap;
      }
      const spare = (TAU * R - used) / Math.max(1, picked.length);
      let at = 0;
      for (const [w, wide] of picked) {
        const mid = (at + wide / 2) / R;
        g.save(); g.translate(side / 2, side / 2); g.rotate(mid); g.fillText(w, 0, -R); g.fillText(w, 0, -R); g.restore();   // twice: a firmer dark edge
        const dot = (at + wide + (gap + spare) / 2) / R;
        g.beginPath(); g.arc(side / 2 + R * Math.sin(dot), side / 2 - R * Math.cos(dot), 1.3, 0, 7); g.fill();
        at += wide + gap + spare;
      }
    }
  }

  // the same layers onto a picture being recorded, so a saved video shows what the screen shows
  // safe: width over height of the part that will be kept, when the picture is to be cropped upright
  paint(g, W, H, safe) {
    if (!this.on) return;
    const fit = Math.min(W, H, H * (safe || 9)) / Math.min(innerWidth, innerHeight), side = this.side * fit, box = getComputedStyle(this.box);
    const alpha = +box.opacity;
    if (this.opt.symbols) {                              // the quiet centre the figure sits in
      const well = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, side * 0.42);
      well.addColorStop(0, `rgba(0,0,0,${0.62 * alpha})`); well.addColorStop(0.62, `rgba(0,0,0,${0.5 * alpha})`); well.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = well; g.fillRect(0, 0, W, H);
    }
    for (const cv of [this.sym, this.ice, this.a, this.b]) {
      if (cv.style.display === 'none') continue;
      const cs = getComputedStyle(cv), m = cs.transform !== 'none' ? new DOMMatrix(cs.transform) : null;
      g.save(); g.globalAlpha = alpha * +cs.opacity; g.translate(W / 2, H / 2);
      if (m) g.rotate(Math.atan2(m.b, m.a));
      g.drawImage(cv, -side / 2, -side / 2, side, side); g.restore();
    }
    const o = +getComputedStyle(this.word).opacity * alpha;
    if (o < 0.01) return;
    const b = this.word.querySelector('b'), i = this.word.querySelector('i');
    const big = parseFloat(getComputedStyle(b).fontSize) * fit, small = parseFloat(getComputedStyle(i).fontSize) * fit;
    g.save(); g.globalAlpha = o; g.translate(W / 2, H / 2 + (this.opt.write ? Math.min(W, H) * 0.2 : 0));
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, big * 3.4); shade.addColorStop(0, 'rgba(0,0,0,.62)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade; g.fillRect(-big * 3.4, -big * 3.4, big * 6.8, big * 6.8);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 12;
    g.fillStyle = '#fff6dd'; g.font = `500 ${big}px ${FONT}`; g.fillText(b.textContent, 0, -small * 0.6);
    g.fillStyle = '#f0dcae'; g.font = `italic 500 ${small}px ${FONT}`; g.fillText(i.textContent, 0, big * 0.7);
    g.restore();
  }
}
