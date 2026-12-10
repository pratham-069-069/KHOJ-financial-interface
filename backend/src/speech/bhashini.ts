// Bhashini (Govt of India) fallback provider.
// NOT IMPLEMENTED YET: Bhashini's ULCA pipeline needs a registered userID + API key and a
// pipeline-config call before each task. Until then this provider reports "not configured",
// so choosing SPEECH_PROVIDER=bhashini turns voice off cleanly instead of failing.
import { SpeechNotConfiguredError, type SpeechProvider } from "./SpeechProvider.js";

export const bhashiniProvider: SpeechProvider = {
  id: "bhashini",
  isConfigured: () => false,
  async transcribe() {
    throw new SpeechNotConfiguredError("bhashini");
  },
  async speak() {
    throw new SpeechNotConfiguredError("bhashini");
  },
};
