import { LoaderCircle, Mic, Square } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useVoice } from "../voice/useVoice";

// Push-to-talk only, never always-listening: tap to start, tap again to stop
// (it also stops by itself after 15 seconds).
export function MicButton() {
  const { t } = useTranslation();
  const { status, toggle, ask } = useVoice();

  // Development only: lets testers try the guide by typing, e.g. __khojAsk("check my balance").
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __khojAsk?: typeof ask }).__khojAsk = ask;
  }, [ask]);

  const listening = status === "listening";
  const thinking = status === "thinking";
  const label = listening ? t("voice.tapToStop") : thinking ? t("voice.thinking") : t("voice.micLabel");

  return (
    <button
      type="button"
      data-guide-id="global.mic"
      data-voice-status={status}
      aria-pressed={listening}
      onClick={() => void toggle()}
      disabled={thinking}
      className="-mt-8 flex flex-col items-center gap-1 font-semibold text-brand"
    >
      <span
        className={`relative flex h-[4.2rem] w-[4.2rem] items-center justify-center rounded-full text-white shadow-lg ring-4 ring-paper ${
          listening ? "bg-help" : "bg-brand"
        }`}
      >
        {listening && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-help opacity-40 motion-reduce:hidden" />}
        {listening ? (
          <Square aria-hidden size="1.6em" fill="currentColor" />
        ) : thinking ? (
          <LoaderCircle aria-hidden size="2em" className="animate-spin motion-reduce:animate-none" />
        ) : (
          <Mic aria-hidden size="2em" strokeWidth={2.25} />
        )}
      </span>
      <span className={`text-[0.8rem] leading-none ${listening ? "text-help" : ""}`}>{label}</span>
    </button>
  );
}
