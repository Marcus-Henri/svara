// Design preview "Three doors", shown only with ?ui=next. One quiet bar: Look, Listen, Rest, with Search and Play/Pause.
// Pictures first. It drives the controls the app already has, so sounds, favourites, limits and counts behave as before.
const CSS = `
body.next :is(#looks, #dock, #pause, #sleepq, #picq, #proq, #themebtn, #npbtn, #fsbtn, #panel-toggle, #panel-tab) { display: none !important; }
.nx-bar { position: fixed; left: 50%; bottom: max(14px, env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 12; display: flex; gap: 2px; padding: 5px; border-radius: 999px; background: rgba(16, 14, 12, .72); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(255, 240, 205, .14); transition: opacity .8s ease; }
.nx-bar button, .nx-sheet button, .nx-pro { font: inherit; color: #f3ead6; background: transparent; border: 0; cursor: pointer; min-height: 48px; min-width: 48px; }
.nx-bar button { padding: 0 18px; border-radius: 999px; font-size: .95rem; white-space: nowrap; }
.nx-bar button[aria-expanded="true"] { background: rgba(233, 196, 106, .2); color: #f6dc98; }
body.next.on-splash :is(.nx-bar, .nx-pro) { display: none; }
body.next.gallery-rest:not(.paint-lite):not(.nx-open) :is(.nx-bar, .nx-pro), body.next.zen:not(.nx-open) :is(.nx-bar, .nx-pro) { opacity: 0; pointer-events: none; }
body.next :is(#plabel, .toast) { margin-bottom: 52px; }
.nx-pro { position: fixed; right: 16px; top: 16px; z-index: 12; padding: 0 18px; border-radius: 999px; border: 1px solid rgba(233, 196, 106, .55); background: rgba(16, 14, 12, .72); color: #f6dc98; font-size: .9rem; transition: opacity .8s ease; }
.nx-sheet { position: fixed; z-index: 13; left: 50%; transform: translateX(-50%); bottom: 84px; width: min(980px, 96vw); max-height: min(68vh, 660px); overflow: auto; overscroll-behavior: contain; padding: 6px 18px 18px; border-radius: 22px; background: rgba(16, 14, 12, .94); border: 1px solid rgba(255, 240, 205, .14); color: #f3ead6; }
.nx-sheet[hidden] { display: none; }
.nx-sheet h2 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; font-size: 1.35rem; margin: 14px 0 2px; }
.nx-sheet p { margin: 0 0 8px; opacity: .72; font-size: .86rem; }
.nx-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.nx-all { color: #f6dc98 !important; font-size: .85rem !important; padding: 0 8px; }
.nx-row { display: flex; gap: 10px; overflow-x: auto; padding: 4px 2px 10px; scroll-snap-type: x proximity; }
.nx-row > button { flex: 0 0 auto; scroll-snap-align: start; padding: 0; border-radius: 12px; overflow: hidden; width: 168px; height: 126px; background: #0b0a09; position: relative; }
.nx-row img { width: 100%; height: 100%; object-fit: contain; display: block; }
.nx-row > button.nx-world { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; background: radial-gradient(circle at 50% 35%, #24303a, #0c0f14); font-size: .84rem; padding: 0 8px; }
.nx-world svg { width: 34px; height: 34px; }
.nx-row > button.nx-locked::after { content: 'Pro'; position: absolute; right: 6px; top: 6px; font-size: .68rem; padding: 2px 7px; border-radius: 9px; background: rgba(0, 0, 0, .7); color: #f6dc98; }
.nx-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; margin-top: 6px; }
.nx-list button, .nx-times button { text-align: left; padding: 10px 16px; border-radius: 14px; border: 1px solid rgba(255, 240, 205, .16); }
.nx-list button b { display: block; font-weight: 600; }
.nx-list button small { opacity: .7; }
.nx-times { display: flex; flex-wrap: wrap; gap: 8px; }
.nx-times button { text-align: center; min-width: 84px; }
.nx-find { width: 100%; box-sizing: border-box; min-height: 48px; margin-top: 14px; padding: 0 16px; border-radius: 24px; border: 1px solid rgba(255, 240, 205, .22); background: #0b0a09; color: #f3ead6; font: inherit; }
.nx-hits { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-top: 12px; }
.nx-hits button { padding: 0; border-radius: 12px; overflow: hidden; background: #0b0a09; text-align: left; position: relative; }
.nx-hits img { width: 100%; height: 108px; object-fit: contain; display: block; }
.nx-hits span { display: block; padding: 6px 8px 8px; font-size: .78rem; line-height: 1.25; }
.nx-sheet button:hover, .nx-sheet button:focus-visible, .nx-bar button:focus-visible { outline: 2px solid #e9c46a; outline-offset: -2px; }
@media (max-width: 560px) { .nx-bar button { padding: 0 11px; font-size: .86rem; } .nx-row > button { width: 132px; height: 104px; } .nx-sheet { max-height: 70vh; bottom: 80px; } }
`;

