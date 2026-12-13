import { bhashiniProvider } from "./bhashini.js";
import { sarvamProvider } from "./sarvam.js";
import type { SpeechProvider } from "./SpeechProvider.js";

const PROVIDERS: Record<string, SpeechProvider> = {
  sarvam: sarvamProvider,
  bhashini: bhashiniProvider,
};

/**
 * The provider chosen by SPEECH_PROVIDER (default sarvam), with the other one as an automatic
 * fallback when it is configured: if the main one fails (down, out of credit, slow), the
 * same request is tried once on the other (CLAUDE.md §4: "Fallback speech provider: Bhashini").
 */
export function speechProvider(): SpeechProvider {
  const mainId = process.env.SPEECH_PROVIDER?.trim() === "bhashini" ? "bhashini" : "sarvam";
  const main = PROVIDERS[mainId];
  const backup = PROVIDERS[mainId === "sarvam" ? "bhashini" : "sarvam"];
  const chain = [main, backup].filter((p) => p.isConfigured());

  async function firstThatWorks<T>(run: (p: SpeechProvider) => Promise<T>): Promise<T> {
    let lastError: unknown = new Error("no speech provider configured");
    for (const p of chain) {
      try {
        return await run(p);
      } catch (e) {
        lastError = e;
        if (chain.length > 1) console.warn(`[speech] ${p.id} failed, trying the next provider`);
      }
    }
    throw lastError;
  }

  return {
    id: chain.map((p) => p.id).join("+") || main.id,
    isConfigured: () => chain.length > 0,
    transcribe: (audio, mimeType, lang, keyterms) => firstThatWorks((p) => p.transcribe(audio, mimeType, lang, keyterms)),
    speak: (text, lang, speed) => firstThatWorks((p) => p.speak(text, lang, speed)),
  };
}
