// Shared types for the voice "brain". Intents are language-neutral (CLAUDE.md §7).

export const INTENTS = [
  "check_balance",
  "send_money",
  "pay_bill",
  "view_history",
  "explain_screen",
  "is_this_scam",
  "need_help",
  "go_back",
  "go_home",
  "repeat",
  "unknown",
] as const;
export type Intent = (typeof INTENTS)[number];

/** Screen ids the frontend reports and the guide may navigate to. */
export const SCREENS = [
  "home",
  "profile",
  "notifications",
  "send_money",
  "send_family",
  "pay_bill",
  "balance",
  "history",
  "practice",
  "scam_check",
  "help",
  "settings",
] as const;
export type Screen = (typeof SCREENS)[number];

export const BILL_TYPES = ["electricity", "gas", "mobile", "water"] as const;
export type BillType = (typeof BILL_TYPES)[number];

export const REPLY_LANGS = ["en-IN", "hi-IN", "gu-IN"] as const;
export type ReplyLang = (typeof REPLY_LANGS)[number];

export interface ContactInfo {
  id: string;
  name: Record<string, string>;
  relation: string;
}

export interface Slots {
  /** Contact id (not a free-text name). */
  contact?: string;
  amount?: number;
  bill?: BillType;
}

/** What the guide does on screen. Guide-only: it can never press Pay or Yes. */
export interface GuideAction {
  type: "navigate" | "highlight" | "none";
  /** navigate: a Screen id or "back". highlight: a data-guide-id on the current screen. */
  target?: string;
  /** With navigate: a data-guide-id to point at once the new screen is shown. */
  highlight?: string;
}

/** Final answer sent to the phone (CLAUDE.md §7 schema). */
export interface BrainOutput {
  intent: Intent;
  slots: Slots;
  confirm_text: string;
  reply_text: string;
  action: GuideAction;
  /** True when the transcript looked like a PIN/OTP/card number and was thrown away. */
  discarded?: boolean;
}

export interface BrainContext {
  lang: ReplyLang;
  screen: Screen;
  contacts: ContactInfo[];
}

/** What a classifier (rules or language model) returns before safety checks and replies. */
export interface Classification {
  intent: Intent;
  slots: Slots;
}
