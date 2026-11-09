import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { lowestPrice } from "@/lib/pricing";
import { formatDate, formatInr } from "@/lib/format";
import { toView } from "@/lib/packages";
import StatusPill from "@/components/StatusPill";
import DuplicateButton from "@/components/PackageRowActions";

export const metadata: Metadata = { title: "Packages" };

const FILTERS = ["ALL", "PUBLISHED", "DRAFT", "SCHEDULED", "ARCHIVED"];

export default async function AdminPackages({ searchParams }: { searchParams: { status?: string } }) {
  await requirePageUser("content");
  const status = FILTERS.includes(searchParams.status || "") ? searchParams.status! : "ALL";
  const rows = (await db.package.findMany({ where: status === "ALL" ? {} : { status }, include: { prices: true }, orderBy: { updatedAt: "desc" } })).map(toView);
  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl md:text-4xl">Packages</h1>
        <Link href="/admin/packages/new" className="btn">New package</Link>
      </div>
      <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Link key={f} href={f === "ALL" ? "/admin/packages" : `/admin/packages?status=${f}`} aria-current={status === f ? "true" : undefined}
            className={`flex min-h-[40px] flex-none items-center rounded-full border px-4 text-sm ${status === f ? "border-forest bg-forest text-white" : "border-line bg-white"}`}>{f === "ALL" ? "All" : f.charAt(0) + f.slice(1).toLowerCase()}</Link>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {rows.map((p) => {
          const from = lowestPrice(p.prices);
          return (
            <div key={p.id} className="card flex flex-wrap items-center justify-between gap-4 p-4 md:p-5">
              <div className="min-w-0 flex-1 basis-64">
                <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-ink/45">{p.code}</span><StatusPill status={p.status} />{p.status === "SCHEDULED" && p.publishAt && <span className="text-xs text-ink/55">live {formatDate(p.publishAt, true)}</span>}</div>
                <Link href={`/admin/packages/${p.id}`} className="mt-1 block text-lg font-semibold leading-snug hover:underline">{p.title}</Link>
                <div className="mt-1 text-sm text-ink/55">{p.region} · {p.durationDays} days · {from ? `from ${formatInr(from.pricePerPerson)}` : "no price"} · v{p.version} · edited {formatDate(p.updatedAt)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/packages/${p.id}`} className="btn btn-sm">Edit</Link>
                <Link href={`/preview/${p.id}`} target="_blank" className="btn btn-light btn-sm">Preview</Link>
                <DuplicateButton id={p.id} />
              </div>
            </div>
          );
        })}
        {!rows.length && <div className="card p-10 text-center text-ink/60">No packages here yet.</div>}
      </div>
    </div>
  );
}
