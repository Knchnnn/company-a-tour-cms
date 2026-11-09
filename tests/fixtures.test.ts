import { test } from "node:test";
import assert from "node:assert/strict";
import { PACKAGES } from "../prisma/sample-data";
import { packageSchema, publicEnquirySchema, blogSchema } from "../src/lib/schemas";
import { extractFields, suggestPackages, type SuggestPkg } from "../src/lib/extract";
import { coverageIssues } from "../src/lib/pricing";

const NOW = new Date("2026-11-07T06:00:00Z");
const parsed = PACKAGES.map((p) => packageSchema.parse(p));
const asSuggest = (): SuggestPkg[] =>
  parsed.filter((p) => p.status === "PUBLISHED").map((p) => ({
    id: p.code, code: p.code, slug: p.slug || p.code, title: p.title, region: p.region, summary: p.summary, durationDays: p.durationDays,
    hotelCategory: p.hotelCategory, themes: p.themes, prices: p.prices,
    text: [...p.inclusions, ...p.hotels.map((h) => `${h.name} ${h.city}`), ...p.itinerary.map((d) => d.title)].join(" ").toLowerCase(),
  }));

test("sample data from the brief is reproduced exactly", () => {
  const kl = parsed.find((p) => p.code === "PKG-KL-07")!;
  assert.equal(kl.title, "Munnar, Thekkady and Alleppey houseboat");
  assert.equal(kl.durationDays, 6);
  assert.equal(kl.hotelCategory, "4 star");
  assert.equal(kl.status, "PUBLISHED");
  const peak = kl.prices.find((p) => p.season === "Peak")!;
  const monsoon = kl.prices.find((p) => p.season === "Monsoon")!;
  assert.deepEqual([peak.monthFrom, peak.monthTo, peak.pricePerPerson], [10, 3, 32500]);
  assert.deepEqual([monsoon.monthFrom, monsoon.monthTo, monsoon.pricePerPerson], [6, 9, 24900]);
  const si = parsed.find((p) => p.code === "PKG-SI-12")!;
  assert.equal(si.durationDays, 5);
  assert.equal(si.hotelCategory, "3 star");
  assert.equal(si.status, "DRAFT"); // the old seed wrongly published this
  assert.equal(si.prices[0].pricePerPerson, 18750);
  assert.equal(si.itinerary.length, 5);
});

test("every published package has itinerary days matching its duration", () => {
  for (const p of parsed.filter((x) => x.status === "PUBLISHED")) assert.equal(p.itinerary.length, p.durationDays, p.code);
});

test("sample brief packages leave Apr-May unpriced and the editor flags it", () => {
  const kl = parsed.find((p) => p.code === "PKG-KL-07")!;
  assert.deepEqual(coverageIssues(kl.prices), ["No price for: Apr, May."]);
});

test("publishing without required content is rejected with a clear message", () => {
  const r = packageSchema.safeParse({ code: "PKG-X-01", title: "Test trip", region: "Kerala", durationDays: 3, status: "PUBLISHED" });
  assert.equal(r.success, false);
  assert.match(JSON.stringify(r.error?.issues), /cover photo.*at least one price.*itinerary day/);
  assert.equal(packageSchema.safeParse({ code: "bad code", title: "Test trip", region: "Kerala", durationDays: 3 }).success, false);
  assert.equal(packageSchema.safeParse({ code: "PKG-X-01", title: "Test trip", region: "Kerala", durationDays: 3, status: "SCHEDULED", summary: "x", coverImage: "/a.jpg", itinerary: [{ title: "a" }], prices: [{ season: "All", monthFrom: 1, monthTo: 12, pricePerPerson: 9000, gstPercent: 5 }] }).success, false, "scheduled needs a time");
});

test("public enquiry needs consent, rejects honeypot content and bad phones", () => {
  const ok = { name: "Anita Rao", email: "A@Example.com", phone: "+91 98765 43210", message: "2 adults, Kerala in December", consentContact: true };
  assert.equal(publicEnquirySchema.parse(ok).email, "a@example.com");
  assert.equal(publicEnquirySchema.safeParse({ ...ok, consentContact: false }).success, false);
  assert.equal(publicEnquirySchema.safeParse({ ...ok, phone: "abc" }).success, false);
  assert.equal(publicEnquirySchema.safeParse({ ...ok, website: "http://spam" }).success, false);
});

test("blog posts need related packages before publishing", () => {
  assert.equal(blogSchema.safeParse({ title: "A story", content: "x".repeat(80), status: "PUBLISHED" }).success, false);
  assert.equal(blogSchema.safeParse({ title: "A story", content: "x".repeat(80), status: "PUBLISHED", relatedPackageIds: ["a"] }).success, true);
});

test("sample enquiry -> three suggestions, houseboat packages first, table prices only", () => {
  const f = extractFields("Hi, 2 adults and 1 kid, Kerala 5-6 nights in December, budget around 1.2 lakh total, houseboat a must", { now: NOW });
  const s = suggestPackages(f, asSuggest());
  assert.deepEqual(s.map((x) => x.code), ["PKG-KL-07", "PKG-KL-09"]); // only houseboat packages qualify
  assert.equal(s[0].estimatedTotal, 102375);
  assert.equal(s[1].pricePerPerson, 26500);
  assert.ok(s.every((x) => x.withinBudget));
});

test("friends trip to Wayanad ranks the Wayanad package first", () => {
  const f = extractFields("We are 4 friends looking at Wayanad next month, budget Rs 80,000 in total. Any package with trekking?", { now: NOW });
  const s = suggestPackages(f, asSuggest());
  assert.equal(s[0].code, "PKG-KL-11");
  assert.equal(s[0].estimatedTotal, Math.round(17900 * 4 * 1.05));
});

test("when no package has the must-have, closest options are shown and labelled", () => {
  const f = extractFields("Couple, Kerala in December, safari is a must, budget 1 lakh total", { now: NOW });
  const s = suggestPackages(f, asSuggest().filter((p) => p.code !== "PKG-KL-07" && p.code !== "PKG-KL-11"));
  assert.ok(s.length > 0);
  assert.ok(s.every((x) => x.missing.includes("wildlife")));
});
