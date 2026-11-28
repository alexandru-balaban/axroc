import { askJson } from "./llm";
import type { AddOn, AddOnChoice, Trip, LotCar } from "./types";
import type { Email } from "./inbox";
import { TEMPLATE, CAR_GROUPS, cleanChoices, type Choice, type Choices } from "./offers-request";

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

// ---------------------------------------------------------------------------
// 5. Input (+ trip) → optional GetOffers filters (template: docs/get-offers.request.template.json)
// ---------------------------------------------------------------------------
const SEARCH_SYSTEM = (template: Record<string, unknown>, groups: string[]) => `You fill the optional filters of a SIXT car search (GetOffers) for one customer.
You get the trip we understood, the customer's own words (and attached documents or emails), and the request template:
${JSON.stringify(template)}
"optional" = leave it out unless the input gives a clear, concrete reason to set it. A value = a preset: change it ONLY if the input says something different.
Fields you may set (anything else is handled elsewhere):
- car_group_types: array of car classes from ${JSON.stringify(groups)}. Change the preset only if the input points to another class
  (skiing / snow / mountains / lots of gear → e.g. ["SUV","STATION_WAGON"]; 6+ people → ["MINI_VAN","VAN"]; a convertible, luxury or small car asked for...).
- transmission_type: "automatic" or "manual" — if they ask for it, or the roads clearly call for it (steep mountain roads, heavy city traffic).
- has_navigation: true only if they ask for GPS / navigation.
- show_electric_only: true only if they want an electric car.
- show_cheapest_only / show_most_expensive: leave both out unless the customer explicitly talks about price or class ("as cheap as possible",
  "budget", "luxury", "something premium"). Never infer them from the trip, the group or the destination. Never both.
- vehicle_type: 2 only if they need a van or truck to move things; otherwise leave out.
- driver_age: set it whenever the input states the main driver's age (e.g. "I'm 31", "the driver is 24"), as an integer. Never guess it, and never use a passenger's or child's age.
Never upsell, never set a filter "just in case". reason = one short sentence (max 15 words) in plain English, second person, naming what they said or the trip fact that led to it.
Never use the words input, preset, template, default or filter in a reason.
Schema: {"<field>":{"value":<value>,"reason":string}, ...}  Only include fields you set or change. {} is a valid answer.`;

export async function chooseSearchOptions(trip: Trip, input: string): Promise<{ choices: Choices; ai: boolean }> {
  const res = await askJson<Record<string, unknown>>(
    SEARCH_SYSTEM(TEMPLATE, CAR_GROUPS),
    JSON.stringify({
      trip: { pickup: trip.pickupQuery.value, dates: [trip.pickupDate.value, trip.returnDate.value], adults: trip.adults.value, children: trip.children.value, bags: trip.bags.value, destination: trip.destination.value, hints: trip.hints },
      customer_input: input.slice(0, 6000),
    }),
  );
  // The SIXT ID age is applied by buildOfferRequest before these choices; a driver_age here comes from the input and replaces it.
  if (!res) return { choices: ruleSearchOptions(trip, input), ai: false };
  return { choices: priceLimitsOnlyIfAsked(cleanChoices(res), input), ai: true };
}

// "Cheapest 8" / "8 most expensive" cut the search to a handful of cars, so they need the customer's own words, not a model's hunch.
const WANTS_CHEAP = /\b(cheap|cheaper|cheapest|budget|low[- ]cost|inexpensive|affordable|least expensive|save money|as little as possible)\b/i;
const WANTS_PREMIUM = /\b(luxury|luxurious|premium|fancy|high[- ]end|most expensive|top of the range|splurge)\b/i;
function priceLimitsOnlyIfAsked(choices: Choices, input: string): Choices {
  const out = { ...choices };
  if (!WANTS_CHEAP.test(input)) delete out.show_cheapest_only;
  if (!WANTS_PREMIUM.test(input)) delete out.show_most_expensive;
  return out;
}

/** Deterministic version of chooseSearchOptions, used when the LLM is unavailable. */
export function ruleSearchOptions(trip: Trip, input: string): Choices {
  const t = `${input} ${trip.destination.value} ${trip.hints.join(" ")}`.toLowerCase();
  const people = trip.adults.value + trip.children.value.length;
  const raw: Record<string, Choice> = {};
  const snow = /\b(ski|skiing|snowboard|snow|dolomit|alps|slopes?)\b/.test(t);
  if (people >= 6) raw.car_group_types = { value: ["MINI_VAN", "VAN"], reason: `${people} of you need more than five seats.` };
  else if (/\bconvertible|cabrio\b/.test(t)) raw.car_group_types = { value: ["CONVERTIBLE", "SMALL_CONVERTIBLE"], reason: "You asked for a convertible." };
  else if (snow) raw.car_group_types = { value: ["SUV", "STATION_WAGON"], reason: "Skiing and snowy roads: more room for gear and better grip." };
  if (/\bautomatic\b/.test(t)) raw.transmission_type = { value: "automatic", reason: "You asked for an automatic." };
  else if (/\bmanual\b|stick ?shift/.test(t)) raw.transmission_type = { value: "manual", reason: "You asked for a manual." };
  else if (snow) raw.transmission_type = { value: "automatic", reason: "Steep mountain roads are easier with an automatic." };
  if (/\b(gps|navi|navigation|sat ?nav)\b/.test(t)) raw.has_navigation = { value: true, reason: "You asked for navigation." };
  if (/\b(electric|ev|tesla)\b/.test(t)) raw.show_electric_only = { value: true, reason: "You want an electric car." };
  if (WANTS_CHEAP.test(input)) raw.show_cheapest_only = { value: true, reason: "You want it as cheap as possible." };
  else if (WANTS_PREMIUM.test(input)) raw.show_most_expensive = { value: true, reason: "You asked for something premium." };
  if (/\b(moving|move house|furniture)\b/.test(t)) raw.vehicle_type = { value: 2, reason: "You're moving things, so a van." };
  // Only first-person or "the driver is NN": "our 12-year-old" or "grandma is 70" must not become the driver's age
  const said = t.match(/\b(?:i'?m|i am|driver is|driver's age is)\s+(\d{2})\b/);
  const age = said ? Number(said[1]) : undefined;
  if (age && age >= 18) raw.driver_age = { value: age, reason: `You said the driver is ${age}.` };
  return cleanChoices(raw);
}
