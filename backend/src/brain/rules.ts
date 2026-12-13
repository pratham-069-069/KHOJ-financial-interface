// Keyword classifier in English, Hindi and Gujarati. Used when no language model is
// configured, or when the model fails/times out, so the guide always answers.
import { normalizeDigits } from "./safety.js";
import type { BillType, Classification, ContactInfo, Intent } from "./types.js";

// Order matters: the first matching intent wins.
const INTENT_WORDS: [Intent, RegExp][] = [
  ["is_this_scam", /scam|fraud|fake|cheat|digital arrest|धोखा|ठग|फ्रॉड|स्कैम|छेतरपिंडी|છેતરપિંડી|ફ્રોડ|ઠગ|સ્કેમ/i],
  ["need_help", /help|problem|complain|wrong|stuck|मदद|शिकायत|गलत|समस्या|परेशानी|મદદ|ફરિયાદ|ખોટું|તકલીફ|મુશ્કેલી/i],
  ["repeat", /repeat|say again|once more|दोबारा|फिर से|फिरसे|ફરીથી|ફરી બોલ|ફરી કહો/i],
  ["go_back", /\bback\b|पीछे|वापस|પાછ/i],
  ["go_home", /\bhome\b|main screen|start screen|मुख्य|होम|મુખ્ય|હોમ/i],
  ["check_balance", /balance|how much money|बैलेंस|बेलेंस|कितने पैसे|कितना पैसा|खाते में|બેલેન્સ|કેટલા પૈસા|ખાતામાં/i],
  ["view_history", /history|passbook|statement|transaction|पासबुक|हिसाब|लेन-?देन|પાસબુક|હિસાબ|લેવડ/i],
  ["pay_bill", /bill|electricity|\blight\b|gas|water|recharge|बिल|बिजली|लाइट|गैस|पानी|रिचार्ज|બિલ|વીજળી|લાઇટ|ગેસ|પાણી|રિચાર્જ/i],
  ["send_money", /send|transfer|give money|भेज|ट्रांसफर|दे दो|मोकल|મોકલ|ટ્રાન્સફર|આપવા/i],
  ["explain_screen", /what is this|this screen|explain|what do i do|what should i do|यह क्या|ये क्या|(यह|ये).{0,15}क्या है|स्क्रीन|समझा|क्या करूँ|આ શું|આ.{0,15}શું છે|સ્ક્રીન|સમજાવ|શું કરું/i],
];

const BILL_WORDS: [BillType, RegExp][] = [
  ["electricity", /electric|\blight\b|बिजली|लाइट|વીજળી|લાઇટ/i],
  ["gas", /gas|गैस|ગેસ/i],
  ["water", /water|पानी|પાણી/i],
  ["mobile", /mobile|phone|recharge|मोबाइल|फ़ोन|रिचार्ज|મોબાઇલ|ફોન|રિચાર્જ/i],
];

const RELATION_WORDS: Record<string, RegExp> = {
  son: /\bson\b|बेटा|बेटे|बेटे को|દીકરો|દીકરા|છોકરો/i,
  daughter: /daughter|बेटी|દીકરી/i,
  grandson: /grandson|पोता|पोते|નાતી|પૌત્ર|પોતરો|પોતરા/i,
  shop: /shop|store|दुकान|किराना|દુકાન|કરિયાણા/i,
  doctor: /doctor|डॉक्टर|डाक्टर|ડૉક્ટર|ડોક્ટર/i,
};

function findContact(text: string, contacts: ContactInfo[]): string | undefined {
  const lower = text.toLowerCase();
  const byName = contacts.find((c) =>
    Object.values(c.name).some((n) => {
      // Match on the first word of the name ("Sunil" in "Sunil General Store", "Mehta" after "Dr.").
      const words = n.toLowerCase().split(/\s+/).filter((w) => w.length > 2 && !/^(dr|डॉ|ડૉ)\.?$/.test(w));
      return words.length > 0 && lower.includes(words[0]);
    }),
  );
  if (byName) return byName.id;
  const relation = Object.entries(RELATION_WORDS).find(([, re]) => re.test(text))?.[0];
  return relation ? contacts.find((c) => c.relation === relation)?.id : undefined;
}

function findAmount(raw: string): number | undefined {
  const text = normalizeDigits(raw);
  const m = text.match(/(\d+)\s*(thousand|हज़ार|हजार|હજાર|hundred|सौ|સો)?/i);
  if (!m) return undefined;
  const n = Number(m[1]);
  const unit = m[2]?.toLowerCase();
  if (unit && /thousand|हज़ार|हजार|હજાર/.test(unit)) return n * 1000;
  if (unit && /hundred|सौ|સો/.test(unit)) return n * 100;
  return n;
}

export function classifyWithRules(text: string, contacts: ContactInfo[]): Classification {
  const contact = findContact(text, contacts);
  let intent: Intent = INTENT_WORDS.find(([, re]) => re.test(text))?.[0] ?? "unknown";
  // Just a name ("Ramesh", "my son") usually means sending money.
  if (intent === "unknown" && contact) intent = "send_money";

  if (intent === "send_money") {
    return { intent, slots: { contact, amount: findAmount(text) } };
  }
  if (intent === "pay_bill") {
    return { intent, slots: { bill: BILL_WORDS.find(([, re]) => re.test(text))?.[0] } };
  }
  return { intent, slots: {} };
}
