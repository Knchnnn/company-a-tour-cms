import type { PackageView } from "./packages";
import type { EditorPackage } from "@/components/PackageEditor";
import { dateInputValue } from "./format";

export function toEditor(p: PackageView): EditorPackage {
  return {
    id: p.id, version: p.version, code: p.code, title: p.title, slug: p.slug, region: p.region, summary: p.summary,
    durationDays: p.durationDays, hotelCategory: p.hotelCategory, coverImage: p.coverImage, gallery: p.gallery,
    itinerary: p.itinerary.map((d) => ({ title: d.title, description: d.description, meals: d.meals })),
    inclusions: p.inclusions, exclusions: p.exclusions, hotels: p.hotels, themes: p.themes,
    mapLat: p.mapLat === null ? "" : String(p.mapLat), mapLng: p.mapLng === null ? "" : String(p.mapLng), mapLabel: p.mapLabel,
    status: p.status as EditorPackage["status"], publishAt: dateInputValue(p.publishAt),
    seoTitle: p.seoTitle, seoDescription: p.seoDescription,
    prices: p.prices.map((r) => ({ season: r.season, monthFrom: r.monthFrom, monthTo: r.monthTo, pricePerPerson: r.pricePerPerson, gstPercent: r.gstPercent })),
  };
}
