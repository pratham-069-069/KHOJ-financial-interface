# Senior testing kit – 17 Dec 2026

Everything the team needs to run the testing sessions with 5–10 seniors (CLAUDE.md §11).

| File | What it is | Print? |
|---|---|---|
| `README.md` (this file) | Phone setup and facilitator checklist | 1 copy |
| [`script.md`](script.md) | What to say, in Gujarati / Hindi / English, and the tasks | 1 per facilitator |
| [`observation-sheet.md`](observation-sheet.md) | One sheet per participant | 1 per participant (+ spares) |
| [`observation-sheet.csv`](observation-sheet.csv) | Same fields, for typing results in afterwards (Excel / Google Sheets) | No |

**Privacy rules (from CLAUDE.md):** no names, phone numbers or addresses on any sheet: use codes P01, P02…
No audio or video recording. Photos for the poster: screenshots of the app only.

---

## 1. Phone setup (do this the day before)

The microphone only works on `https://` (or `localhost`), so the phone must open the app over HTTPS.

1. **Same network.** Laptop and test phone on the same Wi-Fi. College Wi-Fi often blocks phone-to-laptop
   traffic: if the phone can't open the page, turn on the **phone's hotspot and connect the laptop to it**.
2. **Voice key (optional).** For voice input, put the Sarvam key in `backend/.env` (`SARVAM_API_KEY=…`).
   Without it the app works fully, but the mic says voice isn't available. Each voice turn uses Sarvam credits.
3. **Start the app** on the laptop, in two terminals:
   ```powershell
   cd backend; npm run dev
   ```
   ```powershell
   cd frontend; npm run dev:phone
   ```
   `dev:phone` prints a `Network: https://192.168.x.x:5173/` address. Windows may ask to allow Node.js
   through the firewall: allow it on **private** networks.
4. **On the test phone**, open that `https://…:5173/tester` address in Chrome. It will warn that the connection
   isn't private (our certificate is self-made): tap **Advanced → Proceed**. This is expected, and only needed once.
5. On the `/tester` page check that **App server** says Ready (and **Voice input** if you set a key).
6. Tap the mic once on any screen and **allow the microphone**, so seniors never see that permission popup.
7. Phone settings: brightness and volume up, screen timeout 5 minutes or more, Do Not Disturb on,
   battery above 80 %. Optional: Chrome menu → "Add to Home screen" so it opens without the address bar.

## 2. Before each participant

- [ ] Open `https://…:5173/tester` → **Reset for next person**. This clears the phone settings and puts the main and
      practice accounts back to the start. The language question appears: hand the phone over at this screen.
- [ ] New observation sheet, write the participant code (P01, P02…) and the date.
- [ ] Read the introduction and get verbal consent (script part A). If they say no, stop politely.

## 3. During the session

- Let them hold the phone. **Do not touch the screen** and don't point.
- Help only if they are stuck for **about 60 seconds** or ask twice. Use the standard hint from the script, and
  tick "with hint" on the sheet.
- Time each task (phone stopwatch on a second phone, or the laptop clock).
- Write down **exact words** they don't understand, and where they hesitate or tap the wrong thing.
- If they choose **Start** instead of **Practice first** at the end of the setup questions, turn practice on in
  Settings before task 1 (the yellow PRACTICE bar must be visible).

## 4. After each participant

- [ ] Ask the short questions (script part D) and fill in the ratings.
- [ ] Tick which research barriers came up (bottom of the sheet). These map to the report.
- [ ] Reset on `/tester` for the next person.

## 5. After the day

- Type every sheet into `observation-sheet.csv` (one row per participant).
- Stop the servers. All mock-bank changes vanish when the backend stops; nothing about participants is stored
  on the phone (only display settings, which the reset clears) or on the server.
- Take poster screenshots from the laptop browser at 360 px width (or the phone's own screenshot).

## Troubleshooting

| Problem | Fix |
|---|---|
| "npm.ps1 cannot be loaded … running scripts is disabled" | Type `npm.cmd` instead of `npm`, e.g. `npm.cmd run dev:phone`. |
| Phone can't open the page | Same Wi-Fi? Firewall allowed? Try the laptop connected to the phone's hotspot. |
| Mic says "not allowed" | Chrome: tap the lock icon by the address → Permissions → Microphone → Allow. |
| Mic says "voice help is not available" | No Sarvam key in `backend/.env`, or the backend was not restarted after adding it. |
| Read-aloud silent in Gujarati | Without a Sarvam key the phone's own voice is used, and many phones have no Gujarati voice. |
| Anything stuck | Restart both servers, then `/tester` → Reset. |
