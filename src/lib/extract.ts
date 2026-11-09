import type { PriceRow } from "./json";
import { formatInr, monthName } from "./format";
import { lowestPrice, priceForMonth, totals, monthInRange } from "./pricing";

export type Extracted = {
  adults: number | null;
  children: number | null;
  travellers: number | null;
  destination: string;
  month: number | null;
  dates: string;
  nights: number | null;
  budget: number | null;
  budgetBasis: "TOTAL" | "PER_PERSON" | "";
  interests: string[];
  mustHave: string[];
};

const WORD_NUM: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fifteen: 15, twenty: 20,
};
const NUM = "(\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)";
const toNum = (s: string) => (/^\d+$/.test(s) ? Number(s) : WORD_NUM[s.toLowerCase()] ?? NaN);

const MONTH_WORDS: [RegExp, number][] = [
  [/\bjan(?:uary)?\b/i, 1], [/\bfeb(?:ruary)?\b/i, 2], [/\bmar(?:ch)?\b/i, 3], [/\bapr(?:il)?\b/i, 4],
  [/\bjun(?:e)?\b/i, 6], [/\bjul(?:y)?\b/i, 7], [/\baug(?:ust)?\b/i, 8], [/\bsep(?:t|tember)?\b/i, 9],
  [/\boct(?:ober)?\b/i, 10], [/\bnov(?:ember)?\b/i, 11], [/\bdec(?:ember)?\b/i, 12],
];
// "may" is also a verb, so it only counts with a month-like context.
const MAY_CONTEXT = /\b(?:in|during|for|this|next|of|early|late|mid|end of|by)\s+may\b|\bmay\s+(?:\d{1,2}|\d{4}|end|first|second|last)\b|\b\d{1,2}(?:st|nd|rd|th)?\s+may\b/i;

const PLACES = [
  "kerala", "munnar", "thekkady", "periyar", "alleppey", "alappuzha", "kochi", "cochin", "wayanad", "kovalam",
  "varkala", "kumarakom", "madurai", "rameswaram", "kanyakumari", "ooty", "kodaikanal", "coorg", "mysore",
  "hampi", "pondicherry", "tamil nadu", "karnataka", "south india", "goa", "hyderabad", "bangalore",
];
const PLACE_ALIAS: Record<string, string> = { alappuzha: "Alleppey", cochin: "Kochi", periyar: "Thekkady" };

const INTERESTS: Record<string, RegExp> = {
  houseboat: /house\s?boat/i,
  honeymoon: /honeymoon|romantic|anniversary/i,
  family: /\b(?:kids?|child(?:ren)?|famil(?:y|ies)|toddler|infant)\b/i,
  wildlife: /wildlife|safari|periyar|jungle/i,
  beach: /\bbeach(?:es)?\b|kovalam|varkala/i,
  hills: /\bhills?\b|tea (?:estate|garden)s?|munnar|wayanad|ooty/i,
  heritage: /temple|heritage|pilgrim|madurai|rameswaram/i,
  ayurveda: /ayurved|\bspa\b|wellness|massage/i,
  backwaters: /backwater/i,
  adventure: /adventure|trek|hiking|rafting/i,
  luxury: /luxur|premium|5[\s-]?star|five star/i,
};
const MUST_WORDS = /\b(must|essential|compulsory|mandatory|definitely|need|needs|required|have to|should have)\b/i;

