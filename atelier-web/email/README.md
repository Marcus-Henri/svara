# Svara weekly email (free)

**Provider: Buttondown, free plan** (about 100 subscribers; check current limits). The signup form in the app already talks to it.

## One-time setup (10 minutes)
1. Make a free account at buttondown.com and pick a newsletter name (for example "Svara").
2. Settings, then Subscribers: turn on **double opt-in** (confirmation email). This is your spam protection and is also the legally safest setting.
3. Settings, then API: copy your API key.
4. In Vercel, open the `svara` project, Settings, Environment Variables, add `BUTTONDOWN_API_KEY` for Preview (and Production when you go live). Redeploy.
5. Settings, then Footer: add your postal or contact address if your region requires one for marketing email.

## Every week (2 minutes)
```
node email/weekly-email.mjs
```
The script builds this week's email from the lore file (the chakra of the week walks round the seven centres) and saves it in `email/out/`. Paste it into a new Buttondown email and schedule it. Add `SVARA_SITE=https://your-real-address` before the first send, or edit `SITE` in the script.

`node email/weekly-email.mjs 3` writes the Heart email on demand (0 Root to 6 Crown).

## Why not the other free tools you have used
Formspree, Web3Forms and FormSubmit (used on your other sites) only forward a form to your inbox. They cannot send a newsletter or manage unsubscribes.

## When you outgrow 100 subscribers
MailerLite's free plan has been around 1,000 subscribers. Swap the provider block in `api/subscribe.js` (it is one fetch call).

## A note on "streak" emails
A person's listening streak lives in their own browser, so the email cannot know it. The weekly email therefore invites people back to the chakra of the week, and the app shows their streak when they arrive. A personalised streak email would need accounts, which is a later, paid-tier decision.
