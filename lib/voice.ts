import { askJson, type UserPart } from "./llm";
import { docParts, type ReadDoc } from "./docs";
import { normalizeTrip } from "./ai";
import type { Trip, Source } from "./types";

// Spoken trip description → Trip. Every field says whether the customer said it or we assumed it,
// so the UI can show "You said" vs "Assumed" and let them fix assumptions with one tap.

export { EXAMPLE_TRANSCRIPT } from "./voice-example";

const said = (label: string): Source => ({ label: `You said “${label}”`, kind: "said" });
const assumed = (label: string): Source => ({ label, kind: "assumed" });
const missing = (label: string): Source => ({ label, kind: "missing" });

// Explicit airports / stations first, then cities. A city maps to the city: pickBranch() chooses the best SIXT branch in it.
const AIRPORTS: [RegExp, string][] = [
  [/\b(fiumicino)\b/i, "Rome Fiumicino Airport"],
  [/\b(ciampino)\b/i, "Rome Ciampino Airport"],
  [/\b(malpensa)\b/i, "Milan Malpensa Airport"],
  [/\b(linate)\b/i, "Milan Linate Airport"],
  [/\b(marco polo)\b/i, "Venice Airport"],
  [/\b(verona)\b/i, "Verona"],
  [/\b(venice|venezia)\b/i, "Venice"],
  [/\b(bologna)\b/i, "Bologna"],
  [/\b(milan|milano)\b/i, "Milan"],
  [/\b(rome|roma)\b/i, "Rome"],
  [/\b(munich|münchen)\b/i, "Munich"],
  [/\b(innsbruck)\b/i, "Innsbruck"],
];

const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, a: 1, an: 1 };
const toNum = (w?: string) => (w ? (/^\d+$/.test(w) ? Number(w) : NUM[w.toLowerCase()]) : undefined);
const NOT_PLACES = /^(I|We|My|Our|The|A|An|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|Easter|Summer|Winter)\b/;
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};

function nextWeekday(today: string, wd: number) {
  const d = new Date(`${today}T12:00:00Z`);
  const diff = (wd - d.getUTCDay() + 7) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + diff);
  return iso(d);
}

