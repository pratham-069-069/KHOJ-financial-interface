// Safety rules for the voice guide, enforced in code (CLAUDE.md §7), not only in a prompt.
import { MAX_SEND_AMOUNT } from "../mock/store.js";
import {
  BILL_TYPES,
  INTENTS,
  SCREENS,
  type Classification,
  type ContactInfo,
  type GuideAction,
  type Intent,
  type Screen,
  type Slots,
} from "./types.js";

/** Devanagari and Gujarati digits → ASCII, and Indian thousands separators removed ("1,00,000" → "100000"). */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[૦-૯]/g, (d) => String(d.charCodeAt(0) - 0x0ae6))
    .replace(/(\d),(?=\d{2,3}\b)/g, "$1")
    .replace(/(\d),(?=\d{2})/g, "$1");
}

const CODE_WORDS =
  /\b(otp|o\.t\.p|pin|m-?pin|upi pin|cvv|password|passcode)\b|ओटीपी|पिन|पासवर्ड|सीवीवी|ઓટીપી|પિન|પાસવર્ડ|સીવીવી/i;

/** Words that make a 4–6 digit number an amount of money rather than a code. */
const MONEY_CONTEXT =
  /rupee|rupees|\brs\b|₹|send|pay|transfer|amount|thousand|hundred|रुपय|रुपए|रूपए|रुपये|भेज|भर|रकम|हज़ार|हजार|सौ|રૂપિય|મોકલ|ભર|રકમ|હજાર|સો/i;

/**
 * True if the text looks like it contains a PIN, OTP, password, card or account number.
 * Such text is thrown away: not sent to a language model, not logged, not returned.
 * Deliberately cautious — a false alarm only costs a spoken warning.
 */
export function looksSensitive(raw: string): boolean {
  const text = normalizeDigits(raw);
  if (CODE_WORDS.test(text)) return true;
  // Digits said one by one, as people read out a code: "4 5 2 1", "4-5-2-1-9-8".
  if (/(?:\b\d[\s-]+){3,5}\d\b/.test(text)) return true;
  // Pairs: "45 21 98".
  if (/\b\d{2}(?:[\s-]+\d{2}){1,2}\b/.test(text)) return true;
  // Long numbers: account, card or phone numbers.
  if (/\d{7,}/.test(text.replace(/[\s-]/g, ""))) return true;
  // A bare 4–6 digit number with nothing saying it is money.
  if (/\b\d{4,6}\b/.test(text) && !MONEY_CONTEXT.test(text)) return true;
  return false;
}

/** Highlights may never point at anything that pays or confirms (guide-only). */
const BLOCKED_HIGHLIGHT = /^(confirm\.yes|pin\.|receipt\.)/;

const DEFAULT_NAVIGATION: Partial<Record<Intent, Screen | "back">> = {
  check_balance: "balance",
  send_money: "send_money",
  pay_bill: "pay_bill",
  view_history: "history",
  is_this_scam: "scam_check",
  need_help: "help",
  go_home: "home",
  go_back: "back",
};

const safeHighlight = (h?: string) =>
  h && /^[a-z_]+\.[a-z0-9_-]+$/.test(h) && !BLOCKED_HIGHLIGHT.test(h) ? h : undefined;

/**
 * Navigation is decided here from the intent, never taken from a model's output.
 * `highlight` points at a button on the destination (or current) screen, e.g. the
 * contact's picture; anything that pays or confirms is refused.
 */
export function actionFor(intent: Intent, currentScreen: Screen, highlight?: string): GuideAction {
  const target = DEFAULT_NAVIGATION[intent];
  const h = safeHighlight(highlight);
  if (target && target !== currentScreen) return h ? { type: "navigate", target, highlight: h } : { type: "navigate", target };
  if (h) return { type: "highlight", target: h };
  return { type: "none" };
}

/** Keeps only allowed intents and valid slots. Anything else becomes `unknown` / is dropped. */
export function sanitizeClassification(input: unknown, contacts: ContactInfo[]): Classification {
  const obj = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const intent: Intent = INTENTS.includes(obj.intent as Intent) ? (obj.intent as Intent) : "unknown";
  const rawSlots = (typeof obj.slots === "object" && obj.slots !== null ? obj.slots : obj) as Record<string, unknown>;

  const slots: Slots = {};
  if (typeof rawSlots.contact === "string" && contacts.some((c) => c.id === rawSlots.contact)) {
    slots.contact = rawSlots.contact;
  }
  const amount = typeof rawSlots.amount === "string" ? Number(rawSlots.amount) : rawSlots.amount;
  if (typeof amount === "number" && Number.isInteger(amount) && amount >= 1 && amount <= MAX_SEND_AMOUNT) {
    slots.amount = amount;
  }
  if (BILL_TYPES.includes(rawSlots.bill as (typeof BILL_TYPES)[number])) {
    slots.bill = rawSlots.bill as (typeof BILL_TYPES)[number];
  }
  // Slots only make sense for their own intent.
  if (intent !== "send_money") {
    delete slots.contact;
    delete slots.amount;
  }
  if (intent !== "pay_bill") delete slots.bill;
  return { intent, slots };
}

export const isScreen = (v: unknown): v is Screen => SCREENS.includes(v as Screen);
