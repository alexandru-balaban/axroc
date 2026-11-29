// Builds the SIXT GetOffers request from docs/get-offers.request.template.json.
// Client-safe (no server imports): the trip page uses it to show what we'll search for, the booking uses it to search.
//
// Template values mean:
//   "required"  → must come from the input. If it can't be derived, the trip page asks the customer to enter it.
//   "optional"  → left out unless the input gives a good reason to set it (each set option carries that reason).
//   any value   → a preset. Kept unless the input says something different.

import TEMPLATE_JSON from "@/docs/get-offers.request.template.json";
import FIELDS_JSON from "@/docs/get-offers.fields.json";
import { SIXT_ID } from "./profile";
import type { Trip } from "./types";

type Template = Record<string, unknown>;
export const TEMPLATE = TEMPLATE_JSON as Template;

export const CAR_GROUPS: string[] = FIELDS_JSON.request.car_group_types.enum;

/** Optional / preset fields the AI may set from the input. Dates, times, places, passengers and bags come from the trip. */
export const CHOOSABLE = ["car_group_types", "transmission_type", "has_navigation", "show_electric_only", "show_cheapest_only", "show_most_expensive", "vehicle_type", "driver_age"] as const;
export type Choosable = (typeof CHOOSABLE)[number];
export type Choice = { value: unknown; reason: string };
export type Choices = Partial<Record<Choosable, Choice>>;

const LABEL: Record<string, string> = {
  pickup_location_selection_id: "Pickup place",
  return_location_selection_id: "Return place",
  pickup_date: "Pickup date",
  return_date: "Return date",
  pickup_time: "Pickup time",
  return_time: "Return time",
  car_group_types: "Car class",
  min_passengers_count: "Seats at least",
  min_bags_count: "Bags at least",
  transmission_type: "Gearbox",
  has_navigation: "Built-in GPS",
  show_electric_only: "Electric only",
  show_cheapest_only: "Cheapest 8 only",
  show_most_expensive: "Premium cars only",
  vehicle_type: "Vehicle type",
  driver_age: "Driver age",
  language: "Language",
};
export const labelOf = (k: string) => LABEL[k] ?? k;

// ---------------------------------------------------------------- required trip fields

/** A trip field is missing when nothing in the input gave it a value. */
export const isMissing = (f?: { value: unknown; source?: { kind?: string } }) =>
  !f || f.source?.kind === "missing" || f.value === "" || f.value === null || f.value === undefined;

/** Required GetOffers fields mapped to the trip field the customer fills in. */
export const REQUIRED_TRIP_FIELDS = [
  { key: "pickup_location_selection_id", trip: "pickupQuery", label: "Where do you pick the car up?", input: "place" },
  { key: "pickup_date", trip: "pickupDate", label: "Pickup date", input: "date" },
  { key: "return_location_selection_id", trip: "returnQuery", label: "Where do you return it?", input: "place" },
  { key: "return_date", trip: "returnDate", label: "Return date", input: "date" },
] as const;

export function missingRequired(trip: Trip) {
  return REQUIRED_TRIP_FIELDS.filter((r) => isMissing(trip[r.trip]));
}

// ---------------------------------------------------------------- validation of AI choices

function valid(k: Choosable, v: unknown): unknown {
  switch (k) {
    case "car_group_types": {
      const arr = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string" && CAR_GROUPS.includes(x));
      return arr.length ? [...new Set(arr)].slice(0, 6) : undefined;
    }
    case "transmission_type":
      return v === "automatic" || v === "manual" ? v : undefined;
    case "vehicle_type":
      return v === 1 || v === 2 ? v : undefined;
    case "driver_age":
      return typeof v === "number" && v >= 18 && v <= 99 ? Math.round(v) : undefined;
    default:
      return v === true ? true : undefined; // boolean filters are only worth setting when on
  }
}

/** Keep only well-formed choices with a reason. Never both "cheapest" and "most expensive". */
export function cleanChoices(raw: unknown): Choices {
  const out: Choices = {};
  if (!raw || typeof raw !== "object") return out;
  for (const k of CHOOSABLE) {
    const c = (raw as Record<string, { value?: unknown; reason?: unknown }>)[k];
    if (!c || typeof c.reason !== "string" || !c.reason.trim()) continue;
    const v = valid(k, c.value);
    if (v === undefined) continue;
    if (JSON.stringify(v) === JSON.stringify(TEMPLATE[k])) continue; // same as the preset: nothing to show
    out[k] = { value: v, reason: c.reason.trim() };
  }
  if (out.show_cheapest_only && out.show_most_expensive) delete out.show_most_expensive;
  return out;
}

// ---------------------------------------------------------------- the request

