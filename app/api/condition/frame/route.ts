export const maxDuration = 60;

import { analyzeFrame } from "@/lib/vision";

// One frame of the walk-around video (JPEG data URL) → side in view + visible damage, from the vision model.
export async function POST(req: Request) {
  const { image } = await req.json().catch(() => ({}));
  if (typeof image !== "string" || !image.startsWith("data:image/")) return Response.json({ error: "image must be an image data URL" }, { status: 400 });
  return Response.json(await analyzeFrame(image));
}
