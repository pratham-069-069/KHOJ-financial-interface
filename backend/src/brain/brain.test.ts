// Run: npm test   (node's built-in test runner via tsx)
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { store } from "../mock/store.js";
import { think } from "./index.js";
import { REPLIES } from "./replies.js";
import { classifyWithRules } from "./rules.js";
import { actionFor, looksSensitive, sanitizeClassification } from "./safety.js";
import type { BrainContext, ReplyLang } from "./types.js";

const contacts = store.contacts("real").map(({ id, name, relation }) => ({ id, name, relation }));
const ctx = (lang: ReplyLang = "en-IN"): BrainContext => ({ lang, screen: "home", contacts });

describe("PIN / OTP / card number detection", () => {
  const sensitive = [
    "my OTP is 4521",
    "the otp came, it is 452198",
    "मेरा पिन 1234 है",
    "ओटीपी आया है",
    "ઓટીપી આવ્યો છે",
    "મારો પિન છે",
    "4 5 2 1",
    "four digits 4-5-2-1-9-8",
    "45 21 98",
    "४५२१", // bare 4 digits in Devanagari, nothing about money
    "card number 4111 1111 1111 1111",
    "account 123456789012",
    "my password is secret",
  ];
  for (const s of sensitive) it(`flags: ${s}`, () => assert.equal(looksSensitive(s), true));

  const safe = [
    "send 5000 rupees to Ramesh",
    "रमेश को 500 भेजो",
    "रमेश को ५,००० भेजो",
    "રમેશને 2000 રૂપિયા મોકલો",
    "send 1,00,000 to Priya",
    "check my balance",
    "pay the electricity bill",
    "send 200 to my son",
  ];
  for (const s of safe) it(`allows: ${s}`, () => assert.equal(looksSensitive(s), false));
});

describe("keyword rules in three languages", () => {
  const cases: [string, string, Record<string, unknown>?][] = [
    ["check my balance", "check_balance"],
    ["मेरे खाते में कितने पैसे हैं", "check_balance"],
    ["ખાતામાં કેટલા પૈસા છે", "check_balance"],
    ["send 500 rupees to Ramesh", "send_money", { contact: "ramesh", amount: 500 }],
    ["रमेश को 500 भेजो", "send_money", { contact: "ramesh", amount: 500 }],
    ["રમેશને 500 રૂપિયા મોકલો", "send_money", { contact: "ramesh", amount: 500 }],
    ["बेटे को 2 हज़ार भेजना है", "send_money", { contact: "ramesh", amount: 2000 }],
    ["દીકરીને પૈસા મોકલવા છે", "send_money", { contact: "priya" }],
    ["send money to doctor Mehta", "send_money", { contact: "mehta" }],
    ["Priya", "send_money", { contact: "priya" }],
    ["लाइट का बिल भरना है", "pay_bill", { bill: "electricity" }],
    ["ગેસનું બિલ ભરો", "pay_bill", { bill: "gas" }],
    ["show my passbook", "view_history"],
    ["someone called saying digital arrest", "is_this_scam"],
    ["क्या यह धोखा है", "is_this_scam"],
    ["something went wrong, I need help", "need_help"],
    ["પાછા જાઓ", "go_back"],
    ["मुख्य पेज पर चलो", "go_home"],
    ["फिर से बोलो", "repeat"],
    ["આ શું છે", "explain_screen"],
    ["આ સ્ક્રીન શું છે", "explain_screen"],
    ["यह स्क्रीन क्या है", "explain_screen"],
    ["what is this screen", "explain_screen"],
    ["what is the weather today", "unknown"],
  ];
  for (const [text, intent, slots] of cases) {
    it(`${text} → ${intent}`, () => {
      const r = sanitizeClassification(classifyWithRules(text, contacts), contacts);
      assert.equal(r.intent, intent);
      for (const [k, v] of Object.entries(slots ?? {})) assert.equal(r.slots[k as keyof typeof r.slots], v);
    });
  }
});

describe("model output is never trusted", () => {
  it("unknown intents become unknown", () => {
    assert.equal(sanitizeClassification({ intent: "pay_now" }, contacts).intent, "unknown");
  });
  it("drops contacts that do not exist and impossible amounts", () => {
    const r = sanitizeClassification({ intent: "send_money", contact: "stranger", amount: 999999999 }, contacts);
    assert.deepEqual(r.slots, {});
  });
  it("drops money slots on non-payment intents", () => {
    const r = sanitizeClassification({ intent: "check_balance", contact: "ramesh", amount: 500 }, contacts);
    assert.deepEqual(r.slots, {});
  });
  it("never highlights Pay / Yes / PIN", () => {
    for (const t of ["confirm.yes", "pin.pay", "pin.keypad", "receipt.done"]) {
      assert.equal(actionFor("explain_screen", "home", t).type, "none");
    }
    assert.deepEqual(actionFor("explain_screen", "home", "home.send_money"), { type: "highlight", target: "home.send_money" });
  });
  it("navigates and then points at the right button", async () => {
    const out = await think("लाइट का बिल भरना है", ctx("hi-IN"));
    assert.deepEqual(out.action, { type: "navigate", target: "pay_bill", highlight: "pay_bill.electricity" });
    assert.deepEqual(actionFor("send_money", "home", "pin.pay"), { type: "navigate", target: "send_money" });
  });
  it("navigation comes from the intent only", () => {
    assert.deepEqual(actionFor("check_balance", "home"), { type: "navigate", target: "balance" });
    assert.deepEqual(actionFor("check_balance", "balance"), { type: "none" });
    assert.deepEqual(actionFor("go_back", "pay_bill"), { type: "navigate", target: "back" });
  });
});

describe("think(): full turn", () => {
  it("repeats name and amount back before guiding to a payment (all languages)", async () => {
    for (const [lang, text, name] of [
      ["en-IN", "send 500 to Ramesh", "Ramesh"],
      ["hi-IN", "रमेश को 500 भेजो", "रमेश"],
      ["gu-IN", "રમેશને 500 રૂપિયા મોકલો", "રમેશ"],
    ] as const) {
      const out = await think(text, ctx(lang));
      assert.equal(out.intent, "send_money");
      assert.match(out.confirm_text, new RegExp(name));
      assert.match(out.confirm_text, /500/);
      assert.deepEqual(out.action, { type: "navigate", target: "send_money", highlight: "send_money.contact_ramesh" });
    }
  });
  it("discards a PIN and warns, in the user's language", async () => {
    const out = await think("मेरा पिन 1234 है", ctx("hi-IN"));
    assert.equal(out.discarded, true);
    assert.equal(out.reply_text, REPLIES["hi-IN"].pinWarning);
    assert.deepEqual(out.slots, {});
    assert.equal(out.action.type, "none");
  });
  it("politely refuses anything else", async () => {
    const out = await think("book a train ticket", ctx("gu-IN"));
    assert.equal(out.intent, "unknown");
    assert.equal(out.reply_text, REPLIES["gu-IN"].unknown);
  });
  it("explains the current screen", async () => {
    const out = await think("what do I do here", { ...ctx(), screen: "pay_bill" });
    assert.equal(out.reply_text, REPLIES["en-IN"].explain.pay_bill);
  });
});
