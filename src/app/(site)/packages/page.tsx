import type { Metadata } from "next";
import PackageBrowser, { type BrowsePackage } from "@/components/PackageBrowser";
import { listPublished } from "@/lib/packages";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Kerala & South India holiday packages",
  description: "Browse Kerala and South India holiday packages with day-wise itineraries, hotels and clear per-person prices.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage() {
  let packages: Awaited<ReturnType<typeof listPublished>> = [];
  try { packages = await listPublished(); } catch (e) { console.error("[packages]", e); }
  const items: BrowsePackage[] = packages.map((p) => ({
    slug: p.slug, title: p.title, region: p.region, durationDays: p.durationDays, hotelCategory: p.hotelCategory,
    coverImage: p.coverImage, summary: p.summary, prices: p.prices,
    searchText: [p.title, p.region, p.summary, p.themes.join(" "), p.hotels.map((h) => `${h.name} ${h.city}`).join(" "), p.itinerary.map((d) => d.title).join(" ")].join(" ").toLowerCase(),
  }));
  const regions = [...new Set(packages.map((p) => p.region))];
  return (
    <div className="container-x py-10 md:py-14">
      <h1 className="font-serif text-4xl md:text-5xl">Holiday packages</h1>
      <p className="mb-8 mt-3 max-w-xl text-ink/65">Every itinerary is day-wise, with hotels and seasonal prices shown up front.</p>
      <PackageBrowser packages={items} regions={regions} />
    </div>
  );
}
