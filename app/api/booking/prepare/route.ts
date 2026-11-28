export const maxDuration = 60;

import { prepareBooking } from "@/lib/booking";
import { SIXT_ID } from "@/lib/profile";
import type { Trip } from "@/lib/types";

export async function POST(req: Request) {
  const { trip, note } = (await req.json()) as { trip: Trip; note: string };
  try {
    const booking = await prepareBooking(trip, note ?? "", SIXT_ID);
    return Response.json(booking);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
