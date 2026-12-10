import { CircleCheckBig, GraduationCap, HeartHandshake, Play, ReceiptText, RotateCcw, Square, Wallet } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { bankApi } from "../api/bank";
import { ActionButton } from "../components/ActionButton";
import { BackLink } from "../components/BackLink";
import { BigButton } from "../components/BigButton";
import { formatRupees } from "../lib/format";
import { useAsync } from "../lib/useAsync";
import { usePrefs } from "../modes/PrefsContext";

/**
 * Practice mode home: explains play money, offers the same tasks used in testing with
 * seniors, and lets the user start over or stop. Research: fear of losing money.
 */
export function Practice() {
  const { t } = useTranslation();
  const { practice, setPractice, language } = usePrefs();
  const navigate = useNavigate();
  const [resetTo, setResetTo] = useState<number>();
  const account = useAsync(() => bankApi.account(true), [resetTo]);

  const reset = async () => {
    try {
      setResetTo((await bankApi.resetPractice()).balance);
    } catch {
      // Nothing changes; the balance shown stays as it was.
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <BackLink />
      <h1 className="flex items-center gap-2 text-[1.3rem] font-bold">
        <GraduationCap aria-hidden size="1.2em" />
        {t("practice.title")}
      </h1>
      <p className="text-[1.05rem]">{t("practice.intro")}</p>

      {!practice ? (
        <ActionButton label={t("practice.start")} icon={Play} onClick={() => setPractice(true)} guideId="practice.start" />
      ) : (
        <>
          {account.data && (
            <p className="rounded-2xl border-[3px] border-yellow-600 bg-practice px-4 py-3 text-center text-[1.2rem] font-bold">
              {t("practice.playMoney", { amount: formatRupees(account.data.balance, language) })}
            </p>
          )}

          <h2 className="text-[1.1rem] font-bold">{t("practice.tasksTitle")}</h2>
          <div className="flex flex-col gap-3">
            <BigButton to="/family" label={t("practice.taskSend")} icon={HeartHandshake} tone="family" guideId="practice.task_send" />
            <BigButton to="/balance" label={t("practice.taskBalance")} icon={Wallet} tone="balance" guideId="practice.task_balance" />
            <BigButton to="/bill" label={t("practice.taskBill")} icon={ReceiptText} tone="bill" guideId="practice.task_bill" />
          </div>

          <div className="mt-2 flex flex-col gap-3">
            <ActionButton label={t("practice.reset")} icon={RotateCcw} variant="secondary" onClick={() => void reset()} guideId="practice.reset" />
            {resetTo !== undefined && (
              <p role="status" className="flex items-center gap-2 font-semibold text-send">
                <CircleCheckBig aria-hidden size="1.2em" className="shrink-0" />
                {t("practice.resetDone", { amount: formatRupees(resetTo, language) })}
              </p>
            )}
            <ActionButton
              label={t("practice.stop")}
              icon={Square}
              variant="secondary"
              onClick={() => {
                setPractice(false);
                navigate("/");
              }}
              guideId="practice.stop"
            />
          </div>
        </>
      )}
    </div>
  );
}
