export const maxDuration = 60;

import { confirmBooking } from "@/lib/booking";

export async function POST(req: Request) {
  const { bookingId, agreedTotal, terms, whatsapp } = await req.json();
  if (!bookingId || !agreedTotal) return Response.json({ error: "bookingId and agreedTotal are required" }, { status: 400 });
  try {
    return Response.json(await confirmBooking(bookingId, agreedTotal, terms ?? [], !!whatsapp));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
