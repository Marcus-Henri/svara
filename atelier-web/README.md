# Svara · web edition

The same instrument as the desktop app, running in a browser. No build step, no
framework, no CDN calls: plain HTML, CSS and ES modules with four small local
open-licence libraries (Dobryakov's WebGL-Fluid-Simulation, Meyda, Workbox, and
khoin's Dattorro plate reverb — see `js/vendor/LICENSES.txt`).

- **Sand:** 262,144 grains simulated on the GPU (WebGL2 float textures), Chladni square
  and Bessel-mode circular mandala, brush and tap tools, and *Pour All the Sand* with
  falling, bouncing and settling physics.
- **Sound:** everything is synthesized live with the Web Audio API: crystal bowl, felt,
  bronze and sine drones (plus optional 136.1 Hz OM formant resonance), binaural and
  isochronic Focus modes, nine instruments, fifteen generative styles, eight scales,
  just or equal tuning, native HRTF spatial ambience, and circadian evening warmth.
- **Colour:** the backdrop follows the chakra or the note: C red, D orange, E yellow,
  F green, G blue, A indigo, B violet, with slow hypnotic rings.
- **Smoke:** coloured, translucent smoke breathes out of the plate's rim (or a circle round
  the sacred figure when the plate is off) and off the figure's own lines. Each pitch class
  has its own colour and place on a circle of fifths, so a chord glows as a smooth arc of
  colour; beats make it breathe, bass runs it deep violet. The cursor stirs it, and a click
  sounds a note and puffs smoke. A GPU fluid solver adapted from Pavel Dobryakov's
  WebGL-Fluid-Simulation (MIT, see `js/vendor/LICENSES.txt`).
- **Meditation:** lore reading room, chakra journey, breath guides, a stillness timer
  with bells and a fade to silence, and contemplations that appear below the plate.
- **Safe by default:** the cymatic plate starts off (smoke and the sacred figure first). Binaural beats, Focus and Sleep wait for the listener to read and agree to a safety notice (not while driving or operating machinery); the agreement is kept in local storage and the audio engine refuses a beat until it is given. Zen removes every button, and one touch anywhere brings back Pause, Day and night, Now playing and the way out for a few seconds.
- **Every visit is new:** the style, instrument, scale, tempo, chakra and soundscape are drawn afresh each time (never the same style or instrument as the last visit).
- **Studio:** 4K PNG, 6-second video postcards, audio recording, `.svara.json` mix
  export/import, `#s=` share links, zero-server `#room=` synchronized listening rooms,
  and Web MIDI keyboard input (Chromium).

## Run locally

Any static server works (ES modules need `http://`, not `file://`):

```powershell
cd atelier-web
python -m http.server 8765
```

Then open <http://127.0.0.1:8765>.

## Deploy to Vercel

The folder is a static site; `vercel.json` only adds security and cache headers.

The Vercel project is connected to the GitHub repository with **Root Directory `atelier-web`**
(Framework preset: **Other**, no build command):

- a push to any other branch makes a preview deployment;
- a push to `main` deploys to production.

Because of the Root Directory setting, running `vercel deploy` from inside this folder no longer works.

## Freemium

`js/features.js` is the single switch. Every feature is unlocked today
(`PREVIEW_ALL = true`). To start charging: set `PREVIEW_ALL = false`, set `PLAN` from
your billing provider after login (Stripe, Paddle or Lemon Squeezy), and the features
marked `pro` there lock. Suggested free tier: tones, square and round sand plate, lore, breath
guide, Sing to the sand, and 10 minute stillness. Suggested paid tier: full composer, ASMR scenes,
pouring, journeys, long sessions, export and saved scenes.

## Browser support

Needs WebGL2 with float render targets (`EXT_color_buffer_float`) and Web Audio:
current Chrome, Edge, Firefox, Safari 15+, and recent phones. Audio starts after the
first tap on *Enter* (browsers require a gesture).

## Content and accuracy

Text lives in `data/lore.json` (shared with the desktop app). It separates the Tantric
tradition from modern conventions and says plainly that the Solfeggio frequency claims
are a modern proposal, not medieval practice.
