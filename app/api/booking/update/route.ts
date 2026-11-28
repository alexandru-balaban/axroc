export const maxDuration = 60;

import { updateBooking } from "@/lib/booking";

export async function POST(req: Request) {
  const { bookingId, packageId, addOns } = await req.json();
  if (!bookingId || !packageId) return Response.json({ error: "bookingId and packageId are required" }, { status: 400 });
  try {
    return Response.json(await updateBooking(bookingId, packageId, addOns ?? []));
  } catch (e) {
    const msg = (e as Error).message;
    return Response.json({ error: /expire/i.test(msg) ? "This offer expired. Set up the rental again to get a fresh price." : msg }, { status: 502 });
  }
}
