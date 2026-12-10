import { CircleCheckBig, CircleX, House, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { PayResult } from "../api/bank";
import { formatDateTime, formatRupees } from "../lib/format";
import { usePrefs } from "../modes/PrefsContext";
import { ActionButton } from "./ActionButton";

/** Receipt after a payment. Success or failure is said in words and an icon, not only colour. */
export function Receipt({
  result,
  successTitle,
  counterparty,
  helperNote,
}: {
  result: PayResult;
  successTitle: string;
  counterparty: { label: string; value: string };
  /** "We told your helper" (mock). */
  helperNote?: string;
}) {
  const { t } = useTranslation();
  const { language, practice } = usePrefs();
  const navigate = useNavigate();
  const tx = result.transaction;
  const ok = tx.status === "success";

  const rows: [string, string][] = [
    [counterparty.label, counterparty.value],
    [t("receipt.amount"), formatRupees(tx.amount, language)],
    [t("receipt.date"), formatDateTime(tx.date, language)],
    [t("receipt.ref"), tx.id],
    [t("receipt.left"), formatRupees(result.balance, language)],
  ];

  return (
    <div className="flex flex-col gap-4">
      <div
        role="status"
        className={`flex flex-col items-center gap-2 rounded-2xl border-[3px] p-5 text-center ${ok ? "border-send bg-green-50 text-send" : "border-help bg-red-50 text-help"}`}
      >
        {ok ? <CircleCheckBig aria-hidden size="3.2em" /> : <CircleX aria-hidden size="3.2em" />}
        <p className="text-[1.5rem] font-bold">{ok ? successTitle : t("receipt.failed")}</p>
        {!ok && (
          <p className="text-[1rem] font-semibold text-ink">
            {tx.failReason === "insufficient_funds" && <>{t("receipt.failedInsufficient")} </>}
            {t("receipt.failedNoMoney")}
          </p>
        )}
      </div>

      <dl className="divide-y-2 divide-line rounded-2xl border-2 border-line bg-white">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col px-4 py-2">
            <dt className="text-[0.85rem] text-ink-soft">{k}</dt>
            <dd className="text-[1.1rem] font-bold [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>

      {helperNote && (
        <p className="flex items-start gap-2 rounded-2xl border-2 border-family bg-white p-3 font-semibold" data-guide-id="receipt.helper_note">
          <MessageCircle aria-hidden size="1.3em" className="mt-0.5 shrink-0 text-family" />
          {helperNote}
        </p>
      )}

      {practice && <p className="text-center font-semibold">{t("receipt.practiceNote")}</p>}

      <ActionButton label={t("common.doneHome")} icon={House} onClick={() => navigate("/")} guideId="receipt.done" />
    </div>
  );
}
