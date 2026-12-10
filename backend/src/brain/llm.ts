// Optional language-model classifier. Provider is chosen by env vars (CLAUDE.md §4):
//   LLM_PROVIDER=sarvam            → Sarvam chat completions (uses LLM_API_KEY or SARVAM_API_KEY)
//   LLM_PROVIDER=openai-compatible → any OpenAI-style /chat/completions at LLM_BASE_URL
//   unset / anything else          → no model; the keyword rules are used.
// The model ONLY classifies (intent + slots). It never writes what the senior hears.
import { BILL_TYPES, INTENTS, type BrainContext } from "./types.js";

const TIMEOUT_MS = 8000;

interface LlmConfig {
  url: string;
  model: string;
  headers: Record<string, string>;
}

function config(): LlmConfig | null {
  const provider = process.env.LLM_PROVIDER?.trim();
  if (provider === "sarvam") {
    const key = process.env.LLM_API_KEY || process.env.SARVAM_API_KEY;
    if (!key) return null;
    return {
      url: "https://api.sarvam.ai/v1/chat/completions",
      model: process.env.LLM_MODEL || "sarvam-105b-conversations",
      headers: { "api-subscription-key": key },
    };
  }
  if (provider === "openai-compatible") {
    const key = process.env.LLM_API_KEY;
    const base = process.env.LLM_BASE_URL?.replace(/\/$/, "");
    if (!key || !base || !process.env.LLM_MODEL) return null;
    return { url: `${base}/chat/completions`, model: process.env.LLM_MODEL, headers: { Authorization: `Bearer ${key}` } };
  }
  return null;
}

export const llmConfigured = () => config() !== null;

function systemPrompt(ctx: BrainContext): string {
  const contacts = ctx.contacts
    .map((c) => `- id "${c.id}": ${Object.values(c.name).join(" / ")} (${c.relation})`)
    .join("\n");
  return `You classify what an elderly user said to a banking app's voice guide.
The user speaks ${ctx.lang} (may mix Hindi, Gujarati and English). They are on the "${ctx.screen}" screen.

Return ONLY a JSON object: {"intent": string, "contact": string|null, "amount": number|null, "bill": string|null}
- intent: one of ${INTENTS.map((i) => `"${i}"`).join(", ")}.
  check_balance = wants to know money in account; send_money = wants to send/give money to a person;
  pay_bill = electricity/light, gas, mobile, water bill; view_history = past payments / passbook;
  explain_screen = asks what this screen is or what to do; is_this_scam = asks if a call/message is fraud;
  need_help = something went wrong / wants help; go_back; go_home; repeat = wants the last answer again;
  unknown = anything else, including anything not about these features.
- contact: the id of the person, only for send_money, only from this list, else null:
${contacts}
- amount: whole rupees, only for send_money, only if the user said a number, else null.
- bill: one of ${BILL_TYPES.map((b) => `"${b}"`).join(", ")}, only for pay_bill, else null.
Never invent a contact or amount. Output JSON only, no other text.`;
}

/** Returns the model's raw JSON object, or throws (caller falls back to rules). */
export async function classifyWithLlm(text: string, ctx: BrainContext): Promise<unknown> {
  const cfg = config();
  if (!cfg) throw new Error("No language model configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cfg.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0,
      max_tokens: 200,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt(ctx) },
        { role: "user", content: text },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Language model request failed: ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
  const content = data.choices?.[0]?.message?.content ?? "";
  const json = content.slice(content.indexOf("{"), content.lastIndexOf("}") + 1);
  return JSON.parse(json);
}
