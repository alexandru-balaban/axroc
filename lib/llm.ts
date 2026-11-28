const BASE = process.env.LLM_GW_BASE_URL || "https://llm.orange.sixt.com/v1";
const KEY = process.env.LLM_GW_API_KEY;
const MODEL = process.env.LLM_MODEL || "claude-haiku-5.5";

export const llmEnabled = () => Boolean(KEY);

/** Ask the SIXT LLM gateway for a JSON answer. Returns null if no key or on failure, so callers can fall back. */
export type UserPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

// thinking: false turns off the model's hidden reasoning (Claude models on the gateway). About 2.5x faster for
// the trip and search-filter calls, with the same answers on our example trips.
export async function askJson<T>(system: string, user: string | UserPart[], opts: { model?: string; timeoutMs?: number; thinking?: boolean } = {}): Promise<T | null> {
  if (!KEY) return null;
  const model = opts.model ?? MODEL;
  const body = JSON.stringify({
    model,
    temperature: 0,
    ...(opts.thinking === false ? { thinking: { type: "disabled" } } : {}),
    messages: [
      { role: "system", content: system + "\nAnswer with one JSON object only, no prose, no code fences." },
      { role: "user", content: user },
    ],
  });
  const t0 = Date.now();
  const trace: Record<string, unknown> = { prompt: system.slice(0, 48).replace(/\s+/g, " "), model, reqBytes: body.length, systemChars: system.length, ...userStats(user) };
  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body,
      signal: AbortSignal.timeout(opts.timeoutMs ?? 60_000),
    });
    const raw = await res.text();
    Object.assign(trace, { status: res.status, ms: Date.now() - t0, resBytes: raw.length });
    if (!res.ok) throw new Error(`LLM ${res.status}: ${raw}`);
    const data = JSON.parse(raw);
    const text: string = data.choices?.[0]?.message?.content ?? "";
    Object.assign(trace, { answerChars: text.length, promptTokens: data.usage?.prompt_tokens, completionTokens: data.usage?.completion_tokens, reasoningTokens: data.usage?.completion_tokens_details?.reasoning_tokens });
    return firstJsonObject(text) as T;
  } catch (e) {
    trace.ms ??= Date.now() - t0;
    trace.error = (e as Error).message.slice(0, 200);
    console.error("[llm]", (e as Error).message);
    return null;
  } finally {
    writeTrace(trace);
  }
}

/** The first complete {...} in the text. Models sometimes add a sentence or a second object after the JSON.
 *  Also repairs a stray "}" that closes the object too early: claude-haiku-5.5 writes `..."children":{...}}},"bags":...`
 *  in about 1 of 10 trip answers. Cutting there would silently drop every field after it. */
export function firstJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  if (start < 0) throw new Error("no JSON object in answer");
  let json = text;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < json.length; i++) {
    const c = json[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) {
      // `}` followed by `,"key":` means the object goes on: that brace was one too many. Drop it and keep reading.
      if (/^\s*,\s*"[^"]*"\s*:/.test(json.slice(i + 1))) {
        json = json.slice(0, i) + json.slice(i + 1);
        i--; depth = 1;
        console.warn("[llm] repaired a stray } in the model's JSON");
        continue;
      }
      return JSON.parse(json.slice(start, i + 1));
    }
  }
  throw new Error("unterminated JSON object in answer");
}

// --- Optional call tracing: set LLM_TRACE_FILE=/path/to/trace.jsonl to log one line per call. ---
const TRACE_FILE = process.env.LLM_TRACE_FILE;

function userStats(user: string | UserPart[]) {
  if (typeof user === "string") return { userChars: user.length, images: 0, imageBytes: 0 };
  const imgs = user.filter((p) => p.type === "image_url") as { image_url: { url: string } }[];
  const text = user.filter((p) => p.type === "text") as { text: string }[];
  return { userChars: text.reduce((n, p) => n + p.text.length, 0), images: imgs.length, imageBytes: imgs.reduce((n, p) => n + p.image_url.url.length, 0) };
}

function writeTrace(t: Record<string, unknown>) {
  if (!TRACE_FILE) return;
  const line = JSON.stringify({ at: new Date().toISOString(), ...t });
  console.info("[llm-trace]", line);
  import("node:fs").then((fs) => fs.appendFileSync(TRACE_FILE, line + "\n")).catch(() => {});
}
