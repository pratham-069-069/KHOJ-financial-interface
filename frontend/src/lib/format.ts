// Amounts and dates in the user's language. Rupees are always whole numbers here.

export function formatRupees(amount: number, lang: string): string {
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
}

export function formatDateTime(iso: string, lang: string): string {
  const d = new Date(iso);
  const hasTime = iso.includes("T");
  return new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(hasTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(d);
}

export function formatTime(d: Date, lang: string): string {
  return new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(d);
}

/** "20 December" — for due dates on small tiles, where the year is obvious. */
export function formatDayMonth(iso: string, lang: string): string {
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(new Date(iso));
}
