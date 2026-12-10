import { Volume2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCaption } from "../voice/CaptionContext";

export function Caption() {
  const { t } = useTranslation();
  const { caption, clearCaption } = useCaption();
  if (!caption) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-3 mb-2 flex items-start gap-3 rounded-2xl border-2 border-brand bg-white p-3 shadow-lg"
    >
      <div className="flex flex-1 flex-col gap-1">
        {caption.heard && (
          <p className="text-[0.85rem] text-ink-soft" data-guide-id="caption.heard">
            {t("voice.youSaid", { text: caption.heard })}
          </p>
        )}
        <p className="text-[1.1rem] font-medium" data-guide-id="caption.text">
          {caption.text}
        </p>
        {caption.replay && (
          <button
            type="button"
            onClick={caption.replay}
            className="mt-1 flex min-h-[48px] items-center gap-2 self-start rounded-xl border-2 border-brand px-3 text-[0.9rem] font-semibold text-brand"
          >
            <Volume2 aria-hidden size="1.2em" />
            {t("voice.sayAgain")}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={clearCaption}
        aria-label={t("common.close")}
        className="flex min-h-14 min-w-14 items-center justify-center rounded-xl bg-stone-100"
      >
        <X aria-hidden size="1.4em" />
      </button>
    </div>
  );
}
