// Writes atelier-cymatics/scripts/icon_set.gd from atelier-web/js/icons.js, so both editions share one icon set.
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { ICONS } = await import(pathToFileURL(resolve(root, 'atelier-web/js/icons.js')).href);
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
const lines = Object.entries(ICONS).map(([k, v]) => `\t"${k}": "${esc(v)}",`);
const out = `extends RefCounted
# GENERATED from atelier-web/js/icons.js: do not edit by hand. Regenerate with: node tools/gen_icon_set.mjs.
# The inner bodies of the 24x24 Svara icons; svg_icons.gd wraps, renders and tints them.

const ICONS = {
${lines.join('\n')}
}
`;
writeFileSync(resolve(root, 'atelier-cymatics/scripts/icon_set.gd'), out, { encoding: 'utf8' });
console.log('icon_set.gd written with', Object.keys(ICONS).length, 'icons');
