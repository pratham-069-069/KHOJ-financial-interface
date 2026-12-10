import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkForScam, type ScamReason, type ScamVerdict } from "./detector.js";

const cases: [string, ScamVerdict, ScamReason?][] = [
  // Clear scams
  ["This is CBI. You are under digital arrest. Do not tell your family.", "scam", "arrest_threat"],
  ["आपके नाम का पार्सल पकड़ा गया है, उसमें ड्रग्स हैं। पुलिस आपको गिरफ्तार करेगी।", "scam", "arrest_threat"],
  ["તમારી સામે વોરંટ છે, પોલીસ આવશે", "scam", "arrest_threat"],
  ["Sir I am from bank, please tell me the OTP you received", "scam", "asks_secret"],
  ["बैंक से बोल रहा हूँ, आपका ओटीपी बताइए", "scam", "asks_secret"],
  ["Please install AnyDesk so I can fix your account", "scam", "remote_app"],
  ["Dear customer your electricity will be disconnected tonight at 9:30. Call 98xxxxxx", "scam", "bill_cut"],
  ["आपकी बिजली आज रात काट दी जाएगी, इस नंबर पर कॉल करें", "scam", "bill_cut"],
  ["તમારું લાઈટ કનેક્શન આજે કપાઈ જશે", "scam", "bill_cut"],
  ["You won a lottery of 25 lakh! Pay processing fee of ₹5000 to receive", "scam", "pay_to_receive"],
  ["Scan this QR code to receive your refund", "scam", "pay_to_receive"],
  ["Your KYC has expired, account will be blocked. Update at http://bit.ly/abc", "scam", "kyc_update"],
  ["તમારું કેવાયસી અપડેટ કરો, નહીં તો ખાતું બંધ થઈ જશે", "scam", "kyc_update"],
  ["Congratulations you won a gift! Click the link www.free-gift.in", "scam", "prize"],
  ["Work from home, earn ₹3000 daily. Join t.me/earn", "scam", "job_offer"],
  // One weaker sign: be careful
  ["Your OTP for login is 482913. Do not share it with anyone. - Bank", "careful", "asks_secret"],
  ["Check out the photos: https://example.com/album", "careful", "link"],
  // Nothing found
  ["Papa, I will reach home by 7. Please keep the gate open.", "no_signs"],
  ["आपका पार्सल कल पहुँचेगा", "no_signs"],
  ["મારો પિન કોડ 390001 છે", "no_signs"],
  ["Your electricity bill of ₹1,240 is due on 20 Dec.", "no_signs"],
];

describe("scam check", () => {
  for (const [text, verdict, reason] of cases) {
    it(`${verdict}: ${text.slice(0, 50)}`, () => {
      const r = checkForScam(text);
      assert.equal(r.verdict, verdict, `reasons: ${r.reasons.join(",")}`);
      if (reason) assert.ok(r.reasons.includes(reason), `expected ${reason}, got ${r.reasons.join(",")}`);
    });
  }
});
