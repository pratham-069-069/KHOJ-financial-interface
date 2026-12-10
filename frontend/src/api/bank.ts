// Client for the mock bank on our own backend. Fake money only.
import type { LanguageCode } from "../i18n/languages";

export interface Account {
  id: string;
  holderName: string;
  bankName: string;
  maskedNumber: string;
  balance: number;
}

export type Relation = "son" | "daughter" | "grandson" | "shop" | "doctor";

export interface Contact {
  id: string;
  name: Record<LanguageCode, string>;
  relation: Relation;
  isFamily: boolean;
  /** Optional photo URL; initials are shown when missing. */
  photo?: string;
  color: string;
  /** True until money has successfully gone to this person (shows a warning). */
  firstTime: boolean;
}

export type BillType = "electricity" | "gas" | "mobile" | "water";

export interface Bill {
  id: string;
  type: BillType;
  amount: number;
  dueDate: string;
  consumerRef: string;
  paid: boolean;
}

export interface Transaction {
  id: string;
  /** ISO date or date-time. */
  date: string;
  kind: "sent" | "received" | "bill";
  counterpartyId?: string;
  billType?: BillType;
  amount: number;
  status: "success" | "failed";
  failReason?: "insufficient_funds";
}

/** Never carries a PIN or OTP: the backend refuses requests that do. */
export type PayRequest =
  | { kind: "send"; contactId: string; amount: number }
  | { kind: "bill"; billId: string };

export interface PayResult {
  transaction: Transaction;
  balance: number;
}

export const MAX_SEND_AMOUNT = 100000;

const q = (practice: boolean) => (practice ? "?mode=practice" : "");

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/bank${path}`, init);
  if (!res.ok) throw new Error(`Bank API ${path} failed: ${res.status}`);
  return (await res.json()) as T;
}

export const bankApi = {
  account: (practice: boolean) => call<Account>(`/account${q(practice)}`),
  contacts: (practice: boolean) => call<Contact[]>(`/contacts${q(practice)}`),
  bills: (practice: boolean) => call<Bill[]>(`/bills${q(practice)}`),
  resetPractice: () => call<{ ok: true; balance: number }>("/practice/reset", { method: "POST" }),
  transactions: (practice: boolean) => call<Transaction[]>(`/transactions${q(practice)}`),
  pay: (practice: boolean, req: PayRequest) =>
    call<PayResult>(`/pay${q(practice)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    }),
  /** Testing day only: reset main and practice accounts for the next participant. */
  resetDemo: () => call<{ ok: true }>("/demo/reset", { method: "POST" }),
  /** Mock message to the trusted family helper. Nothing is really sent; never includes the PIN. */
  notifyHelper: (helperId: string, reason: "large_payment" | "help_request") =>
    call<{ ok: true; mock: true }>("/helper/notify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ helperId, reason }),
    }),
};
