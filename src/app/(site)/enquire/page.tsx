import type { Metadata } from "next";
import EnquiryForm from "@/components/EnquiryForm";
import { db } from "@/lib/db";
import { publicWhere } from "@/lib/packages";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Plan my trip",
  description: "Tell us about your trip and a travel consultant will reply within an hour, Monday to Saturday.",
  alternates: { canonical: "/enquire" },
};

export default async function EnquirePage({ searchParams }: { searchParams: { package?: string } }) {
  const key = (searchParams.package || "").trim();
  const pkg = key
    ? await db.package.findFirst({ where: { AND: [publicWhere(), { OR: [{ code: key.toUpperCase() }, { slug: key }] }] } }).catch(() => null)
    : null;
  return (
    <div className="container-x grid gap-12 py-10 md:py-16 lg:grid-cols-[1fr_380px]">
      <div>
        <h1 className="font-serif text-4xl md:text-5xl">Plan my trip</h1>
        <p className="mb-8 mt-3 max-w-lg text-ink/65">Share a few details and a travel consultant will reply within an hour ({SITE.hours}).</p>
        <div className="rounded-3xl border border-line bg-white p-5 md:p-8"><EnquiryForm packageId={pkg?.id} packageTitle={pkg?.title} id="enquire-page" /></div>
      </div>
      <aside className="text-sm lg:pt-24">
        <div className="eyebrow mb-3">Prefer to talk?</div>
        <ul className="space-y-2.5 text-ink/75">
          <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="font-semibold">{SITE.phone}</a></li>
          <li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
          <li className="text-ink/55">{SITE.hours}</li>
        </ul>
      </aside>
    </div>
  );
}
