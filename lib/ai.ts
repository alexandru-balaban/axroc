import { askJson } from "./llm";
import type { AddOn, AddOnChoice, Trip, LotCar } from "./types";
import type { Email } from "./inbox";

// ---------------------------------------------------------------------------
// 1. Inbox → trip
// ---------------------------------------------------------------------------
const TRIP_SYSTEM = `You plan car rentals from a traveller's booking confirmation emails.
Extract the trip and, for every field, cite the email id it came from and a short human label of that source.
Rules:
- pickupQuery / returnQuery: the arrival / departure airport as a short search query a rental site understands (e.g. "Rome Fiumicino Airport").
- pickupTime: landing time + about 55 minutes (baggage), rounded to 15 min. returnTime: departure time minus about 2h10, rounded to 15 min.
- adults / children (with ages) from passenger lists. bags: total checked bags plus 1 per adult cabin bag.
- destination: where they stay. hints: short facts that matter for the car (snow, mountains, skis, stroller, toll roads, ZTL zones, tight parking...).
Schema:
{"pickupQuery":{"value":string,"source":{"label":string,"emailId":string}},"pickupDate":{...YYYY-MM-DD},"pickupTime":{...HH:MM},
"returnQuery":{...},"returnDate":{...},"returnTime":{...},"adults":{...number},"children":{"value":[{"age":number}],"source":{...}},
"bags":{...number},"destination":{...},"flightNumber":{...},"hints":[string]}`;

export async function extractTrip(emails: Email[]): Promise<{ trip: Trip; ai: boolean }> {
  const text = emails.map((e) => `--- email id: ${e.id}\nfrom: ${e.from}\nsubject: ${e.subject}\n${e.body}`).join("\n\n");
  const trip = await askJson<Trip>(TRIP_SYSTEM, text);
  if (trip?.pickupQuery?.value && trip.pickupDate?.value) return { trip: normalizeTrip(trip), ai: true };
  return { trip: fallbackTrip(), ai: false };
}

/** LLM output varies run to run: fill any missing or malformed field from the fallback so the UI never crashes. */
export function normalizeTrip(t: Partial<Trip>, fb: Trip = fallbackTrip()): Trip {
  const field = <K extends keyof Trip>(k: K, ok: (v: unknown) => boolean): Trip[K] => {
    const f = t[k] as { value?: unknown; source?: { label?: string } } | undefined;
    if (!f || !ok(f.value)) return fb[k];
    return { value: f.value, source: f.source?.label ? f.source : (fb[k] as { source: unknown }).source } as Trip[K];
  };
  const str = (v: unknown) => typeof v === "string" && v.trim().length > 0;
  const date = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const time = (v: unknown) => typeof v === "string" && /^\d{1,2}:\d{2}$/.test(v);
  const num = (v: unknown) => typeof v === "number" && v >= 0 && v < 20;
  return {
    pickupQuery: field("pickupQuery", str),
    pickupDate: field("pickupDate", date),
    pickupTime: field("pickupTime", time),
    returnQuery: field("returnQuery", str),
    returnDate: field("returnDate", date),
    returnTime: field("returnTime", time),
    adults: field("adults", (v) => num(v) && (v as number) > 0),
    children: field("children", (v) => Array.isArray(v) && v.every((c) => typeof c?.age === "number")),
    bags: field("bags", num),
    destination: field("destination", str),
    flightNumber: field("flightNumber", str),
    hints: Array.isArray(t.hints) ? t.hints.filter((h): h is string => typeof h === "string").slice(0, 5) : fb.hints,
  };
}

/** Deterministic answer for the demo inbox, used when no LLM key is set. */
function fallbackTrip(): Trip {
  const out = { label: "ITA Airways · AZ 433", emailId: "flight-out" };
  const back = { label: "ITA Airways · AZ 434", emailId: "flight-back" };
  const bnb = { label: "Airbnb · Monteverde, Rome", emailId: "airbnb" };
  return {
    pickupQuery: { value: "Rome Fiumicino Airport", source: out },
    pickupDate: { value: "2026-12-11", source: out },
    pickupTime: { value: "11:00", source: { ...out, label: "Lands 10:05 + time for bags" } },
    returnQuery: { value: "Rome Fiumicino Airport", source: back },
    returnDate: { value: "2026-12-15", source: back },
    returnTime: { value: "17:30", source: { ...back, label: "Departs 19:40 − 2h10" } },
    adults: { value: 2, source: out },
    children: { value: [{ age: 3 }], source: out },
    bags: { value: 4, source: { ...out, label: "2 checked + 2 cabin bags" } },
    destination: { value: "Rome (Monteverde)", source: bnb },
    flightNumber: { value: "AZ 433", source: out },
    hints: ["Historic centre is a ZTL with cameras, don't drive in", "Tight street parking, a compact car is easier", "Day trip to Tivoli on 12 Dec", "Travelling with a stroller"],
  };
}

// ---------------------------------------------------------------------------
// 2. Free-text note (+ trip) → add-ons
// ---------------------------------------------------------------------------
const ADDON_SYSTEM = `You configure extras for a SIXT car rental. Given the trip, the customer's note and the list of available add-ons
(charge_code, title, max_quantity), choose only the add-ons that the note or the trip clearly calls for. Never upsell.
Child seats: Baby seat (BS) for 0–4 years, Child seat (CS) roughly 15 months–12 years, Booster (BO) 8–12 years; pick the best single type per child.
"Additional driver" (AD) only if the note says someone else will drive. Ski rack (SR) only if they bring their own skis.
Schema: {"addOns":[{"charge_code":string,"quantity":number,"reason":string}]}  reason = one short sentence in plain English.`;

