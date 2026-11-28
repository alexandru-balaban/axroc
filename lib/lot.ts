import type { Body, LotCar, Offer, Trip } from "./types";

export function bodyOf(title: string, group = ""): Body {
  const t = `${title} ${group}`.toLowerCase();
  if (/van|v-class|caddy|vito|multivan|tourer|mini_van/.test(t)) return "van";
  if (/suv|x1|x3|x5|tiguan|t-roc|2008|avenger|jeep|q3|q5|gls|model y/.test(t)) return "suv";
  if (/touring|avant|wagon|estate|kombi/.test(t)) return "wagon";
  if (/500|polo|panda|up!|i10|1 series|corsa|clio|208/.test(t)) return "compact";
  return "sedan";
}

// Mocked live lot. In production this would come from SIXT's fleet/telematics data for the branch.
// We build it from the real offers of the booking so models, images and prices are real.

const COLORS = ["#f2f2f2", "#1c1c1c", "#6b7785", "#2b4a8a", "#b23a2e", "#d9d4c7"];
const EXTRAS = [
  { title: "Fiat 500", passengers: 4, bags: 1, transmission: "manual" },
  { title: "VW Polo", passengers: 5, bags: 2, transmission: "manual" },
  { title: "Mercedes V-Class", passengers: 8, bags: 6, transmission: "automatic", extra: 38 },
  { title: "BMW X1 xDrive", passengers: 5, bags: 4, transmission: "automatic", extra: 14 },
];

export function buildLot(trip: Trip, booked: Offer, offers: Offer[]): { cars: LotCar[]; missing: string } {
  const people = trip.adults.value + trip.children.value.length;
  const bookedPerDay = booked.price_per_day.display_amount.value;
  const minBags = Math.max(2, trip.bags.value - 1);
  const fitsGroup = (seats: number, bags: number) => seats >= people && bags >= minBags;

  // The car they booked is always on the lot (first), plus up to 2 other cars of the same class.
  const sameClass = [booked, ...offers.filter((o) => o.group_type === booked.group_type && o.title !== booked.title).slice(0, 2)];
  const others = offers.filter((o) => o.group_type !== booked.group_type).slice(0, 3);

  // The demo walk-around video is of a black BMW i4 on this lot, so it is always parked here.
  const demoCar = { title: "BMW i4", passengers: 5, bags: 4, transmission: "automatic", fits: fitsGroup(5, 4), sameClass: false, extraPerDay: 0, tag: "Included", color: "#1a1a1a" };

  const fromOffers: (Omit<LotCar, "spot" | "color" | "fuel" | "body"> & { color?: string })[] = [
    ...sameClass.slice(0, 1).map((o, i) => ({ title: o.title, passengers: o.passengers_count, bags: o.bags_count, transmission: o.transmission_type, image: o.image, fits: i === 0 || fitsGroup(o.passengers_count, o.bags_count), sameClass: true, extraPerDay: 0, tag: i === 0 ? "Your booking" : "Included", booked: i === 0 })),
    demoCar,
    ...sameClass.slice(1).map((o) => ({ title: o.title, passengers: o.passengers_count, bags: o.bags_count, transmission: o.transmission_type, image: o.image, fits: fitsGroup(o.passengers_count, o.bags_count), sameClass: true, extraPerDay: 0, tag: "Included" })),
    ...others.map((o) => {
      const diff = Math.max(0, Math.round(o.price_per_day.display_amount.value - bookedPerDay));
      return { title: o.title, passengers: o.passengers_count, bags: o.bags_count, transmission: o.transmission_type, image: o.image, fits: fitsGroup(o.passengers_count, o.bags_count), sameClass: false, extraPerDay: diff, tag: diff ? `+€${diff}/day` : "Included" };
    }),
    ...EXTRAS.map((e) => ({ title: e.title, passengers: e.passengers, bags: e.bags, transmission: e.transmission, fits: fitsGroup(e.passengers, e.bags), sameClass: false, extraPerDay: e.extra ?? 0, tag: e.extra ? `+€${e.extra}/day` : "Included" })),
  ];

  // If nothing in their class is on the lot, the cheapest fitting upgrade is free.
  if (!sameClass.length) { // (kept for safety; the booked car is always present now)
    const up = fromOffers.filter((c) => c.fits).sort((a, b) => a.extraPerDay - b.extraPerDay)[0];
    if (up) { up.extraPerDay = 0; up.tag = "Free upgrade"; }
  }

  const spots = ["B11", "B12", "B13", "B14", "B15", "B16", "B17", "B18", "B19", "B20", "B21", "B22"];
  const order = [3, 0, 7, 1, 10, 5, 8, 2, 11, 4, 6, 9];
  const cars: LotCar[] = fromOffers.slice(0, 10).map((c, i) => ({
    ...c,
    spot: spots[order[i]],
    color: c.color ?? COLORS[i % COLORS.length],
    fuel: 70 + ((i * 37) % 31),
    body: bodyOf(c.title),
  }));
  cars.sort((a, b) => a.spot.localeCompare(b.spot));
  return { cars, missing: "" };
}
