import {
  ArrowDownLeft,
  ArrowUpRight,
  BellRing,
  CircleX,
  MessageCircle,
  ReceiptText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { bankApi, type Contact, type Notice } from "../api/bank";
import { BackLink } from "../components/BackLink";
import { LoadState } from "../components/LoadState";
import { contactName } from "../lib/contacts";
import { formatDateTime, formatDayMonth, formatRupees } from "../lib/format";
import { useNotices } from "../lib/notices";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

// Messages from the bank: bills due soon, money in and out, what the family helper was told,
// and a safety reminder. Nothing disappears by itself; "New" marks what wasn't seen before.
export function Notifications() {
  const { t } = useTranslation();
  const { practice } = usePrefs();
  const { state, notices, isNew, markAllSeen } = useNotices();
  const contacts = useAsync(() => bankApi.contacts(practice), [practice]);

  // Remember which ones were new when the screen opened, then mark them all as seen.
  const [newIds, setNewIds] = useState<Set<string>>();
  const marked = useRef(false);
  useEffect(() => {
    if (!notices || marked.current) return;
    marked.current = true;
    setNewIds(new Set(notices.filter((n) => isNew(n.id)).map((n) => n.id)));
    markAllSeen();
  }, [notices, isNew, markAllSeen]);

  return (
    <div>
      <BackLink />
      <h1 className="mb-4 text-[1.3rem] font-bold">{t("notices.title")}</h1>
      <LoadState states={[state, contacts]}>
        {() =>
          notices!.length === 0 ? (
            <p className="rounded-2xl border-2 border-line bg-white p-5 text-center">{t("notices.empty")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {notices!.map((n) => (
                <NoticeCard key={n.id} notice={n} contacts={contacts.data!} isNew={newIds?.has(n.id) ?? false} />
              ))}
            </ul>
          )
        }
      </LoadState>
    </div>
  );
}

function NoticeCard({ notice: n, contacts, isNew }: { notice: Notice; contacts: Contact[]; isNew: boolean }) {
  const { t } = useTranslation();
  const { language } = usePrefs();
  const money = (a: number) => formatRupees(a, language);
  const nameOf = (id?: string) => {
    const c = contacts.find((x) => x.id === id);
    return c ? contactName(c, language) : "";
  };

  let icon: LucideIcon;
  let text: string;
  let tone = "border-line";
  let action: { to: string; label: string; guideId: string } | undefined;

  switch (n.kind) {
    case "bill_due":
      icon = BellRing;
      tone = "border-amber-500";
      text = t("notices.billDue", { bill: t(`bill.${n.billType}`), amount: money(n.amount), date: formatDayMonth(n.dueDate, language) });
      action = { to: "/bill", label: t("notices.payNow"), guideId: `notices.pay_${n.billType}` };
      break;
    case "received":
      icon = ArrowDownLeft;
      text =
        n.counterpartyId === "pension"
          ? t("notices.pension", { amount: money(n.amount) })
          : t("notices.received", { amount: money(n.amount), name: nameOf(n.counterpartyId) });
      break;
    case "sent":
      icon = n.ok ? ArrowUpRight : CircleX;
      if (!n.ok) tone = "border-help";
      text = t(n.ok ? "notices.sent" : "notices.sentFailed", { amount: money(n.amount), name: nameOf(n.counterpartyId) });
      break;
    case "bill_paid": {
      icon = n.ok ? ReceiptText : CircleX;
      if (!n.ok) tone = "border-help";
      const bill = n.billType ? t(`bill.${n.billType}`) : "";
      text = t(n.ok ? "notices.billPaid" : "notices.billFailed", { bill, amount: money(n.amount) });
      break;
    }
    case "helper_told":
      icon = MessageCircle;
      text = t(n.reason === "large_payment" ? "notices.helperLarge" : "notices.helperHelp", { name: nameOf(n.helperId) });
      break;
    case "safety_tip":
      icon = ShieldCheck;
      tone = "border-brand";
      text = t("notices.tipOtp");
      break;
  }
  const Icon = icon;

  return (
    <li className={`flex flex-col gap-2 rounded-2xl border-2 bg-white p-3 ${tone}`} data-guide-id={`notices.item_${n.kind}`}>
      <div className="flex gap-3">
        <span className="mt-0.5 flex h-[2.4rem] w-[2.4rem] shrink-0 items-center justify-center rounded-full bg-stone-100">
          <Icon aria-hidden size="1.3em" />
        </span>
        <div className="flex flex-1 flex-col">
          {isNew && <span className="self-start rounded-md bg-help px-2 text-[0.8rem] font-bold text-white">{t("notices.new")}</span>}
          <p className="text-[1rem] font-semibold">{text}</p>
          {n.kind !== "bill_due" && n.kind !== "safety_tip" && (
            <span className="text-[0.85rem] text-ink-soft">{formatDateTime(n.date, language)}</span>
          )}
        </div>
      </div>
      {action && (
        <Link
          to={action.to}
          data-guide-id={action.guideId}
          className="flex min-h-[56px] items-center justify-center rounded-xl bg-bill px-4 font-bold text-white"
        >
          {action.label}
        </Link>
      )}
    </li>
  );
}
