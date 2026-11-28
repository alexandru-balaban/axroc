import { callTool } from "./mcp";
import { chooseAddOns, recommendProtection } from "./ai";
import type { AddOn, AddOnChoice, Driver, Offer, PreparedBooking, ProtectionOption, Trip, TraceStep } from "./types";

const LANG = "en";

async function selectLocation(query: string, purpose: 1 | 2, trace: TraceStep[]) {
  const s = await callTool<any>("SuggestLocations", { query, language: LANG }, trace, `Search “${query}”`);
  const loc = s.suggestions?.find((x: any) => x.location?.is_sixt_branch) ?? s.suggestions?.[0];
  if (!loc) throw new Error(`No SIXT branch found for “${query}”`);
  const sel = await callTool<any>(
    "SelectLocation",
    { location_id: loc.location.location_id, location_purpose: purpose, vehicle_type: 1, language: LANG },
    trace,
    `Select ${loc.location.title}`,
  );
  return { id: sel.location_selection_id as string, title: (sel.title ?? loc.location.title) as string };
}

function normalizeOffer(o: any): Offer {
  return { ...o, image: o.image ?? o.vehicle_images_v2?.[0]?.images?.[0]?.medium_url };
}

/** Pick the size class for the group: enough seats, room for bags, prefer automatic, then cheapest. */
function pickOffer(offers: Offer[], trip: Trip): Offer {
  const bags = trip.bags.value;
  const score = (o: Offer) =>
    (o.bags_count >= bags - 1 ? 0 : 1000) + (o.transmission_type === "automatic" ? 0 : 100) + o.price_total.display_amount.value / 1000;
  return [...offers].sort((a, b) => score(a) - score(b))[0];
}

export async function prepareBooking(trip: Trip, note: string, driver: Driver): Promise<PreparedBooking> {
  const trace: TraceStep[] = [];
  const people = trip.adults.value + trip.children.value.length;

  const pickup = await selectLocation(trip.pickupQuery.value, 1, trace);
  const ret =
    trip.returnQuery.value.trim().toLowerCase() === trip.pickupQuery.value.trim().toLowerCase()
      ? pickup
      : await selectLocation(trip.returnQuery.value, 2, trace);

  const offersRes = await callTool<any>(
    "GetOffers",
    {
      pickup_location_selection_id: pickup.id,
      return_location_selection_id: ret.id,
      pickup_date: trip.pickupDate.value,
      return_date: trip.returnDate.value,
      pickup_time: trip.pickupTime.value,
      return_time: trip.returnTime.value,
      min_passengers_count: people,
      language: LANG,
    },
    trace,
    `Find cars for ${people} people`,
  );
  const offers: Offer[] = (offersRes.offers ?? []).map(normalizeOffer);
  if (!offers.length) throw new Error("No cars available for these dates");
  const offer = pickOffer(offers, trip);

  const created = await callTool<any>(
    "CreateBooking",
    { offer_matrix_id: offer.offer_matrix_id ?? offersRes.offer_matrix_id, offer_id: offer.offer_id, currency: "EUR", language: LANG },
    trace,
    `Hold a ${offer.group_type.toLowerCase().replace(/_/g, " ")} (${offer.title} or similar)`,
  );
  const bookingId: string = created.booking_id;
  const base = { booking_id: bookingId, currency: "EUR", language: LANG };

  const mileage = await callTool<any>("GetMileagePlans", base, trace, "Check mileage plans");
  if (!mileage.auto_selected) {
    const plans: any[] = mileage.mileage_plans ?? [];
    const plan = plans.find((p) => /unlimited/i.test(p.title)) ?? plans[0];
    if (plan) await callTool("ConfigureMileagePlan", { ...base, plan_number: plan.plan_number }, trace, `Choose “${plan.title}”`);
  }

  const prot = await callTool<any>("GetProtectionPackages", base, trace, "Load protection options");
  const packages: ProtectionOption[] = (prot.packages ?? []).map((p: any) => ({
    id: String(p.id), name: p.name, price_label: p.price_label, deductible_text: p.deductible_text, features: p.features, stars: p.stars,
  }));
  const protection = recommendProtection(trip, prot.packages ?? []);

  const addonsRes = await callTool<any>("GetAddOns", base, trace, "Load extras");
  const available: AddOn[] = (addonsRes.addons ?? []).map((a: any) => ({ ...a, is_protection: !!a.is_protection }));
  const addOns = await chooseAddOns(trip, note, available);

  await callTool(
    "ConfigureAddOns",
    { ...base, packages: [protection.id], product_options: addOns.map(({ charge_code, quantity }) => ({ charge_code, quantity })) },
    trace,
    `Add ${protection.name}${addOns.length ? " + " + addOns.map((a) => a.title).join(", ") : ""}`,
  );

  await callTool("ConfigureDriver", { ...base, ...driver }, trace, `Driver: ${driver.first_name} ${driver.last_name}`);

  const s = await callTool<any>("GetBookingSummary", base, trace, "Get final price and terms");

  return {
    bookingId,
    offer,
    offers,
    addOns,
    protection,
    packages,
    available: available.filter((a) => !a.is_protection),
    summary: {
      total_price: s.total_price,
      pickup_at: s.pickup_at,
      return_at: s.return_at,
      pickup_location: s.pickup_location,
      return_location: s.return_location,
      payment_plan: s.payment_plan,
      terms: s.terms ?? [],
      vehicle: s.vehicle ?? { title: offer.title, sub_title: offer.subtitle, image: offer.image },
    },
    trace,
  };
}

