export const maxDuration = 60;

import { prepareBooking } from "@/lib/booking";
import { SIXT_ID } from "@/lib/profile";
import type { PrepareOptions, Trip } from "@/lib/types";

// Streams one JSON line per finished step ({"step":…}) so the customer watches the booking happen,
// then a last line with the booking ({"booking":…}) or the error ({"error":…}).
export async function POST(req: Request) {
  const { trip, note, options, search } = (await req.json()) as { trip: Trip; note: string; options?: PrepareOptions; search?: PrepareOptions["search"] };
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const send = (o: unknown) => ctrl.enqueue(enc.encode(JSON.stringify(o) + "\n"));
      try {
        const booking = await prepareBooking(trip, note ?? "", SIXT_ID, { ...(options ?? {}), search: search ?? options?.search }, (step) => send({ step }));
        send({ booking });
      } catch (e) {
        send({ error: (e as Error).message });
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
