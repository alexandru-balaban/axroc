// Mocked past SIXT reservations of the demo customer. In production: the customer's SIXT account history.
// All made up.

export type PastRental = {
  date: string; // YYYY-MM
  place: string;
  car: string;
  group: string; // SIXT group_type
  days: number;
  perDay: number; // EUR
  protection: string;
  extras: string[];
};

export const PAST_RENTALS: PastRental[] = [
  { date: "2026-08", place: "Lisbon Airport", car: "BMW X1", group: "SUV", days: 6, perDay: 58, protection: "All Inclusive Protection", extras: ["Child seat", "Booster seat"] },
  { date: "2026-03", place: "Innsbruck Airport", car: "VW Tiguan", group: "SUV", days: 4, perDay: 64, protection: "Smart Protection", extras: ["Ski rack", "Snow chains"] },
  { date: "2025-10", place: "Munich Airport", car: "BMW 3 Series Touring", group: "STATION_WAGON", days: 3, perDay: 52, protection: "Smart Protection", extras: [] },
];

/** What the history says about this customer (favourite class, usual budget). Not used for upselling cars. */
export function historyProfile(h: PastRental[] = PAST_RENTALS) {
  const groups = h.reduce<Record<string, number>>((m, r) => ({ ...m, [r.group]: (m[r.group] ?? 0) + 1 }), {});
  const favGroup = Object.entries(groups).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
  const avgPerDay = h.reduce((s, r) => s + r.perDay, 0) / Math.max(1, h.length);
  return { count: h.length, favGroup, favCount: groups[favGroup] ?? 0, avgPerDay, cars: h.map((r) => r.car) };
}
