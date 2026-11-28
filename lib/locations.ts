// Turns a place ("Rome", "Verona Airport") into the best real SIXT branch for this trip, with the reason.
// SuggestLocations returns every branch in a city (airports, stations, downtown, hotels); which one is best depends on
// how the customer arrives (plane → airport, train → station) and when they pick up (opening hours).

import { callTool } from "./mcp";
import { askJson } from "./llm";
import type { Trip, TraceStep, Branch } from "./types";

const LANG = "en";

type Candidate = Branch & { hours: string };

const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Hol"];
function hoursText(oh: any): string {
  const parts = (oh?.summaries ?? []).map((s: any) => {
    const seg = (s.opening_hours_segments ?? []).map((g: any) => `${String(g.start).slice(0, 5)}–${String(g.end).slice(0, 5)}`).join(", ");
    return `${DAYS[s.start_day] ?? s.start_day}${s.end_day !== s.start_day ? "–" + (DAYS[s.end_day] ?? s.end_day) : ""} ${seg}`;
  });
  return parts.join("; ");
}

/** Branches people can actually use: not opening later, not restricted (military, private apron). */
const usable = (title: string) => !/\(from |military|privato|private/i.test(title);

export async function branchesFor(query: string, trace?: TraceStep[]): Promise<Candidate[]> {
  const s = await callTool<any>("SuggestLocations", { query, language: LANG }, trace, `Looking up SIXT branches near ${query}`,
    (r: any) => { const n = (r.suggestions ?? []).filter((x: any) => x.location?.is_sixt_branch).length; return n ? `${n} branch${n > 1 ? "es" : ""} found` : "No SIXT branch with that name"; });
  return (s.suggestions ?? [])
    .map((x: any) => x.location)
    .filter((l: any) => l?.is_sixt_branch && usable(l.title))
    .map((l: any) => ({ id: l.location_id, title: l.title, type: l.type ?? "car_rental", hours: hoursText(l.opening_hours) }));
}

const words = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["airport", "station", "the"].includes(w));

/** The query already names a specific airport or station ("Rome Fiumicino Airport"): use that branch, no guessing. */
function exactMatch(query: string, cands: Candidate[]): Candidate | undefined {
  if (!/airport|station|termini|bahnhof|hbf|aeroporto|flughafen|fiumicino|ciampino|malpensa|linate/i.test(query)) return undefined;
  const q = words(query);
  const score = (c: Candidate) => words(c.title).filter((w) => q.includes(w)).length;
  const best = [...cands].sort((a, b) => score(b) - score(a))[0];
  return best && score(best) >= Math.min(2, q.length) ? best : undefined;
}

function arrival(trip: Trip, input: string): "plane" | "train" | "car" | "unknown" {
  const t = `${input} ${trip.hints.join(" ")}`.toLowerCase();
  if (trip.flightNumber?.value || /\b(fly|flying|flight|land|landing|plane|airport|airline)\b/.test(t)) return "plane";
  if (/\b(train|rail|railway|station|intercity|ice\b|frecciarossa)/.test(t)) return "train";
  if (/\b(staying|hotel|airbnb|already (there|in))\b/.test(t)) return "car";
  return "unknown";
}

/** Rule version: plane → main airport, train → main station, staying in town → a city branch, otherwise the airport. */
function ruleBranch(cands: Candidate[], how: ReturnType<typeof arrival>, place: string): { c: Candidate; reason: string } {
  const airport = cands.find((c) => c.type === "airport");
  const station = cands.find((c) => c.type === "train_station");
  const city = cands.find((c) => c.type === "car_rental" && !/hotel|waldorf|hilton|marriott/i.test(c.title));
  if (how === "plane" && airport) return { c: airport, reason: `You're flying in: the main airport branch for ${place}.` };
  if (how === "train" && station) return { c: station, reason: `You're coming by train: pick up right at the station.` };
  if (how === "car" && (city ?? station)) return { c: (city ?? station)!, reason: `You're already in ${place}: a branch in town saves a trip to the airport.` };
  if (airport) return { c: airport, reason: `Main SIXT branch for ${place}, with the longest opening hours.` };
  return { c: cands[0], reason: `The SIXT branch for ${place}.` };
}

export type Picked = { branch: Branch; reason: string; exact: boolean };