function parseBudget(message: string): { budget: number | null; basis: Extracted["budgetBasis"] } {
  const candidates: { value: number; end: number }[] = [];
  const push = (raw: string, unit: string | undefined, end: number) => {
    let v = parseFloat(raw.replace(/,/g, ""));
    if (Number.isNaN(v)) return;
    const u = (unit || "").toLowerCase();
    if (u.startsWith("lakh") || u.startsWith("lac") || u === "l") v *= 100000;
    else if (u === "k") v *= 1000;
    else if (u === "cr" || u.startsWith("crore")) v *= 10000000;
    if (v >= 5000) candidates.push({ value: Math.round(v), end });
  };
  let m: RegExpExecArray | null;
  const a = /(?:₹|\brs\.?|\binr)\s*([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|k|cr|crores?)?/gi;
  while ((m = a.exec(message))) push(m[1], m[2], m.index + m[0].length);
  const b = /([\d,]*\.?\d+)\s*(lakhs?|lacs?|k)\b/gi;
  while ((m = b.exec(message))) push(m[1], m[2], m.index + m[0].length);
  // Bare numbers such as "budget around 70000" or "under 80,000" (no rupee sign or unit)
  const c = /(?:budget|around|about|approx(?:imately)?|roughly|under|upto|up to|max(?:imum)?|within)\D{0,14}?(\d[\d,]{3,})(?!\s*(?:lakhs?|lacs?|k\b|nights?|days?))/gi;
  while ((m = c.exec(message))) push(m[1], undefined, m.index + m[0].length);
  if (!candidates.length) return { budget: null, basis: "" };
  // Prefer the number closest to the word "budget"
  const bIdx = message.toLowerCase().indexOf("budget");
  const pick = bIdx >= 0
    ? candidates.reduce((x, y) => (Math.abs(x.end - bIdx) <= Math.abs(y.end - bIdx) ? x : y))
    : candidates[0];
  const around = message.slice(Math.max(0, pick.end - 40), pick.end + 30).toLowerCase();
  const after = message.slice(pick.end, pick.end + 30).toLowerCase();
  let basis: Extracted["budgetBasis"] = "";
  if (/per\s*(?:person|head|adult)|\bpp\b|each|\/\s*person|a head/.test(after)) basis = "PER_PERSON";
  else if (/total|overall|all together|in all|for all|for the (?:trip|family|group)/.test(around)) basis = "TOTAL";
  return { budget: pick.value, basis };
}

export function extractFields(message: string, opts: { now?: Date; places?: string[] } = {}): Extracted {
  const now = opts.now ?? new Date();
  const text = message.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();

  // ---- travellers
  let adults: number | null = null;
  let children: number | null = null;
  let m = text.match(new RegExp(`\\b${NUM}\\s*(?:adults?|grown[\\s-]?ups?)\\b`, "i"));
  if (m) adults = toNum(m[1]);
  m = text.match(new RegExp(`\\b${NUM}\\s*(?:kids?|child(?:ren)?|infants?|toddlers?|teens?)\\b`, "i"));
  if (m) children = toNum(m[1]);
  if (children === null && /\b(?:a|one|our|my)\s+(?:kid|child|toddler|baby|daughter|son)\b/i.test(text)) children = 1;
  let total: number | null = null;
  m = text.match(new RegExp(`\\b(?:family|group|party|team)\\s+of\\s+${NUM}\\b`, "i"));
  if (m) total = toNum(m[1]);
  if (total === null) {
    m = text.match(new RegExp(`\\b${NUM}\\s*(?:people|persons?|pax|travell?ers?|friends|members|guests|of us)\\b`, "i"));
    if (m) total = toNum(m[1]);
  }
  if (total === null && adults === null && /\b(couple|honeymoon|my wife|my husband|my partner|me and my (?:wife|husband|partner))\b/i.test(text)) {
    adults = 2;
  }
  let travellers: number | null = null;
  if (adults !== null || children !== null) travellers = (adults ?? 0) + (children ?? 0);
  else if (total !== null) travellers = total;
  if (adults === null && travellers !== null && children === null) adults = travellers;

  // ---- destination
  const placeList = [...new Set([...(opts.places ?? []).map((p) => p.toLowerCase()), ...PLACES])];
  const found: string[] = [];
  for (const p of placeList) {
    if (p.length < 3) continue;
    if (new RegExp(`\\b${p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower)) {
      const label = PLACE_ALIAS[p] ?? p.replace(/\b\w/g, (c) => c.toUpperCase());
      if (!found.includes(label)) found.push(label);
    }
  }
  // drop broad names if a specific place is also present, but keep state name for context
  const destination = found.slice(0, 4).join(", ");

  // ---- month and dates
  let month: number | null = null;
  let dates = "";
  const range = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s*(?:-|–|to)\s*(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\b/i);
  if (range) {
    const mm = MONTH_WORDS.find(([re]) => re.test(range[3]));
    if (mm) {
      month = mm[1];
      dates = `${range[1]}–${range[2]} ${monthName(mm[1])}`;
    }
  }
  if (!month) {
    for (const [re, n] of MONTH_WORDS) if (re.test(text)) { month = n; break; }
    if (!month && MAY_CONTEXT.test(text)) month = 5;
  }
  if (!month) {
    if (/christmas|new year/i.test(text)) month = 12;
    else if (/next month/i.test(text)) month = ((now.getMonth() + 1) % 12) + 1;
    else if (/this month/i.test(text)) month = now.getMonth() + 1;
    else if (/monsoon/i.test(text)) month = 7;
    else if (/summer vacation|summer holiday|summer/i.test(text)) month = 5;
  }
  if (month && !dates) dates = monthName(month);

  // ---- nights
  let nights: number | null = null;
  let nightsText = "";
  const nd = text.match(/\b(\d{1,2})\s*n(?:ights?)?\s*\/?\s*(\d{1,2})\s*d(?:ays?)?\b/i);
  const nr = text.match(/\b(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*(nights?|days?)\b/i);
  const ns = text.match(/\b(\d{1,2})\s*(nights?|days?)\b/i);
  if (nd) { nights = Number(nd[1]); nightsText = `${nd[1]} nights`; }
  else if (nr) {
    const isDays = /day/i.test(nr[3]);
    nights = Number(nr[1]) - (isDays ? 1 : 0);
    nightsText = `${nr[1]}–${nr[2]} ${nr[3].toLowerCase()}`;
  } else if (ns) {
    const isDays = /day/i.test(ns[2]);
    nights = Number(ns[1]) - (isDays ? 1 : 0);
    nightsText = `${ns[1]} ${ns[2].toLowerCase()}`;
  }
  if (nights !== null && nights < 1) nights = null;
  if (nightsText) dates = dates ? `${nightsText}, ${dates}` : nightsText;

  // ---- budget
  const { budget, basis } = parseBudget(text);

  // ---- interests
  const interests: string[] = [];
  const mustHave: string[] = [];
  for (const [key, re] of Object.entries(INTERESTS)) {
    const hit = re.exec(text);
    if (!hit) continue;
    interests.push(key);
    const near = text.slice(Math.max(0, hit.index - 40), hit.index + hit[0].length + 40);
    if (MUST_WORDS.test(near) && key !== "family") mustHave.push(key);
  }

  return { adults, children, travellers, destination, month, dates, nights, budget, budgetBasis: basis, interests, mustHave };
}

// ------------------------------------------------------------------ suggestions

export type SuggestPkg = {
  id: string;
  code: string;
  slug: string;
  title: string;
  region: string;
  summary: string;
  durationDays: number;
  hotelCategory: string;
  themes: string[];
  text?: string; // inclusions + hotel names etc, lower-cased search text
  prices: PriceRow[];
};

export type Suggestion = {
  packageId: string;
  code: string;
  slug: string;
  title: string;
  score: number;
  missing: string[]; // must-haves this package does not cover
  reasons: string[];
  season: string | null;
  pricePerPerson: number | null;
  gstPercent: number;
  travellersAssumed: number;
  estimatedTotal: number | null; // incl. GST, from the price table only
  withinBudget: boolean | null;
};

export function suggestPackages(f: Extracted, pkgs: SuggestPkg[], limit = 3): Suggestion[] {
  const travellersAssumed = f.travellers ?? 2;
  const dests = f.destination.toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const out: Suggestion[] = [];

  for (const p of pkgs) {
    let score = 0;
    const reasons: string[] = [];
    const hay = `${p.title} ${p.region} ${p.summary} ${p.themes.join(" ")} ${p.text ?? ""}`.toLowerCase();

    // destination
    let destHit = false;
    for (const d of dests) {
      if (d === "south india") { score += 8; destHit = true; continue; }
      if (hay.includes(d)) { score += d === p.region.toLowerCase() ? 35 : 25; destHit = true; reasons.push(`Covers ${d.replace(/\b\w/g, (c) => c.toUpperCase())}`); }
    }
    if (dests.length && !destHit) score -= 40;

    // interests; a missing must-have rules a package out (see fallback below)
    const missing: string[] = [];
    for (const i of f.interests) {
      const has = p.themes.includes(i) || hay.includes(i) || (i === "backwaters" && hay.includes("alleppey"));
      if (has) { score += f.mustHave.includes(i) ? 30 : 12; reasons.push(i === "houseboat" ? "Includes a houseboat stay" : `Suits ${i}`); }
      else if (f.mustHave.includes(i)) missing.push(i);
    }
    if (missing.length) reasons.push(`Does not include: ${missing.join(", ")}`);

    // duration (days = nights + 1)
    if (f.nights !== null) {
      const diff = Math.abs(p.durationDays - 1 - f.nights);
      if (diff === 0) { score += 20; reasons.push(`${f.nights} nights as requested`); }
      else if (diff === 1) { score += 12; reasons.push(`${p.durationDays - 1} nights, close to the ${f.nights} asked for`); }
      else if (diff === 2) score += 0;
      else {
        score -= 12;
        reasons.push(p.durationDays - 1 < f.nights ? `Shorter than asked (${p.durationDays} days vs ${f.nights + 1})` : `Longer than asked (${p.durationDays} days vs ${f.nights + 1})`);
      }
    }

    // price, season, budget — numbers come only from the price table
    const row = priceForMonth(p.prices, f.month) ?? (f.month ? null : lowestPrice(p.prices));
    let estimatedTotal: number | null = null;
    let withinBudget: boolean | null = null;
    if (f.month) {
      if (row) score += 5;
      else if (p.prices.length) score -= 5;
    }
    if (row) {
      const t = totals(row.pricePerPerson, row.gstPercent, travellersAssumed);
      estimatedTotal = t.total;
      if (f.budget) {
        const compare = f.budgetBasis === "PER_PERSON" ? Math.round(row.pricePerPerson * (1 + row.gstPercent / 100)) : t.total;
        if (compare <= f.budget) { score += 20; withinBudget = true; reasons.push("Within your budget"); }
        else if (compare <= f.budget * 1.15) { score += 4; withinBudget = false; reasons.push("Slightly above budget"); }
        else { score -= 20; withinBudget = false; }
      }
    }

    out.push({
      packageId: p.id, code: p.code, slug: p.slug, title: p.title, score, missing, reasons: [...new Set(reasons)],
      season: row?.season ?? null, pricePerPerson: row?.pricePerPerson ?? null, gstPercent: row?.gstPercent ?? 5,
      travellersAssumed, estimatedTotal, withinBudget,
    });
  }

  const rank = (list: Suggestion[]) =>
    list
      .filter((s) => s.score >= 20)
      .sort((a, b) => b.score - a.score || (a.pricePerPerson ?? 1e12) - (b.pricePerPerson ?? 1e12))
      .slice(0, limit);
  const full = rank(out.filter((s) => !s.missing.length));
  if (full.length) return full;
  // Nothing covers every must-have: show the closest options, each labelled with what it lacks.
  return rank(out.filter((s) => s.missing.length));
}

// ------------------------------------------------------------------ templates

export function summariseFields(f: Extracted): string {
  const parts: string[] = [];
  if (f.travellers) {
    const kids = f.children ? ` + ${f.children} child${f.children > 1 ? "ren" : ""}` : "";
    parts.push(f.adults !== null && f.children ? `${f.adults} adult${f.adults > 1 ? "s" : ""}${kids}` : `${f.travellers} traveller${f.travellers > 1 ? "s" : ""}`);
  }
  if (f.destination) parts.push(f.destination);
  if (f.dates) parts.push(f.dates);
  if (f.budget) parts.push(`budget about ${formatInr(f.budget)}${f.budgetBasis === "PER_PERSON" ? " per person" : f.budgetBasis === "TOTAL" ? " in total" : ""}`);
  if (f.mustHave.length) parts.push(`must have: ${f.mustHave.join(", ")}`);
  return parts.join(" · ");
}

export function ackTemplate(name: string, reference: string, company = "Company A") {
  const first = name.trim().split(/\s+/)[0] || "there";
  return {
    subject: `We have your enquiry (${reference})`,
    body:
      `Hi ${first},\n\nThank you for writing to ${company}. We have received your enquiry (reference ${reference}) ` +
      `and a travel consultant has been assigned to it. You will hear from us within one hour during working hours ` +
      `(Mon–Sat, 9 am–6 pm IST), or first thing the next working day.\n\nWarm regards,\n${company}`,
  };
}

export function buildDraft(args: {
  name: string;
  fields: Extracted;
  suggestions: Suggestion[];
  consultant: string;
  company?: string;
}): string {
  const { fields: f, suggestions, consultant } = args;
  const company = args.company ?? "Company A";
  const first = args.name.trim().split(/\s+/)[0] || "there";
  const lines: string[] = [`Hi ${first},`, "", `Thank you for your enquiry. Here is what I understood: ${summariseFields(f) || "your travel plans"}.`, ""];
  if (suggestions.length) {
    lines.push(suggestions.length === 1 ? "This package looks like the best fit:" : `These ${suggestions.length} packages look like the best fit:`, "");
    suggestions.forEach((s, i) => {
      const price = s.pricePerPerson
        ? `${s.season ? s.season + " season: " : ""}${formatInr(s.pricePerPerson)} per person on twin sharing + ${s.gstPercent}% GST`
        : "price on request";
      lines.push(`${i + 1}. ${s.title} (${s.code}) — ${price}.`);
      if (s.estimatedTotal) {
        lines.push(`   Estimated for ${s.travellersAssumed} traveller${s.travellersAssumed > 1 ? "s" : ""}: ${formatInr(s.estimatedTotal)} including GST${f.children ? " (child rates to be confirmed)" : ""}.`);
      }
    });
    lines.push("");
  }
  const missing: string[] = [];
  if (!f.month) missing.push("your travel dates");
  if (!f.travellers) missing.push("the number of travellers");
  if (!f.budget) missing.push("your budget range");
  if (!f.destination) missing.push("where you would like to go");
  if (missing.length) lines.push(`To fine-tune this, could you share ${missing.join(", ")}?`, "");
  lines.push("I can send a detailed quote as soon as you confirm. Happy to answer any questions on call or WhatsApp.", "", `Warm regards,\n${consultant}\n${company}`);
  return lines.join("\n");
}

export { monthInRange };

// Interests are stored as strings; a trailing "!" marks a must-have, e.g. ["houseboat!", "hills"].
export function encodeInterests(interests: string[], mustHave: string[]): string[] {
  const all = [...new Set([...interests, ...mustHave])];
  return all.map((i) => (mustHave.includes(i) ? `${i}!` : i));
}
export function decodeInterests(stored: string[]): { interests: string[]; mustHave: string[] } {
  const interests = stored.map((s) => s.replace(/!$/, ""));
  const mustHave = stored.filter((s) => s.endsWith("!")).map((s) => s.slice(0, -1));
  return { interests, mustHave };
}
