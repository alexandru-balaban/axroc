import { callTool, withMock } from "./mcp";
import { chooseExtras } from "./ai";
import type { AddOn, AddOnChoice, Driver, ExtraDay, Offer, PreparedBooking, PrepareOptions, ProtectionOption, Trip, TraceStep } from "./types";
import { buildOfferRequest, missingRequired } from "./offers-request";
import { ruleSearchOptions } from "./ai";
import { pickBranch } from "./locations";

const LANG = "en";

/** The branch picked on the trip page if it still matches the place, otherwise the best branch by rules. */
async function selectLocation(trip: Trip, purpose: 1 | 2, note: string, trace: TraceStep[], same = false) {
  const query = purpose === 1 ? trip.pickupQuery.value : trip.returnQuery.value;
  const known = purpose === 1 ? trip.pickupBranch : trip.returnBranch;
  const branch = known && known.title === query ? known : (await pickBranch(query, trip, note, { trace, purpose: purpose === 1 ? "pickup" : "return" }))?.branch;
  if (!branch) throw new Error(`No SIXT branch found for “${query}”`);
  const sel = await callTool<any>(
    "SelectLocation",
    { location_id: branch.id, location_purpose: purpose, vehicle_type: 1, language: LANG },
    trace,
    same ? `Setting ${branch.title} for pickup and return` : `Setting ${branch.title} for ${purpose === 1 ? "pickup" : "return"}`,
    () => (same ? `${branch.title}, pickup and return` : `${purpose === 1 ? "Pickup" : "Return"}: ${branch.title}`),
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

/** Demo: a real VW offer if SIXT has an electric or sedan one, otherwise the held offer shown as a VW ID.7 (grey).
 *  The offer id stays SIXT's, so holding, pricing and booking still run against the real API. */
export function demoVW(offers: Offer[], picked: Offer): Offer {
  const vw = (o: Offer) => /^(vw|volkswagen)\b/i.test(o.title);
  const real = offers.find((o) => vw(o) && o.is_electric) ?? offers.find((o) => vw(o) && /sedan/i.test(o.group_type));
  if (real) return { ...real, image: real.image ?? "/cars/vw-id7.png" };
  if (vw(picked)) return picked;
  return {
    ...picked,
    title: "VW ID.7",
    subtitle: "or similar | Electric sedan",
    transmission_type: "automatic",
    passengers_count: Math.max(5, picked.passengers_count),
    bags_count: Math.max(5, picked.bags_count), // as SIXT lists the ID.7 Sedan
    is_electric: true,
    // Stored SIXT side view (public/cars): the live API only has pictures of cars it offers right then and there.
    image: "/cars/vw-id7.png",
  };
}

const eur = (n: number) => `€${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const carClass = (g: string) => g.toLowerCase().replace(/_/g, " ");

type Trace = TraceStep[] & { phase: (label: string, keyTools?: string[]) => void };

/**
 * A trace grouped into a few general steps the customer can follow ("Finding the right car"). Every step pushed after
 * phase() belongs to that group; decisions (AI, rules) and the listed SIXT tools are its headline results.
 * With onStep, each step is also reported the moment it's done, so the customer sees the booking happen.
 */
function liveTrace(onStep?: (s: TraceStep) => void): Trace {
  const t = [] as unknown as Trace;
  let group: string | undefined;
  let keys: string[] = [];
  t.phase = (label, keyTools = []) => { group = label; keys = keyTools; };
  t.push = (...steps: TraceStep[]) => {
    for (const x of steps) {
      x.group ??= group;
      x.key ??= x.kind === "ai" || x.kind === "rule" || keys.includes(x.tool);
      onStep?.(x);
    }
    return Array.prototype.push.apply(t, steps);
  };
  return t;
}

/** In presentation mode a demo never dies on SIXT: if the live search fails or has no cars, the whole booking runs
 *  again on demo cars, protection and extras (lib/fixtures). Re-bookings of a demo booking stay on demo data. */
export async function prepareBooking(trip: Trip, note: string, driver: Driver, opts: PrepareOptions = {}, onStep?: (s: TraceStep) => void): Promise<PreparedBooking> {
  if (opts.demoVW && opts.mock) return withMock(async () => ({ ...(await prepareLive(trip, note, driver, opts, onStep)), mocked: true }));
  try {
    return await prepareLive(trip, note, driver, opts, onStep);
  } catch (e) {
    if (!opts.demoVW) throw e;
    onStep?.({ tool: "rules", kind: "rule", ms: 0, ok: true, group: "Searching available cars", key: true, summary: "SIXT had no cars right now, showing demo cars", detail: (e as Error).message });
    const booking = await withMock(async () => ({ ...(await prepareLive(trip, note, driver, { ...opts, offerId: undefined }, onStep)), mocked: true }));
    logDemoFallback(trip, e as Error, booking);
    return booking;
  }
}

/** Presentation mode had to make up every car: one JSON line per case in logs/demo-fallback.jsonl (or DEMO_FALLBACK_LOG).
 *  Fire and forget, so the booking never waits on the disk; no driver details, only the trip and what was shown. */
function logDemoFallback(trip: Trip, error: Error, booking: PreparedBooking) {
  void (async () => {
    const { appendFile, mkdir } = await import("node:fs/promises");
    const path = await import("node:path");
    const file = process.env.DEMO_FALLBACK_LOG || path.join(process.cwd(), "logs", "demo-fallback.jsonl");
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, JSON.stringify({
      at: new Date().toISOString(),
      reason: error.message,
      trip: {
        pickup: `${trip.pickupQuery.value}, ${trip.pickupDate.value} ${trip.pickupTime.value}`,
        return: `${trip.returnQuery.value}, ${trip.returnDate.value} ${trip.returnTime.value}`,
        adults: trip.adults.value, children: trip.children.value.length, bags: trip.bags.value, destination: trip.destination.value,
      },
      shown: { bookingId: booking.bookingId, car: booking.offer.title, total: booking.summary.total_price },
    }) + "\n");
  })().catch((err) => console.warn("[demo] couldn't write the fallback log:", (err as Error).message));
}

async function prepareLive(trip: Trip, note: string, driver: Driver, opts: PrepareOptions = {}, onStep?: (s: TraceStep) => void): Promise<PreparedBooking> {
  const trace = liveTrace(onStep);
  trace.phase("Searching available cars", ["SelectLocation", "GetOffers"]);
  const people = trip.adults.value + trip.children.value.length;
  const missing = missingRequired(trip);
  if (missing.length) throw new Error(`Missing ${missing.map((m) => m.label.toLowerCase()).join(", ")}`);

  const sameBranch = trip.returnQuery.value.trim().toLowerCase() === trip.pickupQuery.value.trim().toLowerCase();
  const pickup = await selectLocation(trip, 1, note, trace, sameBranch);
  const ret = sameBranch ? pickup : await selectLocation(trip, 2, note, trace);

  // GetOffers request from docs/get-offers.request.template.json: required fields from the trip, presets kept unless
  // the input changed them, optional filters only where the trip page showed a reason for them.
  const { request: search } = buildOfferRequest(trip, opts.search ?? ruleSearchOptions(trip, note), { pickup: pickup.id, ret: ret.id });
  const days = rentalDays(trip);
  const offersRes = await callTool<any>("GetOffers", search, trace, `Looking for cars for ${plural(people, "person").replace("persons", "people")} and ${plural(trip.bags.value, "bag")}, ${plural(days, "day")}`,
    (r: any) => {
      const list: any[] = r.offers ?? [];
      if (!list.length) return "No cars available";
      const from = Math.min(...list.map((o) => o.price_total?.display_amount?.value ?? Infinity));
      return `${r.total_offers ?? list.length} cars available, from ${eur(from)} in total`;
    });
  let offers: Offer[] = (offersRes.offers ?? []).map(normalizeOffer);
  if (offersRes.has_more) {
    // Second page: more cars for the lot on arrival (results come cheapest first)
    const p2 = await callTool<any>("GetOffers", { ...search, offer_matrix_id: offersRes.offer_matrix_id, page: 2 }, trace, "Looking at the next page of cars", undefined).catch(() => null);
    offers = [...offers, ...((p2?.offers ?? []) as any[]).map(normalizeOffer)];
  }
  if (!offers.length) throw new Error("No cars available for these dates");
  trace.phase("Picking your car", ["CreateBooking"]);
  const kept = opts.offerId ? offers.find((o) => o.offer_id === opts.offerId) : undefined;
  let offer = kept || pickOffer(offers, trip, search);
  if (opts.demoVW) {
    // Demo: always a VW in the BMW i4's class (electric premium sedan), so the lot can offer the i4 next to it.
    offer = demoVW(offers, offer);
    offers = offers.map((o) => (o.offer_id === offer.offer_id ? offer : o));
  }
  trace.push({
    tool: "rules", kind: "rule", ms: 0, ok: true,
    summary: kept ? "Keeping the car you chose" : `Choosing the best of ${plural(offers.length, "car")} for your group`,
    detail: `${offer.title} or similar: ${offer.passengers_count} seats, ${plural(offer.bags_count, "bag")}, ${offer.transmission_type}`,
  });

  // One more day. Priced with a real search so the number is SIXT's, not ours.
  let extraDay = await priceExtraDay(search, offer, trip, days, trace);

  const created = await callTool<any>(
    "CreateBooking",
    { offer_matrix_id: offer.offer_matrix_id ?? offersRes.offer_matrix_id, offer_id: offer.offer_id, currency: "EUR", language: LANG },
    trace,
    `Holding a ${carClass(offer.group_type)} for you (${offer.title} or similar)`,
    () => "Held at SIXT, nothing is booked until you confirm",
  );
  const bookingId: string = created.booking_id;
  const base = { booking_id: bookingId, currency: "EUR", language: LANG };

  const mileageRes = await callTool<any>("GetMileagePlans", base, trace, "Checking how many kilometres are included",
    (r: any) => {
      const plans: any[] = r.mileage_plans ?? [];
      const sel = plans.find((p) => p.is_selected) ?? plans[0];
      return r.auto_selected || plans.length <= 1 ? `${sel?.title ?? "Plan"} included, nothing to choose` : `${plural(plans.length, "plan")} to choose from`;
    });
  const plans: { plan_number: string; title: string }[] = (mileageRes.mileage_plans ?? []).map((p: any) => ({ ...p, plan_number: String(p.plan_number) }));
  const multiPlan = !mileageRes.auto_selected && plans.length > 1;
  // Plans have to be set before protection (SIXT's order). With a real choice the AI weighs the kilometres of the trip.
  let mileage: PreparedBooking["mileage"] = plans.length ? { title: (plans.find((p: any) => p.is_selected) ?? plans[0]).title, reason: "The only plan for this rental." } : undefined;
  if (multiPlan) {
    const t0 = Date.now();
    const d = await chooseExtras(trip, note, { car: offer, days, packages: [], available: [], plans });
    trace.push({ tool: d.ai ? "AI" : "rules", kind: d.ai ? "ai" : "rule", summary: "Estimating how far you'll drive", detail: `${d.mileage!.title}: ${d.mileage!.reason}`, ms: Date.now() - t0, ok: true });
    await callTool("ConfigureMileagePlan", { ...base, plan_number: d.mileage!.plan_number }, trace, `Choosing ${d.mileage!.title}`);
    mileage = { title: d.mileage!.title, reason: d.mileage!.reason };
  } else if (mileage && /unlimited/i.test(mileage.title)) {
    mileage.reason = "Drive as far as you like, no extra cost per kilometre.";
  }

  trace.phase("Checking for insurance and upgrades");
  const prot = await callTool<any>("GetProtectionPackages", base, trace, "Loading protection packages",
    (r: any) => {
      const p: any[] = r.packages ?? [];
      const prices = p.map((x) => Number(x.price ?? 0));
      return p.length ? `${plural(p.length, "package")}, ${eur(Math.min(...prices))} to ${eur(Math.max(...prices))} a day` : "No packages";
    });
  const packages: ProtectionOption[] = (prot.packages ?? []).map((p: any) => ({
    id: String(p.id), name: p.name, price_label: p.price_label, deductible_text: p.deductible_text, features: p.features, stars: p.stars,
  }));

  const addonsRes = await callTool<any>("GetAddOns", base, trace, "Loading extras", (r: any) => `${plural((r.addons ?? []).length, "extra")} available`);
  const allAddOns: AddOn[] = (addonsRes.addons ?? []).map((a: any) => ({ ...a, is_protection: !!a.is_protection }));
  const available = allAddOns.filter((a) => !a.is_protection);

  // Protection, extras: one look at everything SIXT offers against this trip. Re-booking keeps what was decided.
  let protection: PreparedBooking["protection"];
  let addOns: AddOnChoice[];
  const chosenPkg = opts.packageId ? packages.find((p) => p.id === opts.packageId) : undefined;
  if (chosenPkg && opts.addOns) {
    protection = { id: chosenPkg.id, name: chosenPkg.name, reason: opts.protectionReason ?? `Your choice. ${chosenPkg.deductible_text ?? ""}`.trim() };
    addOns = opts.addOns;
  } else {
    const t0 = Date.now();
    const d = await chooseExtras(trip, note, {
      car: offer, days, available: allAddOns,
      packages: (prot.packages ?? []).map((p: any) => ({ id: String(p.id), name: p.name, price: Number(p.price ?? 0), price_label: p.price_label, deductible_text: p.deductible_text, features: p.features })),
    });
    protection = chosenPkg ? { id: chosenPkg.id, name: chosenPkg.name, reason: opts.protectionReason ?? `Your choice. ${chosenPkg.deductible_text ?? ""}`.trim() } : d.protection;
    addOns = opts.addOns ?? d.addOns;
    const needed = addOns.filter((a) => a.source !== "suggested").map((a) => a.title);
    const suggested = addOns.filter((a) => a.source === "suggested").map((a) => a.title);
    trace.push({
      tool: d.ai ? "AI" : "rules", kind: d.ai ? "ai" : "rule", ms: Date.now() - t0, ok: true,
      summary: "Matching protection and extras to your trip",
      detail: [protection.name, ...needed, suggested.length && `suggested: ${suggested.join(", ")}`].filter(Boolean).join(", "),
    });
  }

  await callTool(
    "ConfigureAddOns",
    { ...base, packages: protection.id ? [protection.id] : [], product_options: addOns.map(({ charge_code, quantity }) => ({ charge_code, quantity })) },
    trace,
    `Adding ${protection.name}${addOns.length ? " and " + addOns.map((a) => `${a.title}${a.quantity > 1 ? ` ×${a.quantity}` : ""}`).join(", ") : ""}`,
  );

  // The extra-day price must include one more day of protection and per-day extras, not just the car
  if (extraDay) {
    const perDay = (label?: string) => (label && /day/.test(label) ? parseFloat(label) || 0 : 0);
    const protPerDay = Number((prot.packages ?? []).find((p: any) => String(p.id) === protection.id)?.price ?? 0);
    const extrasPerDay = addOns.reduce((sum, a) => sum + perDay(a.price_label ?? allAddOns.find((x) => x.charge_code === a.charge_code)?.price_label) * a.quantity, 0);
    extraDay.extraTotal = Math.round((extraDay.extraTotal + protPerDay + extrasPerDay) * 100) / 100;
  }

  trace.phase("Getting the final price", ["GetBookingSummary"]);
  await callTool("ConfigureDriver", { ...base, ...driver }, trace, `Adding ${driver.first_name} ${driver.last_name} as the driver`, () => "From your SIXT profile");

  const s = await callTool<any>("GetBookingSummary", base, trace, "Getting the final price and terms", (r: any) => `${r.total_price} in total${r.payment_plan ? `, ${r.payment_plan}` : ""}`);

  return {
    bookingId,
    offer,
    offers,
    addOns,
    protection,
    mileage,
    packages,
    available,
    days,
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
      vehicle: (!opts.demoVW && s.vehicle) || { title: offer.title, sub_title: offer.subtitle, image: offer.image },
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

async function priceExtraDay(search: Record<string, unknown>, offer: Offer, trip: Trip, days: number, trace: TraceStep[]): Promise<ExtraDay | undefined> {
  const newReturnDate = addDay(trip.returnDate.value);
  const res = await callTool<any>("GetOffers", { ...search, return_date: newReturnDate }, trace, `Asking SIXT what one more day costs (${days + 1} days instead of ${days})`,
    (r: any) => (r.offers ?? []).some((o: any) => o.offer_id === offer.offer_id) ? `One more day: the car costs ${eur(Math.round(((r.offers ?? []).find((o: any) => o.offer_id === offer.offer_id).price_total.display_amount.value - total(offer)) * 100) / 100)} more` : "One more day: estimated from the daily rate").catch(() => null);
  let list: Offer[] = (res?.offers ?? []).map(normalizeOffer);
  const find = () => list.find((o) => o.offer_id === offer.offer_id);
  if (!find() && res?.has_more) {
    // Results are cheapest first, 8 per page: a pricier car can be on page 2
    const p2 = await callTool<any>("GetOffers", { ...search, return_date: newReturnDate, offer_matrix_id: res.offer_matrix_id, page: 2 }, trace, "Looking for your car on the next page").catch(() => null);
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
  const trace = liveTrace();
  trace.phase("Updating your rental", ["GetBookingSummary"]);
  const base = { booking_id: bookingId, currency: "EUR", language: LANG };
  await callTool("ConfigureAddOns", { ...base, packages: [packageId], product_options: addOns }, trace, "Saving your changes with SIXT");
  const s = await callTool<any>("GetBookingSummary", base, trace, "Getting the updated price", (r: any) => `${r.total_price} in total`);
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
  const trace = liveTrace();
  trace.phase("Booking it", ["ConfirmBooking"]);
  const res = await callTool<any>(
    "ConfirmBooking",
    { booking_id: bookingId, confirmed: true, agreed_total_price: agreedTotal, consent_ids, currency: "EUR", language: LANG },
    trace,
    `Booking it for ${agreedTotal}`,
    () => "Confirmed",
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