/** Best SIXT branch for a place. `ai` lets the LLM weigh arrival, time and opening hours; rules otherwise. */
export async function pickBranch(query: string, trip: Trip, input: string, opts: { ai?: boolean; trace?: TraceStep[]; purpose?: "pickup" | "return" } = {}): Promise<Picked | null> {
  if (!query.trim()) return null;
  const cands = await branchesFor(query, opts.trace);
  if (!cands.length) return null;
  const exact = exactMatch(query, cands);
  const strip = ({ id, title, type }: Candidate): Branch => ({ id, title, type });
  if (exact) return { branch: strip(exact), reason: "", exact: true };
  if (cands.length === 1) return { branch: strip(cands[0]), reason: `The SIXT branch for ${query}.`, exact: false };

  const how = arrival(trip, input);
  const rule = ruleBranch(cands, how, query);
  if (!opts.ai) return { branch: strip(rule.c), reason: rule.reason, exact: false };

  const purpose = opts.purpose ?? "pickup";
  const res = await askJson<{ location_id: string; reason: string }>(
    `You pick the best SIXT branch for a customer's car rental ${purpose} in "${query}". Consider how they arrive (plane → that airport; low-cost
airlines like Ryanair or Wizz Air often use the smaller airport; train → station), where they stay, the ${purpose} time against the opening hours,
and that airport branches usually have more cars. Only choose from the candidates.
Mention a time only if "time" is given below. reason = one short sentence (max 10 words), second person, the concrete reason. Schema: {"location_id":string,"reason":string}`,
    JSON.stringify({
      customer_said: input.slice(0, 3000),
      trip: { time: ((f) => (f.source.kind === "assumed" ? undefined : f.value))(purpose === "pickup" ? trip.pickupTime : trip.returnTime), date: purpose === "pickup" ? trip.pickupDate.value : trip.returnDate.value, flight: trip.flightNumber?.value, destination: trip.destination.value, hints: trip.hints },
      candidates: cands.map(({ id, title, type, hours }) => ({ location_id: id, title, type, hours })),
    }),
  );
  const c = res && cands.find((x) => x.id === res.location_id);
  const chosen = c && res?.reason ? c : rule.c;
  opts.trace?.push({ tool: c && res?.reason ? "AI" : "rules", kind: c && res?.reason ? "ai" : "rule", summary: `Choosing the best ${purpose} branch`, detail: `${chosen.title}: ${c && res?.reason ? res.reason : rule.reason}`, ms: 0, ok: true });
  return c && res?.reason ? { branch: strip(c), reason: res.reason, exact: false } : { branch: strip(rule.c), reason: rule.reason, exact: false };
}

/**
 * Replace the pickup / return place with the best real branch. The field shows the branch name; its source says why
 * (an estimate, so it's marked as such). A place SIXT doesn't know becomes a missing field the customer fills in.
 */
export async function resolveBranches(trip: Trip, input: string, ai = true): Promise<Trip> {
  const out = { ...trip };
  const sameReturn = !trip.returnQuery.value || trip.returnQuery.value === trip.pickupQuery.value;
  const apply = (key: "pickupQuery" | "returnQuery", picked: Picked | null, query: string) => {
    const f = out[key];
    if (!query) return;
    if (!picked) { out[key] = { value: "", source: { label: `No SIXT branch found for “${query}”`, kind: "missing" } }; return; }
    out[key] = picked.exact
      ? { value: picked.branch.title, source: f.source }
      : { value: picked.branch.title, source: { label: `Estimated: ${picked.reason.replace(/\.$/, "")}`, kind: "assumed", emailId: f.source.emailId } };
    out[key === "pickupQuery" ? "pickupBranch" : "returnBranch"] = picked.branch;
  };
  try {
    const p = await pickBranch(trip.pickupQuery.value, trip, input, { ai, purpose: "pickup" });
    apply("pickupQuery", p, trip.pickupQuery.value);
    if (sameReturn) {
      if (p) {
        const kind = trip.returnQuery.value && trip.returnQuery.source.kind !== "missing" ? trip.returnQuery.source.kind : "assumed";
        out.returnQuery = { value: p.branch.title, source: { label: "Same branch as pickup", kind } };
        out.returnBranch = p.branch;
      } else apply("returnQuery", p, trip.returnQuery.value);
    } else {
      apply("returnQuery", await pickBranch(trip.returnQuery.value, trip, input, { ai, purpose: "return" }), trip.returnQuery.value);
    }
  } catch (e) {
    console.error("[branches]", (e as Error).message); // SIXT unreachable: keep the place text, booking resolves it later
  }
  return out;
}
