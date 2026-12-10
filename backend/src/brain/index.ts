// One voice turn: transcript → safety check → classify → replies from templates → guide action.
import { classifyWithLlm, llmConfigured } from "./llm.js";
import { fill, formatAmount, REPLIES } from "./replies.js";
import { classifyWithRules } from "./rules.js";
import { actionFor, looksSensitive, sanitizeClassification } from "./safety.js";
import type { BrainContext, BrainOutput, Classification } from "./types.js";

export const brainMode = () => (llmConfigured() ? "llm" : "rules");

async function classify(text: string, ctx: BrainContext): Promise<Classification> {
  if (llmConfigured()) {
    try {
      const result = sanitizeClassification(await classifyWithLlm(text, ctx), ctx.contacts);
      if (result.intent !== "unknown") return result;
    } catch {
      // Model down, slow or returned junk: fall through to the keyword rules.
    }
  }
  return sanitizeClassification(classifyWithRules(text, ctx.contacts), ctx.contacts);
}

export async function think(text: string, ctx: BrainContext): Promise<BrainOutput> {
  const r = REPLIES[ctx.lang];

  // Rule: PIN/OTP/card numbers are discarded before anything else sees them.
  if (looksSensitive(text)) {
    return { intent: "unknown", slots: {}, confirm_text: "", reply_text: r.pinWarning, action: { type: "none" }, discarded: true };
  }

  const { intent, slots } = await classify(text, ctx);
  // Point at the button the user needs next (their contact's picture, their bill).
  const highlight =
    intent === "send_money" && slots.contact ? `send_money.contact_${slots.contact}`
    : intent === "pay_bill" && slots.bill ? `pay_bill.${slots.bill}`
    : intent === "check_balance" ? "balance.amount"
    : undefined;
  const action = actionFor(intent, ctx.screen, highlight);
  let confirm_text = "";
  let reply_text: string;

  switch (intent) {
    case "send_money": {
      const contact = ctx.contacts.find((c) => c.id === slots.contact);
      const name = contact ? (contact.name[ctx.lang] ?? contact.name["en-IN"]) : "";
      const amount = slots.amount ? formatAmount(slots.amount, ctx.lang) : "";
      // Rule: always repeat back name and amount before guiding toward a payment.
      if (name && amount) confirm_text = fill(r.sendConfirmBoth, { name, amount });
      else if (name) confirm_text = fill(r.sendConfirmName, { name });
      else if (amount) confirm_text = fill(r.sendConfirmAmount, { amount });
      reply_text = name ? fill(r.sendGuideName, { name }) : confirm_text ? r.sendGuide : r.sendAsk;
      break;
    }
    case "check_balance":
      reply_text = r.balance;
      break;
    case "pay_bill":
      reply_text = r.bill;
      break;
    case "view_history":
      reply_text = r.history;
      break;
    case "is_this_scam":
      reply_text = r.scam;
      break;
    case "need_help":
      reply_text = r.help;
      break;
    case "go_back":
      reply_text = r.back;
      break;
    case "go_home":
      reply_text = r.home;
      break;
    case "explain_screen":
      reply_text = r.explain[ctx.screen] ?? r.explain.default;
      break;
    case "repeat":
      reply_text = ""; // the phone replays the last answer
      break;
    default:
      reply_text = r.unknown;
  }

  return { intent, slots, confirm_text, reply_text, action };
}
