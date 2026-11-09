"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import PackageCard, { type CardPackage } from "./PackageCard";
import { lowestPrice } from "@/lib/pricing";

export type BrowsePackage = CardPackage & { searchText: string };

const DURATIONS = [
  { v: "any", label: "Any length" }, { v: "short", label: "Up to 4 days" }, { v: "mid", label: "5–6 days" }, { v: "long", label: "7+ days" },
];
const BUDGETS = [
  { v: 0, label: "Any budget" }, { v: 20000, label: "Up to ₹20,000" }, { v: 30000, label: "Up to ₹30,000" }, { v: 40000, label: "Up to ₹40,000" },
];

export default function PackageBrowser({ packages, regions }: { packages: BrowsePackage[]; regions: string[] }) {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("All");
  const [dur, setDur] = useState("any");
  const [budget, setBudget] = useState(0);
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("q")) setQ(sp.get("q") || "");
    const r = sp.get("region");
    if (r && regions.includes(r)) setRegion(r);
  }, [regions]);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = packages.filter((p) => {
      if (region !== "All" && p.region !== region) return false;
      if (dur === "short" && p.durationDays > 4) return false;
      if (dur === "mid" && (p.durationDays < 5 || p.durationDays > 6)) return false;
      if (dur === "long" && p.durationDays < 7) return false;
      const from = lowestPrice(p.prices)?.pricePerPerson;
      if (budget && (!from || from > budget)) return false;
      return terms.every((t) => p.searchText.includes(t));
    });
    const price = (p: BrowsePackage) => lowestPrice(p.prices)?.pricePerPerson ?? Infinity;
    if (sort === "price") list.sort((a, b) => price(a) - price(b));
    if (sort === "days") list.sort((a, b) => a.durationDays - b.durationDays);
    return list;
  }, [packages, q, region, dur, budget, sort]);

  return (
    <div>
      <div className="space-y-4">
        <div className="relative">
          <label htmlFor="pkg-q" className="sr-only">Search packages</label>
          <Search size={18} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/40" />
          <input id="pkg-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by place, theme or hotel, e.g. houseboat, Munnar, honeymoon" className="field !pl-11" />
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Destination">
          {["All", ...regions].map((r) => (
            <button key={r} onClick={() => setRegion(r)} aria-pressed={region === r}
              className={`min-h-[40px] flex-none rounded-full border px-4 text-sm ${region === r ? "border-forest bg-forest text-white" : "border-line bg-white hover:bg-mist"}`}>{r}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <div><label className="sr-only" htmlFor="f-dur">Length</label><select id="f-dur" className="field" value={dur} onChange={(e) => setDur(e.target.value)}>{DURATIONS.map((d) => <option key={d.v} value={d.v}>{d.label}</option>)}</select></div>
          <div><label className="sr-only" htmlFor="f-bud">Budget</label><select id="f-bud" className="field" value={budget} onChange={(e) => setBudget(Number(e.target.value))}>{BUDGETS.map((d) => <option key={d.v} value={d.v}>{d.label}</option>)}</select></div>
          <div className="col-span-2 md:col-span-1"><label className="sr-only" htmlFor="f-sort">Sort</label><select id="f-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Recommended</option><option value="price">Price: low to high</option><option value="days">Shortest first</option></select></div>
        </div>
      </div>

      <p className="mb-5 mt-7 text-sm text-ink/60" aria-live="polite">{results.length} {results.length === 1 ? "trip" : "trips"}</p>
      {results.length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{results.map((p, i) => <PackageCard key={p.slug} p={p} priority={i < 3} />)}</div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl">Nothing matches just yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink/60">Try fewer filters, or tell us what you have in mind and we will build it for you.</p>
          <Link href="/enquire" className="btn mt-5">Plan my trip</Link>
        </div>
      )}
    </div>
  );
}
