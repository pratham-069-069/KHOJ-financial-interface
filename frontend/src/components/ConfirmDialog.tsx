import { Check, TriangleAlert, Volume2, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSpeak } from "../voice/useSpeak";
import { ActionButton } from "./ActionButton";

interface Props {
  visual: ReactNode;
  line: string;
  /** Extra cautions (first-time payee, large amount). Shown above the buttons and read aloud. */
  warnings?: string[];
  yesLabel: string;
  noLabel: string;
  onYes: () => void;
  onNo: () => void;
}

/**
 * "Are you sure?" step before every payment. Name and amount are shown big and read aloud
 * (when voice is on), with a "Say again" button. Yes is always on top, No below.
 */
export function ConfirmDialog({ visual, line, warnings = [], yesLabel, noLabel, onYes, onNo }: Props) {
  const { t } = useTranslation();
  const { say, autoSay } = useSpeak();
  const spoken = [line, ...warnings].join(" ");

  useEffect(() => {
    autoSay(spoken);
  }, [spoken, autoSay]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-3 rounded-2xl border-[3px] border-brand bg-white px-4 py-5 text-center">
        {visual}
        <p className="text-[1.4rem] font-bold leading-snug" data-guide-id="confirm.line">
          {line}
        </p>
        <button
          type="button"
          onClick={() => void say(spoken)}
          data-guide-id="confirm.say_again"
          className="flex min-h-[56px] items-center gap-2 rounded-xl border-2 border-brand px-4 text-[0.95rem] font-semibold text-brand"
        >
          <Volume2 aria-hidden size="1.3em" />
          {t("voice.sayAgain")}
        </button>
      </div>

      {warnings.map((w) => (
        <p
          key={w}
          role="alert"
          className="flex gap-3 rounded-2xl border-[3px] border-amber-500 bg-amber-50 p-3 text-[1rem] font-semibold"
        >
          <TriangleAlert aria-hidden size="1.5em" className="shrink-0 text-amber-700" />
          {w}
        </p>
      ))}

      <ActionButton label={yesLabel} icon={Check} onClick={onYes} guideId="confirm.yes" />
      <ActionButton label={noLabel} icon={X} variant="secondary" onClick={onNo} guideId="confirm.no" />
    </div>
  );
}
