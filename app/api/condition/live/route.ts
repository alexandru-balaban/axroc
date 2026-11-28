export const maxDuration = 60;

import { buildLiveReport } from "@/lib/vision";
import { SIDE_ORDER, type Candidate, type Side } from "@/lib/condition";

// All frames the live analysis flagged → the condition report saved for this rental (each damage once).
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const candidates: Candidate[] = Array.isArray(body.candidates) ? body.candidates.filter((c: Candidate) => typeof c?.image === "string" && c.image.startsWith("data:image/") && c.box) : [];
  const sidesCovered: Side[] = Array.isArray(body.sidesCovered) ? SIDE_ORDER.filter((s) => body.sidesCovered.includes(s)) : [];
  return Response.json(
    await buildLiveReport({
      reservationId: String(body.reservationId ?? "demo"),
      car: String(body.car ?? "Your car"),
      spot: String(body.spot ?? ""),
      durationSec: Number(body.durationSec) || 0,
      sidesCovered,
      candidates,
    }),
  );
}
