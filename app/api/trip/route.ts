export const maxDuration = 60;

import { INBOX } from "@/lib/inbox";
import { extractTrip } from "@/lib/ai";
import { filterVacationEmails } from "@/lib/vacation-filter";
import { tripFromSpeech } from "@/lib/voice";

export async function POST(req: Request) {
  // Voice path: the customer described the trip out loud.
  const body = await req.json().catch(() => ({}));
  if (typeof body?.transcript === "string" && body.transcript.trim()) {
    const { trip, ai } = await tripFromSpeech(body.transcript.trim().slice(0, 2000));
    return Response.json({ trip, ai, source: "voice" });
  }

  // Only travel confirmations reach the trip planner / LLM. Work mail, newsletters and spam never leave the filter.
  const travel = filterVacationEmails(INBOX);
  const { trip, ai } = await extractTrip(travel);
  return Response.json({ trip, ai, read: travel.map((e) => e.id), skipped: INBOX.length - travel.length });
}
