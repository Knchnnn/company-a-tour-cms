import Link from "next/link";
import Photo from "./Photo";
import { formatInr } from "@/lib/format";
import { lowestPrice } from "@/lib/pricing";
import type { PriceRow } from "@/lib/json";

export type CardPackage = {
  slug: string; title: string; region: string; durationDays: number; hotelCategory: string;
  coverImage: string; summary: string; prices: PriceRow[];
};

export default function PackageCard({ p, priority = false }: { p: CardPackage; priority?: boolean }) {
  const from = lowestPrice(p.prices);
  return (
    <Link href={`/packages/${p.slug}`} className="group block overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-soft">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        <Photo src={p.coverImage} alt={p.title} priority={priority} sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px" className="transition duration-500 group-hover:scale-[1.03]" />
      </div>
      <div className="p-5">
        <div className="eyebrow">{p.region} · {p.durationDays} days · {p.hotelCategory}</div>
        <h3 className="mt-2 font-serif text-xl leading-snug">{p.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-ink/60">{p.summary}</p>
        <div className="mt-4 text-sm">
          {from ? (<><span className="text-ink/55">from </span><span className="text-lg font-bold">{formatInr(from.pricePerPerson)}</span><span className="text-ink/55"> per person</span></>) : <span className="text-ink/55">Price on request</span>}
        </div>
      </div>
    </Link>
  );
}
