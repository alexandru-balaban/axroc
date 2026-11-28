// Live walk-around analysis on the SIXT LLM gateway (same gateway as the trip understanding, lib/llm.ts),
// with a vision model. Server-only: it reads the gateway key.
import { askJson, llmEnabled } from "./llm";
import type { Candidate, ConditionReport, Damage, FrameDamage, FrameResult, Side } from "./condition";
import { SIDE_LABEL } from "./condition";

export const VISION_MODEL = process.env.VISION_MODEL || "vertex_ai/gemini-4-hydrogen";

const SIDES = ["front", "driver", "rear", "passenger"] as const;
const TYPES = ["dent", "scratch", "chip", "crack"] as const;

const FRAME_SYSTEM = `You check a rental car's condition from ONE frame of the customer's walk-around video, filmed on a phone.
The car is left-hand drive: "driver" = the car's left side, "passenger" = the car's right side (as seen sitting in the car facing forward).
1. side: which part of the car mostly faces the camera: "front", "driver", "rear", "passenger", or "none" if no car is in view.
2. damages: visible body damage only: dents, scratches, scuffs, chips, cracks. Ignore dirt, water marks, road grime, reflections and normal panel gaps.
   Look closely at bumpers, corners and lower panels: a dent shows as a warped or broken reflection, a scuff as a lighter, rough patch in the paint.
   For each: type ("dent"|"scratch"|"chip"|"crack"), part (short, e.g. "rear bumper, right"), severity ("minor"|"moderate"), confidence 0-1,
   box_2d = [ymin, xmin, ymax, xmax] normalised to 0-1000, tight around the damage.
Schema: {"side":string,"damages":[{"type":string,"part":string,"severity":string,"confidence":number,"box_2d":[number,number,number,number]}]}`;

type RawFrame = { side?: string; damages?: { type?: string; part?: string; severity?: string; confidence?: number; box_2d?: number[] }[] };

/** One video frame (JPEG data URL) → which side is in view + the damage visible in it. */
export async function analyzeFrame(image: string): Promise<FrameResult> {
  const t0 = Date.now();
  if (!llmEnabled()) return { side: "none", damages: [], ms: 0, model: VISION_MODEL, error: "No LLM_GW_API_KEY set" };
  const raw = await askJson<RawFrame>(FRAME_SYSTEM, [{ type: "image_url", image_url: { url: image } }], { model: VISION_MODEL, timeoutMs: 30_000 });
  const ms = Date.now() - t0;
  if (!raw) return { side: "none", damages: [], ms, model: VISION_MODEL, error: "Model call failed" };
  const side = (SIDES as readonly string[]).includes(raw.side ?? "") ? (raw.side as Side) : "none";
  const damages: FrameDamage[] = (Array.isArray(raw.damages) ? raw.damages : [])
    .map((d) => {
      const b = Array.isArray(d.box_2d) && d.box_2d.length === 4 && d.box_2d.every((n) => typeof n === "number") ? d.box_2d.map((n) => Math.min(1000, Math.max(0, n)) / 1000) : null;
      if (!b || b[2] <= b[0] || b[3] <= b[1]) return null;
      return {
        type: (TYPES as readonly string[]).includes(d.type ?? "") ? (d.type as Damage["type"]) : "scratch",
        part: typeof d.part === "string" && d.part.trim() ? d.part.trim() : "body panel",
        severity: d.severity === "moderate" ? "moderate" : "minor",
        confidence: typeof d.confidence === "number" ? Math.min(1, Math.max(0, d.confidence)) : 0.5,
        box: { x: b[1], y: b[0], w: b[3] - b[1], h: b[2] - b[0] },
      } satisfies FrameDamage;
    })
    .filter((d): d is FrameDamage => d !== null);
  return { side, damages, ms, model: VISION_MODEL };
}

const MERGE_SYSTEM = `You write the condition report for a rental car from a customer's walk-around video.
You get numbered candidate frames; in each, a vision check flagged one possible damage (type, part, box_2d [ymin,xmin,ymax,xmax] 0-1000).
The same damage usually shows up in several neighbouring frames. Return every DISTINCT real damage once, using the candidate where it is seen best.
Drop a candidate only if it is clearly not damage (dirt or water marks that would wipe off, a reflection, a panel gap). When unsure, keep it:
the record protects the customer, and a missed dent can be charged to them later.
location = where it is on the car, in plain English for the customer (e.g. "Rear bumper, right side, behind the wheel").
side = the side of the car the damage is on. The car is left-hand drive: "driver" = left, "passenger" = right. A corner counts for the side panel it is on or next to.
Schema: {"damages":[{"candidate":number,"type":"dent"|"scratch"|"chip"|"crack","location":string,"severity":"minor"|"moderate","side":"front"|"driver"|"rear"|"passenger"}]}  {"damages":[]} is a valid answer.`;

