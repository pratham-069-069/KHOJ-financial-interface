import { ArrowDownLeft, ArrowUpRight, CircleCheckBig, CircleX } from "lucide-react";
import { useTranslation } from "react-i18next";
import { bankApi, type Contact, type Transaction } from "../api/bank";
import { BackLink } from "../components/BackLink";
import { LoadState } from "../components/LoadState";
import { BILL_ICON } from "../lib/bills";
import { contactName } from "../lib/contacts";
import { formatDateTime, formatRupees } from "../lib/format";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

/** Passbook-style list. Every entry says in words: in/out, who, how much, success/failed. */
export function History() {
  const { t } = useTranslation();
  const { practice } = usePrefs();
  const txs = useAsync(() => bankApi.transactions(practice), [practice]);
  const contacts = useAsync(() => bankApi.contacts(practice), [practice]);

  return (
    <div>
      <BackLink />
      <h1 className="mb-4 text-[1.3rem] font-bold">{t("history.title")}</h1>
      <LoadState states={[txs, contacts]}>
        {() =>
          txs.data!.length === 0 ? (
            <p className="rounded-2xl border-2 border-line bg-white p-5 text-center">{t("history.empty")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {txs.data!.map((tx) => (
                <Entry key={tx.id} tx={tx} contacts={contacts.data!} />
              ))}
            </ul>
          )
        }
      </LoadState>
    </div>
  );
}

function Entry({ tx, contacts }: { tx: Transaction; contacts: Contact[] }) {
  const { t } = useTranslation();
  const { language } = usePrefs();

  const contact = contacts.find((c) => c.id === tx.counterpartyId);
  const who = contact ? contactName(contact, language) : "";
  const isIn = tx.kind === "received";
  const ok = tx.status === "success";

  const title =
    tx.kind === "bill" ? t("history.billPaid", { bill: t(`bill.${tx.billType!}`) })
    : tx.counterpartyId === "pension" ? t("history.pension")
    : isIn ? t("history.receivedFrom", { name: who })
    : t("history.sentTo", { name: who });

  const Icon = tx.kind === "bill" ? BILL_ICON[tx.billType!] : isIn ? ArrowDownLeft : ArrowUpRight;

  return (
    <li className={`flex gap-3 rounded-2xl border-2 bg-white p-3 ${ok ? "border-line" : "border-help"}`}>
      <span className={`mt-1 flex h-[2.4rem] w-[2.4rem] shrink-0 items-center justify-center rounded-full ${isIn ? "bg-green-100 text-send" : "bg-stone-100 text-ink"}`}>
        <Icon aria-hidden size="1.3em" />
      </span>
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-[1.05rem] font-bold">{title}</span>
          <span className={`text-[1.15rem] font-bold ${isIn && ok ? "text-send" : "text-ink"}`}>
            {isIn ? "+" : "−"} {formatRupees(tx.amount, language)}
          </span>
        </div>
        <span className="text-[0.85rem] text-ink-soft">
          {isIn ? t("history.moneyIn") : t("history.moneyOut")} · {formatDateTime(tx.date, language)}
        </span>
        <span className={`mt-1 flex items-center gap-1 text-[0.9rem] font-bold ${ok ? "text-send" : "text-help"}`}>
          {ok ? <CircleCheckBig aria-hidden size="1.1em" /> : <CircleX aria-hidden size="1.1em" />}
          {ok ? t("history.success") : t("history.failed")}
        </span>
      </div>
    </li>
  );
}
