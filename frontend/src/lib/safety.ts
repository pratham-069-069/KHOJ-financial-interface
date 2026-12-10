// Rules for the extra warnings shown before a payment (research: fear of wrong transfers and scams).

/** At or above this many rupees, a payment is "large". */
export const LARGE_AMOUNT_RUPEES = 5000;

/** Large = above the fixed limit, or half or more of what is in the account. */
export function isLargeAmount(amount: number, balance: number): boolean {
  return amount >= LARGE_AMOUNT_RUPEES || amount >= balance / 2;
}
