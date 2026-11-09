import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PackageCard from "@/components/PackageCard";
import { listPublished, regionSlug } from "@/lib/packages";

export const revalidate = 60;
type Props = { params: { region: string } };

async function load(slug: string) {
  const all = await listPublished().catch(() => []);
  const items = all.filter((p) => regionSlug(p.region) === slug);
  return { items, name: items[0]?.region };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await load(params.region);
  if (!name) return { title: "Destination not found", robots: { index: false } };
  return {
    title: `${name} holiday packages`,
    description: `Hand-planned ${name} holiday packages with day-wise itineraries, hotels and clear per-person prices.`,
    alternates: { canonical: `/destinations/${params.region}` },
  };
}

export default async function DestinationPage({ params }: Props) {
  const { items, name } = await load(params.region);
  if (!name) notFound();
  return (
    <div className="container-x py-10 md:py-14">
      <div className="eyebrow">Destination</div>
      <h1 className="mt-2 font-serif text-4xl md:text-5xl">{name}</h1>
      <p className="mb-9 mt-3 max-w-xl text-ink/65">{items.length} {items.length === 1 ? "trip" : "trips"} in {name}, each with a day-wise plan and seasonal prices.</p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{items.map((p, i) => <PackageCard key={p.id} p={p} priority={i < 3} />)}</div>
    </div>
  );
}
