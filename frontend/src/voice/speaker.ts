// Text-to-speech behind one small interface. The app tries the server voice (Sarvam Bulbul,
// which has good Gujarati and Hindi), and falls back to the phone browser's own voice.
import type { LanguageCode } from "../i18n/languages";
import type { VoiceSpeed } from "../modes/PrefsContext";
import { playBase64, stopAudio } from "./audio";
import { fetchSpeech } from "./voiceApi";

export interface Speaker {
  /** Speaks the text. Resolves false if no voice is available for this language. */
  speak(text: string, lang: LanguageCode, speed: VoiceSpeed): Promise<boolean>;
  stop(): void;
}

const RATE: Record<VoiceSpeed, number> = { slow: 0.8, normal: 1 };

function findVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  return (
    voices.find((v) => norm(v.lang) === norm(lang)) ??
    voices.find((v) => norm(v.lang).startsWith(norm(lang).split("-")[0] + "-"))
  );
}

/** Voices load asynchronously in some browsers; wait briefly for them. */
function voicesReady(): Promise<void> {
  if (window.speechSynthesis.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1000);
  });
}

export const browserSpeaker: Speaker = {
  async speak(text, lang, speed) {
    if (!("speechSynthesis" in window)) return false;
    await voicesReady();
    const voice = findVoice(lang);
    if (!voice) return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = RATE[speed];
    window.speechSynthesis.speak(u);
    return true;
  },
  stop() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  },
};

// After the server says voice is unavailable, don't ask again for a while.
let serverDownUntil = 0;

export const serverSpeaker: Speaker = {
  async speak(text, lang, speed) {
    if (Date.now() < serverDownUntil) return false;
    const spoken = await fetchSpeech(text, lang, speed);
    if (!spoken) {
      serverDownUntil = Date.now() + 60_000;
      return false;
    }
    return playBase64(spoken.audio, spoken.audioMime);
  },
  stop: stopAudio,
};

/** The speaker the app uses: server voice first, then the phone's own voice. */
export const speaker: Speaker = {
  async speak(text, lang, speed) {
    serverSpeaker.stop();
    browserSpeaker.stop();
    return (await serverSpeaker.speak(text, lang, speed)) || browserSpeaker.speak(text, lang, speed);
  },
  stop() {
    serverSpeaker.stop();
    browserSpeaker.stop();
  },
};
