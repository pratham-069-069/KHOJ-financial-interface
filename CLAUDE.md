# KHOJ 240 – Senior-Friendly Banking Interface with AI Voice Guide

## 1. What this project is

KHOJ 240 is a university research project at Navrachana University (Vadodara) on
**"Challenges in Financial Technology Adoption among Senior Citizens"** (60+).
The team surveyed ~600 seniors with a questionnaire on why they do or do not use
UPI and digital banking.

The **deliverable built in this folder** is a **mobile web app prototype**:
a simplified banking interface for elderly users with an **AI voice guide**
that speaks Gujarati, Hindi and English. It is shown in the KHOJ poster and
report on **18 December 2026**.

This is a **prototype with fake money and fake accounts**. It must never connect
to real banks, UPI or NPCI, and must never ask for or store real PINs, OTPs,
account numbers or card numbers.

## 2. Research background (why each feature exists)

Main barriers seniors face, from the literature review and pilot study:

- Fear of losing money (wrong transfer, pressing wrong button, no refund)
- Fear of fraud (scam calls, fake messages, "digital arrest", news stories)
- Nobody to teach them; family is busy or impatient; banks don't explain
- Apps too complex: many steps, English/technical words, UI keeps changing
- Physical/cognitive limits: weak eyesight, shaky hands, forgetting PINs, OTP expiring
- Trust cash and passbook more than a screen
- Dependence on family (sometimes sharing PIN/OTP with them)
- Don't know where to complain when something goes wrong
- Language: apps not in Gujarati/Hindi

What pulls them in: convenience (no queues, no cash), shops and peers using UPI,
wanting independence from children, a trusted person teaching them.

Every feature below maps to one of these barriers. Keep that mapping in mind;
the report will present features as answers to research findings.

## 3. Decisions already made

| Decision | Choice |
|---|---|
| Platform | Mobile web app (opens in phone browser; design for 360–420px width first) |
| Voice agent role | **Guide only**: explains, navigates, highlights, reads aloud. It never completes a payment. (May change later, so keep actions behind a clear interface.) |
| Languages | Gujarati (gu-IN), Hindi (hi-IN), English (en-IN). Must be easy to add more later. |
| Adapting the UI | **Not** by age group alone. Onboarding asks 3–4 simple questions (eyesight, phone comfort, language) and picks a mode; age is only a starting default. User can switch modes anytime. |
| Data | Mock accounts, contacts, bills and transactions on the backend |

## 4. Tech stack

- **Frontend:** React + Vite + TypeScript, Tailwind CSS, `react-i18next` for all text.
- **Backend:** Node.js + Express (TypeScript). Holds all API keys and mock data.
  The frontend never sees an API key.
- **Speech-to-text:** Sarvam AI Saaras (supports 22 Indian languages, code-mixed speech).
- **Text-to-speech:** Sarvam AI Bulbul (Gujarati, Hindi, English voices).
- **Fallback speech provider:** Bhashini (Govt of India, free, 22 languages).
- **Language model ("brain"):** provider set by env var. Must return strict JSON (see §7).
- Docs: https://docs.sarvam.ai , https://bhashini.gov.in

Environment variables (backend `.env`, never committed):
```
SARVAM_API_KEY=
LLM_PROVIDER=        # e.g. sarvam | openai-compatible
LLM_API_KEY=
LLM_MODEL=
SPEECH_PROVIDER=sarvam   # sarvam | bhashini
```

## 5. Suggested folder structure

```
app/
  CLAUDE.md
  frontend/
    src/
      screens/        Home, SendMoney, PayBill, Balance, History, Practice,
                      ScamCheck, Help, Settings, Onboarding
      components/     BigButton, ContactCard, ConfirmDialog, MicButton,
                      Caption, Highlight
      voice/          useVoice hook, guide actions, highlight system
      i18n/
        locales/      en.json, hi.json, gu.json
        languages.ts  single registry of supported languages
      modes/          simple / standard mode settings
  backend/
    src/
      routes/         /api/voice, /api/bank, /api/scam-check
      speech/         SpeechProvider interface + sarvam.ts + bhashini.ts
      brain/          intent prompt, JSON schema, safety filter
      mock/           accounts.json, contacts.json, bills.json, transactions.json
```

## 6. Screens

1. **Onboarding** – choose language (big flags/script names), 3–4 questions
   (Can you read small text easily? Do you use WhatsApp? Want voice help?),
   then sets Simple or Standard mode.
2. **Home** – only 4 big buttons: **Send money**, **Pay bill**, **Check balance**,
   **Send to family**. Plus a big mic button and a "Help" button always visible.
3. **Send money** – pick from saved contacts **with photos** (no typing numbers
   in Simple mode) → enter amount (big keypad) → confirmation screen that
   **reads payee name and amount aloud** → PIN on screen (fake) → receipt.
4. **Pay bill** – electricity, gas, mobile, water as big icons → amount shown → confirm.
5. **Check balance** – large number; option "don't speak balance aloud".
6. **History** – passbook-style list with clear receipts (date, name, amount,
   success/failed in words and colour).
7. **Practice mode** – same flows with play money and a visible "PRACTICE" banner.
   Goal: learn without fear of losing money.
8. **Scam check** – user types/pastes a message or describes a call; app says
   if it looks suspicious and why, in simple words.
9. **Help / Something went wrong** – step-by-step what to do: call the bank,
   cyber fraud helpline 1930, cybercrime.gov.in, bank grievance contact.
