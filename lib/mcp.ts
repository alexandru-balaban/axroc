import offersFx from "./fixtures/offers.json";
import addonsFx from "./fixtures/addons.json";
import protectionFx from "./fixtures/protection.json";
import { AsyncLocalStorage } from "node:async_hooks";
import type { TraceStep } from "./types";

const URL_ = process.env.SIXT_MCP_URL || "https://hackatum26-mcp-stage.goorange.sixt.com/customer/mcp";
const MOCK = process.env.SIXT_MCP_MOCK === "1";
// Debug: set MCP_WIRE_LOG=<file> to append every raw request/response exchanged with the MCP as JSON lines.
const WIRE_LOG = process.env.MCP_WIRE_LOG;

async function wireLog(entry: Record<string, unknown>) {
  if (!WIRE_LOG) return;
  const { appendFile } = await import("node:fs/promises");
  await appendFile(WIRE_LOG, JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n").catch(() => {});
}

// Presentation mode fallback: everything run inside withMock() uses the mock tools. Bookings and reservations made
// there are remembered, so later calls about them (update, confirm, cancel) also stay on the mock.
const mockScope = new AsyncLocalStorage<true>();
// On globalThis: Next bundles each API route on its own, so a plain module-level Set isn't shared between routes.
const mockIds: Set<string> = ((globalThis as { __sixtMockIds?: Set<string> }).__sixtMockIds ??= new Set());
export const withMock = <T>(fn: () => Promise<T>) => mockScope.run(true, fn);
const isMocked = (args: Record<string, unknown>) =>
  MOCK || !!mockScope.getStore() || [args.booking_id, args.reservation_id].some((id) => typeof id === "string" && (id.startsWith("mock-") || mockIds.has(id)));

let rpcId = 1;
let lastCall = 0;
const MIN_GAP_MS = 1100; // stay under 60 requests/min

/** Calls one SIXT MCP tool and returns its structuredContent. Records a trace step; `detail` turns the answer into a
 *  short line for the customer ("12 cars, from €212"). */
export async function callTool<T = any>(
  name: string,
  args: Record<string, unknown>,
  trace?: TraceStep[],
  summary?: string,
  detail?: (result: T) => string | undefined,
): Promise<T> {
  const t0 = Date.now();
  try {
    const result = (isMocked(args) ? await mockTool(name, args) : await liveTool(name, args)) as T;
    let d: string | undefined;
    try { d = detail?.(result); } catch { d = undefined; }
    trace?.push({ tool: name, kind: "sixt", summary: summary ?? name, detail: d, ms: Date.now() - t0, ok: true });
    return result;
  } catch (e) {
    trace?.push({ tool: name, kind: "sixt", summary: summary ?? name, detail: `Didn't work: ${(e as Error).message}`, ms: Date.now() - t0, ok: false });
    throw e;
  }
}

async function liveTool(name: string, args: Record<string, unknown>) {
  const wait = lastCall + MIN_GAP_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  const body = JSON.stringify({ jsonrpc: "2.0", id: rpcId++, method: "tools/call", params: { name, arguments: args } });
  const t0 = Date.now();
  const res = await fetch(URL_, { method: "POST", headers, body, signal: AbortSignal.timeout(30_000) });
  const text = await res.text();
  await wireLog({ url: URL_, tool: name, request: { headers, body: JSON.parse(body) }, status: res.status, responseHeaders: Object.fromEntries(res.headers), responseBytes: text.length, response: text, ms: Date.now() - t0 });
  // Server may answer as plain JSON or as an SSE stream ("data: {...}")
  const json = JSON.parse(text.startsWith("{") ? text : text.split("\n").filter((l) => l.startsWith("data:")).map((l) => l.slice(5)).join(""));
  if (json.error) throw new Error(json.error.message);
  const r = json.result;
  if (r?.isError) throw new Error(r.content?.[0]?.text ?? "tool error");
  if (r?.structuredContent) return r.structuredContent;
  const t = r?.content?.[0]?.text;
  try { return JSON.parse(t); } catch { return { text: t }; }
}

// ---------- Mock mode: shapes recorded from the real stage server ----------
// Kept on globalThis so every API route (bundled separately by Next) sees the same mock bookings.
type MockStore = {
  totals: Record<string, Record<string, number>>; // per search (matrix id) -> offer -> total
  bookingTotal: Record<string, number>;
  searchDates: Record<string, { pu: string; ret: string }>;
  dates: { pu: string; ret: string; loc: string };
  state: Record<string, { offerId: string; addons: { charge_code: string; quantity: number }[]; pkg: string; driver?: any }>;
};
const store: MockStore = ((globalThis as { __sixtMock?: MockStore }).__sixtMock ??= {
  totals: {}, bookingTotal: {}, searchDates: {}, dates: { pu: "2026-12-11 11:00:00", ret: "2026-12-15 17:30:00", loc: "Venice Airport" }, state: {},
});
const mockTotals = store.totals, mockBookingTotal = store.bookingTotal, mockSearchDates = store.searchDates, mockState = store.state;

async function mockTool(name: string, args: any): Promise<any> {
  await new Promise((r) => setTimeout(r, 150));
  switch (name) {
    case "SuggestLocations":
      return { next_step: "SelectLocation", suggestions: [{ location: { location_id: `BRANCH:mock-${encodeURIComponent(args.query)}`, title: args.query, type: "airport", is_sixt_branch: true } }] };
    case "SelectLocation":
      store.dates.loc = decodeURIComponent(String(args.location_id).replace("BRANCH:mock-", ""));
      return { location_selection_id: `sel-${args.location_id}`, title: store.dates.loc, next_step: "GetOffers" };
    case "GetOffers": {
      // Price by rental length like the real API: per-day rate x days, a little cheaper per day for longer rentals
      const a = new Date(`${args.pickup_date}T${args.pickup_time ?? "10:00"}`), b = new Date(`${args.return_date}T${args.return_time ?? "10:00"}`);
      const days = Math.max(1, Math.ceil((+b - +a) / 864e5 - 0.05));
      const f = days >= 4 ? 0.94 : 1;
      const matrix = `mock-${args.return_date}`;
      mockTotals[matrix] ??= {};
      mockSearchDates[`mock-${args.return_date}`] = { pu: `${args.pickup_date} ${args.pickup_time ?? "10:00"}:00`, ret: `${args.return_date} ${args.return_time ?? "10:00"}:00` };
      const all = offersFx.offers
        .filter((o) => !args.min_passengers_count || o.passengers_count >= args.min_passengers_count)
        .map((o) => {
          const perDay = Math.round(o.price_per_day.display_amount.value * f * 100) / 100;
          const total = Math.round(perDay * days * 100) / 100;
          mockTotals[matrix][o.offer_id] = total;
          return { ...o, price_total: { display_amount: { currency_code: "EUR", value: total } }, price_per_day: { display_amount: { currency_code: "EUR", value: perDay } } };
        })
        .sort((x, y) => x.price_total.display_amount.value - y.price_total.display_amount.value);
      const page = args.page ?? 1;
      return { offers: all.slice((page - 1) * 8, page * 8).map((o) => ({ ...o, offer_matrix_id: matrix })), offer_matrix_id: matrix, total_offers: all.length, has_more: all.length > page * 8, next_step: "CreateBooking" };
    }
    case "CreateBooking": {
      const id = `mock-${Math.random().toString(36).slice(2, 10)}`;
      mockIds.add(id);
      mockState[id] = { offerId: args.offer_id, addons: [], pkg: "999999" };
      mockBookingTotal[id] = mockTotals[args.offer_matrix_id]?.[args.offer_id] ?? 0;
      if (mockSearchDates[args.offer_matrix_id]) store.dates = { ...store.dates, ...mockSearchDates[args.offer_matrix_id] };
      const o = offersFx.offers.find((x) => x.offer_id === args.offer_id)!;
      return { booking_id: id, vehicle: { title: o.title, sub_title: o.subtitle, group_type: o.group_type }, total_price: `${o.price_total.display_amount.value} EUR`, currency: "EUR" };
    }
    case "GetMileagePlans":
      return { mileage_plans: [{ plan_number: "1", title: "Unlimited kilometers", is_selected: true }], auto_selected: true, next_step: "GetProtectionPackages" };
    case "ConfigureMileagePlan":
      return { next_step: "GetProtectionPackages" };
    case "GetProtectionPackages":
      return { packages: protectionFx, next_step: "ConfigureAddOns" };
    case "GetAddOns":
      return { addons: addonsFx, next_step: "ConfigureAddOns" };
    case "ConfigureAddOns": {
      const s = mockState[args.booking_id];
      if (args.packages?.length) s.pkg = args.packages[0];
      if (args.product_options) s.addons = args.product_options;
      return { next_step: "GetAddOns" };
    }
    case "ConfigureDriver":
      mockState[args.booking_id].driver = args;
      return { next_step: "GetBookingSummary" };
    case "GetBookingSummary": {
      const s = mockState[args.booking_id];
      const o = offersFx.offers.find((x) => x.offer_id === s.offerId)!;
      const days = Math.max(1, Math.round((mockBookingTotal[args.booking_id] || o.price_total.display_amount.value) / o.price_per_day.display_amount.value));
      const extra = s.addons.reduce((sum, a) => {
        const ad = addonsFx.find((x) => x.charge_code === a.charge_code);
        const p = parseFloat(ad?.price_label ?? "0");
        return sum + p * a.quantity * (ad?.price_label.includes("day") ? days : 1);
      }, 0) + (protectionFx.find((p) => p.id === s.pkg)?.price ?? 0) * days;
      // Breakdown in the same shape the real GetBookingSummary returns; lines add up to the total
      const carTotal = mockBookingTotal[args.booking_id] || o.price_total.display_amount.value;
      const r2 = (n: number) => Math.round(n * 100) / 100;
      const locFee = r2(carTotal * 0.12), regFee = r2(days * 2.99);
      const pkg = protectionFx.find((p) => p.id === s.pkg);
      const price_breakdown = [
        { type: "RENTAL_CHARGES", title: "Rental charges", lines: [{ description: `${days} rental days x €${r2((carTotal - locFee - regFee) / days)}`, amount: r2(carTotal - locFee - regFee), currency: "EUR" }] },
        ...(pkg && pkg.price ? [{ type: "PROTECTION", title: "Protection", lines: [{ description: `${pkg.name}, ${days} days`, amount: r2(pkg.price * days), currency: "EUR" }] }] : []),
        ...(s.addons.some((a) => a.quantity > 0) ? [{ type: "EXTRAS", title: "Extras", lines: s.addons.filter((a) => a.quantity > 0).map((a) => {
          const ad = addonsFx.find((x) => x.charge_code === a.charge_code)!;
          const perDay = ad.price_label.includes("day");
          return { description: `${ad.title}${a.quantity > 1 ? ` x${a.quantity}` : ""}${perDay ? `, ${days} days` : ""}`, amount: r2(parseFloat(ad.price_label) * a.quantity * (perDay ? days : 1)), currency: "EUR" };
        }) }] : []),
        { type: "FEES_AND_TAXES", title: "Taxes and fees", lines: [{ description: "Premium location fee", amount: locFee, currency: "EUR" }, { description: "Registration fee", amount: regFee, currency: "EUR" }] },
        { type: "TOTAL", title: "Total", lines: [{ description: "Total (incl. VAT)", amount: r2(carTotal + extra), currency: "EUR" }] },
      ];
      return {
        price_breakdown,
        booking_id: args.booking_id,
        vehicle: { title: o.title, sub_title: o.subtitle, image: o.vehicle_images_v2[0].images[0].medium_url },
        pickup_at: store.dates.pu, return_at: store.dates.ret,
        pickup_location: store.dates.loc, return_location: store.dates.loc,
        add_ons: s.addons, total_price: `${((mockBookingTotal[args.booking_id] || o.price_total.display_amount.value) + extra).toFixed(2)} EUR`, currency: "EUR",
        payment_plan: "pay on pickup", missing_driver_fields: s.driver ? [] : ["first_name"],
        terms: [
          { consent_id: "TEXT_MESSAGE_V2", text: "Yes, I want to receive automated WhatsApp messages about my rental.", required: false, type: "text_message_v2", confirmation: "optional" },
          { consent_id: "NO_SMS", text: "No, I don't want to receive WhatsApp messages.", required: false, type: "no_text_message", confirmation: "optional" },
          { consent_id: "DISCLOSURE_CONSENT", text: "I have read and accept the Rental Information, the Terms and Conditions, and the Privacy Policy.", required: false, type: "disclosure", confirmation: "none" },
        ],
        next_step: "ConfirmBooking",
      };
    }
    case "ConfirmBooking": {
      const reservation_id = `9${Math.floor(Math.random() * 1e9)}`;
      mockIds.add(reservation_id);
      return { reservation_id, status: "confirmed" };
    }
    case "GetBooking":
      return { reservation_id: args.reservation_id, status: "confirmed" };
    case "CancelBooking":
      return args.confirmed ? { cancelled: true } : { can_cancel: true, cancellation_cost: { amount: 0, currency: "EUR" } };
    default:
      throw new Error(`mock: unknown tool ${name}`);
  }
}
