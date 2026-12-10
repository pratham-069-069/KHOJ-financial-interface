import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { usePrefs } from "../modes/PrefsContext";
import { useCaption } from "./CaptionContext";
import { speaker } from "./speaker";

/**
 * `autoSay` speaks only when the user has voice turned on, and stays quiet on failure.
 * `say` is for an explicit button press (e.g. "Say again"): it always tries, and if this
 * phone has no voice for the language it says so in a caption.
 * Speech stops when the screen using this hook goes away.
 */
export function useSpeak() {
  const { t } = useTranslation();
  const { voiceOn, voiceSpeed, language } = usePrefs();
  const { showCaption } = useCaption();

  useEffect(() => () => speaker.stop(), []);

  const say = useCallback(
    async (text: string) => {
      const ok = await speaker.speak(text, language, voiceSpeed);
      if (!ok) showCaption(t("voice.unavailable"));
    },
    [language, voiceSpeed, showCaption, t],
  );

  const autoSay = useCallback(
    (text: string) => {
      if (voiceOn) void speaker.speak(text, language, voiceSpeed);
    },
    [voiceOn, language, voiceSpeed],
  );

  return { say, autoSay };
}
