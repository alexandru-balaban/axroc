import { callTool } from "./mcp";
import { chooseAddOns, recommendProtection } from "./ai";
import type { AddOn, AddOnChoice, Driver, ExtraDay, Offer, PreparedBooking, PrepareOptions, ProtectionOption, Trip, TraceStep, Upsell } from "./types";
import { askJson } from "./llm";
import { historyProfile, PAST_RENTALS } from "./history";
import { buildOfferRequest, missingRequired } from "./offers-request";
import { ruleSearchOptions } from "./ai";
import { pickBranch } from "./locations";

const LANG = "en";

/** The branch picked on the trip page if it still matches the place, otherwise the best branch by rules. */
async function selectLocation(trip: Trip, purpose: 1 | 2, note: string, trace: TraceStep[]) {
  const query = purpose === 1 ? trip.pickupQuery.value : trip.returnQuery.value;
  const known = purpose === 1 ? trip.pickupBranch : trip.returnBranch;
  const branch = known && known.title === query ? known : (await pickBranch(query, trip, note, { trace, purpose: purpose === 1 ? "pickup" : "return" }))?.branch;
  if (!branch) throw new Error(`No SIXT branch found for “${query}”`);
  const sel = await callTool<any>(
    "SelectLocation",
    { location_id: branch.id, location_purpose: purpose, vehicle_type: 1, language: LANG },
    trace,
    `Select ${branch.title}`,
  );
  return { id: sel.location_selection_id as string, title: (sel.title ?? branch.title) as string };
}

function normalizeOffer(o: any): Offer {
  return { ...o, image: o.image ?? o.vehicle_images_v2?.[0]?.images?.[0]?.medium_url };
}

/**
 * Pick the car for the group. Lowest score wins; the tiers are far apart, so each one only breaks ties of the one above:
 *   1000 each: must fit — enough seats, room for the bags (one bag less is fine)
 *    100 each: what the search asked for — car class, gearbox, electric (SIXT filters on these, this catches what slips through)
 *     10:      no gearbox asked for → prefer automatic
 *    < 1:      cheapest
 * Navigation is not scored: offers carry no GPS field, so it is only handled by has_navigation in the GetOffers request.
 */
export function pickOffer(offers: Offer[], trip: Trip, search: Record<string, unknown> = {}): Offer {
  const people = trip.adults.value + trip.children.value.length;
  const bags = trip.bags.value;
  const groups = Array.isArray(search.car_group_types) ? (search.car_group_types as string[]) : [];
  const gearbox = search.transmission_type === "automatic" || search.transmission_type === "manual" ? search.transmission_type : undefined;
  const maxPrice = Math.max(...offers.map((o) => o.price_total.display_amount.value), 1);
  const score = (o: Offer) =>
    (o.passengers_count >= people ? 0 : 1000) +
    (o.bags_count >= bags - 1 ? 0 : 1000) +
    (groups.length && !groups.includes(o.group_type) ? 100 : 0) +
    (gearbox && o.transmission_type !== gearbox ? 100 : 0) +
    (search.show_electric_only === true && !o.is_electric ? 100 : 0) +
    (!gearbox && o.transmission_type !== "automatic" ? 10 : 0) +
    o.price_total.display_amount.value / (maxPrice + 1);
  return [...offers].sort((a, b) => score(a) - score(b))[0];
}

