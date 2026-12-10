// Scam check: looks for the common signs of fraud in a message or a description of a call.
// Keyword rules in en/hi/gu, so it works offline and every answer can be explained.
// Returns reason ids only; the phone shows each reason in the user's language.
// The text is never stored or logged.

export const SCAM_REASONS = [
  "asks_secret", // OTP, PIN, CVV, password
  "arrest_threat", // "digital arrest", police, CBI, customs parcel
  "remote_app", // AnyDesk, TeamViewer, screen sharing, install an app / APK
  "pay_to_receive", // pay or scan a QR code to *receive* money, refund, prize fee
  "bill_cut", // "your electricity will be cut tonight"
  "kyc_update", // KYC / PAN / Aadhaar update or account blocked
  "prize", // lottery, prize, cashback, gift
  "job_offer", // work from home, easy earning, investment doubling
  "link", // a web link to click
  "urgency", // act now, within 24 hours, immediately
] as const;
export type ScamReason = (typeof SCAM_REASONS)[number];

/** Any one of these is enough to call it a scam. */
const STRONG: ReadonlySet<ScamReason> = new Set(["asks_secret", "arrest_threat", "remote_app", "pay_to_receive", "bill_cut"]);

// English uses word boundaries; Hindi and Gujarati use plain substrings (\b does not work for Indic scripts).
const SIGNS: Record<ScamReason, RegExp> = {
  asks_secret:
    /\b(otp|o\.t\.p|one[- ]time password|pin(?! ?code)|m-?pin|upi pin|cvv|password|passcode|verification code)\b|ओटीपी|पिन(?! ?कोड)|पासवर्ड|सीवीवी|ઓટીપી|પિન(?! ?કોડ)|પાસવર્ડ|સીવીવી/i,
  // "Parcel" or "court" alone is too common in real messages; these words are about threats.
  arrest_threat:
    /\b(digital arrest|arrest(ed)?|police|cbi|crime branch|narcotics|drugs|money laundering|warrant)\b|गिरफ्तार|डिजिटल अरेस्ट|पुलिस|सीबीआई|ड्रग्स|मनी लॉन्ड्रिंग|वारंट|ધરપકડ|ડિજિટલ અરેસ્ટ|પોલીસ|સીબીઆઈ|ડ્રગ્સ|વોરંટ/i,
  remote_app:
    /\b(any ?desk|team ?viewer|quick ?support|rust ?desk|screen ?shar(e|ing)|\.apk|apk file|install (this|the|an?) app|download (this|the|an?) app)\b|एनीडेस्क|टीमव्यूअर|स्क्रीन शेयर|ऐप डाउनलोड|एप डाउनलोड|ऐप इंस्टॉल|એનીડેસ્ક|ટીમવ્યુઅર|સ્ક્રીન શેર|એપ ડાઉનલોડ|એપ ઇન્સ્ટોલ/i,
  pay_to_receive:
    /\b(scan (the |this )?qr( code)? to (get|receive)|pay .{0,30}to (get|receive|claim)|processing fee|registration fee|refund|collect request|enter (your )?pin to receive)\b|पैसे पाने के लिए|प्रोसेसिंग फीस|रजिस्ट्रेशन फीस|रिफंड|क्यूआर स्कैन|પૈસા મેળવવા માટે|પ્રોસેસિંગ ફી|રજિસ્ટ્રેશન ફી|રિફંડ|ક્યૂઆર સ્કેન/i,
  bill_cut:
    /\b(electricity|power|light) .{0,40}(cut|disconnect(ed)?)|\b(disconnect(ed|ion)?)\b .{0,40}\b(electricity|power|tonight)\b|बिजली .{0,30}(कट|काट)|लाइट .{0,30}(कट|काट)|कनेक्शन .{0,30}(कट|काट)|વીજળી .{0,30}(કપા|કાપ)|લાઈટ .{0,30}(કપા|કાપ)|લાઇટ .{0,30}(કપા|કાપ)|કનેક્શન .{0,30}(કપા|કાપ)/i,
  kyc_update:
    /\b(kyc|e-?kyc|pan (card )?(update|link)|aadhaa?r (update|link)|account (will be |is )?(blocked|suspended|closed|frozen)|sim (will be )?(blocked|deactivated))\b|केवाईसी|खाता बंद|अकाउंट बंद|ब्लॉक हो जाएगा|पैन अपडेट|आधार अपडेट|કેવાયસી|ખાતું બંધ|એકાઉન્ટ બંધ|બ્લોક થઈ જશે|પાન અપડેટ|આધાર અપડેટ/i,
  prize:
    /\b(lottery|prize|you (have )?won|winner|lucky draw|cash ?back|reward points?|gift|kbc|jackpot)\b|लॉटरी|इनाम|जीत(ा|े)|कैशबैक|उपहार|गिफ्ट|केबीसी|લોટરી|ઇનામ|જીત્યા|કેશબેક|ભેટ|ગિફ્ટ|કેબીસી/i,
  job_offer:
    /\b(work from home|part[- ]time job|earn (rs\.?|₹)?\s?\d+.{0,20}(daily|per day|a day)|like (and|&) (earn|subscribe)|double your money|guaranteed returns?|task based)\b|घर बैठे|पार्ट टाइम|पैसे डबल|गारंटीड|ઘરે બેઠા|પાર્ટ ટાઇમ|પૈસા ડબલ|ગેરંટી/i,
  link: /\bhttps?:\/\/|\bwww\.|\b(bit\.ly|tinyurl|t\.me|wa\.me)\b|\bclick (on )?(the |this )?link\b|लिंक|લિંક/i,
  urgency:
    /\b(urgent(ly)?|immediately|right now|within \d+ ?(hours?|hrs?|minutes?|mins?)|today only|last chance|act now|tonight|will be (blocked|suspended|closed|frozen))\b|बंद हो जाएगा|ब्लॉक हो जाएगा|तुरंत|फौरन|अभी तुरंत|आज ही|आखिरी मौका|આજે જ|તરત|તાત્કાલિક|છેલ્લી તક|બંધ થઈ જશે|બ્લોક થઈ જશે/i,
};

/** scam: very likely fraud. careful: one weaker sign. no_signs: nothing found (which is not the same as safe). */
const NOT_SHARE =
  /\b(do ?n[o']?t|never) (share|disclose|tell)\b|साझा न|शेयर न|किसी को न बताएं|किसी को ना बताएं|શેર ન કરો|કોઈને ન કહો|કોઈને જણાવશો નહીં/i;

export type ScamVerdict = "scam" | "careful" | "no_signs";

export interface ScamResult {
  verdict: ScamVerdict;
  /** Most serious first. */
  reasons: ScamReason[];
}

export function checkForScam(text: string): ScamResult {
  const reasons = SCAM_REASONS.filter((r) => SIGNS[r].test(text));
  // A real bank OTP SMS mentions the OTP but says "do not share it": a weaker sign, not proof.
  const warnsNotToShare = NOT_SHARE.test(text);
  const strong = reasons.some((r) => STRONG.has(r) && !(r === "asks_secret" && warnsNotToShare));
  // One strong sign, or two weaker signs together (e.g. a prize + a link), means scam.
  const verdict: ScamVerdict = strong || reasons.length >= 2 ? "scam" : reasons.length === 1 ? "careful" : "no_signs";
  return { verdict, reasons };
}
