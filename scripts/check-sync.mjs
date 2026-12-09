// Svara repository integrity & web/desktop parity checker.
// Runs in GitHub Actions and locally with zero dependencies: `node scripts/check-sync.mjs`
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webDir = resolve(root, 'atelier-web');
const deskDir = resolve(root, 'atelier-cymatics');
let failures = 0;

function fail(msg) {
  console.error('FAIL:', msg);
  failures++;
}
function pass(msg) {
  console.log('OK:  ', msg);
}

// 1. JavaScript syntax check across atelier-web/js/*.js, sw.js, and tools/scripts
const jsFiles = [
  resolve(webDir, 'sw.js'),
  ...readdirSync(resolve(webDir, 'js')).filter((f) => f.endsWith('.js')).map((f) => resolve(webDir, 'js', f)),
  resolve(webDir, 'js/vendor/dattorro-reverb.js'),
  resolve(root, 'tools/gen_icon_set.mjs'),
];
for (const f of jsFiles) {
  if (!existsSync(f)) { fail(`Missing expected JS file: ${f}`); continue; }
  try {
    execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
  } catch (e) {
    fail(`Syntax error in ${f}: ${e.stderr?.toString() || e.message}`);
  }
}
pass(`JS syntax verified (${jsFiles.length} files)`);

// 2. Web vs Desktop shared JSON parity (lore.json, quotes.json, affirmations.json)
for (const name of ['lore.json', 'quotes.json', 'affirmations.json']) {
  const wf = resolve(webDir, 'data', name);
  const df = resolve(deskDir, 'data', name);
  if (!existsSync(wf) || !existsSync(df)) { fail(`Missing data file for parity check: ${name}`); continue; }
  const wText = readFileSync(wf, 'utf8').replace(/\r\n/g, '\n').trim();
  const dText = readFileSync(df, 'utf8').replace(/\r\n/g, '\n').trim();
  try { JSON.parse(wText); JSON.parse(dText); } catch (e) { fail(`Invalid JSON in ${name}: ${e.message}`); continue; }
  if (wText !== dText) fail(`Web and desktop data/${name} are out of sync`);
  else pass(`data/${name} is valid JSON and identical across web & desktop`);
}

// 3. Service worker assets all exist on disk (strip query strings)
const swText = readFileSync(resolve(webDir, 'sw.js'), 'utf8');
const arrayBlocks = [...swText.matchAll(/const\s+(?:PAGES|CODE_ASSETS|STATIC_MEDIA|ASSETS)\s*=\s*\[([\s\S]*?)\];/g)].map((m) => m[1]).join('\n');
const assetMatches = [...arrayBlocks.matchAll(/'([^']+\.(?:html|css|js|json|woff2|svg|png|txt|webmanifest)(?:\?[^']*)?)'/g)];
const checkedAssets = new Set();
for (const m of assetMatches) {
  const rel = m[1].split('?')[0];
  if (rel.startsWith('workbox/')) continue;
  if (checkedAssets.has(rel)) continue;
  checkedAssets.add(rel);
  if (!existsSync(join(webDir, rel))) fail(`sw.js references missing file: atelier-web/${rel}`);
}
if (checkedAssets.size < 20) fail(`sw.js asset extraction found too few entries (${checkedAssets.size})`);
pass(`sw.js asset list verified (${checkedAssets.size} files exist on disk)`);

// 4. Verify Resonance Audio (CSP-incompatible new Function) is completely removed
const checkNoResonance = ['atelier-web/js/audio.js', 'atelier-web/sw.js', 'atelier-web/js/vendor/LICENSES.txt'];
for (const rel of checkNoResonance) {
  const txt = readFileSync(resolve(root, rel), 'utf8');
  if (/resonance-audio/i.test(txt)) fail(`Unexpected resonance-audio reference in ${rel}`);
}
if (existsSync(resolve(webDir, 'js/vendor/resonance-audio.min.js'))) {
  fail('atelier-web/js/vendor/resonance-audio.min.js should be removed');
}
pass('No Resonance Audio references remain (native Web Audio HRTF active)');

// 5. Verify Dobryakov MIT notice is present in both web and desktop licenses
for (const rel of ['atelier-web/js/vendor/LICENSES.txt', 'atelier-cymatics/LICENSE.txt', 'LICENSE.txt']) {
  const full = resolve(root, rel);
  if (!existsSync(full)) { fail(`Missing license file: ${rel}`); continue; }
  const txt = readFileSync(full, 'utf8');
  if (!/Pavel Dobryakov/i.test(txt)) fail(`Missing Pavel Dobryakov MIT notice in ${rel}`);
}
pass('Third-party MIT attribution notices verified across web, desktop, and root');

// 6. Verify Godot Master bus analyzer is not wiped in audio_synth.gd
const synthGd = readFileSync(resolve(deskDir, 'scripts/audio_synth.gd'), 'utf8');
if (/while\s+AudioServer\.get_bus_effect_count\(master_idx\)\s*>\s*0/.test(synthGd)) {
  fail('audio_synth.gd still wipes all effects off Master bus (breaks gas_clouds spectrum analyzer)');
} else {
  pass('audio_synth.gd preserves Master bus spectrum analyzer');
}

// 7. Verify quotes.json has no duplicate lines inside any category
const quotes = JSON.parse(readFileSync(resolve(webDir, 'data/quotes.json'), 'utf8'));
for (const [cat, val] of Object.entries(quotes)) {
  const lists = Array.isArray(val) && Array.isArray(val[0]) ? val : (Array.isArray(val) ? [val] : []);
  for (const list of lists) {
    const seen = new Set();
    for (const item of list) {
      if (!item || !item.t) continue;
      if (seen.has(item.t)) fail(`Duplicate quote in quotes.json (${cat}): "${item.t.slice(0, 48)}..."`);
      seen.add(item.t);
    }
  }
}
pass('quotes.json checked for duplicate entries');

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll Svara integrity and parity checks passed.');
