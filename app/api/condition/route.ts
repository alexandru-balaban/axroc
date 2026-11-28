export const maxDuration = 60;

import { buildReport } from "@/lib/condition";

// Receives the walk-around video (mocked: the demo clip) and returns the condition report saved for this rental.
export async function POST(req: Request) {
  const { reservationId, car, spot } = await req.json().catch(() => ({}));
  await new Promise((r) => setTimeout(r, 1200)); // stands in for upload + vision analysis
  return Response.json(buildReport(String(reservationId ?? "demo"), String(car ?? "Your car"), String(spot ?? "")));
}
