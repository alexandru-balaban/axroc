import { inflateSync } from "node:zlib";
import type { UserPart } from "./llm";

// Files the customer attached next to their voice note (tickets, booking confirmations, itineraries).
// Text-like files arrive as text, images as small JPEG data URLs (downscaled in the browser), PDFs as base64.

export type Attachment = { name: string; type: string; text?: string; dataUrl?: string; base64?: string };
export type ReadDoc = { name: string; text?: string; image?: string; unreadable?: boolean };

export const MAX_FILES = 4;
const MAX_TEXT = 6000;

/** Best-effort text from a PDF without dependencies: inflate the content streams and collect the text operators.
 *  Works for most generated e-tickets and confirmations; scanned or CID-encoded PDFs come back empty. */
export function pdfText(buf: Buffer): string {
  const raw = buf.toString("latin1");
  const out: string[] = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw))) {
    const start = m.index + m[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    const chunk = buf.subarray(start, end);
    let body = "";
    try { body = inflateSync(chunk).toString("latin1"); } catch { body = chunk.toString("latin1"); }
    if (!/T[Jj]/.test(body)) continue;
    const lines: string[] = [];
    const op = /\[((?:\\.|[^\]])*)\]\s*TJ|\(((?:\\.|[^)\\])*)\)\s*(?:Tj|'|")|(T\*|Td|TD|ET)/g;
    let o: RegExpExecArray | null;
    let cur = "";
    while ((o = op.exec(body))) {
      if (o[3]) { if (cur.trim()) lines.push(cur.trim()); cur = ""; continue; }
      const strs = o[1] !== undefined ? [...o[1].matchAll(/\(((?:\\.|[^)\\])*)\)|(-?\d+(?:\.\d+)?)/g)] : [[null, o[2]]];
      for (const s of strs) {
        if (s[1] !== undefined && s[1] !== null) cur += unescape(s[1] as string);
        else if (s[2] && Number(s[2]) < -200) cur += " ";
      }
    }
    if (cur.trim()) lines.push(cur.trim());
    out.push(lines.join("\n"));
  }
  return out.join("\n").replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
function unescape(s: string) {
  return s.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_, c: string) =>
    ({ n: "\n", r: "", t: " ", b: "", f: "", "(": "(", ")": ")", "\\": "\\" } as Record<string, string>)[c] ?? String.fromCharCode(parseInt(c, 8)));
}

export function readAttachments(files: unknown): ReadDoc[] {
  if (!Array.isArray(files)) return [];
  return files.slice(0, MAX_FILES).map((f: Attachment) => {
    const name = String(f?.name ?? "file").slice(0, 80);
    if (typeof f?.text === "string") return { name, text: f.text.slice(0, MAX_TEXT) };
    if (typeof f?.dataUrl === "string" && f.dataUrl.startsWith("data:image/")) return { name, image: f.dataUrl };
    if (typeof f?.base64 === "string") {
      try {
        const text = pdfText(Buffer.from(f.base64, "base64"));
        return text.replace(/\s/g, "").length > 40 ? { name, text: text.slice(0, MAX_TEXT) } : { name, unreadable: true };
      } catch { return { name, unreadable: true }; }
    }
    return { name, unreadable: true };
  });
}

/** Text block + image parts for the LLM. */
export function docParts(docs: ReadDoc[]): UserPart[] {
  const parts: UserPart[] = [];
  for (const d of docs) {
    if (d.text) parts.push({ type: "text", text: `--- attached file: ${d.name}\n${d.text}` });
    else if (d.image) { parts.push({ type: "text", text: `--- attached image: ${d.name}` }); parts.push({ type: "image_url", image_url: { url: d.image } }); }
  }
  return parts;
}
