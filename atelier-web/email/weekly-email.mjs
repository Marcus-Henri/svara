// Svara weekly email: builds a ready-to-paste newsletter for the current week, free, from data/lore.json.
//
//   node email/weekly-email.mjs            this week's email (prints it and saves email/out/week-NN.md)
//   node email/weekly-email.mjs 3          the email for the Heart (0 Root ... 6 Crown)
//
// Paste the output into Buttondown (or any provider) and schedule it. The chakra of the week simply
// walks round the seven centres, so the series never runs out of material.
// Set SVARA_SITE to your real production URL before the first send, e.g.:
//   SVARA_SITE=https://your-svara-domain.example node email/weekly-email.mjs

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const rawSite = (process.env.SVARA_SITE || '').trim().replace(/\/+$/, '');
if (!rawSite || !/^https?:\/\/.+/.test(rawSite)) {
  console.error('Error: Please set SVARA_SITE to your live Svara URL before generating an email, e.g.:');
  console.error('  SVARA_SITE=https://your-svara-domain.example node email/weekly-email.mjs');
  process.exit(1);
}
const SITE = rawSite;
const here = dirname(fileURLToPath(import.meta.url));
const lore = JSON.parse(readFileSync(join(here, '..', 'data', 'lore.json'), 'utf8'));

function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t - y0) / 86400000 + 1) / 7) };
}

const { year, week } = isoWeek();
const arg = process.argv[2];
const i = arg !== undefined ? Math.max(0, Math.min(6, parseInt(arg, 10) || 0)) : (week % 7);
const c = lore.chakras[i];
const link = `${SITE}/?c=${i}&utm_source=weekly&utm_medium=email&utm_campaign=w${week}`;

const md = `Subject: This week: ${c.name} (${c.sanskrit}), one minute to feel it
Preview: ${c.bija_deva} ${c.bija}. ${c.colour} light, the note ${c.note}, and a short practice.

---

# ${c.name} · ${c.sanskrit_deva} ${c.sanskrit}

*${c.meaning}*  ·  ${c.colour}  ·  the note ${c.note} (${c.ratio})  ·  ${c.place_short || c.location}

This week we rest attention at the **${c.name.toLowerCase()}** centre. Its themes: ${c.themes.replace(/\.$/, '').toLowerCase()}.

## A one-minute practice

${c.contemplation.map((l, k) => `${k + 1}. ${l}`).join('\n')}
${c.contemplation.length + 1}. The seed sound is **${c.bija_deva} ${c.bija}**. Breathe in, and hum it softly on the exhale.

## See it

Open Svara in the ${c.name}: [${link}](${link})

Then try **Sing to the sand** (the Sing button): hum the seed sound and watch the sand answer your voice.

## Why this tone

${c.sound_note}

---

Svara is an instrument for contemplation, not a medical device or treatment.
© Svara. All rights reserved. You are receiving this because you asked for updates. One click unsubscribes you.
`;

const out = join(here, 'out'); mkdirSync(out, { recursive: true });
const file = join(out, `week-${String(week).padStart(2, '0')}-${year}.md`);
writeFileSync(file, md, 'utf8');
console.log(md);
console.error('\nSaved ' + file);
