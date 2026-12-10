// Single registry of supported languages.
// To add a language: add locales/<code>.json, add one entry here,
// check voice availability, get a native speaker to review, test with seniors.

export type SpeechProviderId = "sarvam" | "bhashini";

export interface Language {
  /** BCP-47 code; the same code flows to STT, the brain prompt and TTS. */
  code: string;
  /** Name written in its own script, shown on the language picker. */
  label: string;
  /** Short English name, for the team and for logs. */
  englishName: string;
  sttProvider: SpeechProviderId;
  ttsProvider: SpeechProviderId;
  /** TTS speaker id; chosen when the voice pipeline is built (14 Dec). */
  ttsVoice: string;
}

export const LANGUAGES = [
  { code: "gu-IN", label: "ગુજરાતી", englishName: "Gujarati", sttProvider: "sarvam", ttsProvider: "sarvam", ttsVoice: "" },
  { code: "hi-IN", label: "हिन्दी", englishName: "Hindi", sttProvider: "sarvam", ttsProvider: "sarvam", ttsVoice: "" },
  { code: "en-IN", label: "English", englishName: "English", sttProvider: "sarvam", ttsProvider: "sarvam", ttsVoice: "" },
] as const satisfies readonly Language[];

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: LanguageCode = "en-IN";

export const isLanguageCode = (v: unknown): v is LanguageCode =>
  LANGUAGES.some((l) => l.code === v);
