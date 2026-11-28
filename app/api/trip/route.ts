export const maxDuration = 60;

import { INBOX } from "@/lib/inbox";
import { extractTrip } from "@/lib/ai";
import { filterVacationEmails } from "@/lib/vacation-filter";

export async function POST() {
  // Only travel confirmations reach the trip planner / LLM. Work mail, newsletters and spam never leave the filter.
  const travel = filterVacationEmails(INBOX);
  const { trip, ai } = await extractTrip(travel);
  return Response.json({ trip, ai, read: travel.map((e) => e.id), skipped: INBOX.length - travel.length });
}