/** All flagged frames of one video → the saved report, with each damage once. */
export async function buildLiveReport(input: { reservationId: string; car: string; spot: string; durationSec: number; sidesCovered: Side[]; candidates: Candidate[] }): Promise<ConditionReport & { model: string; mergeMs: number }> {
  const t0 = Date.now();
  // Strongest first, and only a handful: the merge call gets every image.
  const cands = [...input.candidates].sort((a, b) => b.confidence - a.confidence).slice(0, 8).sort((a, b) => a.t - b.t);
  let damages: Damage[] = [];
  if (cands.length) {
    const parts = cands.flatMap((c, i) => [
      { type: "text" as const, text: `candidate ${i}: at ${c.t.toFixed(1)}s, side in view: ${c.side}, flagged: ${c.type} on ${c.part}, box_2d ${JSON.stringify([c.box.y, c.box.x, c.box.y + c.box.h, c.box.x + c.box.w].map((n) => Math.round(n * 1000)))}` },
      { type: "image_url" as const, image_url: { url: c.image } },
    ]);
    const res = await askJson<{ damages?: { candidate?: number; type?: string; location?: string; severity?: string; side?: string }[] }>(MERGE_SYSTEM, parts, { model: VISION_MODEL, timeoutMs: 45_000 });
    console.info(`[vision] merge ${cands.length} candidates (${cands.map((c) => `${c.t.toFixed(1)}s ${c.type} ${c.part}`).join("; ")}) →`, res ? JSON.stringify(res.damages) : "failed, rule fallback");
    const picked: { candidate?: number; type?: string; location?: string; severity?: string; side?: string }[] = res?.damages ?? mergeByRule(cands);
    const used = new Set<number>();
    damages = picked
      .filter((p) => typeof p.candidate === "number" && cands[p.candidate] && !used.has(p.candidate) && used.add(p.candidate))
      .map((p, i) => {
        const c = cands[p.candidate!];
        return {
          id: `d${i + 1}`,
          type: (TYPES as readonly string[]).includes(p.type ?? "") ? (p.type as Damage["type"]) : c.type,
          location: p.location?.trim() || c.part[0].toUpperCase() + c.part.slice(1),
          severity: p.severity === "moderate" ? "moderate" : p.severity === "minor" ? "minor" : c.severity,
          side: (SIDES as readonly string[]).includes(p.side ?? "") ? (p.side as Side) : c.side === "none" ? undefined : c.side,
          atSecond: Math.round(c.t),
          box: c.box,
          snapshot: c.image,
          status: "new" as const,
        };
      });
  }
  const covered = input.sidesCovered.length;
  return {
    reportId: `CR-${Date.now().toString(36).toUpperCase()}`,
    reservationId: input.reservationId,
    car: input.car,
    spot: input.spot,
    recordedAt: new Date().toISOString(),
    durationSec: Math.round(input.durationSec),
    sidesCovered: input.sidesCovered.map((s) => SIDE_LABEL[s]),
    damages,
    responsibility: damages.length
      ? "Recorded before your rental started. You won't be charged for it."
      : covered === 4 ? "No damage found. Your video is saved with the rental as proof of the car's condition." : `Only ${covered} of 4 sides were checked, so the video is saved but can't clear the rest of the car.`,
    model: VISION_MODEL,
    mergeMs: Date.now() - t0,
  };
}

/** Fallback when the merge call fails: one damage per type and side, the most confident frame. */
function mergeByRule(cands: Candidate[]) {
  const best = new Map<string, number>();
  cands.forEach((c, i) => {
    const k = `${c.type}|${c.side}`;
    const j = best.get(k);
    if (j === undefined || cands[j].confidence < c.confidence) best.set(k, i);
  });
  return [...best.values()].map((i) => ({ candidate: i, type: cands[i].type, location: undefined, severity: cands[i].severity }));
}
