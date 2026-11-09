import type { PriceRow } from "./json";
import { monthShort } from "./format";

export function monthInRange(month: number, from: number, to: number): boolean {
  return from <= to ? month >= from && month <= to : month >= from || month <= to;
}

export function monthsLabel(from: number, to: number): string {
  if (from === 1 && to === 12) return "All year";
  return from === to ? monthShort(from) : `${monthShort(from)}–${monthShort(to)}`;
}

/** The price row that applies to a travel month. First match in sort order wins. */
export function priceForMonth<T extends PriceRow>(rows: T[], month: number | null): T | null {
  if (!month) return null;
  return rows.find((r) => monthInRange(month, r.monthFrom, r.monthTo)) ?? null;
}

export function lowestPrice<T extends PriceRow>(rows: T[]): T | null {
  if (!rows.length) return null;
  return rows.reduce((a, b) => (b.pricePerPerson < a.pricePerPerson ? b : a));
}

export function totals(pricePerPerson: number, gstPercent: number, travellers: number, discountPercent = 0) {
  const base = pricePerPerson * travellers;
  const discount = Math.round((base * discountPercent) / 100);
  const subtotal = base - discount;
  const gstAmount = Math.round((subtotal * gstPercent) / 100);
  return { base, discount, subtotal, gstAmount, total: subtotal + gstAmount };
}

/** Warnings shown to editors: months with no price, or months covered twice. */
export function coverageIssues(rows: PriceRow[]): string[] {
  const issues: string[] = [];
  if (!rows.length) return ["Add at least one price so travellers can see a starting rate."];
  const uncovered: number[] = [];
  const overlapping: number[] = [];
  for (let m = 1; m <= 12; m++) {
    const n = rows.filter((r) => monthInRange(m, r.monthFrom, r.monthTo)).length;
    if (n === 0) uncovered.push(m);
    if (n > 1) overlapping.push(m);
  }
  if (uncovered.length) issues.push(`No price for: ${uncovered.map(monthShort).join(", ")}.`);
  if (overlapping.length) issues.push(`More than one price for: ${overlapping.map(monthShort).join(", ")}.`);
  return issues;
}
