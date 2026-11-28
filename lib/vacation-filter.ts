// Decides which emails are travel / vacation bookings before anything reaches the trip planner (or an LLM).
// Rule based on purpose: it is fast, explainable ("why was this email read?") and keeps work mail private.
//
// Each email gets a score from four kinds of signal:
//   1. Sender:      a known travel provider domain is strong evidence; newsletter/marketing senders count against.
//   2. Transaction: wording that only shows up in real confirmations ("booking reference", "reservation confirmed").
//   3. Itinerary:   structure such as a flight number next to an airport code, or check-in/checkout lines.
//   4. Buzzwords:   generic travel words (flight, hotel, vacation...). Weak, because work mail and spam use them too.
// Negative signals (work, marketing, spam, finance) pull the score down. Marketing and spam are vetoed unless the
// email also contains hard transactional proof, so a "Flash sale to Rome" newsletter never counts as a booking.

import type { Email } from "./inbox";

export type Category = "flight" | "stay" | "activity" | "work" | "newsletter" | "spam" | "finance" | "other";

export type VacationVerdict = {
  match: boolean;
  score: number;
  category: Category;
  reasons: string[]; // human readable, e.g. "Sender is a travel provider (airbnb)"
};

export type ClassifiedEmail = Email & { vacation: VacationVerdict };

export const THRESHOLD = 5;

// ---------------------------------------------------------------- signal lists

/** Sender domains of travel providers, matched on the brand label so "airbnb.de" and "airbnb.example" both count. */
const TRAVEL_SENDERS: Record<string, Exclude<Category, "work" | "newsletter" | "spam" | "finance" | "other">> = {
  // airlines
  "ita-airways": "flight", lufthansa: "flight", eurowings: "flight", ryanair: "flight", easyjet: "flight",
  condor: "flight", austrian: "flight", swiss: "flight", klm: "flight", airfrance: "flight", britishairways: "flight",
  wizzair: "flight", vueling: "flight",
  // stays
  airbnb: "stay", booking: "stay", expedia: "stay", hotels: "stay", vrbo: "stay", agoda: "stay", trivago: "stay",
  marriott: "stay", hilton: "stay", accor: "stay",
  // trains, tours, tickets
  trainline: "activity", bahn: "activity", trenitalia: "activity", italotreno: "activity", flixbus: "activity",
  getyourguide: "activity", viator: "activity", tiqets: "activity", dolomitisuperski: "activity",
};

/** Local parts that mean "bulk marketing", not a transactional mail. */
const MARKETING_SENDER = /^(newsletter|news|marketing|offers|promo|deals|info-?mail)@/i;

