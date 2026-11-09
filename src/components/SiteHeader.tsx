import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { SITE } from "@/lib/site";

const links = [
  { href: "/packages", label: "Packages" },
  { href: "/journal", label: "Journal" },
];

function SearchBox({ className = "" }: { className?: string }) {
  return (
    <form action="/packages" method="get" role="search" className={`relative ${className}`}>
      <label htmlFor="q-h" className="sr-only">Search packages</label>
      <Search aria-hidden size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/40" />
      <input id="q-h" name="q" type="search" placeholder="Search trips" className="field !rounded-full !pl-9" />
    </form>
  );
}

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-line bg-white/90 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label={`${SITE.name} home`}>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest font-serif text-sm text-white">A</span>
          <span className="font-serif text-xl">{SITE.name}</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-full px-4 py-2 text-[15px] text-ink/80 hover:bg-mist">{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <SearchBox className="w-48" />
          <Link href="/enquire" className="btn btn-sm">Plan my trip</Link>
        </div>
        {/* Mobile menu: native <details>, so it works without JavaScript */}
        <details className="group relative md:hidden">
          <summary className="grid h-11 w-11 cursor-pointer list-none place-items-center rounded-full hover:bg-mist [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <Menu size={22} />
          </summary>
          <div className="absolute right-0 top-12 w-[min(86vw,320px)] space-y-1 rounded-2xl border border-line bg-white p-3 shadow-soft">
            <SearchBox className="mb-2" />
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-mist">{l.label}</Link>
            ))}
            <Link href="/enquire" className="btn mt-2 w-full">Plan my trip</Link>
          </div>
        </details>
      </div>
    </header>
  );
}