/** Age in whole years on a given day (YYYY-MM-DD). */
export const ageOn = (dob: string, day: string) => {
  const [y, m, d] = dob.split("-").map(Number);
  const [Y, M, D] = day.split("-").map(Number);
  return Y - y - (M < m || (M === m && D < d) ? 1 : 0);
};

export type RowStatus = "required" | "missing" | "preset" | "changed" | "added";
export type Row = { key: string; label: string; value: string; status: RowStatus; reason?: string };

const show = (v: unknown): string =>
  Array.isArray(v) ? v.map((x) => String(x).toLowerCase().replace(/_/g, " ").replace(/\bsuv\b/g, "SUV")).join(" or ")
  : v === true ? "Yes"
  : typeof v === "string" ? v.replace(/_/g, " ")
  : String(v);

/** "said", "file", "email" and anything the customer typed count as given; "assumed" and "missing" don't. */
const given = (f?: { source?: { kind?: string } }) => !!f && f.source?.kind !== "assumed" && f.source?.kind !== "missing";

/**
 * The GetOffers request for this trip: template presets, required fields from the trip, and optional fields only where
 * the input gives a reason. `ids` are the location_selection_ids from SelectLocation (only known at booking time).
 * driver_age starts as the SIXT ID driver's age at pickup, before the input is applied; an age from the input replaces it.
 */
export function buildOfferRequest(trip: Trip, choices: Choices = {}, ids?: { pickup: string; ret: string }, driverDob: string | undefined = SIXT_ID.date_of_birth) {
  const request: Record<string, unknown> = {};
  const rows: Row[] = [];
  const set = (key: string, value: unknown, status: RowStatus, reason?: string) => {
    request[key] = value;
    rows.push({ key, label: labelOf(key), value: show(value), status, reason });
  };

  // 1. required
  for (const r of REQUIRED_TRIP_FIELDS) {
    const f = trip[r.trip];
    if (isMissing(f)) { rows.push({ key: r.key, label: labelOf(r.key), value: "Needed", status: "missing", reason: "Not in what you told us. Please enter it." }); continue; }
    const id = r.key === "pickup_location_selection_id" ? ids?.pickup : r.key === "return_location_selection_id" ? ids?.ret : undefined;
    request[r.key] = id ?? f.value;
    rows.push({ key: r.key, label: labelOf(r.key), value: String(f.value), status: "required", reason: f.source.label });
  }

  // 2. trip-derived optional fields: only if the input actually said it
  if (given(trip.pickupTime) && trip.pickupTime.value) set("pickup_time", trip.pickupTime.value, "added", trip.pickupTime.source.label);
  // the return time is always sent: what they said, or 17:00 when nothing was given (shown on the trip page either way)
  if (trip.returnTime.value) set("return_time", trip.returnTime.value, "added", trip.returnTime.source.label);

  const people = trip.adults.value + trip.children.value.length;
  const peopleGiven = given(trip.adults) || (trip.children.value.length > 0 && given(trip.children));
  const presetSeats = TEMPLATE.min_passengers_count;
  if (peopleGiven && people !== presetSeats) set("min_passengers_count", people, typeof presetSeats === "number" ? "changed" : "added", `${people} travellers`);
  else if (typeof presetSeats === "number") set("min_passengers_count", presetSeats, "preset");

  if (given(trip.bags) && trip.bags.value > 0) set("min_bags_count", trip.bags.value, "added", trip.bags.source.label);

  // 3. Profile values go in before the input: the SIXT ID driver's age at pickup
  const profile: Partial<Record<Choosable, Choice>> = {};
  const age = driverDob ? ageOn(driverDob, trip.pickupDate.value || new Date().toISOString().slice(0, 10)) : undefined;
  if (age && age >= 18 && age <= 99) profile.driver_age = { value: age, reason: `From your SIXT ID: you'll be ${age} at pickup.` };

  // 4. AI / rule choices from the input, then profile values, then remaining template presets
  for (const k of CHOOSABLE) {
    const c = choices[k];
    const base = profile[k];
    const preset = TEMPLATE[k];
    const isPreset = preset !== "optional" && preset !== "required" && preset !== undefined;
    if (c && base && JSON.stringify(c.value) === JSON.stringify(base.value)) set(k, base.value, "preset", base.reason);
    else if (c) set(k, c.value, isPreset || base ? "changed" : "added", c.reason);
    else if (base) set(k, base.value, "preset", base.reason);
    else if (isPreset) set(k, preset, "preset");
  }
  if (typeof TEMPLATE.language === "string") set("language", TEMPLATE.language, "preset");

  // Never set from the input: pagination belongs to the search itself
  const open = Object.keys(TEMPLATE).filter((k) => TEMPLATE[k] === "optional" && !(k in request) && k !== "offer_matrix_id" && k !== "page");
  return { request, rows, open: open.map(labelOf), missing: rows.filter((r) => r.status === "missing") };
}