10. **Settings** – language, mode (Simple/Standard), text size, voice on/off,
    voice speed, trusted family helper.

Safety features inside flows:
- Warning on first payment to a new person or an unusually large amount.
- "Are you sure?" with name read aloud before every payment.
- Never show or ask for OTP inside the voice flow.
- Optional **trusted family helper**: gets notified of large payments
  (mock notification), never learns the PIN.

## 7. Voice agent design

Pipeline (one turn):

1. User presses and holds/taps the **MicButton** (push-to-talk, never always-listening).
2. Frontend records audio → `POST /api/voice` with audio + language code + current screen.
3. Backend: SpeechProvider.transcribe(audio, lang) → text.
4. Backend: brain receives text + current screen + allowed intents → returns JSON.
5. Backend: **safety filter** checks the JSON (rules below), in code, not only in the prompt.
6. Backend: SpeechProvider.speak(reply, lang) → audio.
7. Frontend: plays audio, shows reply as large caption, performs the guide action
   (navigate / highlight a button / prefill nothing sensitive).

Allowed intents (language-neutral IDs):
```
check_balance, send_money, pay_bill, view_history, explain_screen,
is_this_scam, need_help, go_back, go_home, repeat, unknown
```

Brain output schema:
```json
{
  "intent": "send_money",
  "slots": { "contact": "Ramesh", "amount": 500 },
  "confirm_text": "You want to send ₹500 to Ramesh. Is that right?",
  "reply_text": "Press the green Send button.",
  "action": { "type": "navigate|highlight|none", "target": "send_money.contact_ramesh" }
}
```
`reply_text` and `confirm_text` are in the user's language.

**Safety rules (enforce in code):**
- Guide-only: the voice agent can never trigger a payment or press Pay.
- If the transcript contains something that looks like a PIN/OTP (4–6 digit
  sequence said as a code, or words like OTP/PIN), discard it, do not log it,
  and reply with a warning never to share PIN/OTP.
- Only allowed intents. Anything else → `unknown` with a polite "I can't help
  with that, please contact your bank."
- Always repeat back amount and name before guiding toward a payment.
- Do not store audio. Do not log transcripts containing numbers.

Senior-friendly voice behaviour: short replies (1–2 sentences), slower speech
rate, "say again" button, every spoken reply also shown as big text, app
fully usable without voice if internet/voice fails.

## 8. Languages and expanding later

- **No hard-coded user-facing text anywhere.** All strings in `i18n/locales/<lang>.json`.
- `languages.ts` is the single registry:
  ```ts
  { code: "gu-IN", label: "ગુજરાતી", sttProvider: "sarvam", ttsProvider: "sarvam", ttsVoice: "..." }
  ```
- One language code flows to STT, brain prompt and TTS.
- Intents are language-neutral, so logic never changes per language.
- `SpeechProvider` is an interface; Sarvam and Bhashini are implementations.
  A language without a Sarvam voice uses Bhashini.
- To add a language: add `<lang>.json`, add one entry in `languages.ts`,
  check voice availability, get a native speaker to review, test with seniors.

## 9. Accessibility rules

- Body text ≥ 20px in Simple mode, ≥ 16px in Standard; buttons ≥ 56px tall.
- High contrast; never rely on colour alone (use words + icons).
- Few choices per screen; one main action per screen.
- No timers that expire quickly; no auto-dismissing messages.
- Plain words; avoid English banking jargon in gu/hi translations.
- Consistent button positions across screens (seniors memorise positions).

## 10. Build order (today is 10 Dec; deliverable 18 Dec)

The team is also doing survey data collection 11–14 Dec, so keep scope tight.

| Day | Work |
|---|---|
| 10–11 Dec | Project setup, i18n with en/hi/gu, mock data, Home screen, modes |
| 12 Dec | Send money, Pay bill, Balance, History (no voice yet) |
| 13 Dec | Practice mode, confirmation + warnings, Onboarding, Settings |
| 14 Dec | Voice pipeline: mic → /api/voice → Sarvam STT → brain → TTS |
| 15 Dec | Guide actions (navigate/highlight), safety filter, captions |
| 16 Dec | Scam check, Help screen, trusted helper (mock), polish |
| 17 Dec | Test with 5–10 seniors, fix issues, take screenshots for poster |
| 18 Dec | Poster and report |

If time runs short, cut in this order: trusted helper → scam check → Standard mode.
Never cut: Simple mode, practice mode, confirmation read-aloud, voice guide in 3 languages.

## 11. Testing with seniors

- Tasks: "Send ₹100 to your son in practice mode", "Check your balance", "Pay the light bill".
- Note: where they hesitate, what they tap wrongly, words they don't understand.
- Record findings for the report (no personal data, no recordings).

## 12. Coding rules for this repo

- TypeScript everywhere; small components; keep screens simple.
- Every user-facing string goes through `t("...")`.
- API keys only in backend `.env`; add `.env.example`, never commit `.env`.
- No real banking APIs, no real PIN/OTP handling, no analytics or tracking.
- Mobile-first; test at 360px width.
- Keep the voice "action" layer separate so guide-only can later become
  "act with confirmation" without rewriting screens.

## 13. Open questions for the team

- Which language model provider to use for the "brain" (cost/free tier)?
- Team member split: who builds frontend screens, who builds voice backend?
- Where to host the demo for the poster (e.g., Vercel/Render) so it opens on a phone?
