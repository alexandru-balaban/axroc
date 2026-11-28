export const maxDuration = 60;

import { INBOX } from "@/lib/inbox";
import { extractTrip } from "@/lib/ai";
import { filterVacationEmails } from "@/lib/vacation-filter";
import { tripFromSpeech } from "@/lib/voice";
import { readAttachments } from "@/lib/docs";

export async function POST(req: Request) {
  // Voice path: the customer described the trip out loud.
  const body = await req.json().catch(() => ({}));
  // ...optionally with attached tickets / confirmations / screenshots for exact times and names.
  const transcript = typeof body?.transcript === "string" ? body.transcript.trim().slice(0, 2000) : "";
  const docs = readAttachments(body?.files);
  if (transcript || docs.length) {
    const readable = docs.filter((d) => !d.unreadable);
    if (!transcript && !readable.length)
      return Response.json({ error: `Couldn't read ${docs.map((d) => d.name).join(", ")}. Try a screenshot, or just tell us about the trip.` }, { status: 422 });
    const { trip, ai } = await tripFromSpeech(transcript, undefined, readable);
    return Response.json({ trip, ai, source: "voice", files: docs.map((d) => ({ name: d.name, read: !d.unreadable })) });
  }

  // Only travel confirmations reach the trip planner / LLM. Work mail, newsletters and spam never leave the filter.
  const travel = filterVacationEmails(INBOX);
  const { trip, ai } = await extractTrip(travel);
  return Response.json({ trip, ai, read: travel.map((e) => e.id), skipped: INBOX.length - travel.length });
}
