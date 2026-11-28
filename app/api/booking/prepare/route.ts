export const maxDuration = 60;

import { prepareBooking } from "@/lib/booking";
import { SIXT_ID } from "@/lib/profile";
import type { PrepareOptions, Trip } from "@/lib/types";

export async function POST(req: Request) {
  const { trip, note, options, search } = (await req.json()) as { trip: Trip; note: string; options?: PrepareOptions; search?: PrepareOptions["search"] };
  try {
    const booking = await prepareBooking(trip, note ?? "", SIXT_ID, { ...(options ?? {}), search: search ?? options?.search });
    return Response.json(booking);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
