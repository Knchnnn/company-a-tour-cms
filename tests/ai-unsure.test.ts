import { test } from "node:test";
import assert from "node:assert/strict";
import { extractFields, suggestPackages, buildDraft, summariseFields, type SuggestPkg } from "../src/lib/extract";
import { packageSchema } from "../src/lib/schemas";
import { ENQUIRIES, PACKAGES } from "../prisma/sample-data";

const NOW = new Date("2026-11-07T06:00:00Z");
const pkgs: SuggestPkg[] = PACKAGES.map((p) => packageSchema.parse(p)).filter((p) => p.status === "PUBLISHED").map((p) => ({
  id: p.code, code: p.code, slug: p.code, title: p.title, region: p.region, summary: p.summary, durationDays: p.durationDays,
  hotelCategory: p.hotelCategory, themes: p.themes, prices: p.prices,
  text: [...p.inclusions, ...p.hotels.map((h) => `${h.name} ${h.city}`), ...p.itinerary.map((d) => d.title)].join(" ").toLowerCase(),
}));
const run = (key: string) => {
  const e = ENQUIRIES.find((x) => x.key === key)!;
  const fields = extractFields(e.message, { now: NOW });
  return { e, fields, sugg: suggestPackages(fields, pkgs), draft: buildDraft({ name: e.name, fields, suggestions: suggestPackages(fields, pkgs), consultant: "Riya" }) };
};

test("a bare budget number after 'around' or 'budget' is understood", () => {
  assert.equal(extractFields("budget around 70000 total", { now: NOW }).budget, 70000);
  assert.equal(extractFields("under 80,000 for two", { now: NOW }).budget, 80000);
  assert.equal(extractFields("trip in 2026 for 2 people", { now: NOW }).budget, null); // a year is not a budget
  assert.equal(extractFields("need 6 nights", { now: NOW }).budget, null);
});

test("unsure case: a vague message finds nothing, suggests nothing and the draft asks questions instead of guessing", () => {
  const { fields, sugg, draft } = run("vague");
  assert.equal(summariseFields(fields), "");
  assert.deepEqual(sugg, []);
  assert.match(draft, /could you share your travel dates, the number of travellers, your budget range, where you would like to go/);
  assert.doesNotMatch(draft, /₹/); // never invents a price
});

test("honeymoon enquiry from WhatsApp is read fully and matched to the beach package", () => {
  const { fields, sugg } = run("honeymoon");
  assert.equal(fields.budget, 70000);
  assert.equal(fields.month, 2);
  assert.equal(sugg[0].code, "PKG-KL-03");
  assert.equal(sugg[0].withinBudget, true);
});

test("group that wants more days than any package is still helped, and the mismatch is stated", () => {
  const { fields, sugg } = run("group");
  assert.equal(fields.travellers, 8);
  assert.equal(fields.budgetBasis, "PER_PERSON");
  assert.ok(sugg.length > 0);
  assert.ok(sugg.every((s) => s.reasons.some((r) => /Shorter than asked/.test(r))), "staff are told the package is shorter than requested");
});

test("brief's sample enquiry end to end", () => {
  const { sugg } = run("brief");
  assert.deepEqual(sugg.map((s) => s.code), ["PKG-KL-07", "PKG-KL-09"]);
  assert.equal(sugg[0].estimatedTotal, 102375);
});
