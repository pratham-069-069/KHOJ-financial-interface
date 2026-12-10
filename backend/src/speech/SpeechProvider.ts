// Speech-to-text and text-to-speech behind one interface, so Sarvam and Bhashini
// are interchangeable (CLAUDE.md §8). Language codes are BCP-47, e.g. "gu-IN".

export type VoiceSpeed = "slow" | "normal";

export interface Transcription {
  text: string;
  /** Language the provider detected, if it reports one. */
  language?: string;
}

export interface SpokenAudio {
  audio: Buffer;
  mimeType: string;
}

export interface SpeechProvider {
  readonly id: string;
  /** False when keys are missing; callers then skip voice and the app works without it. */
  isConfigured(): boolean;
  /**
   * @param keyterms words to help recognition, e.g. contact names. Never put sensitive data here.
   */
  transcribe(audio: Buffer, mimeType: string, lang: string, keyterms?: string[]): Promise<Transcription>;
  speak(text: string, lang: string, speed: VoiceSpeed): Promise<SpokenAudio>;
}

export class SpeechNotConfiguredError extends Error {
  constructor(provider: string) {
    super(`${provider} speech provider is not configured`);
  }
}
