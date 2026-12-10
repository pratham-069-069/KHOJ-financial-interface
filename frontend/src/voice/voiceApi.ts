// Calls to our backend's voice routes. API keys stay on the backend.
import type { LanguageCode } from "../i18n/languages";
import type { VoiceSpeed } from "../modes/PrefsContext";

export interface GuideAction {
  type: "navigate" | "highlight" | "none";
  target?: string;
  /** With navigate: a button to point at on the new screen. */
  highlight?: string;
}

export interface VoiceReply {
  intent: string;
  slots: { contact?: string; amount?: number; bill?: string };
  confirm_text: string;
  reply_text: string;
  action: GuideAction;
  /** What the guide heard. Missing when it looked like a PIN/OTP and was thrown away. */
  heard?: string;
  discarded: boolean;
  /** Base64 audio of confirm_text + reply_text, when server speech is available. */
  audio?: string;
  audioMime?: string;
}

export type VoiceResult =
  | { ok: true; reply: VoiceReply }
  | { ok: false; error: "voice_unavailable" | "not_heard" | "failed" };

async function toResult(res: Response): Promise<VoiceResult> {
  const data = (await res.json().catch(() => ({}))) as Partial<VoiceReply> & { error?: string };
  if (data.error === "voice_unavailable" || res.status === 503) return { ok: false, error: "voice_unavailable" };
  if (data.error === "not_heard") return { ok: false, error: "not_heard" };
  if (!res.ok || data.error || !data.intent) return { ok: false, error: "failed" };
  return { ok: true, reply: data as VoiceReply };
}

let statusCache: { speech: boolean; at: number } | null = null;

/** Whether the server can do speech-to-text right now (cached for 30 s). */
export async function speechAvailable(): Promise<boolean> {
  if (statusCache && Date.now() - statusCache.at < 30_000) return statusCache.speech;
  try {
    const res = await fetch("/api/voice/status");
    const data = (await res.json()) as { speech?: boolean };
    statusCache = { speech: res.ok && data.speech === true, at: Date.now() };
  } catch {
    statusCache = { speech: false, at: Date.now() };
  }
  return statusCache.speech;
}

interface TurnContext {
  lang: LanguageCode;
  screen: string;
  speed: VoiceSpeed;
}

export async function sendSpeech(audio: Blob, ctx: TurnContext): Promise<VoiceResult> {
  const q = new URLSearchParams({ lang: ctx.lang, screen: ctx.screen, speed: ctx.speed });
  try {
    const res = await fetch(`/api/voice?${q}`, {
      method: "POST",
      headers: { "Content-Type": audio.type.split(";")[0] || "audio/webm" },
      body: audio,
    });
    return toResult(res);
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** Same turn from typed text (testing, and a fallback when the mic can't be used). */
export async function sendText(text: string, ctx: TurnContext): Promise<VoiceResult> {
  try {
    const res = await fetch("/api/voice/text", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, ...ctx }),
    });
    return toResult(res);
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** Server text-to-speech. Resolves null when unavailable (caller falls back). */
export async function fetchSpeech(text: string, lang: LanguageCode, speed: VoiceSpeed): Promise<{ audio: string; audioMime: string } | null> {
  try {
    const res = await fetch("/api/voice/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang, speed }),
    });
    if (!res.ok) return null;
    return (await res.json()) as { audio: string; audioMime: string };
  } catch {
    return null;
  }
}
