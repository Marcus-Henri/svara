# Svara  ·  v1.9

A free, open-source desktop instrument for cymatics and sound healing. A 250,000-grain
GPU simulation (Vulkan/D3D12 compute) draws Chladni figures on a brass plate while a
built-in synthesizer plays Solfeggio tones, singing-bowl timbres, binaural beats and
breath-paced journeys. Switch the plate to **liquid** and the same standing waves lift a
mirror-bright surface that splashes real 3D droplets.

Stack: Godot 4.7 only. No paid assets, no plugins, no downloads. The DSP reference
for the bowl voice lives in `audio/atelier_bowl.dsp` (Faust, open source).

## What is new in v1.9

- **Colour follows the chakra and the note:** Root red, Sacral orange, Solar Plexus yellow,
  Heart green, Throat blue, Third Eye indigo, Crown violet (and C D E F G A B for music
  and free sweeps). The backdrop now carries slow, breathing, hypnotic rings.
- **Lore (`L`):** Sanskrit names and meanings, tradition, colour, note and ratio, seed
  sounds, contemplations, plus honest histories of Solfeggio, colour and cymatics.
  Text lives in `data/lore.json`.
- **Stillness timer (Journey tab):** opening bowl, optional interval bells, a 25 second
  fade into silence and the chakra's contemplation lines under the plate.
- **Web edition:** see `../atelier-web` (static WebGL2 + Web Audio, ready for Vercel).

## What was new in v1.8

- **Composer (Music tab):** five styles (Arpeggio Garden, Rain of Notes, Chord Pads,
  Melody Drift, Euclidean Pulse) over five synthesized instruments (crystal bowl,
  handpan, kalimba, tubular chime, glass pad), eight scales including Solfeggio,
  equal or just intonation, A = 432 / 440 / 444 and any key. All sounds are
  synthesized at start-up: no sample files ship.
- **ASMR bed:** whispering sand, soft rain, distant wind, brush and pour grain
  sounds, droplet chimes in liquid, a hushed-mix switch and six one-tap scenes.
- **Pour All the Sand (`G`):** every grain is lifted into a golden hopper and poured
  back with gravity, drag, bounces and slumping (stream, heap or shower) until it
  settles into the standing wave.
- **Backdrop follows frequency:** the room glow shifts hue with pitch (chakra anchors,
  octave-folded) and breathes with energy. Switch it off in View.
- **Playable plate and MIDI:** Tap plays notes by position; a MIDI keyboard plays
  the plate (mod wheel sets amplitude).
- **Studio:** looping GIF recorder, Sweep Film (GIF + WAV while the pitch glides),
  in-app Gallery, named presets and shareable text codes (`ATLR1...`).
- **View:** slow camera orbit, Gallery (kiosk) mode, projector mode, experimental
  OpenXR (needs `xr/openxr/enabled` in Project Settings and an XR runtime).
- **Accessibility and languages:** reduce motion, high contrast, text size, a
  keyboard focus ring, and Spanish, French and German interface text.

Tip: to turn a GIF or the sweep film into MP4, `ffmpeg -i in.gif -movflags faststart out.mp4`.

## Requirements

