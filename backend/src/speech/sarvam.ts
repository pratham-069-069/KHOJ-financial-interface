// Sarvam AI: Saaras (speech-to-text) and Bulbul (text-to-speech).
// API details checked against docs.sarvam.ai on 10 Dec 2026.
import {
  SpeechNotConfiguredError,
  type SpeechProvider,
  type SpokenAudio,
  type Transcription,
  type VoiceSpeed,
} from "./SpeechProvider.js";

const BASE_URL = "https://api.sarvam.ai";
const TIMEOUT_MS = 15000;

const STT_MODEL = process.env.SARVAM_STT_MODEL || "saaras:v4";
const TTS_MODEL = process.env.SARVAM_TTS_MODEL || "bulbul:v3";
/** Must be a speaker of TTS_MODEL (names differ between Bulbul versions). Try voices with seniors. */
const TTS_SPEAKER = process.env.SARVAM_TTS_SPEAKER || "kavya";

/** Slower speech for seniors (CLAUDE.md §7). */
const PACE: Record<VoiceSpeed, number> = { slow: 0.85, normal: 1.0 };

const key = () => process.env.SARVAM_API_KEY ?? "";

async function sarvamFetch(path: string, init: RequestInit): Promise<unknown> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "api-subscription-key": key(), ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    // Error bodies hold no user audio or text, only Sarvam's code/message.
    const body = (await res.json().catch(() => ({}))) as { error?: { code?: string } };
    throw new Error(`Sarvam ${path} failed: ${res.status} ${body.error?.code ?? ""}`.trim());
  }
  return res.json();
}

const extFor = (mime: string) =>
  mime.includes("webm") ? "webm" : mime.includes("ogg") ? "ogg" : mime.includes("mp4") || mime.includes("m4a") ? "m4a" : mime.includes("wav") ? "wav" : "audio";

export const sarvamProvider: SpeechProvider = {
  id: "sarvam",

  isConfigured: () => key().length > 0,

  async transcribe(audio, mimeType, lang, keyterms = []): Promise<Transcription> {
    if (!key()) throw new SpeechNotConfiguredError("sarvam");
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio)], { type: mimeType }), `speech.${extFor(mimeType)}`);
    form.append("model", STT_MODEL);
    form.append("mode", "transcribe"); // keep the user's own language (not translate to English)
    form.append("language_code", lang);
    if (keyterms.length > 0 && STT_MODEL === "saaras:v4") {
      form.append("keyterms", JSON.stringify(keyterms.slice(0, 50)));
    }
    const data = (await sarvamFetch("/speech-to-text", { method: "POST", body: form })) as {
      transcript?: string;
      language_code?: string | null;
    };
    return { text: (data.transcript ?? "").trim(), language: data.language_code ?? undefined };
  },

  async speak(text, lang, speed): Promise<SpokenAudio> {
    if (!key()) throw new SpeechNotConfiguredError("sarvam");
    const data = (await sarvamFetch("/text-to-speech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: text.slice(0, 2500),
        language_code: lang,
        model: TTS_MODEL,
        speaker: TTS_SPEAKER,
        pace: PACE[speed],
        output_audio_codec: "mp3",
      }),
    })) as { audios?: string[] };
    if (!data.audios?.length) throw new Error("Sarvam text-to-speech returned no audio");
    return { audio: Buffer.from(data.audios.join(""), "base64"), mimeType: "audio/mpeg" };
  },
};
