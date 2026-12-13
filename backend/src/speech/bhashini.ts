// Bhashini (Govt of India, free for proof-of-concept use): fallback speech provider.
// Two steps per task, as in the Bhashini docs (dibd-bhashini.gitbook.io/bhashini-apis, read 13 Dec 2026):
//   1. Pipeline config call (userID + ulcaApiKey) → serviceId, callback URL and an inference key.
//   2. Pipeline compute call to the callback URL with that key.
// The config answer is cached per task and language for an hour.
//
// NOT TESTED against the live service: it needs a Bhashini account (approved by the DIBD team at
// https://dashboard.bhashini.co.in/user/register). Without BHASHINI_USER_ID / BHASHINI_API_KEY it
// reports "not configured" and the app simply uses Sarvam (or no voice).
import {
  SpeechNotConfiguredError,
  type SpeechProvider,
  type SpokenAudio,
  type Transcription,
  type VoiceSpeed,
} from "./SpeechProvider.js";

const CONFIG_URL = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline";
/** The public MeitY pipeline; override if your Bhashini account uses another. */
const PIPELINE_ID = process.env.BHASHINI_PIPELINE_ID || "64392f96daac500b55c543cd";
const TIMEOUT_MS = 15000;
const CACHE_MS = 60 * 60 * 1000;
const SPEED: Record<VoiceSpeed, number> = { slow: 0.85, normal: 1.0 };

const userId = () => process.env.BHASHINI_USER_ID ?? "";
const apiKey = () => process.env.BHASHINI_API_KEY ?? "";

type Task = "asr" | "tts";

interface PipelineTarget {
  serviceId: string;
  callbackUrl: string;
  authName: string;
  authValue: string;
  expires: number;
}

const cache = new Map<string, PipelineTarget>();

/** "gu-IN" → "gu" (Bhashini uses ISO 639 codes). */
const isoLang = (lang: string) => lang.split("-")[0].toLowerCase();

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`Bhashini ${res.status}`); // never include keys or user text
  return (await res.json()) as Record<string, unknown>;
}

async function target(task: Task, lang: string): Promise<PipelineTarget> {
  const cacheKey = `${task}:${lang}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > Date.now()) return hit;

  const data = await postJson(
    CONFIG_URL,
    { userID: userId(), ulcaApiKey: apiKey() },
    {
      pipelineTasks: [{ taskType: task, config: { language: { sourceLanguage: lang } } }],
      pipelineRequestConfig: { pipelineId: PIPELINE_ID },
    },
  );
  const configs = data.pipelineResponseConfig as { taskType: string; config: { serviceId: string }[] }[] | undefined;
  const endpoint = data.pipelineInferenceAPIEndPoint as
    | { callbackUrl: string; inferenceApiKey: { name: string; value: string } }
    | undefined;
  const serviceId = configs?.find((c) => c.taskType === task)?.config?.[0]?.serviceId;
  if (!serviceId || !endpoint?.callbackUrl || !endpoint.inferenceApiKey?.value) {
    throw new Error(`Bhashini has no ${task} service for ${lang}`);
  }
  const t: PipelineTarget = {
    serviceId,
    callbackUrl: endpoint.callbackUrl,
    authName: endpoint.inferenceApiKey.name || "Authorization",
    authValue: endpoint.inferenceApiKey.value,
    expires: Date.now() + CACHE_MS,
  };
  cache.set(cacheKey, t);
  return t;
}

/** Bhashini lists wav, flac and mp3. The phone sends 16 kHz WAV (see frontend/src/voice/wav.ts). */
function audioFormat(mimeType: string): string {
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("flac")) return "flac";
  if (mimeType.includes("mpeg") || mimeType.includes("mp3")) return "mp3";
  if (mimeType.includes("ogg")) return "ogg";
  return "webm";
}

export const bhashiniProvider: SpeechProvider = {
  id: "bhashini",
  isConfigured: () => userId() !== "" && apiKey() !== "",

  async transcribe(audio: Buffer, mimeType: string, lang: string): Promise<Transcription> {
    if (!this.isConfigured()) throw new SpeechNotConfiguredError("bhashini");
    const l = isoLang(lang);
    const t = await target("asr", l);
    const data = await postJson(
      t.callbackUrl,
      { [t.authName]: t.authValue },
      {
        pipelineTasks: [
          {
            taskType: "asr",
            config: { language: { sourceLanguage: l }, serviceId: t.serviceId, audioFormat: audioFormat(mimeType), samplingRate: 16000 },
          },
        ],
        inputData: { audio: [{ audioContent: audio.toString("base64") }] },
      },
    );
    const out = data.pipelineResponse as { output?: { source?: string }[] }[] | undefined;
    return { text: (out?.[0]?.output?.[0]?.source ?? "").trim(), language: lang };
  },

  async speak(text: string, lang: string, speed: VoiceSpeed): Promise<SpokenAudio> {
    if (!this.isConfigured()) throw new SpeechNotConfiguredError("bhashini");
    const l = isoLang(lang);
    const t = await target("tts", l);
    const data = await postJson(
      t.callbackUrl,
      { [t.authName]: t.authValue },
      {
        pipelineTasks: [
          {
            taskType: "tts",
            config: { language: { sourceLanguage: l }, serviceId: t.serviceId, gender: "female", speed: SPEED[speed], samplingRate: 22050 },
          },
        ],
        inputData: { input: [{ source: text.slice(0, 1000) }] },
      },
    );
    const out = data.pipelineResponse as { audio?: { audioContent?: string }[] }[] | undefined;
    const b64 = out?.[0]?.audio?.[0]?.audioContent;
    if (!b64) throw new Error("Bhashini returned no audio");
    return { audio: Buffer.from(b64, "base64"), mimeType: "audio/wav" };
  },
};