const TRANSACTIONAL: [RegExp, string][] = [
  [/\bbooking (reference|number|code)\b|\bPNR\b|\bconfirmation (number|code)\b/i, "booking reference"],
  [/\b(booking|reservation|order|tickets?)( is| has been)? confirmed\b|\bis confirmed\b/i, "confirmation wording"],
  [/\byour (e-?tickets?|boarding pass|itinerary)\b|^your tickets\b/im, "tickets / itinerary"],
  [/\byou'?re going to\b/i, "trip announcement"],
];

const ITINERARY: [RegExp, string][] = [
  [/\b[A-Z0-9]{2}\s?\d{2,4}\b[\s\S]{0,200}\((?!CET|UTC|GMT|EST|PST|BST)[A-Z]{3}\)/, "flight number + airport code"],
  [/\bcheck-?in:[\s\S]{0,400}\bcheck-?out:/i, "check-in and checkout dates"],
  [/\b(guests|passengers):/i, "guest / passenger list"],
];

const BUZZWORDS = /\b(flights?|airport|hotel|airbnb|vacation|holiday|trip|travel|tickets?|luggage|baggage|stay|day trip)\b/gi;

const NEGATIVE: { re: RegExp; category: Category; weight: number; label: string }[] = [
  { re: /\b(sprint|backlog|story points|jira|standup|sync|deck|slides|client workshop|agenda|meeting|offsite|colleagues|personio)\b/i, category: "work", weight: -4, label: "work wording" },
  { re: /\b(unsubscribe|newsletter|flash sale|limited seats|best prices|from €\s?\d+|signed up for)\b/i, category: "newsletter", weight: -4, label: "marketing wording" },
  { re: /\b(you'?ve won|congratulations|claim your|click here|act now|processing fee|free (holiday|vacation|trip))\b/i, category: "spam", weight: -8, label: "spam wording" },
  { re: /\b(account statement|monthly statement|card payment|invoice|direct debit)\b/i, category: "finance", weight: -4, label: "bank / finance wording" },
];

// ---------------------------------------------------------------- classifier

export function senderDomain(from: string): string {
  const addr = from.match(/<([^>]+)>/)?.[1] ?? from;
  return (addr.split("@")[1] ?? "").toLowerCase().trim();
}

function senderBrand(domain: string): string {
  // "automated.airbnb.co.uk" -> "airbnb", "ita-airways.example" -> "ita-airways"
  const labels = domain.split(".").filter(Boolean);
  const known = labels.find((l) => l in TRAVEL_SENDERS);
  return known ?? labels[0] ?? "";
}

export function classifyEmail(email: Email): VacationVerdict {
  const text = `${email.subject}\n${email.body}`;
  const addr = email.from.match(/<([^>]+)>/)?.[1] ?? email.from;
  const domain = senderDomain(email.from);
  const brand = senderBrand(domain);
  const reasons: string[] = [];
  let score = 0;
  let category: Category = "other";

  // 1. Sender
  const travelKind = TRAVEL_SENDERS[brand];
  if (travelKind) {
    score += 4;
    category = travelKind;
    reasons.push(`Sender is a travel provider (${brand})`);
  }
  const marketingSender = MARKETING_SENDER.test(addr);
  if (marketingSender) {
    score -= 2;
    reasons.push("Sent from a newsletter address");
  }

  // 2. Transactional proof (counted once, it is either a confirmation or not)
  const tx = TRANSACTIONAL.filter(([re]) => re.test(text)).map(([, label]) => label);
  if (tx.length) {
    score += 3;
    reasons.push(`Looks like a confirmation: ${tx.join(", ")}`);
  }

  // 3. Itinerary structure
  for (const [re, label] of ITINERARY) {
    if (re.test(text)) {
      score += 2;
      reasons.push(`Has ${label}`);
    }
  }

  // 4. Generic buzzwords: weak, capped
  const words = [...new Set((text.match(BUZZWORDS) ?? []).map((w) => w.toLowerCase()))];
  if (words.length) {
    score += Math.min(words.length, 2);
    reasons.push(`Travel words: ${words.slice(0, 4).join(", ")}`);
  }

  // Negative signals
  let veto = false;
  let negCategory: Category | null = null;
  for (const n of NEGATIVE) {
    if (n.re.test(text)) {
      score += n.weight;
      reasons.push(`Contains ${n.label}`);
      negCategory ??= n.category;
      if (n.category === "spam" || n.category === "newsletter") veto = true;
    }
  }
  if (marketingSender) {
    veto = true;
    negCategory ??= "newsletter";
  }
  // A real booking that happens to include an "unsubscribe" footer still counts.
  if (veto && tx.length && travelKind && !negCategory?.match(/spam/)) veto = false;

  const match = !veto && score >= THRESHOLD;
  if (!match) category = negCategory ?? "other";
  else if (category === "other") category = /\([A-Z]{3}\)/.test(text) ? "flight" : /check-?in/i.test(text) ? "stay" : "activity";

  return { match, score, category, reasons };
}

export function classifyInbox(emails: Email[]): ClassifiedEmail[] {
  return emails.map((e) => ({ ...e, vacation: classifyEmail(e) }));
}

/** Only the emails the trip planner may read. */
export function filterVacationEmails(emails: Email[]): ClassifiedEmail[] {
  return classifyInbox(emails).filter((e) => e.vacation.match);
}
