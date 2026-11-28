export const maxDuration = 60;

import { buildLot } from "@/lib/lot";
import { explainFits } from "@/lib/ai";
import type { Offer, Trip } from "@/lib/types";

export async function POST(req: Request) {
  const { trip, booked, offers } = (await req.json()) as { trip: Trip; booked: Offer; offers: Offer[] };
  const { cars, missing } = buildLot(trip, booked, offers);
  return Response.json({ cars: await explainFits(trip, cars), missing });
}
