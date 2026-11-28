import type { Body, LotCar, Offer, Trip } from "./types";
import type { Choices } from "./offers-request";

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
  { title: "Mercedes V-Class", passengers: 8, bags: 6, transmission: "automatic" },
  { title: "BMW X1 xDrive", passengers: 5, bags: 4, transmission: "automatic" },
];

// A car on the lot is offered to you only if it is close to what you booked and keeps what was decided before booking:
// same gearbox (or the one the search asked for), electric only if that was booked or asked for, inside the car classes
// the search allowed, room for the group, and either the same class or the same body and size at a small price step.
const MAX_PICKS = 4; // your booked car + up to 3 alternatives

function similarity(o: { group_type?: string; title: string; passengers: number; bags: number; transmission: string; electric: boolean; perDay?: number },
  booked: Offer, people: number, needBags: number, search: Choices): number | null {
  const gearbox = (search.transmission_type?.value as string | undefined) ?? booked.transmission_type;
  const electric = search.show_electric_only?.value === true || booked.is_electric;
  const groups = search.car_group_types?.value as string[] | undefined;
  const bookedPerDay = booked.price_per_day.display_amount.value;

  if (o.passengers < people || o.bags < needBags) return null;
  if (o.transmission !== gearbox) return null;
  if (o.electric !== electric) return null;
  if (o.group_type === booked.group_type) return 0;
  if (!o.group_type || (groups && !groups.includes(o.group_type))) return null;
  if (bodyOf(o.title, o.group_type) !== bodyOf(booked.title, booked.group_type)) return null;
  if (Math.abs(o.passengers - booked.passengers_count) > 1) return null;
  const diff = (o.perDay ?? Infinity) - bookedPerDay;
  if (diff > Math.max(15, bookedPerDay * 0.3)) return null;
  return 1 + Math.max(0, diff); // same class first, then the smallest price step
}

export function buildLot(trip: Trip, booked: Offer, offers: Offer[], search: Choices = {}): { cars: LotCar[]; missing: string } {
  const people = trip.adults.value + trip.children.value.length;
  const bookedPerDay = booked.price_per_day.display_amount.value;
  const needBags = Math.min(booked.bags_count, trip.bags.value);

  type Draft = Omit<LotCar, "spot" | "color" | "fuel" | "body"> & { color?: string };
  const yours: Draft = { title: booked.title, passengers: booked.passengers_count, bags: booked.bags_count, transmission: booked.transmission_type, image: booked.image, fits: true, sameClass: true, extraPerDay: 0, tag: "Your booking", booked: true };

  const scored = offers
    .filter((o) => o.offer_id !== booked.offer_id && o.title !== booked.title)
    .map((o) => ({ o, s: similarity({ group_type: o.group_type, title: o.title, passengers: o.passengers_count, bags: o.bags_count, transmission: o.transmission_type, electric: o.is_electric, perDay: o.price_per_day.display_amount.value }, booked, people, needBags, search) }));
  const seen = new Set([booked.title]);
  const picks: Draft[] = [];
  for (const { o } of scored.filter((x) => x.s !== null).sort((a, b) => a.s! - b.s!)) {
    if (picks.length >= MAX_PICKS - 1 || seen.has(o.title)) continue;
    seen.add(o.title);
    const sameClass = o.group_type === booked.group_type;
    const diff = sameClass ? 0 : Math.max(0, Math.round(o.price_per_day.display_amount.value - bookedPerDay));
    picks.push({ title: o.title, passengers: o.passengers_count, bags: o.bags_count, transmission: o.transmission_type, image: o.image, fits: true, sameClass, extraPerDay: diff, tag: diff ? `+€${diff}/day` : "Included" });
  }

  // Everything else is parked for other customers: shown so the lot looks real, but not selectable.
  const parked = (title: string, passengers: number, bags: number, transmission: string, color?: string): Draft =>
    ({ title, passengers, bags, transmission, fits: false, sameClass: false, extraPerDay: 0, tag: "", color });
  const fillers: Draft[] = [
    // The demo walk-around video is of a black BMW i4, so one is always parked here.
    parked("BMW i4", 5, 4, "automatic", "#1a1a1a"),
    ...scored.filter((x) => x.s === null && !seen.has(x.o.title)).slice(0, 4).map(({ o }) => parked(o.title, o.passengers_count, o.bags_count, o.transmission_type)),
    ...EXTRAS.map((e) => parked(e.title, e.passengers, e.bags, e.transmission)),
  ];

  const lot = [yours, fillers[0], ...picks, ...fillers.slice(1)].slice(0, 10);
  const spots = ["B11", "B12", "B13", "B14", "B15", "B16", "B17", "B18", "B19", "B20", "B21", "B22"];
  const order = [3, 0, 7, 1, 10, 5, 8, 2, 11, 4, 6, 9];
  const cars: LotCar[] = lot.map((c, i) => ({
    ...c,
    spot: spots[order[i]],
    color: c.color ?? COLORS[i % COLORS.length],
    fuel: 70 + ((i * 37) % 31),
    body: bodyOf(c.title),
  }));
  cars.sort((a, b) => a.spot.localeCompare(b.spot));
  return { cars, missing: "" };
}
