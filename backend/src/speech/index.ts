import { bhashiniProvider } from "./bhashini.js";
import { sarvamProvider } from "./sarvam.js";
import type { SpeechProvider } from "./SpeechProvider.js";

const PROVIDERS: Record<string, SpeechProvider> = {
  sarvam: sarvamProvider,
  bhashini: bhashiniProvider,
};

/** The provider chosen by SPEECH_PROVIDER (default: sarvam). */
export function speechProvider(): SpeechProvider {
  return PROVIDERS[process.env.SPEECH_PROVIDER ?? "sarvam"] ?? sarvamProvider;
}
