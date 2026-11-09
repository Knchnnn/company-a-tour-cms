import { test } from "node:test";
import assert from "node:assert/strict";
import { extractFields, suggestPackages, buildDraft, type SuggestPkg } from "../src/lib/extract";
import { computeDueAt, slaState, isWorkingTime } from "../src/lib/sla";
import { priceForMonth, coverageIssues, totals } from "../src/lib/pricing";
import { renderMarkdown } from "../src/lib/markdown";

const NOW = new Date("2026-11-07T06:00:00Z");

const PKGS: SuggestPkg[] = [
  {
    id: "a", code: "PKG-KL-07", slug: "munnar-thekkady-alleppey-houseboat", title: "Munnar, Thekkady and Alleppey houseboat",
    region: "Kerala", summary: "Hills, spice forests and a night on the backwaters", durationDays: 6, hotelCategory: "4 star",
    themes: ["houseboat", "hills", "family", "backwaters"], text: "houseboat",
    prices: [
      { season: "Peak", monthFrom: 10, monthTo: 3, pricePerPerson: 32500, gstPercent: 5 },
      { season: "Monsoon", monthFrom: 6, monthTo: 9, pricePerPerson: 24900, gstPercent: 5 },
    ],
  },
  {
    id: "b", code: "PKG-SI-12", slug: "madurai-rameswaram-kanyakumari", title: "Madurai, Rameswaram and Kanyakumari",
    region: "Tamil Nadu", summary: "Temples and the southern tip", durationDays: 5, hotelCategory: "3 star",
    themes: ["heritage"], prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: 18750, gstPercent: 5 }],
  },
  {
    id: "c", code: "PKG-KL-03", slug: "kerala-beach-break", title: "Kovalam and Varkala beach break",
    region: "Kerala", summary: "Sun and sand", durationDays: 4, hotelCategory: "4 star",
    themes: ["beach"], prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: 15000, gstPercent: 5 }],
  },
];

test("brief's sample enquiry is extracted correctly", () => {
  const f = extractFields("Hi, 2 adults and 1 kid, Kerala 5-6 nights in December, budget around 1.2 lakh total, houseboat a must", { now: NOW });
  assert.equal(f.adults, 2);
  assert.equal(f.children, 1);
  assert.equal(f.travellers, 3); // old code returned 2
  assert.equal(f.destination, "Kerala");
  assert.equal(f.month, 12);
  assert.equal(f.nights, 5);
  assert.equal(f.budget, 120000);
  assert.equal(f.budgetBasis, "TOTAL");
  assert.deepEqual(f.mustHave, ["houseboat"]);
});

test("other phrasings", () => {
  assert.equal(extractFields("Family of 5, Alleppey houseboat in the monsoon, 1 lakh", { now: NOW }).travellers, 5);
  const b = extractFields("We are 4 friends, want Munnar next month, budget Rs 80,000", { now: NOW });
  assert.equal(b.travellers, 4);
  assert.equal(b.month, 12); // next month from November
  assert.equal(b.budget, 80000);
  const c = extractFields("Honeymoon in Kerala, 25k per person, 12-18 dec", { now: NOW });
  assert.equal(c.adults, 2);
  assert.equal(c.budget, 25000);
  assert.equal(c.budgetBasis, "PER_PERSON");
  assert.equal(c.month, 12);
  assert.equal(extractFields("We may visit sometime", { now: NOW }).month, null); // "may" the verb
  assert.equal(extractFields("Trip in May for 3 days", { now: NOW }).month, 5);
  assert.equal(extractFields("Need 7 days in Munnar", { now: NOW }).nights, 6);
});

test("suggestions: houseboat package ranks first, uses table prices", () => {
  const f = extractFields("Hi, 2 adults and 1 kid, Kerala 5-6 nights in December, budget around 1.2 lakh total, houseboat a must", { now: NOW });
  const s = suggestPackages(f, PKGS);
  assert.equal(s[0].code, "PKG-KL-07");
  assert.equal(s[0].season, "Peak");
  assert.equal(s[0].pricePerPerson, 32500);
  assert.equal(s[0].estimatedTotal, 102375); // 3 x 32,500 + 5% GST
  assert.equal(s[0].withinBudget, true);
  assert.ok(!s.some((x) => x.code === "PKG-SI-12"), "Tamil Nadu package must not be suggested for a Kerala houseboat enquiry");
  assert.ok(!s.some((x) => x.code === "PKG-KL-03"), "houseboat is a must-have so the beach package is excluded");
});

test("draft reply quotes table prices and never invents numbers", () => {
  const f = extractFields("2 adults Kerala in December houseboat budget 1.2 lakh", { now: NOW });
  const d = buildDraft({ name: "Anita Rao", fields: f, suggestions: suggestPackages(f, PKGS), consultant: "Riya" });
  assert.match(d, /₹32,500 per person on twin sharing \+ 5% GST/);
  assert.match(d, /Hi Anita/);
});

test("seasonal price lookup handles wrap-around seasons", () => {
  const rows = PKGS[0].prices;
  assert.equal(priceForMonth(rows, 12)?.season, "Peak");
  assert.equal(priceForMonth(rows, 2)?.season, "Peak");
  assert.equal(priceForMonth(rows, 7)?.season, "Monsoon");
  assert.equal(priceForMonth(rows, 4), null);
  assert.deepEqual(coverageIssues(rows), ["No price for: Apr, May."]);
  assert.deepEqual(totals(32500, 5, 3), { base: 97500, discount: 0, subtotal: 97500, gstAmount: 4875, total: 102375 });
});

test("SLA due time counts working hours only (IST)", () => {
  // Sat 7 Nov 2026 11:00 IST -> 06:00Z : due 12:00 IST = 06:30Z? (11:00 + 60min = 12:00 IST = 06:30Z)
  assert.equal(computeDueAt(new Date("2026-11-07T05:30:00Z")).toISOString(), "2026-11-07T06:30:00.000Z");
  // Sat 17:30 IST (12:00Z): 30 min left today, 30 min next working day (Mon 9:30 IST = 04:00Z)
  assert.equal(computeDueAt(new Date("2026-11-07T12:00:00Z")).toISOString(), "2026-11-09T04:00:00.000Z");
  // Sunday 11:00 IST -> Monday 10:00 IST (04:30Z)
  assert.equal(computeDueAt(new Date("2026-11-08T05:30:00Z")).toISOString(), "2026-11-09T04:30:00.000Z");
  assert.equal(isWorkingTime(new Date("2026-11-08T05:30:00Z")), false);
  const due = computeDueAt(new Date("2026-11-07T05:30:00Z"));
  assert.equal(slaState({ dueAt: due, firstResponseAt: null, status: "NEW" }, new Date("2026-11-07T06:40:00Z")).state, "OVERDUE");
  assert.equal(slaState({ dueAt: due, firstResponseAt: new Date("2026-11-07T06:10:00Z"), status: "CONTACTED" }).state, "MET");
});

test("markdown renderer escapes HTML and blocks javascript: links", () => {
  const html = renderMarkdown('## Title\n\nHello <script>alert(1)</script> **bold** [x](javascript:alert(1)) [ok](/packages)\n\n- a\n- b');
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("<h2>Title</h2>"));
  assert.ok(html.includes('href="#"'));
  assert.ok(html.includes('href="/packages"'));
  assert.ok(html.includes("<ul><li>a</li><li>b</li></ul>"));
});