export async function chooseAddOns(trip: Trip, note: string, available: AddOn[]): Promise<AddOnChoice[]> {
  const list = available.filter((a) => !a.is_protection).map((a) => ({ charge_code: a.charge_code, title: a.title, max_quantity: a.max_quantity }));
  const res = await askJson<{ addOns: AddOnChoice[] }>(
    ADDON_SYSTEM,
    JSON.stringify({ trip: { adults: trip.adults.value, children: trip.children.value, destination: trip.destination.value, hints: trip.hints }, note, available: list }),
  );
  const picked = res?.addOns ?? fallbackAddOns(trip, note);
  const codes = new Set(list.map((a) => a.charge_code));
  return picked
    .filter((p) => codes.has(p.charge_code) && p.quantity > 0)
    .map((p) => {
      const a = available.find((x) => x.charge_code === p.charge_code)!;
      return { ...p, quantity: Math.min(p.quantity, a.max_quantity), title: a.title, price_label: a.price_label };
    });
}

function fallbackAddOns(trip: Trip, note: string): AddOnChoice[] {
  const n = note.toLowerCase();
  const out: AddOnChoice[] = [];
  const kids = trip.children.value;
  if (kids.length || /child|kid|baby|daughter|son|toddler|seat/.test(n)) {
    const ages = kids.length ? kids.map((k) => k.age) : [Number(n.match(/(\d+)[- ]?(year|yo|y\/o)/)?.[1] ?? 5)];
    for (const age of ages) {
      const code = age <= 4 ? "BS" : age >= 8 ? "BO" : "CS";
      out.push({ charge_code: code, quantity: 1, reason: `For your ${age}-year-old.` });
    }
  }
  if (/ski|snowboard/.test(n) && /(own|bring|our)/.test(n)) out.push({ charge_code: "SR", quantity: 1, reason: "You're bringing your own skis." });
  if (/(also|wife|husband|partner|friend|she|he).*(driv)/.test(n) || /second driver|another driver/.test(n)) out.push({ charge_code: "AD", quantity: 1, reason: "Someone else will drive too." });
  if (/gps|navi|carplay/.test(n)) out.push({ charge_code: "NG", quantity: 1, reason: "You asked for navigation." });
  if (/austria|switzerland|slovenia|croatia|france|cross/.test(n)) out.push({ charge_code: "UF", quantity: 1, reason: "You're crossing a border." });
  return out;
}

// ---------------------------------------------------------------------------
// 3. Protection recommendation (one recommendation with a reason, not a quiz)
// ---------------------------------------------------------------------------
export function recommendProtection(trip: Trip, packages: { id: string; name: string; price: number }[]) {
  const mountain = trip.hints.some((h) => /snow|mountain|dolomit|alps/i.test(h)) || /dolomit|cortina|alps/i.test(trip.destination.value);
  const city = trip.hints.some((h) => /ztl|parking|city|traffic/i.test(h)) || /rome|roma|milan|naples|paris|barcelona/i.test(trip.destination.value);
  const want = mountain || city ? "Smart" : "Basic";
  const pkg = packages.find((p) => p.name.startsWith(want)) ?? packages[0];
  const reason = mountain
    ? "Snowy mountain roads: gravel and stone chips are common, so cover glass and tyres with no deductible."
    : city
      ? "Tight Roman streets and parking: small scrapes and dents are common, so cover them with no deductible."
      : "Covers collisions and theft at a low daily price.";
  return { id: pkg.id, name: pkg.name, reason };
}

// ---------------------------------------------------------------------------
// 4. Why each car in the lot fits this group
// ---------------------------------------------------------------------------
export async function explainFits(trip: Trip, cars: LotCar[]): Promise<LotCar[]> {
  const people = trip.adults.value + trip.children.value.length;
  const res = await askJson<{ reasons: Record<string, string> }>(
    `You help a family pick a rental car on the lot. For each car spot, write one short, concrete sentence (max 20 words) about how it fits THIS trip:
people, bags, child seat, destination and road conditions. Be honest about downsides. Schema: {"reasons":{"<spot>":string}}`,
    JSON.stringify({ trip: { people, children: trip.children.value, bags: trip.bags.value, destination: trip.destination.value, hints: trip.hints }, cars: cars.filter((c) => c.fits).map(({ spot, title, passengers, bags, transmission }) => ({ spot, title, passengers, bags, transmission })) }),
  );
  return cars.map((c) => ({ ...c, why: res?.reasons?.[c.spot] ?? c.why ?? ruleWhy(c, trip) }));
}

function ruleWhy(c: LotCar, trip: Trip) {
  const snowy = trip.hints.some((h) => /snow|mountain/i.test(h));
  const city = trip.hints.some((h) => /ztl|parking/i.test(h));
  const bagsOk = c.bags >= trip.bags.value;
  const parts = [
    bagsOk ? `Fits all ${trip.bags.value} bags and the stroller` : `Only ${c.bags} bags fit, so the stroller goes on the back seat`,
    c.transmission === "automatic" ? (city ? "automatic for Rome's stop-and-go traffic" : "automatic for winding roads") : "manual gearbox",
    snowy && /suv|jeep|2008|avenger|x1|tiguan/i.test(c.title) ? "higher ground clearance helps in snow" : "",
    city && /suv|x1|tiguan|kodiaq/i.test(c.title) ? "bigger to park in narrow streets" : "",
  ].filter(Boolean);
  return parts.join(", ") + ".";
}
