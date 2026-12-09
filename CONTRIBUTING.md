# Contributing to Svara

Thank you for caring about calm, privacy-respecting sound and light tools.

## Standing principles

Every contribution must honor Svara's core principles:
1. **Everything calm:** Nothing startling, flashing, jarring, or attention-seeking.
2. **Quiet Luxury:** Restrained gold on near-black (and warm linen in Day mode), serif typography, generous space, no gimmicks.
3. **Web & desktop parity:** Changes to data (`lore.json`, `quotes.json`, `affirmations.json`), icons (`icons.js` → `tools/gen_icon_set.mjs`), or features should stay in sync across `atelier-web/` and `atelier-cymatics/`.
4. **Free tools & open licences only:** Never introduce paid SDKs, CDN dependencies, or GPL-3.0 code (which is incompatible with Svara's copyright notice). Prefer MIT, BSD, Apache-2.0, ISC, or public-domain libraries, and add their full notice to `atelier-web/js/vendor/LICENSES.txt` / `atelier-cymatics/LICENSE.txt`.
5. **Privacy first:** No accounts, no tracking cookies, no ads.
6. **Safe & modest framing:** Keep wellness claims grounded and non-medical.

## Local checks before opening a PR

```bash
node scripts/check-sync.mjs
```

If you edit `atelier-web/js/icons.js`, regenerate the desktop icon table:

```bash
node tools/gen_icon_set.mjs
```

If you edit anything cached by the web service worker, bump `REV` in `atelier-web/sw.js`.

## Branching & deploys

- Push work to a feature branch (Vercel creates a preview deployment automatically).
- `main` deploys directly to production (`svara-sound.vercel.app`) and requires explicit review and approval.