/** Deterministic parser: good enough for demo phrasing, used when the LLM is unavailable. */
export function parseSpeech(text: string, today: string): Trip {
  const t = text.toLowerCase();
  const n = "(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a|an)";

  // days
  // "in two weeks" is when, not how long; "a ski week" is 7 days
  const dm = t.match(new RegExp(`(?<!\\bin\\s)\\b${n}\\s*(?:-\\s*)?(days|day|nights|night|weeks|week)\\b`)) ?? t.match(/\b(ski) (week)\b/);
  const daysRaw = dm?.[1] === "ski" ? 1 : toNum(dm?.[1]) ?? 3;
  const days = dm?.[2].startsWith("week") ? daysRaw * 7 : daysRaw;

  // people: prefer explicit "N people", "we're N", "N of us"; "for N" only when it isn't the number of days
  const peopleRes = [
    new RegExp(`${n}\\s*(people|persons|adults|of us)`),
    new RegExp(`(?:we(?:'re| are)|party of)\\s*${n}`),
    new RegExp(`for\\s*${n}(?!\\s*(?:days?|nights?|weeks?))`),
  ];
  let pm: RegExpMatchArray | null = null;
  for (const re of peopleRes) { pm = t.match(re); if (pm) break; }
  const people = toNum(pm?.[1]) ?? (/family/.test(t) ? 4 : /wife|husband|partner|girlfriend|boyfriend/.test(t) ? 2 : 1);
  const peopleLabel = pm?.[0]?.trim() ?? (/family/.test(t) ? "my family" : /wife|husband|partner|girlfriend|boyfriend/.test(t) ? (t.match(/my (wife|husband|partner|girlfriend|boyfriend)/)?.[0] ?? "the two of us") : "");

  // kids' ages: "they're 5 and 9", "kids aged 3 and 7"
  const ages: number[] = [];
  const am = t.match(/(?:kids?|children|son|daughter|they're|they are|aged?)[^.]*?(\d{1,2})(?:\s*(?:and|,)\s*(\d{1,2}))?(?:\s*(?:and|,)\s*(\d{1,2}))?/);
  if (am && /kid|child|son|daughter/.test(t)) for (const a of am.slice(1)) if (a && Number(a) < 18) ages.push(Number(a));

  // airport
  const ap = AIRPORTS.find(([re]) => re.test(t));
  // Any other place name after "to / in / from / around", e.g. "a week in Lisbon". The best SIXT branch is picked later.
  const cityRaw = ap ? undefined : text.match(/\b(?:to|in|from|around|near|visiting)\s+((?:[A-Z][\p{L}'’-]+)(?:\s+[A-Z][\p{L}'’-]+)?)/u)?.[1];
  const city = cityRaw && !NOT_PLACES.test(cityRaw) ? cityRaw : undefined;
  const ski = /ski|snowboard|dolomit|alps|slope/.test(t);
  // No place and no region at all: required for the search, so the trip page asks for it instead of guessing
  const airport = ap?.[1] ?? city ?? (ski ? "Verona Airport" : /italy/.test(t) ? "Milan Malpensa Airport" : "");

  // date + time
  const wd = WEEKDAYS.findIndex((w) => t.includes(w));
  // Vague time references are estimates: "next weekend" → Fri–Sun, "next week" → Monday, "in two weeks" → today + 14
  const weekend = /\bweekend\b/.test(t);
  const inWeeks = t.match(/\bin\s+(a|one|two|three|\d)\s+weeks?\b/);
  const vague = wd < 0 && !/tomorrow/.test(t) ? (weekend ? "weekend" : /\bnext week\b/.test(t) ? "next week" : inWeeks ? inWeeks[0] : "") : "";
  const date = /tomorrow/.test(t) ? addDays(today, 1) : wd >= 0 ? nextWeekday(today, wd)
    : vague === "weekend" ? nextWeekday(today, 5) : vague === "next week" ? nextWeekday(today, 1) : inWeeks ? addDays(today, 7 * (toNum(inWeeks[1]) ?? 1)) : "";
  const tm = t.match(new RegExp(`(?:at|around|about)\\s*${n.replace("|a|an", "")}(?::(\\d{2}))?\\s*(am|pm|in the morning|in the evening)?`));
  let hour = toNum(tm?.[1]);
  if (hour && /pm|evening/.test(tm?.[3] ?? "") && hour < 12) hour += 12;
  if (!hour) hour = /evening/.test(t) ? 18 : /afternoon/.test(t) ? 14 : 10;
  const landing = /land|arriv|flight/.test(t);
  const pickupHour = Math.min(22, landing ? hour + 1 : hour);
  const time = `${String(pickupHour).padStart(2, "0")}:00`;

  const bags = /lot of luggage|lots of luggage|heavy|big suitcases/.test(t) ? people + 1 : Math.max(2, people);
  const hints = [
    ski && "Mountain roads and snow: winter tyres or chains needed",
    /ski|snowboard/.test(t) && /(our|own|bring|plus)\s*(own\s*)?skis?/.test(t) && "Bringing your own skis",
    ages.length > 0 && `Kids aged ${ages.join(" and ")}: child seats`,
    /lot of luggage|lots of luggage/.test(t) && "Lots of luggage",
  ].filter(Boolean) as string[];

  const dest = /dolomit/.test(t) ? "Dolomites (skiing)" : ski ? "Ski trip" : /italy/.test(t) ? "Italy" : "Your trip";
  const kidsLabel = ages.length ? `${ages.length} kids` : "";
  return {
    pickupQuery: { value: airport, source: ap ? said(text.match(ap[0])![0]) : city ? said(city) : airport ? assumed(ski ? "Estimated: closest airport to the slopes" : "Estimated: main airport for Italy") : missing("No place mentioned") },
    pickupDate: { value: date, source: /tomorrow/.test(t) ? said("tomorrow") : wd >= 0 ? said(WEEKDAYS[wd]) : vague ? assumed(`Estimated from “${vague}”`) : missing("No date mentioned") },
    pickupTime: { value: time, source: tm ? { label: landing ? `Lands ~${hour}:00 + time for bags` : `You said ${hour}:00`, kind: "said" } : assumed("Assumed morning pickup") },
    returnQuery: { value: airport, source: airport ? assumed("Same place as pickup") : missing("No place mentioned") },
    returnDate: date && dm ? { value: addDays(date, days), source: dm[1] === "ski" ? assumed("Estimated: a ski week is 7 days") : said(`${dm[0]}`) }
      : date && vague === "weekend" ? { value: addDays(date, 2), source: assumed("Estimated: back on Sunday") }
      : { value: "", source: missing(date ? "How long? Not mentioned" : "No dates mentioned") },
    returnTime: { value: "17:00", source: assumed("No return time given, 17:00") },
    adults: { value: Math.max(1, people - ages.length), source: peopleLabel ? said(peopleLabel) : assumed("Assumed just you") },
    children: { value: ages.map((age) => ({ age })), source: ages.length ? said(`${kidsLabel}, ${ages.join(" and ")}`) : assumed("No kids mentioned") },
    bags: { value: bags, source: /luggage/.test(t) ? said("a lot of luggage") : assumed("About one bag per person") },
    destination: { value: dest, source: ski || /italy/.test(t) ? said(/dolomit/.test(t) ? "Dolomites" : ski ? "skiing" : "Italy") : assumed("Not mentioned") },
    hints,
  };
}

const SYSTEM = (today: string) => `You plan a SIXT car rental from what a customer SAID out loud (speech-to-text, may contain errors).
Today is ${today}. Extract the trip. For every field set source.kind to "said" if the customer said it (label: You said “<short quote>”),
or "assumed" if you inferred it (label: short reason, e.g. "Closest airport to the slopes", "No return time given, 17:00").
A value worked out directly from something they said counts as "said" (pickup time from their landing time, return date from "for 4 days"):
label it with what they said, e.g. "Lands 9:00 + time for bags".
Rules:
- pickupQuery/returnQuery: a place SIXT's location search knows: a city ("Rome") or an airport / station ("Verona Airport", "Rome Termini").
  If they name a city, give just the city (the best branch in it is picked afterwards). If they name a neighbourhood, landmark, hotel or region,
  give the nearest practical city or airport for it (Trastevere → "Rome", Dolomites → "Verona Airport", Tuscany → "Florence").
- REQUIRED fields pickupQuery, pickupDate, returnQuery, returnDate. Three cases:
  1. said / in a file → kind "said" / "file".
  2. ESTIMATE from a concrete clue → kind "assumed", label starting with "Estimated:" + the clue. Clues: a region or landmark (place);
     "next weekend" (Fri → Sun), "over Christmas", "early December", "in two weeks", "next week" (dates); "a weekend", "a ski week" (7 days),
     a hotel checkout or return flight in a file (return date); returnQuery = same place as pickup unless they say otherwise.
  3. no basis at all (no place, region or landmark; no time reference; no duration and nothing that implies one) → value null,
     source {"label":"<what is missing, e.g. No date mentioned>","kind":"missing"}. Never guess without a clue.
- Dates YYYY-MM-DD in the future. If they say "Friday", use the next Friday after today. returnDate = pickupDate + number of days.
- pickupTime HH:MM: if they land at a time, add ~1h for bags. returnTime: 17:00 unless said (kind "assumed", label "No return time given, 17:00").
- adults + children (ages only if said; if kids are mentioned without ages, count them as adults and add a hint asking for ages).
- bags: if not said, about one per person; more if they mention lots of luggage, skis or a stroller.
- hints: up to 4 short facts that matter for the car (snow/chains, own skis, kids' seats, tight parking...).
Schema: {"pickupQuery":{"value":string,"source":{"label":string,"kind":"said"|"assumed"}},"pickupDate":{...},"pickupTime":{...},"returnQuery":{...},
"returnDate":{...},"returnTime":{...},"adults":{...number},"children":{"value":[{"age":number}],"source":{...}},"bags":{...number},"destination":{...},"hints":[string]}
source.kind is "said" | "assumed" | "file" | "missing".
The customer may also attach files (flight tickets, hotel or booking confirmations, itineraries, screenshots). Use them for exact facts:
flight arrival/departure times and airports, dates, passenger names and ages, hotel location. For a field taken from a file set
source.kind to "file" and label it with the document and fact, e.g. "Lufthansa ticket · lands 10:05". If what they said and a file disagree,
trust what they said and mention the difference in hints.`;

export async function tripFromSpeech(transcript: string, today = new Date().toISOString().slice(0, 10), docs: ReadDoc[] = []): Promise<{ trip: Trip; ai: boolean }> {
  const docText = docs.map((d) => d.text ?? "").join("\n");
  const rule = parseSpeech([transcript, docText].filter(Boolean).join(". "), today);
  if (!transcript && docs.length) {
    // nothing was said: anything the parser found came from the files
    for (const k of Object.keys(rule) as (keyof Trip)[]) {
      const f = rule[k] as { source?: Source } | string[];
      if (!Array.isArray(f) && f?.source?.kind === "said") f.source = { label: "From your attachments", kind: "file" };
    }
  }
  const parts = docParts(docs);
  const user: string | UserPart[] = parts.length
    ? [{ type: "text", text: `What the customer said: ${transcript ? `“${transcript}”` : "(nothing, only files attached)"}` }, ...parts]
    : transcript;
  const llm = await askJson<Trip>(SYSTEM(today), user, { thinking: false });
  if (llm && typeof llm === "object" && "pickupQuery" in llm) {
    const trip = normalizeTrip(llm, rule);
    // keep kinds if the LLM forgot them
    for (const k of Object.keys(trip) as (keyof Trip)[]) {
      const f = trip[k] as { source?: Source } | string[];
      if (!Array.isArray(f) && f?.source && !f.source.kind) f.source.kind = "assumed";
    }
    return { trip, ai: true };
  }
  return { trip: rule, ai: false };
}
