// Scam check on our own backend. The text is checked and forgotten, never stored.
export const SCAM_REASONS = [
  "asks_secret",
  "arrest_threat",
  "remote_app",
  "pay_to_receive",
  "bill_cut",
  "kyc_update",
  "prize",
  "job_offer",
  "link",
  "urgency",
] as const;
export type ScamReason = (typeof SCAM_REASONS)[number];

/** scam: very likely fraud. careful: one weaker sign. no_signs: nothing found (not the same as safe). */
export type ScamVerdict = "scam" | "careful" | "no_signs";

export interface ScamResult {
  verdict: ScamVerdict;
  reasons: ScamReason[];
}

export async function checkMessage(text: string): Promise<ScamResult> {
  const res = await fetch("/api/scam-check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`Scam check failed: ${res.status}`);
  const data = (await res.json()) as ScamResult;
  return { verdict: data.verdict, reasons: data.reasons.filter((r) => SCAM_REASONS.includes(r)) };
}
