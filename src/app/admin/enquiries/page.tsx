import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import StatusPill from "@/components/StatusPill";
import SlaBadge from "@/components/SlaBadge";

export const metadata: Metadata = { title: "Enquiries" };

const FILTERS = [
  ["open", "Open"], ["mine", "Mine"], ["unassigned", "Unassigned"], ["overdue", "Overdue"], ["closed", "Won / lost"], ["all", "All"],
] as const;

export default async function Inbox({ searchParams }: { searchParams: { filter?: string; q?: string } }) {
  const user = await requirePageUser("enquiries");
  const filter = FILTERS.some(([k]) => k === searchParams.filter) ? searchParams.filter! : "open";
  const q = (searchParams.q || "").trim().slice(0, 80);
  const now = new Date();

  const and: Prisma.EnquiryWhereInput[] = [];
  // Consultants see their own enquiries plus unassigned ones they can pick up
  if (user.role === "CONSULTANT") and.push({ OR: [{ assigneeId: user.id }, { assigneeId: null }] });
  if (filter === "open") and.push({ status: { in: ["NEW", "ASSIGNED", "CONTACTED", "QUOTED"] } });
  if (filter === "mine") and.push({ assigneeId: user.id });
  if (filter === "unassigned") and.push({ assigneeId: null, status: { notIn: ["WON", "LOST"] } });
  if (filter === "overdue") and.push({ firstResponseAt: null, dueAt: { lt: now }, status: { in: ["NEW", "ASSIGNED"] } });
  if (filter === "closed") and.push({ status: { in: ["WON", "LOST"] } });
  // Case-insensitive on PostgreSQL (SQLite is already case-insensitive for plain text)
  const has = { contains: q, ...(/^postgres/i.test(process.env.DATABASE_URL ?? "") ? { mode: "insensitive" } : {}) } as Prisma.StringFilter;
  if (q) and.push({ OR: [{ name: has }, { email: has }, { reference: has }, { message: has }] });

  const rows = await db.enquiry.findMany({
    where: { AND: and },
    include: { assignee: { select: { name: true } }, package: { select: { code: true } } },
    orderBy: filter === "closed" || filter === "all" ? { createdAt: "desc" } : [{ dueAt: "asc" }],
    take: 150,
  });

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl md:text-4xl">Enquiries</h1>
        <Link href="/admin/enquiries/new" className="btn">Log an enquiry</Link>
      </div>
      <p className="mt-2 text-sm text-ink/60">Web form, chat, WhatsApp, email and phone enquiries all land here. Each one has a one-hour reply target during working hours.</p>

      <form className="mt-5" action="/admin/enquiries" method="get" role="search">
        {filter !== "open" && <input type="hidden" name="filter" value={filter} />}
        <label htmlFor="q" className="sr-only">Search enquiries</label>
        <input id="q" name="q" defaultValue={q} placeholder="Search name, email, reference or message" className="field" type="search" />
      </form>
      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Filter">
        {FILTERS.filter(([k]) => k !== "unassigned" || can(user.role, "assign") || user.role === "CONSULTANT").map(([k, l]) => (
          <Link key={k} href={`/admin/enquiries?filter=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={filter === k ? "true" : undefined}
            className={`flex min-h-[40px] flex-none items-center rounded-full border px-4 text-sm ${filter === k ? "border-forest bg-forest text-white" : "border-line bg-white"}`}>{l}</Link>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {rows.map((e) => (
          <Link key={e.id} href={`/admin/enquiries/${e.id}`} className="card block p-4 hover:shadow-soft md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2"><span className="text-base font-semibold">{e.name}</span><span className="pill pill-grey">{e.source.toLowerCase()}</span>{e.package && <span className="pill">{e.package.code}</span>}</div>
              <div className="flex flex-wrap items-center gap-2"><StatusPill status={e.status} /><SlaBadge e={e} /></div>
            </div>
            <p className="mt-2 line-clamp-2 text-sm text-ink/65">{e.message}</p>
            <div className="mt-2 text-xs text-ink/50">{e.reference} · {formatDate(e.createdAt, true)} · {e.assignee ? `with ${e.assignee.name}` : "unassigned"}</div>
          </Link>
        ))}
        {!rows.length && <div className="card p-10 text-center text-ink/60">No enquiries here.</div>}
      </div>
    </div>
  );
}
