# Freemium plan (working draft)

Principle: the free app must be lovable enough that people tell friends. Pro adds depth, not basics.
Never interrupt a session with a paywall. Show upgrades at moments of delight, and let people try a Pro
feature for 30 seconds before asking.

## Free
- Opens in music (Arpeggio Garden) with the chakra tones, sand plate, lotus mandala and hypnotic backdrop
- Full lore reader, hover lore cards, the chakra chart
- Pause, Zen mode, breath guide, Grounding session, stillness timer up to 10 minutes
- Two soundscapes (rain and thunderstorm, plus one of the day), chakra of the day and streak
- Share links and share cards with a small mark (this is the growth loop)
- Works offline and installs to the home screen

## Pro (suggested: $4.99 / month, $29 / year, $59 founders lifetime for the first 500)
- All five composer styles and instruments, Wander mode, Drift
- All soundscapes with layering, sleep mode with fade-out, all guided sessions, chakra journey
- Pour-all-the-sand physics, circular mandala plate
- Seasonal scene packs (Moonlit Garden, Rain on Glass, Temple Dawn, ...)
- 4K stills, loops and audio recording; share cards without the mark; saved scenes
- Desktop edition key included

## Switching it on
`js/features.js`: set `PREVIEW_ALL = false` and set `PLAN` from your billing provider.
Suggested stack: Stripe Payment Links or Lemon Squeezy (handles tax and VAT), a webhook on a Vercel
function that records the plan, and a signed token kept in localStorage.

## Measure
Day-1 and day-7 return, minutes per session, share-card shares per 100 sessions, mailing-list signups
per 100 visitors, free-to-Pro conversion (aim for 2 to 4 percent). Use a privacy-friendly counter
(Plausible, or Vercel Web Analytics) so there is nothing to put in a cookie banner.
