import { CircleCheckBig } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { bankApi, type Bill } from "../api/bank";
import { BackLink } from "../components/BackLink";
import { Checkout } from "../components/Checkout";
import { LoadState } from "../components/LoadState";
import { BILL_COLOR, BILL_ICON } from "../lib/bills";
import { formatDayMonth, formatRupees } from "../lib/format";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

/** Pay bill: four big bill icons → amount is fixed by the bill → checkout. */
export function PayBill() {
  const { t } = useTranslation();
  const { language, practice } = usePrefs();
  const bills = useAsync(() => bankApi.bills(practice), [practice]);
  const [bill, setBill] = useState<Bill>();

  return (
    <LoadState states={[bills]}>
      {() => {
        if (bill) {
          const Icon = BILL_ICON[bill.type];
          const billName = t(`bill.${bill.type}`);
          return (
            <Checkout
              request={{ kind: "bill", billId: bill.id }}
              visual={
                <span className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full text-white" style={{ backgroundColor: BILL_COLOR[bill.type] }}>
                  <Icon aria-hidden size="2.2em" />
                </span>
              }
              confirmLine={t("bill.confirmLine", { bill: billName, amount: formatRupees(bill.amount, language) })}
              yesLabel={t("bill.yes")}
              noLabel={t("bill.no")}
              onCancel={() => setBill(undefined)}
              successTitle={t("receipt.billPaid")}
              counterparty={{ label: t("receipt.bill"), value: billName }}
            />
          );
        }

        return (
          <div>
            <BackLink />
            <h1 className="mb-4 text-[1.3rem] font-bold">{t("bill.choose")}</h1>
            <div className="flex flex-col gap-3">
              {bills.data!.map((b) => {
                const Icon = BILL_ICON[b.type];
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={b.paid}
                    onClick={() => setBill(b)}
                    data-guide-id={`pay_bill.${b.type}`}
                    className="flex min-h-14 items-center gap-3 rounded-2xl border-[3px] border-line bg-white px-3 py-2 text-left active:scale-[0.98] transition-transform disabled:bg-stone-100"
                  >
                    <span className="flex h-[2.6rem] w-[2.6rem] shrink-0 items-center justify-center rounded-full text-white" style={{ backgroundColor: BILL_COLOR[b.type] }}>
                      <Icon aria-hidden size="1.4em" />
                    </span>
                    <span className="flex flex-1 flex-col leading-tight">
                      <span className="text-[1.1rem] font-bold">{t(`bill.${b.type}`)}</span>
                      {!b.paid && (
                        <span className="text-[0.8rem] text-ink-soft">{t("bill.due", { date: formatDayMonth(b.dueDate, language) })}</span>
                      )}
                    </span>
                    {b.paid ? (
                      <span className="flex items-center gap-1 font-bold text-send">
                        <CircleCheckBig aria-hidden size="1.1em" />
                        {t("bill.paid")}
                      </span>
                    ) : (
                      <span className="text-[1.15rem] font-bold">{formatRupees(b.amount, language)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }}
    </LoadState>
  );
}