export async function prepareBooking(trip: Trip, note: string, driver: Driver, opts: PrepareOptions = {}): Promise<PreparedBooking> {
  const trace: TraceStep[] = [];
  const people = trip.adults.value + trip.children.value.length;
  const missing = missingRequired(trip);
  if (missing.length) throw new Error(`Missing ${missing.map((m) => m.label.toLowerCase()).join(", ")}`);

  const pickup = await selectLocation(trip, 1, note, trace);
  const ret =
    trip.returnQuery.value.trim().toLowerCase() === trip.pickupQuery.value.trim().toLowerCase()
      ? pickup
      : await selectLocation(trip, 2, note, trace);

  // GetOffers request from docs/get-offers.request.template.json: required fields from the trip, presets kept unless
  // the input changed them, optional filters only where the trip page showed a reason for them.
  const { request: search } = buildOfferRequest(trip, opts.search ?? ruleSearchOptions(trip, note), { pickup: pickup.id, ret: ret.id });
  const offersRes = await callTool<any>("GetOffers", search, trace, `Find cars for ${people} people`);
  let offers: Offer[] = (offersRes.offers ?? []).map(normalizeOffer);
  if (offersRes.has_more) {
    // Second page: more choice for the upsell (results come cheapest first)
    const p2 = await callTool<any>("GetOffers", { ...search, offer_matrix_id: offersRes.offer_matrix_id, page: 2 }, trace, "Look at more cars").catch(() => null);
    offers = [...offers, ...((p2?.offers ?? []) as any[]).map(normalizeOffer)];
  }
  if (!offers.length) throw new Error("No cars available for these dates");
  const offer = (opts.offerId && offers.find((o) => o.offer_id === opts.offerId)) || pickOffer(offers, trip, search);
  const days = rentalDays(trip);

  // Upsell 1: a better car, 10-15% more, picked from what this customer rented before
  const upsell = opts.offerId ? undefined : await pickUpsell(offers, offer, trip);

  // Upsell 2: one more day. Priced with a real search so the number is SIXT's, not ours.
  let extraDay = await priceExtraDay(search, offer, trip, days, trace);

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
  const recommended = recommendProtection(trip, prot.packages ?? []);
  const chosenPkg = opts.packageId ? packages.find((p) => p.id === opts.packageId) : undefined;
  const protection = chosenPkg ? { id: chosenPkg.id, name: chosenPkg.name, reason: chosenPkg.id === recommended.id ? recommended.reason : `Your choice. ${chosenPkg.deductible_text ?? ""}`.trim() } : recommended;

  const addonsRes = await callTool<any>("GetAddOns", base, trace, "Load extras");
  const available: AddOn[] = (addonsRes.addons ?? []).map((a: any) => ({ ...a, is_protection: !!a.is_protection }));
  const addOns = opts.addOns ?? (await chooseAddOns(trip, note, available));

  await callTool(
    "ConfigureAddOns",
    { ...base, packages: [protection.id], product_options: addOns.map(({ charge_code, quantity }) => ({ charge_code, quantity })) },
    trace,
    `Add ${protection.name}${addOns.length ? " + " + addOns.map((a) => a.title).join(", ") : ""}`,
  );

  // The extra-day price must include one more day of protection and per-day extras, not just the car
  if (extraDay) {
    const perDay = (label?: string) => (label && /day/.test(label) ? parseFloat(label) || 0 : 0);
    const protPerDay = Number((prot.packages ?? []).find((p: any) => String(p.id) === protection.id)?.price ?? 0);
    const extrasPerDay = addOns.reduce((sum, a) => sum + perDay(a.price_label ?? available.find((x) => x.charge_code === a.charge_code)?.price_label) * a.quantity, 0);
    extraDay.extraTotal = Math.round((extraDay.extraTotal + protPerDay + extrasPerDay) * 100) / 100;
  }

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
    days,
    upsell,
    extraDay,
    summary: {
      total_price: s.total_price,
      pickup_at: s.pickup_at,
      return_at: s.return_at,
      pickup_location: s.pickup_location,
      return_location: s.return_location,
      payment_plan: s.payment_plan,
      terms: s.terms ?? [],
      price_breakdown: s.price_breakdown ?? [],
      vehicle: s.vehicle ?? { title: offer.title, sub_title: offer.subtitle, image: offer.image },
    },
    trace,
  };
}

function rentalDays(trip: Trip) {
  const a = new Date(`${trip.pickupDate.value}T${trip.pickupTime.value}`);
  const b = new Date(`${trip.returnDate.value}T${trip.returnTime.value}`);
  return Math.max(1, Math.ceil((+b - +a) / 864e5 - 0.05));
}

