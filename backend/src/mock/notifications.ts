// In-app notifications, built from the mock bank's state. Only ids and values are sent;
// the phone turns each one into a sentence in the user's language. Nothing is pushed
// to the phone and nothing about the user is stored.
import { store, type AccountMode, type BillType, type HelperMessage } from "./store.js";

export type Notice =
  | { id: string; date: string; kind: "bill_due"; billType: BillType; amount: number; dueDate: string }
  | { id: string; date: string; kind: "received"; counterpartyId?: string; amount: number }
  | { id: string; date: string; kind: "sent"; counterpartyId?: string; amount: number; ok: boolean }
  | { id: string; date: string; kind: "bill_paid"; billType?: BillType; amount: number; ok: boolean }
  | { id: string; date: string; kind: "helper_told"; helperId: string; reason: HelperMessage["reason"] }
  | { id: string; date: string; kind: "safety_tip"; tip: "otp" };

const DAY = 24 * 60 * 60 * 1000;
const DUE_SOON_DAYS = 10;
const RECENT_DAYS = 30;
const MAX = 20;

export function notifications(mode: AccountMode, now = new Date()): Notice[] {
  const list: Notice[] = [];

  // Bills due in the next 10 days (or overdue) that are not paid yet.
  for (const b of store.bills(mode)) {
    const due = new Date(b.dueDate).getTime();
    if (!b.paid && due - now.getTime() <= DUE_SOON_DAYS * DAY) {
      list.push({ id: `due-${b.id}-${b.dueDate}`, date: now.toISOString(), kind: "bill_due", billType: b.type, amount: b.amount, dueDate: b.dueDate });
    }
  }

  // What happened in the account in the last 30 days.
  for (const t of store.transactions(mode)) {
    if (now.getTime() - new Date(t.date).getTime() > RECENT_DAYS * DAY) continue;
    const base = { id: `tx-${t.id}`, date: t.date, amount: t.amount };
    if (t.kind === "received") list.push({ ...base, kind: "received", counterpartyId: t.counterpartyId });
    else if (t.kind === "sent") list.push({ ...base, kind: "sent", counterpartyId: t.counterpartyId, ok: t.status === "success" });
    else list.push({ ...base, kind: "bill_paid", billType: t.billType, ok: t.status === "success" });
  }

  if (mode === "real") {
    for (const m of store.helperMessages()) {
      list.push({ id: `helper-${m.id}`, date: m.date, kind: "helper_told", helperId: m.helperId, reason: m.reason });
    }
  }

  // One standing safety reminder.
  list.push({ id: "tip-otp", date: "2026-12-01T09:00:00.000Z", kind: "safety_tip", tip: "otp" });

  // Bills due first, the nearest due date on top (they need action); then everything else, newest first.
  const dueFirst = (n: Notice) => (n.kind === "bill_due" ? n.dueDate : null);
  return list
    .sort((a, b) => {
      const da = dueFirst(a);
      const db = dueFirst(b);
      if (da && db) return da.localeCompare(db);
      if (da || db) return da ? -1 : 1;
      return b.date.localeCompare(a.date);
    })
    .slice(0, MAX);
}
