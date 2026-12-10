import { Info, Lock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionButton } from "./ActionButton";
import { Keypad } from "./Keypad";

const PIN_LENGTH = 4;

/**
 * Fake PIN screen. Any 4 digits work. The PIN never leaves this component:
 * it is not sent to the backend, stored, or logged, and is cleared on Pay.
 */
export function PinPad({ onPay, busy }: { onPay: () => void; busy: boolean }) {
  const { t } = useTranslation();
  const [pin, setPin] = useState("");

  const pay = () => {
    setPin("");
    onPay();
  };

  return (
    // Kept compact so the whole keypad fits above the bottom bar on a small phone in Simple mode.
    <div className="flex flex-col gap-2">
      <h1 className="flex items-center gap-2 text-[1.2rem] font-bold leading-tight">
        <Lock aria-hidden size="1.1em" />
        {t("pin.title")}
      </h1>
      <p className="flex gap-2 rounded-xl border-2 border-amber-300 bg-amber-50 px-2 py-1 text-[0.8rem] leading-snug">
        <Info aria-hidden size="1.2em" className="mt-0.5 shrink-0 text-amber-700" />
        {t("pin.demoNote")}
      </p>
      <div className="flex justify-center gap-4 py-1" role="status" aria-label={t("pin.entered", { count: pin.length })}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`h-[1.3rem] w-[1.3rem] rounded-full border-[3px] border-ink ${i < pin.length ? "bg-ink" : "bg-white"}`}
          />
        ))}
      </div>
      <ActionButton
        label={busy ? t("pin.paying") : t("pin.pay")}
        onClick={pay}
        disabled={busy || pin.length < PIN_LENGTH}
        guideId="pin.pay"
      />
      <Keypad
        guidePrefix="pin"
        onDigit={(d) => setPin((p) => (p.length < PIN_LENGTH ? p + d : p))}
        onDelete={() => setPin((p) => p.slice(0, -1))}
      />
    </div>
  );
}
