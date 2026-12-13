import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { usePrefs } from "../modes/PrefsContext";
import { playBase64 } from "./audio";
import { useCaption } from "./CaptionContext";
import { performGuideAction, screenFromPath } from "./guideActions";
import { MicBlockedError, startRecording, type Recording } from "./recorder";
import { speaker } from "./speaker";
import { toWav } from "./wav";
import { sendSpeech, sendText, speechAvailable, type VoiceReply, type VoiceResult } from "./voiceApi";

export type VoiceStatus = "idle" | "listening" | "thinking";

/** Audio shorter than this is almost certainly an accidental tap. */
const MIN_AUDIO_BYTES = 1500;

/**
 * One push-to-talk turn: tap → listen → tap → think → show + speak reply → guide action.
 * The app stays fully usable without voice: every failure ends in a plain caption.
 */
export function useVoice() {
  const { t } = useTranslation();
  const { language, voiceSpeed } = usePrefs();
  const { showCaption } = useCaption();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const recording = useRef<Recording | null>(null);
  const last = useRef<{ reply: VoiceReply; text: string } | null>(null);

  const ctx = { lang: language, screen: screenFromPath(pathname), speed: voiceSpeed };

  const play = useCallback(
    async (reply: VoiceReply, text: string) => {
      if (reply.audio && reply.audioMime && (await playBase64(reply.audio, reply.audioMime))) return;
      await speaker.speak(text, language, voiceSpeed);
    },
    [language, voiceSpeed],
  );

  const handle = useCallback(
    (result: VoiceResult) => {
      if (!result.ok) {
        const key =
          result.error === "not_heard" ? "voice.notHeard" : result.error === "voice_unavailable" ? "voice.unavailableNow" : "voice.failed";
        showCaption(t(key));
        return;
      }
      const reply = result.reply;
      if (reply.intent === "repeat" && last.current) {
        const prev = last.current;
        showCaption(prev.text, { replay: () => void play(prev.reply, prev.text) });
        void play(prev.reply, prev.text);
        return;
      }
      const text = [reply.confirm_text, reply.reply_text].filter(Boolean).join(" ");
      last.current = { reply, text };
      showCaption(text, { heard: reply.heard, replay: () => void play(reply, text) });
      void play(reply, text);
      performGuideAction(reply.action, navigate);
    },
    [navigate, play, showCaption, t],
  );

  const finish = useCallback(async () => {
    const rec = recording.current;
    if (!rec) return;
    recording.current = null;
    setStatus("thinking");
    const audio = await rec.stop();
    if (audio.size < MIN_AUDIO_BYTES) {
      setStatus("idle");
      showCaption(t("voice.notHeard"));
      return;
    }
    const result = await sendSpeech(await toWav(audio), ctx);
    setStatus("idle");
    handle(result);
    // ctx is rebuilt every render from prefs + route; that is what we want here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle, showCaption, t, language, voiceSpeed, pathname]);

  // The auto-stop timer must call the newest `finish`.
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const toggle = useCallback(async () => {
    if (status === "thinking") return;
    if (recording.current) {
      await finishRef.current();
      return;
    }
    speaker.stop();
    // Don't ask someone to speak if nobody can listen.
    setStatus("thinking");
    if (!(await speechAvailable())) {
      setStatus("idle");
      showCaption(t("voice.unavailableNow"));
      return;
    }
    setStatus("listening");
    try {
      recording.current = await startRecording(() => void finishRef.current());
    } catch (e) {
      setStatus("idle");
      showCaption(e instanceof MicBlockedError ? t("voice.micBlocked") : t("voice.failed"));
    }
  }, [status, showCaption, t]);

  /** Same turn from typed text (used for testing in development). */
  const ask = useCallback(
    async (text: string) => {
      setStatus("thinking");
      const result = await sendText(text, ctx);
      setStatus("idle");
      handle(result);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [handle, language, voiceSpeed, pathname],
  );

  // Never leave the microphone open if the button goes away.
  useEffect(() => () => recording.current?.cancel(), []);

  return { status, toggle, ask };
}
