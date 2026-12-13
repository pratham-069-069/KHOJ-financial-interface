# KHOJ 240 – Bank Helper prototype

Senior-friendly banking prototype with fake money only. See `CLAUDE.md` for the full brief.

## Run locally

```powershell
cd backend; npm install; npm run dev     # http://localhost:4000
cd frontend; npm install; npm run dev    # http://localhost:5173 (proxies /api to backend)
```

**Windows PowerShell error "npm.ps1 cannot be loaded because running scripts is disabled":** type `npm.cmd`
instead of `npm` (e.g. `npm.cmd run dev`). It does the same thing and needs no settings change.

To open it on a phone on the same Wi-Fi, use the "Network" address Vite prints. **The microphone only works on
`https://` or `localhost`**, so for phone tests run `cd frontend; npm run dev:phone` instead: it serves HTTPS with a
self-signed certificate (accept the warning once on the phone).

**Testing with seniors (17 Dec):** see [`testing/`](testing/README.md) for phone setup, the script in gu/hi/en,
the observation sheet and the results CSV. The hidden page `/tester` shows whether the server and voice are ready
and has **Reset for next person** (`POST /api/bank/demo/reset` + clears the phone's settings).

Backend secrets go in `backend/.env` (copy `backend/.env.example`). Never commit `.env`.
Backend tests (safety filter + intents in en/hi/gu): `cd backend; npm test`.

## Voice guide (14 Dec)

One turn: tap mic → record (max 15 s) → `POST /api/voice` (raw audio, `?lang&screen&speed`) →
Sarvam Saaras speech-to-text → **safety check** → classify → reply from templates → Sarvam Bulbul speech → phone
shows "You said …" + reply, plays it, and navigates.

- **Without `SARVAM_API_KEY`** voice input is off: the mic says so straight away, and read-aloud falls back to the
  phone's own voice. Everything else works.
- **Brain:** with `LLM_PROVIDER` empty it uses keyword rules in en/hi/gu (`backend/src/brain/rules.ts`). With a model
  configured, the model only picks the intent + contact/amount/bill; if it fails or is slow (8 s) the rules take over.
- **What seniors hear is never written by a model.** All replies are reviewed templates in `backend/src/brain/replies.ts`.
- **Safety (in code, `backend/src/brain/safety.ts`):** anything that looks like a PIN/OTP/password/card/account number
  is discarded before classification, never logged, not echoed back, and answered with a warning. Navigation comes
  from the intent, not the model. Highlights can never point at Yes / Pay / PIN. Amounts and contacts are validated.
- **Privacy:** audio is not stored; the server log only has the intent name and timing.
- `POST /api/voice/text` – same turn from typed text. In dev, try it in the browser console: `__khojAsk("check my balance")`.
- `POST /api/voice/speak` – server read-aloud used by the confirm screen.
- `GET /api/voice/status` – whether speech is configured and which brain is in use.
- **Bhashini fallback** (`speech/bhashini.ts`): set `BHASHINI_USER_ID` and `BHASHINI_API_KEY` in `.env` (register at
  dashboard.bhashini.co.in; approval by the Bhashini team). If Sarvam fails (down, out of credit), the same request
  is tried once on Bhashini (`speech/index.ts`). Written from the Bhashini docs but **not tested against the live
  service** (no account yet). The phone now sends 16 kHz WAV (`voice/wav.ts`), which both providers accept.
- **Guide highlights (15 Dec):** after opening a screen the guide points at the next button with an orange ring
  (e.g. "pay the electricity bill" → Pay bill → Electricity; "send 200 to Kiran" → Kiran's picture). The ring goes
  away on the next tap. It can never point at Yes, Pay or the PIN pad (`BLOCKED_HIGHLIGHT` in `safety.ts`).

## Scam check, Help, trusted helper (16 Dec)

- **Scam check** (`/scam-check`): tap one of six common situations (no typing), or paste a message.
  `POST /api/scam-check {text}` → `{verdict: scam | careful | no_signs, reasons[]}` from keyword rules in en/hi/gu
  (`backend/src/scam/detector.ts`, tests in `detector.test.ts`). The phone explains each reason in plain words.
  It never says "safe"; the best answer is "no common scam signs found". The text is not stored or logged.
  On Home it's under "More" (Standard mode); in Simple mode it's reached from Help or by voice ("is this a scam?").
- **Help** (`/help`): five steps in order: stop → call your bank → 1930 → cybercrime.gov.in → RBI complaint
  (cms.rbi.org.in) after 30 days. Plus wrong-person payments (→ passbook) and strange calls (→ scam check).
  The numbers are **not tap-to-call links**, so nobody rings the real helpline by accident during testing.
- **Trusted family helper** (Settings): pick Ramesh, Priya or Kiran. On a large payment (₹5,000+, or half the balance)
  the confirm screen says they'll be told, and the receipt says they were. On Help there's "Ask {name} to call me".
  Mock only: `POST /api/bank/helper/notify` logs `[mock message]` and sends nothing. Never includes the PIN or amount.
  In practice mode nobody is messaged, and the screens say so.

## Profile, messages, photos (13 Dec)

- **Photos:** contacts and the account holder have photos in `frontend/public/photos/` (Unsplash License, sources in
  `CREDITS.md` there). No photo → coloured initials, as before.
- **Home** starts with "Namaste, Kantaben" and her photo; tap it for **My account** (`/profile`): name, bank, last four
  digits, family helper, and a note that this is a demo account. Names are in en/hi/gu (`accounts.json`).
- **Messages** (`/notifications`, `GET /api/bank/notifications`): bills due in the next 10 days (with "Pay now"),
  money in/out of the last 30 days, family-helper messages, and an OTP safety tip. Built from the mock data, so paying a
  bill removes its message. Home shows "New messages: N" until they are opened; which ones were opened is kept on the
  phone (ids only). "Reset for next person" on `/tester` clears it.
- **Confirm screen:** with warnings the card is more compact, and the family-helper line moved under the buttons, so
  Yes stays on screen at 360×760 even with two warnings in Gujarati.

## Where things are

- `frontend/src/i18n/languages.ts` – the one list of languages
- `frontend/src/i18n/locales/*.json` – all on-screen text (a missing key fails the build)
- `frontend/src/modes/modes.ts` – Simple / Standard mode settings
- `frontend/src/components/AppShell.tsx` – fixed frame: Settings top-right, Home / Mic / Help at the bottom
- `backend/src/mock/*.json` – fake account, contacts, bills, transactions
- `backend/src/routes/bank.ts` – mock bank API (`?mode=practice` for the practice account).
  `POST /api/bank/pay` takes `{kind:"send",contactId,amount}` or `{kind:"bill",billId}`; it refuses any
  request that carries a `pin`/`otp` field. Money and payments live in memory and reset when the backend restarts.
- `frontend/src/components/Checkout.tsx` – shared end of every payment: Are you sure? → fake PIN → receipt.
  The PIN stays inside `PinPad.tsx` and is never sent or stored.

Layout rule: the amount keypad and PIN keypad must fit above the bottom bar on a 360×760 screen in Simple mode
(including Gujarati/Hindi and Practice mode), so seniors never scroll to reach a digit. Re-check after changing those screens.

Simple mode only shows the 4 Home buttons; Passbook is reachable from Check balance. Practice is offered at the
end of onboarding, in Settings, and (while practising) as a "Practice tasks" button on Home.

## Onboarding, voice and warnings

- `frontend/src/screens/Onboarding.tsx` – first run: language, then 3 yes/no questions. Standard mode only if the
  person reads small text easily AND uses WhatsApp; otherwise Simple. The voice answer sets voice on/off.
  To see it again: Settings → "Answer the setup questions again", or clear the site's storage.
- `frontend/src/voice/speaker.ts` – read-aloud. Tries the server voice (Sarvam) first, then the phone browser's own
  voice. Many phones/browsers have no Gujarati voice: without a Sarvam key the app then stays silent and
  "Say again" shows a caption saying voice isn't available. Balance is never spoken automatically.
- `frontend/src/voice/` – `useVoice.ts` (one push-to-talk turn), `recorder.ts` (mic, max 15 s),
  `guideActions.ts` (navigate / highlight; the only things the guide can do), `voiceApi.ts`.
- `frontend/src/screens/ScamCheck.tsx`, `Help.tsx`; `backend/src/scam/detector.ts`, `backend/src/routes/scam.ts`.
- `frontend/src/lib/safety.ts` – "large amount" rule (₹5,000 or half the balance). "First time" comes from the
  backend: true until a payment to that person has succeeded (main-account history counts in practice too).
- `POST /api/bank/practice/reset` – fresh ₹5,000 play money.

Dev tip: overwriting source files with shell redirects while `npm run dev` is running can leave Vite serving a
half-written module (blank page, "does not provide an export named ..."). Restart the dev server if that happens.

Buttons carry `data-guide-id` (e.g. `home.send_money`) so the voice guide can highlight them later.