const addDay = (date: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

const total = (o: Offer) => o.price_total.display_amount.value;

/** Better car for +10-15%: fits the group, at least as much luggage room, ideally the class they keep renting. */
async function pickUpsell(offers: Offer[], base: Offer, trip: Trip): Promise<Upsell | undefined> {
  const people = trip.adults.value + trip.children.value.length;
  const prof = historyProfile();
  const b = total(base);
  const better = (o: Offer) =>
    o.offer_id !== base.offer_id && o.passengers_count >= people && o.bags_count >= base.bags_count &&
    (o.group_type !== base.group_type || o.bags_count > base.bags_count || o.title !== base.title);
  const score = (o: Offer) => {
    const pct = (total(o) - b) / b;
    return Math.abs(pct - 0.125) * 10 + (o.group_type === prof.favGroup || o.group_type.includes(prof.favGroup) ? 0 : 0.6) + (o.transmission_type === "automatic" ? 0 : 0.4);
  };
  const inBand = offers.filter((o) => better(o) && total(o) > b * 1.07 && total(o) <= b * 1.2);
  const pool = inBand.length ? inBand : offers.filter((o) => better(o) && total(o) > b && total(o) <= b * 1.3);
  const pick = [...pool].sort((x, y) => score(x) - score(y))[0];
  if (!pick) return undefined;
  const extraTotal = Math.round((total(pick) - b) * 100) / 100;
  const pct = Math.round(((total(pick) - b) / b) * 100);

  const llm = await askJson<{ reason: string }>(
    `You are a friendly SIXT travel advisor who remembers this customer. Write a short personal tip (max 25 words, second person) about ONE car
that would suit this trip better. Sound like a friend who knows their taste: mention one thing they liked before and one way it helps on this trip.
Never use sales words (upgrade, deal, offer, only, save, premium) and don't mention the price. Schema: {"reason":string}`,
    JSON.stringify({ past: PAST_RENTALS, trip: { destination: trip.destination.value, people, bags: trip.bags.value, hints: trip.hints }, current: { title: base.title, group: base.group_type, bags: base.bags_count, transmission: base.transmission_type }, upgrade: { title: pick.title, group: pick.group_type, bags: pick.bags_count, transmission: pick.transmission_type, extra: `€${extraTotal}` } }),
  );
  const favRaw = prof.favGroup.toLowerCase().replace(/_/g, " ");
  const fav = favRaw === "suv" ? "an SUV" : /^[aeiou]/.test(favRaw) ? `an ${favRaw}` : `a ${favRaw}`;
  const reason = llm?.reason ?? (
    pick.group_type === prof.favGroup
      ? `You went for ${fav} on ${prof.favCount} of your last ${prof.count} trips. The ${pick.title} feels like that, with room for ${pick.bags_count} bags${pick.transmission_type === "automatic" ? " and an automatic for the mountain roads" : ""}.`
      : `Your last trips were in the ${prof.cars.slice(0, 2).join(" and ")}. The ${pick.title} is closer to what you like: ${pick.bags_count} bags, ${pick.transmission_type}.`
  );
  return { offer: pick, extraTotal, pct, reason, basedOn: prof.count };
}

async function priceExtraDay(search: Record<string, unknown>, offer: Offer, trip: Trip, days: number, trace: TraceStep[]): Promise<ExtraDay | undefined> {
  const newReturnDate = addDay(trip.returnDate.value);
  const res = await callTool<any>("GetOffers", { ...search, return_date: newReturnDate }, trace, `Price ${days + 1} days instead of ${days}`).catch(() => null);
  let list: Offer[] = (res?.offers ?? []).map(normalizeOffer);
  const find = () => list.find((o) => o.offer_id === offer.offer_id);
  if (!find() && res?.has_more) {
    // Results are cheapest first, 8 per page: a pricier car can be on page 2
    const p2 = await callTool<any>("GetOffers", { ...search, return_date: newReturnDate, offer_matrix_id: res.offer_matrix_id, page: 2 }, trace, "Price the extra day (page 2)").catch(() => null);
    list = [...list, ...((p2?.offers ?? []) as any[]).map(normalizeOffer)];
  }
  const same = list.find((o) => o.offer_id === offer.offer_id) ?? list.find((o) => o.title === offer.title && o.transmission_type === offer.transmission_type);
  // Always offer the extra day. If SIXT's +1-day search didn't return this car, estimate from today's daily rate;
  // accepting re-books with SIXT, so the Book button always shows the real price.
  if (!same) return { days: days + 1, newReturnDate, extraTotal: Math.round(offer.price_per_day.display_amount.value * 100) / 100, estimated: true };
  // Can be negative: longer rentals often get a cheaper rate, which makes "one more day" an even better offer.
  const extraTotal = Math.round((total(same) - total(offer)) * 100) / 100;
  return { days: days + 1, newReturnDate, extraTotal };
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
      payment_plan: s.payment_plan, terms: s.terms ?? [], price_breakdown: s.price_breakdown ?? [], vehicle: s.vehicle,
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
