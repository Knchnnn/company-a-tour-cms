import Link from "next/link";
import { SITE } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="container-x grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="font-serif text-xl">{SITE.name}</div>
          <p className="mt-2 max-w-xs text-sm text-ink/60">Kerala and South India holidays, planned by people who live here.</p>
        </div>
        <div className="text-sm">
          <div className="eyebrow mb-3">Explore</div>
          <ul className="space-y-2.5 text-ink/75">
            <li><Link href="/packages">All packages</Link></li>
            <li><Link href="/journal">Journal</Link></li>
            <li><Link href="/enquire">Plan my trip</Link></li>
            <li><Link href="/privacy">Privacy</Link></li>
            <li><Link href="/login" className="text-ink/45 hover:text-ink">Staff login</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <div className="eyebrow mb-3">Talk to us</div>
          <ul className="space-y-2.5 text-ink/75">
            <li>{SITE.city}</li>
            <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`}>{SITE.phone}</a></li>
            <li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
            <li className="text-ink/50">{SITE.hours}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line py-5 text-center text-xs text-ink/50">© {new Date().getFullYear()} {SITE.name}. Prices are per person on twin sharing; GST extra unless stated.</div>
    </footer>
  );
}
