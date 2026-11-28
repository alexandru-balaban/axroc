// Vehicle condition record from the customer's walk-around video.
// Mocked for the demo: the analysis result for the demo video is fixed. In production a vision model
// scans the frames and the report is stored with the reservation (photo + timestamp per damage).

export type Damage = {
  id: string;
  type: "dent" | "scratch" | "chip" | "crack";
  location: string;
  side?: Side; // set by the live analysis: which side of the car it was seen on
  severity: "minor" | "moderate";
  atSecond: number;
  box: { x: number; y: number; w: number; h: number }; // normalized to the video frame
  snapshot: string;
  status: "new" | "already-known";
};

// ---- Live analysis (lib/vision.ts runs it on the server, components/walkaround-live.tsx in the browser)
export type Side = "front" | "driver" | "rear" | "passenger";
export const SIDE_LABEL: Record<Side, string> = { front: "Front", driver: "Driver side", rear: "Rear", passenger: "Passenger side" };
export const SIDE_ORDER: Side[] = ["front", "driver", "rear", "passenger"];

/** One damage the model saw in one frame. box is normalized to the frame, like Damage.box. */
export type FrameDamage = { type: Damage["type"]; part: string; severity: Damage["severity"]; confidence: number; box: Damage["box"] };
export type FrameResult = { side: Side | "none"; damages: FrameDamage[]; ms: number; model: string; error?: string };
/** A frame with damage in it, sent back to the server for the final report. image = JPEG data URL. */
export type Candidate = FrameDamage & { t: number; side: Side | "none"; image: string };

export type ConditionReport = {
  reportId: string;
  reservationId: string;
  car: string;
  spot: string;
  recordedAt: string;
  durationSec: number;
  sidesCovered: string[];
  damages: Damage[];
  responsibility: string;
};

export const DEMO_DAMAGES: Damage[] = [
  {
    id: "d1",
    type: "dent",
    location: "Rear bumper, right side, behind the wheel",
    severity: "minor",
    atSecond: 14,
    box: { x: 0.4, y: 0.47, w: 0.28, h: 0.13 },
    snapshot: "/walkaround/dent.jpg",
    status: "new",
  },
];

export function buildReport(reservationId: string, car: string, spot: string): ConditionReport {
  return {
    reportId: `CR-${Date.now().toString(36).toUpperCase()}`,
    reservationId,
    car,
    spot,
    recordedAt: new Date().toISOString(),
    durationSec: 22,
    sidesCovered: ["Front", "Left side", "Rear", "Right side"],
    damages: DEMO_DAMAGES,
    responsibility: "Recorded before your rental started. You won't be charged for it.",
  };
}
