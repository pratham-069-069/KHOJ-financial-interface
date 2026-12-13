import { Check, Info, TriangleAlert, Volume2, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useSpeak } from "../voice/useSpeak";
import { ActionButton } from "./ActionButton";

interface Props {
  visual: ReactNode;
  line: string;
  /** Extra cautions (first-time payee, large amount). Shown above the buttons and read aloud. */
  warnings?: string[];
  /** Calm information (e.g. the family helper will be told). Read aloud, shown under the buttons. */
  note?: string;
  yesLabel: string;
  noLabel: string;
  onYes: () => void;
  onNo: () => void;
}

/**
 * "Are you sure?" step before every payment. Name and amount are shown big and read aloud
 * (when voice is on), with a "Say again" button. Yes is always on top, No below.
 */
export function ConfirmDialog({ visual, line, warnings = [], note, yesLabel, noLabel, onYes, onNo }: Props) {
  const { t } = useTranslation();
  const { say, autoSay } = useSpeak();
  const spoken = [line, ...warnings, ...(note ? [note] : [])].join(" ");

  useEffect(() => {
    autoSay(spoken);
  }, [spoken, autoSay]);

  // With warnings the card gets tighter, so Yes stays on screen on a small phone where possible.
  const tight = warnings.length > 0;

  return (
    <div className={`flex flex-col ${tight ? "gap-3" : "gap-4"}`}>
      <div
        className={`flex flex-col items-center rounded-2xl border-[3px] border-brand bg-white px-4 text-center ${tight ? "gap-2 py-3" : "gap-3 py-5"}`}
      >
        <div className={tight ? "flex items-center gap-3 text-left" : "contents"}>
          <div className={tight ? "shrink-0 [&>*]:!h-[3.6rem] [&>*]:!w-[3.6rem]" : "contents"}>{visual}</div>
          <p className={`${tight ? "text-[1.25rem]" : "text-[1.4rem]"} font-bold leading-snug`} data-guide-id="confirm.line">
            {line}
          </p>
        </div>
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

      {tight && (
        <div role="alert" className="flex flex-col gap-2 rounded-2xl border-[3px] border-amber-500 bg-amber-50 p-3" data-guide-id="confirm.warnings">
          {warnings.map((w) => (
            <p key={w} className="flex gap-2 text-[1rem] font-semibold leading-snug">
              <TriangleAlert aria-hidden size="1.3em" className="mt-0.5 shrink-0 text-amber-700" />
              {w}
            </p>
          ))}
        </div>
      )}

      <ActionButton label={yesLabel} icon={Check} onClick={onYes} guideId="confirm.yes" />
      <ActionButton label={noLabel} icon={X} variant="secondary" onClick={onNo} guideId="confirm.no" />

      {note && (
        <p className="flex gap-2 rounded-2xl border-2 border-line bg-white p-3 text-[1rem]" data-guide-id="confirm.note">
          <Info aria-hidden size="1.3em" className="mt-0.5 shrink-0 text-brand" />
          {note}
        </p>
      )}
    </div>
  );
}