/** Customer edits the review: change protection package and/or extras, then re-read price and terms. */
export async function updateBooking(bookingId: string, packageId: string, addOns: { charge_code: string; quantity: number }[]) {
  const trace: TraceStep[] = [];
  const base = { booking_id: bookingId, currency: "EUR", language: LANG };
  await callTool("ConfigureAddOns", { ...base, packages: [packageId], product_options: addOns }, trace, "Apply your changes");
  const s = await callTool<any>("GetBookingSummary", base, trace, "Get updated price");
  return {
    summary: {
      total_price: s.total_price, pickup_at: s.pickup_at, return_at: s.return_at,
      pickup_location: s.pickup_location, return_location: s.return_location,
      payment_plan: s.payment_plan, terms: s.terms ?? [], vehicle: s.vehicle,
    },
    trace,
  };
}

/** Only called after the user explicitly tapped "Book" on the summary they saw. */
export async function confirmBooking(bookingId: string, agreedTotal: string, terms: { consent_id: string; required: boolean; type: string; confirmation: string }[], whatsapp: boolean) {
  const consent_ids = terms
    .filter((t) => t.confirmation !== "none")
    .filter((t) => (t.type === "text_message_v2" ? whatsapp : t.type === "no_text_message" ? !whatsapp : true))
    .map((t) => t.consent_id);
  const trace: TraceStep[] = [];
  const res = await callTool<any>(
    "ConfirmBooking",
    { booking_id: bookingId, confirmed: true, agreed_total_price: agreedTotal, consent_ids, currency: "EUR", language: LANG },
    trace,
    "Confirm reservation",
  );
  return { reservationId: findReservationId(res), raw: res, trace };
}

/** The confirm response shape isn't documented: find the reservation number wherever it is, always as a string. */
function findReservationId(res: unknown): string {
  const seen: unknown[] = [];
  const walk = (o: unknown): string | null => {
    if (!o || typeof o !== "object" || seen.includes(o)) return null;
    seen.push(o);
    for (const [k, v] of Object.entries(o)) {
      if (/reservation(_?id|_?number)?$|confirmation(_?number)?$/i.test(k) && (typeof v === "string" || typeof v === "number")) return String(v);
    }
    for (const v of Object.values(o)) {
      const r = walk(v);
      if (r) return r;
    }
    return null;
  };
  return walk(res) ?? "confirmed";
}

export async function cancelBooking(reservationId: string, lastName: string, email: string, confirmed: boolean, agreed?: { amount: number; currency: string }) {
  return callTool<any>("CancelBooking", {
    reservation_id: reservationId,
    last_name: lastName,
    email,
    confirmed,
    ...(confirmed && agreed ? { agreed_amount: agreed.amount, agreed_currency: agreed.currency } : {}),
    language: LANG,
  });
}
