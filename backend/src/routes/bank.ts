import { Router, type Request } from "express";
import { notifications } from "../mock/notifications.js";
import { store, type AccountMode, type PayRequest } from "../mock/store.js";

const modeOf = (req: Request): AccountMode =>
  req.query.mode === "practice" ? "practice" : "real";

// The PIN stays on the phone screen (fake). If a client ever sends anything
// that looks like a PIN or OTP, refuse it rather than touch it.
const FORBIDDEN_FIELDS = ["pin", "otp", "password", "cardNumber", "accountNumber"];

function parsePayRequest(body: unknown): PayRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.kind === "send" && typeof b.contactId === "string" && typeof b.amount === "number") {
    return { kind: "send", contactId: b.contactId, amount: b.amount };
  }
  if (b.kind === "bill" && typeof b.billId === "string") {
    return { kind: "bill", billId: b.billId };
  }
  return null;
}

export const bankRouter = Router();

bankRouter.get("/account", (req, res) => {
  res.json(store.account(modeOf(req)));
});

bankRouter.get("/contacts", (req, res) => {
  res.json(store.contacts(modeOf(req)));
});

/** Practice mode: start again with fresh play money. Never touches the main account. */
bankRouter.post("/practice/reset", (_req, res) => {
  store.resetPractice();
  res.json({ ok: true, balance: store.account("practice").balance });
});

/** Testers only (hidden /tester page): reset main and practice accounts for the next participant. */
bankRouter.post("/demo/reset", (_req, res) => {
  store.resetAll();
  console.log("[demo] reset for next participant");
  res.json({ ok: true });
});

bankRouter.get("/bills", (req, res) => {
  res.json(store.bills(modeOf(req)));
});

bankRouter.get("/notifications", (req, res) => {
  res.json(notifications(modeOf(req)));
});

bankRouter.get("/transactions", (req, res) => {
  res.json(store.transactions(modeOf(req)));
});

bankRouter.post("/pay", (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (FORBIDDEN_FIELDS.some((f) => f in body)) {
    res.status(400).json({ ok: false, error: "sensitive_field_rejected" });
    return;
  }
  const payReq = parsePayRequest(body);
  if (!payReq) {
    res.status(400).json({ ok: false, error: "bad_request" });
    return;
  }
  const result = store.pay(modeOf(req), payReq);
  res.status(result.ok ? 200 : 400).json(result);
});

/**
 * Trusted family helper (mock). Pretends to send the helper a message; nothing is really sent.
 * The helper is only ever told that something happened, never the PIN.
 */
const HELPER_REASONS = ["large_payment", "help_request"] as const;

bankRouter.post("/helper/notify", (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const helper = store.contacts("real").find((c) => c.id === body.helperId && c.isFamily);
  const reason = HELPER_REASONS.find((r) => r === body.reason);
  if (!helper || !reason) {
    res.status(400).json({ ok: false, error: "bad_request" });
    return;
  }
  store.recordHelperMessage(helper.id, reason);
  console.log(`[mock message] to helper=${helper.id} reason=${reason}`);
  res.json({ ok: true, mock: true });
});
