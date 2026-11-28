export const maxDuration = 60;

import { INBOX } from "@/lib/inbox";
import { extractTrip } from "@/lib/ai";

export async function POST() {
  const { trip, ai } = await extractTrip(INBOX);
  return Response.json({ trip, ai });
}
