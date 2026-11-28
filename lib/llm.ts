const BASE = process.env.LLM_GW_BASE_URL || "https://llm.orange.sixt.com/v1";
const KEY = process.env.LLM_GW_API_KEY;
const MODEL = process.env.LLM_MODEL || "claude-haiku-5.5";

export const llmEnabled = () => Boolean(KEY);

/** Ask the SIXT LLM gateway for a JSON answer. Returns null if no key or on failure, so callers can fall back. */
export type UserPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };

export async function askJson<T>(system: string, user: string | UserPart[]): Promise<T | null> {
  if (!KEY) return null;
  try {
    const res = await fetch(`${BASE}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0,
        messages: [
          { role: "system", content: system + "\nAnswer with one JSON object only, no prose, no code fences." },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`);
    const data = await res.json();
    const text: string = data.choices?.[0]?.message?.content ?? "";
    return firstJsonObject(text) as T;
  } catch (e) {
    console.error("[llm]", (e as Error).message);
    return null;
  }
}

/** The first complete {...} in the text. Models sometimes add a sentence or a second object after the JSON. */
function firstJsonObject(text: string): unknown {
  const start = text.indexOf("{");
  if (start < 0) throw new Error("no JSON object in answer");
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new Error("unterminated JSON object in answer");
}
