import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { notifications } from "./notifications.js";
import { store } from "./store.js";

const NOW = new Date("2026-12-13T10:00:00+05:30");

describe("notifications", () => {
  beforeEach(() => store.resetAll());

  it("lists unpaid bills due within 10 days first", () => {
    const n = notifications("real", NOW);
    const due = n.filter((x) => x.kind === "bill_due").map((x) => (x.kind === "bill_due" ? x.billType : ""));
    assert.deepEqual(due.sort(), ["electricity", "gas", "mobile"]); // water is due on 28 Dec
    assert.equal(n[0].kind === "bill_due" && n[0].billType, "mobile"); // due 18 Dec, the nearest
  });

  it("drops a bill once it is paid, and reports the payment", () => {
    store.pay("real", { kind: "bill", billId: "electricity" });
    const n = notifications("real", NOW);
    assert.ok(!n.some((x) => x.kind === "bill_due" && x.billType === "electricity"));
    assert.ok(n.some((x) => x.kind === "bill_paid" && x.billType === "electricity" && x.ok));
  });

  it("includes money received in the last 30 days", () => {
    assert.ok(notifications("real", NOW).some((x) => x.kind === "received"));
  });

  it("shows helper messages for the main account only", () => {
    store.recordHelperMessage("priya", "large_payment");
    assert.ok(notifications("real", NOW).some((x) => x.kind === "helper_told" && x.helperId === "priya"));
    assert.ok(!notifications("practice", NOW).some((x) => x.kind === "helper_told"));
  });

  it("always has the OTP safety tip and never more than 20 items", () => {
    for (let i = 0; i < 30; i++) store.pay("real", { kind: "send", contactId: "ramesh", amount: 1 });
    const n = notifications("real", NOW);
    assert.ok(n.length <= 20);
    store.resetAll();
    assert.ok(notifications("practice", NOW).some((x) => x.kind === "safety_tip"));
  });
});