export function start(app) {
  const { paintAll, pick, open, starters, thumb, pro, full } = app;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (cls, text, on) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', on); return b; };
  document.head.appendChild(el('style', '', CSS));
  document.body.classList.add('next');

  const sheet = el('div', 'nx-sheet'); sheet.hidden = true; sheet.setAttribute('role', 'dialog');
  const bar = el('nav', 'nx-bar'); bar.setAttribute('aria-label', 'Svara');
  let shown = '';
  const doors = {};
  const close = () => { sheet.hidden = true; shown = ''; document.body.classList.remove('nx-open'); for (const b of Object.values(doors)) b.setAttribute('aria-expanded', 'false'); };
  // the app's own drawers open from their (hidden) rail buttons
  const rail = (label) => { const b = [...document.querySelectorAll('#looks .look')].find((x) => (x.getAttribute('aria-label') || '').startsWith(label)); if (b) b.click(); };
  const go = (fn) => () => { close(); fn(); };
  // show: bring the panel on screen (over a painting it rests out of sight); without it, its controls are only used
  const panel = (tab, words, show = true) => {
    if (show) full();
    const t = $(`#${tab}`); if (t) t.click();
    const fold = [...document.querySelectorAll('#panel details.fold')].find((d) => d.querySelector('summary')?.textContent.startsWith(words));
    if (fold) { fold.open = true; setTimeout(() => fold.scrollIntoView({ block: 'start', behavior: 'smooth' }), 250); }
    return fold;
  };

  function shelf(title, note, items, all) {
    const head = el('div', 'nx-head'); head.appendChild(el('h2', '', title)); if (all) head.appendChild(button('nx-all', all[0], go(all[1])));
    const row = el('div', 'nx-row'); items.forEach((i) => row.appendChild(i));
    sheet.append(head, ...(note ? [el('p', '', note)] : []), row);
  }
  const card = (k) => {
    const b = button(k.free || app.can() ? '' : 'nx-locked', '', go(() => pick(k)));
    b.setAttribute('aria-label', k.name); b.title = k.name;
    const i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = thumb(k); b.appendChild(i);
    return b;
  };
  const world = (r) => {
    const name = (r.getAttribute('aria-label') || '').split(':')[0];
    const b = button('nx-world', '', go(() => r.click()));
    const icon = r.querySelector('svg'); if (icon) b.appendChild(icon.cloneNode(true));
    b.appendChild(el('span', '', name));
    return b;
  };
  const freeFirst = (list) => [...list].sort((a, b) => (b.free ? 1 : 0) - (a.free ? 1 : 0));

  function look() {
    const looks = [...document.querySelectorAll('#looks .look')];
    const from = looks.findIndex((r) => (r.getAttribute('aria-label') || '').startsWith('Event Horizon'));
    const to = looks.findIndex((r) => (r.getAttribute('aria-label') || '').startsWith('Worlds and symbols'));
    const paintings = paintAll.filter((k) => !k.sky && !k.age), ages = paintAll.filter((k) => k.age), sky = paintAll.filter((k) => k.sky);
    shelf('Paintings', '', starters.map(card), [`All ${paintings.length.toLocaleString('en-US')} ›`, () => rail('Paintings')]);
    shelf('Through the Ages', '', freeFirst(ages).slice(0, 18).map(card), [`All ${ages.length} ›`, () => rail('Through the Ages')]);
    shelf('Deep Space', '', freeFirst(sky).slice(0, 18).map(card), [`All ${sky.length} ›`, () => rail('Deep Space')]);
    if (from >= 0) shelf('Living worlds', 'Rain, rooms and night skies that move with the sound', looks.slice(from, to).map(world));
    shelf('Figures and kaleidoscopes', '', [...looks.slice(0, from).filter((r) => !/^Drift/.test(r.getAttribute('aria-label') || '')), ...looks.filter((r) => /^(Kaleidoscopes|Fractal Journey)/.test(r.getAttribute('aria-label') || ''))].map(world));
  }
  const list = (items) => {
    const box = el('div', 'nx-list');
    for (const [name, note, fn] of items) { const b = button('', '', go(fn)); b.append(el('b', '', name), el('small', '', note)); box.appendChild(b); }
    sheet.appendChild(box);
  };
  function listen() {
    sheet.appendChild(el('h2', '', 'Listen'));
    list([['Atmospheres', 'Whole places in sound, each with its own picture', () => rail('Soundscapes')],
      ['Music', 'Styles and instruments', () => rail('Music styles')],
      ['Soundscapes', 'Rain, wind, water and sand', () => panel('tab-0', 'Textures')],
      ['Tones', 'Tuning, frequencies and drone', () => panel('tab-0', 'Tone and frequency')],
      ['Now playing', 'What you are hearing, and volume', () => $('#npbtn')?.click()]]);
  }
  function rest() {
    const times = (title, note, words, lengths, begin) => {
      sheet.append(el('h2', '', title), el('p', '', note));
      const row = el('div', 'nx-times');
      for (const m of lengths) row.appendChild(button('', `${m} min`, go(() => {
        const f = panel('tab-2', words, false); if (!f) return;
        const chip = [...f.querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(`${m} min`)); if (chip) chip.click();
        setTimeout(() => $(begin)?.click(), 120);
      })));
      row.appendChild(button('', 'More ›', go(() => panel('tab-2', words))));
      sheet.appendChild(row);
    };
    times('Sleep', 'The sound fades and the screen dims.', 'Sleep mode', [20, 30, 60], '#sleepbtn');
    times('Focus', 'A slow beat between the ears, for headphones.', 'Focus', [25, 50], '#focusbtn');
    times('Sit', 'A quiet timer and a bell.', 'Stillness timer', [5, 10, 20], '#sitbtn');
    sheet.appendChild(el('h2', '', 'Also'));
    list([['Guided sessions', 'Grounding and sleep', () => panel('tab-2', 'Guided')], ['Breath guide', 'Eyes-closed living breath', () => panel('tab-2', 'Breath')], ['Wake with the dawn', 'A gentle sunrise ritual', () => panel('tab-2', 'Sunrise')]]);
  }
  function search() {
    const input = el('input', 'nx-find'); input.type = 'search'; input.placeholder = 'Find a painting, painter, photograph or museum'; input.setAttribute('aria-label', input.placeholder);
    const hits = el('div', 'nx-hits'), note = el('p', '', '');
    const run = () => {
      const q = input.value.trim().toLowerCase(); hits.textContent = ''; note.textContent = '';
      if (q.length < 2) return;
      const found = paintAll.filter((k) => `${k.name} ${k.artist || ''} ${k.credit || ''}`.toLowerCase().includes(q));
      note.textContent = found.length ? `${found.length.toLocaleString('en-US')} found${found.length > 30 ? ', the first 30 shown' : ''}` : 'Nothing by that name yet.';
      for (const k of freeFirst(found).slice(0, 30)) { const b = card(k); b.appendChild(el('span', '', `${k.name}${k.artist ? ` · ${k.artist}` : ''}`)); hits.appendChild(b); }
    };
    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });      // the app's own keys stay quiet while typing
    sheet.append(input, note, hits);
    setTimeout(() => input.focus(), 50);
  }

  const views = { Look: look, Listen: listen, Rest: rest, Search: search };
  const show = async (name) => {
    if (shown === name) return close();
    close(); shown = name; sheet.textContent = ''; sheet.setAttribute('aria-label', name);
    document.body.classList.add('nx-open');
    doors[name].setAttribute('aria-expanded', 'true');
    if (name !== 'Listen' && name !== 'Rest') await open();                // the larger catalogue, when pictures are wanted
    if (shown !== name) return;
    views[name](); sheet.hidden = false; sheet.scrollTop = 0;
  };
  for (const name of Object.keys(views)) { const b = button('', name, () => show(name)); b.setAttribute('aria-expanded', 'false'); doors[name] = b; bar.appendChild(b); }
  const play = button('', 'Pause', () => { $('#pause')?.click(); setTimeout(paint, 80); });
  const paint = () => { const on = /pause/i.test($('#pause')?.getAttribute('aria-label') || 'pause'); play.textContent = on ? 'Pause' : 'Play'; };
  setInterval(paint, 1000);
  bar.appendChild(play);
  const all = [sheet, bar];
  if (!app.can()) all.push(button('nx-pro', 'Svara Pro', () => { close(); pro(); }));
  document.body.append(...all);
  // a touch outside closes the sheet; Escape too
  addEventListener('pointerdown', (e) => { if (!sheet.hidden && !sheet.contains(e.target) && !bar.contains(e.target)) close(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { e.stopPropagation(); close(); } }, true);
}