- Windows 10/11, a GPU with Vulkan 1.2 or Direct3D 12 (compute shaders are required)
- To run from source: [Godot 4.7.x](https://godotengine.org/download) (standard build, not .NET)

## Run from source

Open `project.godot` in Godot and press F5, or from a terminal:

```powershell
Godot_v4.7.2-stable_win64.exe --path . 
```

After editing any `.glsl` compute shader, run `--import` once so the stale compiled
copy is refreshed:

```powershell
Godot_v4.7.2-stable_win64.exe --headless --path . --import
```

## Controls

| Key | Action |
|-----|--------|
| `Space` | Strike the plate |
| `H` | Hide / show the panel (Zen mode) |
| `M` | Toggle sand / liquid medium |
| `J` | Start / stop a guided journey |
| `B` | Nodal blueprint overlay |
| `P` | Capture a 4K still (HUD is never included) |
| `R` | Start / stop WAV recording |
| `G` | Pour all the sand onto the plate (real falling, bouncing, settling) |
| `L` | Open the Lore reading room |
| `F` | Projector mode (hides panel and cursor, full-bleed) |
| `1`-`4` | Tools: Brush, Pour (drops a droplet in liquid), Tap (splash), Orbit camera |
| `Esc` | Leave Zen mode |
| Left drag | Use the active tool on the plate (orbits the camera off-plate) |
| Right drag | Orbit the studio key light |
| Middle drag / wheel | Orbit camera / zoom |

### Captures

Stills (`atelier_<time>_<Hz>Hz.png`, 3840x2160) and recordings
(`atelier_<time>_<Hz>Hz.wav`) are written to a `captures/` folder: inside the project
folder when run from the editor, next to the `.exe` in an export. The dock's folder
button opens it.

### Audio input

In the Studio tab, switch **Audio In** on to let a microphone or line-in drive the
plate. The dominant frequency, level and onsets (via `AudioEffectSpectrumAnalyzer`)
shape the figure; the internal synth is silenced while it listens.

## Exporting a Windows `.exe` for itch.io

1. Install the export templates once: Godot editor, **Editor → Manage Export Templates →
   Download and Install** (the version must match your editor, 4.7.x).
2. Open the project, then **Project → Export**. The `Windows Desktop` preset is already
   configured (`export_presets.cfg`): single-file `.exe` with the PCK embedded,
   `captures/` excluded, output `build/Svara.exe`.
3. Click **Export Project** (untick *Export With Debug*).
4. Zip `build/Svara.exe` as `Svara-v1.9-windows.zip`.
5. On itch.io: create a project, kind *Downloadable*, upload the zip, tick **Windows**.
   Optional, with [butler](https://itch.io/docs/butler/):

   ```powershell
   butler push build/Svara-v1.9-windows.zip yourname/svara:windows
   ```

Notes:

- The project forces the **Direct3D 12** driver on Windows (`project.godot`). If a
  player's machine lacks D3D12, launch with `--rendering-driver vulkan`.
- The exe icon is only embedded when `application/modify_resources` is enabled and
  `rcedit` is configured in Editor Settings; leaving it off keeps the export
  dependency-free. The window and taskbar icon still come from `icon.svg`.
- Fonts use system fonts (Segoe UI, Georgia/Palatino) with automatic fallbacks, so no
  font files ship in the build.

## Developer flags

Pass after `--`, e.g. `Godot... --path . -- --liquid --zen --preset=1`.

`--liquid --preset=N --circle --poke --poke-at=N --zen --journey --journey-at=S
--breath=N --dual=N --tab=N --blueprint --energy=X --phase=X --no-jumps
--capture-test --record-test --pour=N --pour-dur=S --style=N --inst=N --scene=N
--freq=HZ --orbit --kiosk --lang=es|fr|de --gif-test --sweep-test --gallery-test
--shot=path.png --shot-frames=N`

## Licence

Free and open source. Godot is MIT licensed; all shaders, scripts and the synth in this
repository are original to the project.


## v3.7

- **Now playing:** a round button beside Day/Night and Pause (or W) opens `now_playing.gd`, a popover that lists every active layer (tone, music, soundscape, rain/wind/sand/drops, figure, stars, quotes, breath, Drift, scene drift and any session) with its own switch. A switched-off layer remembers its value and comes back as it was; `np_off` keeps Drift from re-adding a soundscape the user turned off.
- **Mixes:** "Save this mix" stores `get_state()` in the shared presets (`preset_store.gd`), so mixes also show in Studio's Saved scenes; each mix row replays or deletes (second click confirms). `get_state` now also carries soundscape, figure, stars, quotes, breath and Drift.
- **New soundscapes:** Rainstick, slowly turning (8), Soft rain (9) and Brown noise (10), baked as looping beds in `sound_bank.gd`.
- **Piano Nocturne (style 15):** rolled left-hand chords through a slow progression on the felt piano, with a sparse right-hand line.
- **Retired:** Summer crickets (4) is hidden; old links map it to Ocean (7), and Warm fireplace (5) now maps to Soft rain (9). The Moonlit Garden scene is marked `off` (hidden from the rail, Drift and favourites; its index stays).
- **Drift always changes the style:** `_wander_next` now avoids the style already playing as well as the last three. (Web also moved its Drift, session, sleep, figure and quote timers onto a real-time clock, because browsers stop drawing frames while the screen is off; Godot keeps processing, so the desktop edition was not affected.)
- **Backdrop matches the jewel:** `_backdrop_hue` now uses the chosen chakra's colour whenever a jewel is chosen, music or not; only free tones, the mic and journeys follow the pitch. On web the chosen jewel's lotus now turns slowly too (25 s per turn), as it does here.
- **Scenes are now Soundscapes:** the rail, toasts, panels and Now Playing say "Soundscape"; the ambient bed layer (ocean, rain, stream, night hum, brown noise) is now "Ambience". Saved presets are "Saved Settings". Internal keys (`scene`, `scape`, share codes) are unchanged, so old links and presets still load.
- **Six new soundscapes:** Mountain Stream, Rainy Night Piano, Starlit Bowls, Desert Dusk, Quiet Cloister, Morning Tide (indices 12 to 17, with figures, dayparts and shared icons `scene12` to `scene17`).
- **Web splash:** only the Svara mark; the lotus motif and the see-through backdrop are gone.
- **Smoke:** coloured, translucent smoke breathes out of the plate's rim as the camera sees it (or a circle round the sacred figure when the plate is away) and off the figure's own lines, on a stable-fluid simulation adapted from [WebGL-Fluid-Simulation](https://github.com/PavelDoGreat/WebGL-Fluid-Simulation) by Pavel Dobryakov (MIT). Desktop: `shaders/gas_fluid.glsl` (one compute shader, one pass per mode, including the breathing emitter and the post-pressure outward drift) driven by `scripts/gas_clouds.gd`, drawn by `backdrop.gdshader` (`gasCloud`); the figure's lines are drawn small in a SubViewport and fed to both. Web: `js/gas.js` in the plate's WebGL2 context, the same maths. Every pitch class has its own colour and place round the rim on the circle of fifths, so a chord glows as a smooth arc; beats make it breathe, bass runs it violet. The cursor stirs it, and a click with no plate sounds a note and puffs smoke. Web listens through [Meyda](https://github.com/meyda/meyda) (MIT); desktop uses an `AudioEffectSpectrumAnalyzer` on Master (level, bass, brightness, onset by spectral flux, pitch class and a 12-bin chroma). Slider "Gas Clouds" in Look (saved in presets), a Now Playing row, `--gas=<0..1.5>` and `--gas-debug` test flags.
- **Safe by default:** the cymatic plate starts off. Binaural beats (the beat setting, Focus, Sleep) wait for a safety notice with an I agree button (not while driving or operating machinery); the agreement is kept in `user://safety.cfg`. In Zen there are no buttons on screen; one click, touch or key brings back Pause, Day and Now playing for a few seconds (H or Esc leaves Zen).
- **Now playing, plate and beat rows:** two pick-one rows under the layer switches, the same as the web edition's: Cymatic plate (Round, Square, Off) and Binaural beat (Off, Delta 2 Hz, Theta 4 Hz, Alpha 10 Hz; Delta is a new fifth entry in the Voice and Space list, so older saved mixes still load).
- **Round buttons rest when idle:** Pause, Day and Now playing fade after about 4.5 s without input and return on any mouse, key or touch input. They stay while paused, while Now playing is open, or while the pointer is over them.
- **Pinch to resize:** a two-finger pinch (or a trackpad pinch) resizes the mandala: the figure size (0.4 to 1.4) when the plate is away, the camera distance (plate view scale 0.45 to 1.8) when it is showing. `--pinch-test` runs eight pinch steps.
- **Themed quotes:** `data/quotes.json` is now the web edition's file, with Stars and Ocean sets. Star lines appear while the Stars layer is on, ocean lines while an ocean, sea or wave soundscape plays; Gently now means a new line every minute.
- **Room sound and Ambience around you:** Voice and Space gains Room sound (Classic or Plate) and Ambience around you (Off or On). The Plate is Godot's own reverb retuned (short pre-delay, full stereo spread, less damping, a longer tail); the web edition's Dattorro plate has a modulated figure-eight tank that Godot's reverb does not offer, so it is a likeness, not the same sound. Ambience around you gives each bed (rain, sea, wind, fire, stream and so on) its own bus with a slow stereo swing and added width; the web edition's Resonance Audio places sounds with head-related filtering, front, back and height, which Godot has no equivalent for, so this is left and right drift and width only.
- **Web sound (v3.7):** a plate reverb ([DattorroReverbNode](https://github.com/khoin/DattorroReverbNode), public domain) and [Resonance Audio](https://github.com/resonance-audio/resonance-audio-web-sdk) (Apache 2.0) place the ambience around the head on headphones. Both live in `atelier-web/js/vendor/` and fall back to the classic sound if they cannot load. Quotes gain star and ocean themes and change every minute. Not yet ported to the desktop edition.
- **Web offline:** the service worker now runs on [Workbox](https://github.com/GoogleChrome/workbox) 7 (MIT), served locally from `atelier-web/workbox/`: precached shell, network-first with a 4 s timeout for pages and code, cache-first for fonts and images. Bump `REV` in `sw.js` per deploy. Third-party notices: `atelier-web/js/vendor/LICENSES.txt`.
- **Shared icons:** new soundscape, style and layer icons from `icons.js`, regenerated into `icon_set.gd`.

## v3.6

- **Day or night button:** a round sun or moon button sits beside a round Pause button at the top right (`top_bar` in `atelier_ui.gd`); Pause left the dock.
- **Quote band:** while Quotes is on, `plate_drop` lowers the plate with `camera.v_offset` and moves the backdrop mandala with it (`backdrop.centre_y`), so the quote reads clear above it. By day the quote uses dark ink.
- **Simpler panel:** each page shows its main controls, and the rest sit in accordion sections (`_fold`). Controls that the icon rails already offer (figure, plate, scene) live in a hidden stash so their state still works. Today's chakra is a single line at the top of Calm.
- **Retired sounds:** the Warm fireplace soundscape (5), the Tanpura Drone style (8), the tanpura instrument (9), and the Winter Hearth and Handpan Fireside scenes are hidden. Their numbers are kept so old share links and saved scenes still read, with a close relative in their place.

## v3.5

- **Top-down view:** the camera starts nearly straight above the plate (`CAM_HOME`), so the round plate reads as a circle; middle-drag still tilts it, and a middle double-click resets the view.
- **Drift by default:** the figure starts on Drift, Wander changes the soundscape too, and a soundscape that suits the hour begins with the music. The free plan begins on the Flower of Life.
- **About:** a YouTube button opens the channel preview page (`atelier-web/social/youtube.html`).

## v3.4

- **Quotes stay on screen:** while Quotes is on, a line is always shown; it changes after 4 min / 90 s / 45 s (longer lines stay longer), and a new chakra brings its own line soon. Each line is a `quote_line.gd` (text, gold hairline with a glint, by-line); the `[settle]` RichTextEffect in `quote_settle.gd` lets the words rise in one by one, warm gold cooling to ivory, and lift away when the line leaves, while the next one settles in the same place. `--quote-now` holds each line 5 s to watch the change-over. Same look as the web app.

## v3.3

- **Focus (binaural beats):** a Focus section at the top of the Calm tab, and a headphones chip on the look rail. Two tones, carrier - beat/2 left and carrier + beat/2 right, on a low carrier folded from the chakra tone (120-240 Hz), mixed in `audio_synth.gd`. Goals: Deep Focus (12 to 14 Hz), Calm Mind (10), Meditate (10 to 6, over the first third), Sleep (6 to 2, fading to silence), plus Earth Resonance 7.83, Alpha Calm 10.5 and Calm Focus 14.1. 25/50/90 minutes, beat level, speaker mode (monaural), a left/right ear test, a focus-day streak and a slow sand breath. Free: Calm Mind and Earth Resonance at 25 min. `--focus=N` starts goal N.
- **New icon set:** one finer family for every figure, style and scene, shared with the web app (`scripts/icon_set.gd` is generated from `atelier-web/js/icons.js` by `node tools/gen_icon_set.mjs`; `scripts/svg_icons.gd` renders and tints them).
- **About:** X and Telegram buttons open a preview page until those accounts open.

## v3.2

- **Round plate first:** the cymatic plate is Off, Square or Round (one control in Look) and opens Round. D and the rail chip step Round, Square, Off. `--plate-off` starts without it.
- **Quieter by default:** texture drift is off at start, and it never brings in the sand whisper (its grain could sound like static).
- **Rain City:** the rain falls down instead of rising.

## v3.1

- **The far future:** six neon figures in cyan and magenta: **Event Horizon** (a black hole, its accretion disk crossing in front and lensed over the top), **Spiral Galaxy**, **Rain City** (towers, lit windows and rain through a round window), **Neon Horizon** (a banded sun behind low hills and a running grid), **Orbital Station** (a turning wheel above a planet) and **Hyperspace**. Event Horizon and Rain City are free. Gallery group "Sci-fi · the far future".
- **Neon Nocturne:** a new calm style. Analog brass pads (detuned saws through a resonant lowpass that opens slowly) on a minor progression, a deep bass, a gliding lead and a soft FM electric piano. New pre-rendered instruments: brass (low and lead), bass and electric piano.
- The "Each Figure Brings Its Own Music" toggle now covers the sci-fi figures too.

## v3.0

- **Christian figures:** the **Latin Cross**, **Ichthys**, **Dove** with an olive branch, **Chi-Rho** with alpha and omega, **Triquetra** (one line woven over and under itself) and a **Gothic rose window**. The Cross and the Dove are free; the rest belong to the full edition. They have their own gallery group, "Christian · contemplative".
- **Sacred music:** three new calm styles. **Gregorian Chant** (a sung vowel in the Dorian mode, with an optional voice a fifth below), **Raga Dawn** (a bansuri in Bhoopali gliding over the tanpura) and **Nile Evening** (an oud in Maqam Hijaz with a ney). New pre-rendered instruments: an oud, a cantor on "ah" and "oh", a bansuri and a ney. Held notes can glide between pitches and fade out.
- **Figures bring their music:** the gallery cards for the Christian figures and the Sri Yantra have a "Hear its music" button. The Look toggle "Each Sacred Figure Brings Its Own Music" switches the music when you choose one of those figures.

## v2.9

- **Sacred Geometry, wave one:** six new figures, each drawn from scratch and breathing with the sound: **Seed of Life**, **Vesica Piscis**, **Sri Yantra** (nine interlocking triangles, two rings of lotus petals, the gated square), **Bagua and Yin Yang** (the eight trigrams round the turning pair), **Triple Moon**, and the **Girih star** (nested ten-pointed stars in the manner of Islamic tilework). Seed of Life and Triple Moon are free; the other four belong to the full edition.
- **Figure gallery:** a new grid chip at the foot of the look rail opens every figure grouped by tradition (Sacred geometry, Hindu, Taoist, Lunar, Islamic, Light and motion), each with a line of its story and the chakra it pairs with; one click tunes to that chakra. A star pins a figure to the rail (right-click any chip to pin or unpin), so the rail stays short. Drift now wanders through every unlocked figure.

## v2.8

- **Zen bell:** the bell from Icon Dance, ringing on the hour from 8 AM to 10 PM by default. On the Calm tab you can turn it off, choose the first and last hour, set its volume and switch the affirmations off. Each bell brings a positive affirmation that fades in on the screen. It stays quiet during Sleep mode and Stillness sessions.

## v2.7

- **Drift grows up:** scene Drift crossfades slowly (the old scene dims over three seconds, the new one rises over six), follows the time of day when the mood is set to Follow the time of day, and rotates only through your favourites if you have starred any (right-click an icon). Each scene now brings its own sacred figure (switch off on the Look tab), and a soft "now playing" line names the style, scene and chakra whenever something changes.

- **Music rail and Drift:** every music style is now an icon beside the scene rail. Both rails have a Drift pill: on the music rail it lets the music change by itself (the same as Wander); on the scene rail it moves from scene to scene every few minutes, set on the Sound tab.

- **Scene rail:** the sound scenes (Sand & Rain, Midnight Chimes, Ocean Lullaby and the rest) are now a glass grid of icon chips beside the look rail, one click away. Hover for the name; the scene playing is lit.

- **Glass plate:** the cymatic plate is now clear glass, so the sacred figure glows through it while the sand forms on top. A Glass Plate slider on the Look tab sets how clear it is; 0 brings back the solid plate.

- **Figure size:** the sacred figure now fits the screen by default, so its top and bottom are never cut off. A Figure Size slider on the Look tab, or the mouse wheel over the stage, makes it larger or smaller.

- **Gamelan Dream:** a slow, relaxing gamelan style with a matching Gamelan instrument and a Slendro scale. A deep gong closes each long cycle, a smaller gong marks the middle, and a soft melody walks the slendro or pelog notes, with the slow shimmer of paired tones. Wander, Follow the time of day and Sleep mode can all choose it.

## v2.6

- **The sacred figure is now the hero.** Svara opens on a full-size Flower of Life that moves with the sound; the cymatic plate is optional and grows out of the centre when you want it (`D`, or the plate button).
- **Look rail:** a slim rail on the right of the stage puts every figure (and the plate) one click away. `N` moves to the next figure. The Sand tab is now **Look** and starts with the scene controls.
- **Resonance in the figure:** the figure's lines glow where the standing wave of the sounding frequency is still, with faint gold sand along the nodal lines, so cymatics lives inside the geometry. Strength is a slider.
- Softer sounds (no beeps) from v2.5.x: drops, bubbles and crickets are unpitched noise; synthetic birds removed.

## v2.5

- **Sacred figures** (Calm tab, Atmosphere): a dynamic Flower of Life that unfolds and folds back, Metatron's Cube, Infinity streams, a Golden tunnel and Gold filigree, over a slow starfield. Drift changes the figure every few minutes. The Flower of Life is in the free edition.
- **Quotes:** a line to read fades in and out near the top, matched to the sounding chakra. All are public-domain or ancient texts, and paraphrases or traditional attributions are labelled as such (`data/quotes.json`, shared with the web edition).

## v2.4

- **Endless:** four new styles (Wind Chimes, Bowl Swells, Tanpura Drone, Lullaby Box), five new instruments (Music Box, Soft Harp, Felt Piano, Singing Swell, Tanpura), and two new soundscapes (Gentle stream, Deep night hum).
- **Wander is smarter:** it never repeats a style straight away, steps to neighbouring chakras, changes instrument, scale, tempo and density, and can follow the time of day (Sound tab). Density also ebbs and flows on its own.
- **Sleep mode:** picks a soft style, thins and slows the music, shifts gently every few minutes, and offers 2, 4 and 8 hour nights that fade only in the last 45 minutes.
- **Fix:** the Ocean, Fireplace, Crickets, Thunder and Birdsong sounds were never rendered by the sound bank, so those soundscapes were silent on desktop. They now play.

## v2.3

- **Sing to the Sand** (key V): the microphone drives the plate; pitch shows as a note name and the nearest chakra. Nothing is recorded or sent.
- **Loop Studio** (key O): record one loop of plate taps and chakra changes, then layer up to four (one layer in the free edition).
- **Chakra Sessions** (Calm tab): seven six-minute guided sessions, one per chakra. Words come from `data/sessions.json`, shared with the web edition.
- Copyright line is now "© Svara. All rights reserved."

## v2.2

- Daylight theme (Studio, Atmosphere; key T) and an Auto setting that follows the clock.
- Welcome pop-up (F1) with the word Svara, cymatics, the seven seed sounds, and a Legal and rights page.
- Seed sounds (bija) on the chakra hover cards. Larger, brighter text; hover cards no longer stretch.

## v2.1

- Share Card (C): a portrait postcard with the sand pattern, Sanskrit name, frequency and a line of lore, saved to captures/.
- Sleep Mode (Calm tab): 20 to 90 minutes, the sound fades to silence and the screen dims.
- Today's chakra and a listening streak (Sound tab).
- Night & Nature scenes: Moonlit Garden, Rain on Glass, Ocean Lullaby, Forest Morning, Winter Hearth, Thunder Lullaby.

## v2.0
- Opens in music: the Arpeggio Garden in Root (C). Wander moves through styles and chakra keys every few minutes.
- Choosing a jewel moves the music into that chakra's key. Jewels carry their lotus symbols; hover one for its lore card.
- Sanskrit names in Devanagari, a chart overview in the lore reader, and a lotus mandala in the backdrop.
- Controls are Sound, Sand, Calm and Studio, with advanced options folded away.
- ASMR Drift fades rain, wind and sand in turn; Soundscapes add storm with thunder, ocean, forest birdsong, crickets and fireplace.
- Pause: the dock button or K.
