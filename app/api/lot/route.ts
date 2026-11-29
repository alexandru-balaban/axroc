export const maxDuration = 60;

import { buildLot } from "@/lib/lot";
import { explainFits } from "@/lib/ai";
import type { AddOnChoice, Offer, Trip } from "@/lib/types";
import type { Choices } from "@/lib/offers-request";

export async function POST(req: Request) {
  const { trip, booked, offers, search, addOns, protection, demoVW } = (await req.json()) as {
    demoVW?: boolean; trip: Trip; booked: Offer; offers: Offer[]; search?: Choices; addOns?: AddOnChoice[]; protection?: { name: string };
  };
  const { cars, missing } = buildLot(trip, booked, offers, search ?? {}, !!demoVW);
  return Response.json({ cars: await explainFits(trip, cars, { booked, search, addOns, protection }), missing });
}
