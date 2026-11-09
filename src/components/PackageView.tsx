import Link from "next/link";
import { BedDouble, Check, Clock, MapPin, Utensils, X } from "lucide-react";
import Photo from "./Photo";
import MapEmbed from "./MapEmbed";
import EnquiryForm from "./EnquiryForm";
import JsonLd from "./JsonLd";
import type { PackageView as Pkg } from "@/lib/packages";
import { formatInr } from "@/lib/format";
import { lowestPrice, monthsLabel } from "@/lib/pricing";
import { regionSlug } from "@/lib/packages";
import { SITE } from "@/lib/site";

export type Story = { slug: string; title: string; excerpt: string; coverImage: string; category: string };

function gstShort(p: Pkg) {
  const rates = [...new Set(p.prices.map((r) => r.gstPercent))];
  return rates.length === 1 ? `+ ${rates[0]}% GST` : "+ GST extra";
}

function gstNote(p: Pkg) {
  const rates = [...new Set(p.prices.map((r) => r.gstPercent))];
  if (!rates.length) return "";
  return rates.length === 1 ? `GST at ${rates[0]}% is added on top.` : "GST is added on top at the rate shown.";
}

export default function PackageView({ p, stories = [], preview = false }: { p: Pkg; stories?: Story[]; preview?: boolean }) {
  const from = lowestPrice(p.prices);
  const nights = Math.max(0, p.durationDays - 1);
  const gallery = p.gallery.filter((g) => g && g !== p.coverImage);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: p.title,
    description: p.summary,
    image: p.coverImage ? (p.coverImage.startsWith("/") ? SITE.url + p.coverImage : p.coverImage) : undefined,
    touristType: p.themes,
    itinerary: { "@type": "ItemList", itemListElement: p.itinerary.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title })) },
    ...(from ? { offers: { "@type": "Offer", priceCurrency: "INR", price: from.pricePerPerson, url: `${SITE.url}/packages/${p.slug}`, availability: "https://schema.org/InStock" } } : {}),
    provider: { "@type": "TravelAgency", name: SITE.name },
  };

  return (
    <article className="pb-24 lg:pb-0">
      {!preview && <JsonLd data={jsonLd} />}

      {/* Hero */}
      <div className="relative h-[52vh] min-h-[340px] w-full bg-[#13271f] md:h-[60vh]">
        <Photo src={p.coverImage} alt={p.title} priority sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
        <div className="container-x absolute inset-x-0 bottom-0 pb-8 text-white md:pb-12">
          <nav aria-label="Breadcrumb" className="mb-3 text-xs text-white/80">
            <Link href="/packages" className="hover:underline">Packages</Link> <span aria-hidden>/</span>{" "}
            <Link href={`/destinations/${regionSlug(p.region)}`} className="hover:underline">{p.region}</Link>
          </nav>
          <h1 className="max-w-3xl font-serif text-3xl leading-tight md:text-5xl">{p.title}</h1>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden /> {p.durationDays} days · {nights} nights</span>
            <span className="inline-flex items-center gap-1.5"><BedDouble size={15} aria-hidden /> {p.hotelCategory} stays</span>
            <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden /> {p.region}</span>
          </div>
        </div>
      </div>

      <div className="container-x grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14 lg:py-14">
        <div className="min-w-0 space-y-14">
          <section aria-labelledby="overview">
            <h2 id="overview" className="sr-only">Overview</h2>
            <p className="font-serif text-xl leading-relaxed text-ink/90 md:text-2xl">{p.summary}</p>
          </section>

          {p.itinerary.length > 0 && (
            <section aria-labelledby="itinerary">
              <h2 id="itinerary" className="font-serif text-2xl md:text-3xl">Day by day</h2>
              <ol className="mt-6 space-y-0">
                {p.itinerary.map((d) => (
                  <li key={d.day} className="relative border-l border-line pb-8 pl-6 last:pb-0 md:pl-8">
                    <span className="absolute -left-[7px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-forest bg-white" aria-hidden />
                    <div className="eyebrow">Day {d.day}</div>
                    <h3 className="mt-1 text-lg font-semibold">{d.title}</h3>
                    {d.description && <p className="mt-2 leading-relaxed text-ink/70">{d.description}</p>}
                    {d.meals && <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-ink/55"><Utensils size={14} aria-hidden /> {d.meals}</p>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(p.inclusions.length > 0 || p.exclusions.length > 0) && (
            <section aria-labelledby="inclusions">
              <h2 id="inclusions" className="font-serif text-2xl md:text-3xl">What is included</h2>
              <div className="mt-6 grid gap-8 md:grid-cols-2">
                <ul className="space-y-3">
                  {p.inclusions.map((x) => (<li key={x} className="flex gap-3 text-[15px]"><Check size={18} className="mt-0.5 flex-none text-forest" aria-hidden />{x}</li>))}
                </ul>
                {p.exclusions.length > 0 && (
                  <ul className="space-y-3 text-ink/65">
                    {p.exclusions.map((x) => (<li key={x} className="flex gap-3 text-[15px]"><X size={18} className="mt-0.5 flex-none text-ink/40" aria-hidden />{x}</li>))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {p.hotels.length > 0 && (
            <section aria-labelledby="hotels">
              <h2 id="hotels" className="font-serif text-2xl md:text-3xl">Where you will stay</h2>
              <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
                {p.hotels.map((h, i) => (
                  <li key={i} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div><div className="font-semibold">{h.name}</div><div className="text-sm text-ink/55">{h.city}{h.category ? ` · ${h.category}` : ""}</div></div>
                    <div className="flex-none text-sm text-ink/60">{h.nights} night{h.nights === 1 ? "" : "s"}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {gallery.length > 0 && (
            <section aria-labelledby="photos">
              <h2 id="photos" className="font-serif text-2xl md:text-3xl">Photos</h2>
              <div className="-mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
                {gallery.map((g, i) => (
                  <div key={g + i} className="relative aspect-[4/3] w-[78%] flex-none snap-center overflow-hidden rounded-2xl bg-mist md:w-auto">
                    <Photo src={g} alt={`${p.title} photo ${i + 2}`} sizes="(max-width: 768px) 78vw, 360px" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {p.mapLat !== null && p.mapLng !== null && (
            <section aria-labelledby="map">
              <h2 id="map" className="font-serif text-2xl md:text-3xl">Where this trip goes</h2>
              <div className="mt-6"><MapEmbed lat={p.mapLat} lng={p.mapLng} label={p.mapLabel} /></div>
            </section>
          )}

          <section aria-labelledby="pricing">
            <h2 id="pricing" className="font-serif text-2xl md:text-3xl">Prices by season</h2>
            {p.prices.length ? (
              <>
                <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
                  <table className="table-x min-w-[420px]">
                    <thead><tr><th>Season</th><th>Travel months</th><th className="text-right">Per person</th></tr></thead>
                    <tbody>
                      {p.prices.map((r) => (
                        <tr key={r.id}><td className="font-semibold">{r.season}</td><td>{monthsLabel(r.monthFrom, r.monthTo)}</td><td className="text-right text-base font-bold">{formatInr(r.pricePerPerson)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-3 text-sm text-ink/60">Prices are per person on a twin-sharing basis. {gstNote(p)} Child and single-room rates on request.</p>
              </>
            ) : <p className="mt-4 text-ink/60">Prices for this trip are shared on request.</p>}
          </section>

          <section id="enquire" aria-labelledby="enquire-h" className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 md:p-8">
            <h2 id="enquire-h" className="font-serif text-2xl md:text-3xl">Enquire about this trip</h2>
            <p className="mb-6 mt-2 text-sm text-ink/60">Tell us your dates and who is travelling. We reply within an hour, Mon–Sat 9 am–6 pm.</p>
            <EnquiryForm packageId={p.id} packageTitle={p.title} id="pkg-enquiry" />
          </section>

          {stories.length > 0 && (
            <section aria-labelledby="stories">
              <h2 id="stories" className="font-serif text-2xl md:text-3xl">Read before you go</h2>
              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                {stories.map((s) => (
                  <Link key={s.slug} href={`/journal/${s.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-white">
                    <div className="relative aspect-[16/9] bg-mist"><Photo src={s.coverImage} alt={s.title} sizes="(max-width: 640px) 92vw, 380px" /></div>
                    <div className="p-4"><div className="eyebrow">{s.category}</div><div className="mt-1.5 font-serif text-lg leading-snug group-hover:underline">{s.title}</div></div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Desktop price card */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-3xl border border-line bg-white p-6 shadow-soft">
            {from ? (
              <>
                <div className="text-sm text-ink/55">From</div>
                <div className="text-3xl font-bold">{formatInr(from.pricePerPerson)}</div>
                <div className="text-sm text-ink/55">per person · twin sharing · {gstShort(p)}</div>
              </>
            ) : <div className="text-lg font-semibold">Price on request</div>}
            <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm text-ink/70">
              <li>{p.durationDays} days · {nights} nights</li>
              <li>{p.hotelCategory} hotels</li>
              <li>Reply within an hour (working hours)</li>
            </ul>
            <a href="#enquire" className="btn mt-6 w-full">Enquire about this trip</a>
          </div>
        </aside>
      </div>

      {/* Mobile: one clear Enquire button, always in reach */}
      <div className="cta-bar no-print">
        <div className="leading-tight">
          {from ? (<><div className="text-xs text-ink/55">From</div><div className="text-lg font-bold">{formatInr(from.pricePerPerson)} <span className="text-xs font-normal text-ink/55">pp</span></div></>) : <div className="text-sm font-semibold">Price on request</div>}
        </div>
        <a href="#enquire" className="btn">Enquire</a>
      </div>
    </article>
  );
}
