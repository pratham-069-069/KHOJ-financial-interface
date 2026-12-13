// Voice guide API. Privacy rules (CLAUDE.md §7): audio is never stored, transcripts are
// never logged, and a transcript that looks like a PIN/OTP is not even returned to the phone.
import express, { Router, type Request } from "express";
import { brainMode, think } from "../brain/index.js";
import { isScreen } from "../brain/safety.js";
import { REPLY_LANGS, type BrainContext, type BrainOutput, type ReplyLang } from "../brain/types.js";
import { store } from "../mock/store.js";
import { speechProvider } from "../speech/index.js";
import type { VoiceSpeed } from "../speech/SpeechProvider.js";

const MAX_AUDIO_BYTES = 3 * 1024 * 1024; // ~30 s of compressed speech
const MAX_SPEAK_CHARS = 600;

const langOf = (v: unknown): ReplyLang => (REPLY_LANGS.includes(v as ReplyLang) ? (v as ReplyLang) : "en-IN");
const speedOf = (v: unknown): VoiceSpeed => (v === "normal" ? "normal" : "slow");

function contextOf(lang: unknown, screen: unknown): BrainContext {
  return {
    lang: langOf(lang),
    screen: isScreen(screen) ? screen : "home",
    contacts: store.contacts("real").map(({ id, name, relation }) => ({ id, name, relation })),
  };
}

/** Speaks the reply if the speech provider is available; voice is optional, text always works. */
async function withAudio(out: BrainOutput, lang: ReplyLang, speed: VoiceSpeed) {
  const text = [out.confirm_text, out.reply_text].filter(Boolean).join(" ");
  const provider = speechProvider();
  if (!text || !provider.isConfigured()) return {};
  try {
    const spoken = await provider.speak(text, lang, speed);
    return { audio: spoken.audio.toString("base64"), audioMime: spoken.mimeType };
  } catch {
    return {};
  }
}

function publicResult(out: BrainOutput, heard: string) {
  const { discarded, ...rest } = out;
  // Never echo back what looked like a PIN/OTP.
  return { ...rest, discarded: discarded === true, heard: discarded ? undefined : heard };
}

function logTurn(req: Request, out: BrainOutput, startedAt: number) {
  // Only the intent and timing. Never the transcript (it may contain names or numbers).
  console.log(`[voice] ${req.path} intent=${out.intent}${out.discarded ? " (discarded)" : ""} ${Date.now() - startedAt}ms`);
}

export const voiceRouter = Router();

voiceRouter.get("/status", (_req, res) => {
  const provider = speechProvider();
  res.json({ speech: provider.isConfigured(), speechProvider: provider.id, brain: brainMode() });
});

/** One push-to-talk turn. Body: raw audio bytes. Query: lang, screen, speed. */
voiceRouter.post(
  "/",
  express.raw({ type: ["audio/*", "application/octet-stream"], limit: MAX_AUDIO_BYTES }),
  async (req, res) => {
    const startedAt = Date.now();
    const provider = speechProvider();
    if (!provider.isConfigured()) {
      res.status(503).json({ error: "voice_unavailable" });
      return;
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(400).json({ error: "no_audio" });
      return;
    }
    const ctx = contextOf(req.query.lang, req.query.screen);
    const speed = speedOf(req.query.speed);
    const mime = (req.headers["content-type"] ?? "audio/webm").split(";")[0];

    let heard: string;
    try {
      // No contact-name hints: tested 10 Dec, they made Sarvam hear "Pay the electricity bill" as
      // "Priya electricity bill". A hint that invents a payee is worse than a missed name.
      // The audio buffer is dropped after this call.
      heard = (await provider.transcribe(req.body, mime, ctx.lang)).text;
    } catch {
      res.status(502).json({ error: "speech_to_text_failed" });
      return;
    }
    if (!heard) {
      res.json({ error: "not_heard" });
      return;
    }

    const out = await think(heard, ctx);
    logTurn(req, out, startedAt);
    res.json({ ...publicResult(out, heard), ...(await withAudio(out, ctx.lang, speed)) });
  },
);

/** Same turn from typed text. Used for testing and as a typing fallback. Body: {text, lang, screen, speed}. */
voiceRouter.post("/text", express.json({ limit: "10kb" }), async (req, res) => {
  const startedAt = Date.now();
  const body = (req.body ?? {}) as Record<string, unknown>;
  const text = typeof body.text === "string" ? body.text.slice(0, 500).trim() : "";
  if (!text) {
    res.status(400).json({ error: "no_text" });
    return;
  }
  const ctx = contextOf(body.lang, body.screen);
  const out = await think(text, ctx);
  logTurn(req, out, startedAt);
  res.json({ ...publicResult(out, text), ...(await withAudio(out, ctx.lang, speedOf(body.speed))) });
});

/** Read-aloud for app text (e.g. the payment confirmation). Body: {text, lang, speed}. */
voiceRouter.post("/speak", express.json({ limit: "10kb" }), async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const text = typeof body.text === "string" ? body.text.slice(0, MAX_SPEAK_CHARS).trim() : "";
  const provider = speechProvider();
  if (!provider.isConfigured()) {
    res.status(503).json({ error: "voice_unavailable" });
    return;
  }
  if (!text) {
    res.status(400).json({ error: "no_text" });
    return;
  }
  try {
    const spoken = await provider.speak(text, langOf(body.lang), speedOf(body.speed));
    res.json({ audio: spoken.audio.toString("base64"), audioMime: spoken.mimeType });
  } catch {
    res.status(502).json({ error: "text_to_speech_failed" });
  }
});
