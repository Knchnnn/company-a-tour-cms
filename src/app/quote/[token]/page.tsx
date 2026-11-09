import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { db } from "@/lib/db";
import { parseJson, type HotelStay, type ItineraryDay } from "@/lib/json";
import { formatDate, formatInr } from "@/lib/format";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your quote", robots: { index: false, follow: false } };

type Snap = { title: string; code: string; region: string; durationDays: number; hotelCategory: string; itinerary: ItineraryDay[]; inclusions: string[]; exclusions: string[]; hotels: HotelStay[] };

// Public by unguessable link. "Download PDF" uses the browser's Save as PDF with the print stylesheet below.
export default async function QuotePage({ params }: { params: { token: string } }) {
  const q = await db.quote.findUnique({ where: { token: params.token } });
  if (!q) notFound();
  const s = parseJson<Snap>(q.snapshot, { title: "", code: "", region: "", durationDays: 0, hotelCategory: "", itinerary: [], inclusions: [], exclusions: [], hotels: [] });
  const travellers = q.adults + q.children;
  const expired = q.validUntil < new Date();
  const base = q.pricePerPerson * travellers;
  const discount = Math.round((base * q.discountPercent) / 100);
  return (
    <div className="min-h-screen bg-[#f3f1ea] px-3 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-3 no-print">
        <div className="text-sm text-ink/60">Quote {q.number}</div>
        <PrintButton />
      </div>
      <div className="print-page mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
          <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-full bg-forest font-serif text-white">A</span><span className="font-serif text-2xl">{SITE.name}</span></div>
          <div className="text-right text-sm text-ink/60"><div className="font-semibold text-ink">Quote {q.number}</div><div>Issued {formatDate(q.createdAt)}</div><div className={expired ? "text-red-700" : ""}>Valid until {formatDate(q.validUntil)}{expired ? " (expired)" : ""}</div></div>
        </header>

        <section className="py-6">
          <div className="eyebrow">Prepared for</div>
          <div className="mt-1 text-lg font-semibold">{q.customerName}</div>
          <div className="text-sm text-ink/60">{travellers} traveller{travellers === 1 ? "" : "s"} ({q.adults} adult{q.adults === 1 ? "" : "s"}{q.children ? `, ${q.children} child${q.children === 1 ? "" : "ren"}` : ""}){q.travelDate ? ` · ${q.travelDate}` : ""}</div>
        </section>

        <section className="border-t border-line py-6">
          <div className="eyebrow">Your trip</div>
          <h1 className="mt-1 font-serif text-3xl leading-tight">{s.title}</h1>
          <div className="mt-1 text-sm text-ink/60">{s.durationDays} days · {s.hotelCategory} hotels · {s.region}</div>
          <ol className="mt-5 space-y-3">
            {s.itinerary.map((d) => (<li key={d.day} className="text-sm"><span className="font-semibold">Day {d.day}: {d.title}.</span> <span className="text-ink/65">{d.description}</span></li>))}
          </ol>
        </section>

        {(s.hotels.length > 0 || s.inclusions.length > 0) && (
          <section className="grid gap-6 border-t border-line py-6 text-sm sm:grid-cols-2">
            {s.hotels.length > 0 && (<div><div className="eyebrow mb-2">Stays</div><ul className="space-y-1.5">{s.hotels.map((h, i) => (<li key={i}>{h.name}, {h.city} · {h.nights}N</li>))}</ul></div>)}
            <div><div className="eyebrow mb-2">Included</div><ul className="list-disc space-y-1.5 pl-4">{s.inclusions.map((x) => <li key={x}>{x}</li>)}</ul>
              {s.exclusions.length > 0 && (<><div className="eyebrow mb-2 mt-4">Not included</div><ul className="list-disc space-y-1.5 pl-4 text-ink/65">{s.exclusions.map((x) => <li key={x}>{x}</li>)}</ul></>)}</div>
          </section>
        )}

        <section className="border-t border-line py-6">
          <div className="eyebrow mb-3">Price</div>
          <table className="w-full text-sm">
            <tbody>
              <tr><td className="py-1.5">{s.title} · {q.season} season<br /><span className="text-ink/55">{formatInr(q.pricePerPerson)} per person, twin sharing × {travellers}</span></td><td className="py-1.5 text-right align-top">{formatInr(base)}</td></tr>
              {q.discountPercent > 0 && <tr><td className="py-1.5">Discount ({q.discountPercent}%)</td><td className="py-1.5 text-right">− {formatInr(discount)}</td></tr>}
              <tr><td className="py-1.5">GST ({q.gstPercent}%)</td><td className="py-1.5 text-right">{formatInr(q.gstAmount)}</td></tr>
              <tr className="border-t border-ink/20 text-lg font-bold"><td className="pt-3">Total</td><td className="pt-3 text-right">{formatInr(q.total)}</td></tr>
            </tbody>
          </table>
        </section>

        {q.notes && <section className="border-t border-line py-6 text-sm"><div className="eyebrow mb-2">Notes</div><p className="whitespace-pre-line text-ink/75">{q.notes}</p></section>}

        <footer className="border-t border-line pt-6 text-sm text-ink/60">
          Questions? Reply to the message you received, call <strong className="text-ink">{SITE.phone}</strong> or write to {SITE.email}. Prepared by {q.createdByName || SITE.name}.
        </footer>
      </div>
    </div>
  );
}
