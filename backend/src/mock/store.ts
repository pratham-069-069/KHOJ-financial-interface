// In-memory mock bank. Fake money only — never connects to real banks, UPI or NPCI.
// State resets when the server restarts.
import { readFileSync } from "node:fs";

const load = <T>(file: string): T =>
  JSON.parse(readFileSync(new URL(`./${file}`, import.meta.url), "utf8")) as T;

export type AccountMode = "real" | "practice";

export interface Account {
  id: string;
  /** Demo person, in each language. */
  holderName: Record<string, string>;
  bankName: Record<string, string>;
  maskedNumber: string;
  /** Demo photo (stock model, see public/photos/CREDITS.md). */
  photo?: string;
  balance: number;
}

export interface Contact {
  id: string;
  name: Record<string, string>;
  relation: string;
  isFamily: boolean;
  /** Optional photo URL served by the frontend; initials are shown when missing. */
  photo?: string;
  color: string;
}

export type BillType = "electricity" | "gas" | "mobile" | "water";

export interface Bill {
  id: string;
  type: BillType;
  amount: number;
  dueDate: string;
  consumerRef: string;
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
  failReason?: FailReason;
}

export type FailReason = "insufficient_funds";

export type PayRequest =
  | { kind: "send"; contactId: string; amount: number }
  | { kind: "bill"; billId: string };

export type PayResult =
  | { ok: true; transaction: Transaction; balance: number }
  | { ok: false; error: "bad_request" | "unknown_contact" | "unknown_bill" | "bill_already_paid" };

export const MAX_SEND_AMOUNT = 100000;

const accounts = load<Record<AccountMode, Account>>("accounts.json");
const PRACTICE_START_BALANCE = accounts.practice.balance;
const REAL_START_BALANCE = accounts.real.balance;
const contacts = load<Contact[]>("contacts.json");
const bills = load<Bill[]>("bills.json");
const transactions: Record<AccountMode, Transaction[]> = {
  real: load<Transaction[]>("transactions.json"),
  practice: [],
};
const paidBills: Record<AccountMode, Set<string>> = { real: new Set(), practice: new Set() };

/** Pretend messages sent to the trusted family helper (main account only; practice never messages anyone). */
export interface HelperMessage {
  id: string;
  date: string;
  helperId: string;
  reason: "large_payment" | "help_request";
}
const helperMessages: HelperMessage[] = [];

/**
 * A payee is "first time" until money has successfully gone to them.
 * Payments from the main account count in practice too, so practice shows the
 * same warnings the user would see for real.
 */
function hasPaidBefore(mode: AccountMode, contactId: string): boolean {
  const modes: AccountMode[] = mode === "practice" ? ["real", "practice"] : ["real"];
  return modes.some((m) =>
    transactions[m].some((t) => t.kind === "sent" && t.status === "success" && t.counterpartyId === contactId),
  );
}

function resetPractice() {
  accounts.practice.balance = PRACTICE_START_BALANCE;
  transactions.practice = [];
  paidBills.practice.clear();
}

/** Testing day: put everything back as it was, so the next participant starts fresh. */
function resetAll() {
  resetPractice();
  accounts.real.balance = REAL_START_BALANCE;
  transactions.real = load<Transaction[]>("transactions.json");
  paidBills.real.clear();
  helperMessages.length = 0;
}

function recordHelperMessage(helperId: string, reason: HelperMessage["reason"]) {
  helperMessages.unshift({ id: newId(), date: new Date().toISOString(), helperId, reason });
}

let seq = 0;
const newId = () => `KH${Date.now().toString(36).toUpperCase()}${(seq++).toString(36).toUpperCase()}`;

function pay(mode: AccountMode, req: PayRequest): PayResult {
  const account = accounts[mode];
  let amount: number;
  let tx: Omit<Transaction, "status" | "amount">;

  if (req.kind === "send") {
    if (!Number.isInteger(req.amount) || req.amount < 1 || req.amount > MAX_SEND_AMOUNT) {
      return { ok: false, error: "bad_request" };
    }
    if (!contacts.some((c) => c.id === req.contactId)) return { ok: false, error: "unknown_contact" };
    amount = req.amount;
    tx = { id: newId(), date: new Date().toISOString(), kind: "sent", counterpartyId: req.contactId };
  } else {
    const bill = bills.find((b) => b.id === req.billId);
    if (!bill) return { ok: false, error: "unknown_bill" };
    if (paidBills[mode].has(bill.id)) return { ok: false, error: "bill_already_paid" };
    amount = bill.amount; // amount always comes from the bill, never from the client
    tx = { id: newId(), date: new Date().toISOString(), kind: "bill", billType: bill.type };
  }

  // A failed payment is still recorded, so the passbook shows it in words.
  const transaction: Transaction =
    amount > account.balance
      ? { ...tx, amount, status: "failed", failReason: "insufficient_funds" }
      : { ...tx, amount, status: "success" };

  if (transaction.status === "success") {
    account.balance -= amount;
    if (req.kind === "bill") paidBills[mode].add(req.billId);
  }
  transactions[mode].unshift(transaction);
  return { ok: true, transaction, balance: account.balance };
}

export const store = {
  account: (mode: AccountMode) => accounts[mode],
  contacts: (mode: AccountMode) => contacts.map((c) => ({ ...c, firstTime: !hasPaidBefore(mode, c.id) })),
  resetPractice,
  resetAll,
  bills: (mode: AccountMode) => bills.map((b) => ({ ...b, paid: paidBills[mode].has(b.id) })),
  transactions: (mode: AccountMode) => transactions[mode],
  pay,
  recordHelperMessage,
  helperMessages: () => helperMessages,
};
