export const maxDuration = 60;

import { cancelBooking } from "@/lib/booking";
import { SIXT_ID } from "@/lib/profile";

// First call with confirmed=false returns the cost; second call with confirmed=true and the agreed cost cancels.
export async function POST(req: Request) {
  const { reservationId, confirmed, agreed } = await req.json();
  try {
    return Response.json(await cancelBooking(reservationId, SIXT_ID.last_name, SIXT_ID.email, !!confirmed, agreed));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
