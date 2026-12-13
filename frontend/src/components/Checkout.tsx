import { House, WifiOff } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { bankApi, type PayRequest, type PayResult } from "../api/bank";
import { usePrefs } from "../modes/PrefsContext";
import { ActionButton } from "./ActionButton";
import { BackLink } from "./BackLink";
import { ConfirmDialog } from "./ConfirmDialog";
import { PinPad } from "./PinPad";
import { Receipt } from "./Receipt";

interface Props {
  request: PayRequest;
  visual: ReactNode;
  confirmLine: string;
  /** Cautions shown and read aloud on the confirm step. */
  warnings?: string[];
  /** Calm information shown under the buttons (family helper will be told). */
  note?: string;
  yesLabel: string;
  noLabel: string;
  /** Leave checkout and go back to the previous step of the flow. */
  onCancel: () => void;
  successTitle: string;
  counterparty: { label: string; value: string };
  /** Trusted family helper to tell (mock message) after a successful large payment. */
  helper?: { id: string; name: string };
}

type Step = "confirm" | "pin" | "receipt" | "error";

/** Shared end of every payment: Are you sure? → fake PIN → receipt. Only a person's tap can pay. */
export function Checkout(p: Props) {
  const { t } = useTranslation();
  const { practice } = usePrefs();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("confirm");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PayResult>();
  const [helperTold, setHelperTold] = useState(false);

  const pay = async () => {
    setBusy(true);
    try {
      const r = await bankApi.pay(practice, p.request);
      setResult(r);
      setStep("receipt");
      // Practice never messages anyone, even pretend.
      if (p.helper && !practice && r.transaction.status === "success") {
        setHelperTold(await bankApi.notifyHelper(p.helper.id, "large_payment").then(() => true, () => false));
      }
    } catch {
      setStep("error");
    } finally {
      setBusy(false);
    }
  };

  if (step === "receipt" && result) {
    const helperNote =
      p.helper && result.transaction.status === "success"
        ? practice ? t("receipt.helperPractice", { name: p.helper.name }) : helperTold ? t("receipt.helperTold", { name: p.helper.name }) : undefined
        : undefined;
    return <Receipt result={result} successTitle={p.successTitle} counterparty={p.counterparty} helperNote={helperNote} />;
  }

  if (step === "error") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border-2 border-line bg-white p-5 text-center">
        <WifiOff aria-hidden size="2.2em" className="text-help" />
        <p>{t("common.loadError")}</p>
        <ActionButton label={t("common.doneHome")} icon={House} onClick={() => navigate("/")} />
      </div>
    );
  }

  return (
    <div>
      <BackLink onBack={step === "pin" ? () => setStep("confirm") : p.onCancel} />
      {step === "confirm" ? (
        <ConfirmDialog
          visual={p.visual}
          line={p.confirmLine}
          warnings={p.warnings}
          note={p.note}
          yesLabel={p.yesLabel}
          noLabel={p.noLabel}
          onYes={() => setStep("pin")}
          onNo={p.onCancel}
        />
      ) : (
        <PinPad onPay={pay} busy={busy} />
      )}
    </div>
  );
}
