import Link from "next/link";
import { db } from "@/lib/db";
import { requirePageUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { formatDate } from "@/lib/format";
import SlaBadge from "@/components/SlaBadge";
import StatusPill from "@/components/StatusPill";

function greeting(): string {
  const h = (new Date().getUTCHours() + 5.5) % 24; // IST
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default async function AdminHome({ searchParams }: { searchParams: { denied?: string } }) {
  const user = await requirePageUser();
  const now = new Date();
  const since = new Date(now.getTime() - 30 * 86400000);
  const showEnq = can(user.role, "enquiries");
  const showContent = can(user.role, "content");
  const mine = user.role === "CONSULTANT" ? { OR: [{ assigneeId: user.id }, { assigneeId: null }] } : {};

  const [open, unassigned, overdue, recent, answered, pubs, drafts, scheduled, posts] = await Promise.all([
    showEnq ? db.enquiry.count({ where: { status: { in: ["NEW", "ASSIGNED", "CONTACTED", "QUOTED"] }, ...mine } }) : 0,
    showEnq ? db.enquiry.count({ where: { assigneeId: null, status: "NEW" } }) : 0,
    showEnq ? db.enquiry.findMany({ where: { firstResponseAt: null, dueAt: { lt: now }, status: { in: ["NEW", "ASSIGNED"] }, ...mine }, orderBy: { dueAt: "asc" }, take: 6, include: { assignee: { select: { name: true } } } }) : [],
    showEnq ? db.enquiry.findMany({ where: { createdAt: { gte: since }, ...(user.role === "CONSULTANT" ? { assigneeId: user.id } : {}) }, select: { dueAt: true, firstResponseAt: true, createdAt: true } }) : [],
    showEnq ? db.enquiry.count({ where: { createdAt: { gte: since } } }) : 0,
    showContent ? db.package.count({ where: { status: "PUBLISHED" } }) : 0,
    showContent ? db.package.count({ where: { status: "DRAFT" } }) : 0,
    showContent ? db.package.count({ where: { status: "SCHEDULED" } }) : 0,
    showContent ? db.blogPost.count({ where: { status: "PUBLISHED" } }) : 0,
  ]);
  void answered;
  const settled = recent.filter((e) => e.firstResponseAt || e.dueAt < now);
  const inTime = settled.filter((e) => e.firstResponseAt && e.firstResponseAt <= e.dueAt).length;
  const pct = settled.length ? Math.round((inTime / settled.length) * 100) : null;

  const stat = (label: string, value: string | number, hint?: string, href?: string, tone = "") => {
    const inner = (<><div className="text-xs font-bold uppercase tracking-wider text-ink/50">{label}</div><div className={`mt-2 text-3xl font-bold ${tone}`}>{value}</div>{hint && <div className="mt-1 text-xs text-ink/55">{hint}</div>}</>);
    return href ? <Link href={href} className="card block p-5 hover:shadow-soft">{inner}</Link> : <div className="card p-5">{inner}</div>;
  };

  return (
    <div className="max-w-5xl">
      <div className="eyebrow">{formatDate(now)}</div>
      <h1 className="mt-1 font-serif text-3xl md:text-4xl">{greeting()}, {user.name.split(" ")[0]}</h1>
      {searchParams.denied && <div className="alert alert-warn mt-4">Your role does not have access to that page.</div>}

      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
        {showEnq && stat("Open enquiries", open, user.role === "CONSULTANT" ? "yours and unassigned" : "all consultants", "/admin/enquiries")}
        {showEnq && stat("Overdue", overdue.length, "no reply, past deadline", "/admin/enquiries?filter=overdue", overdue.length ? "text-red-700" : "")}
        {showEnq && stat("Replied in time", pct === null ? "—" : `${pct}%`, "last 30 days (target 90%)", undefined, pct !== null && pct < 90 ? "text-amber-700" : "text-forest")}
        {showEnq && can(user.role, "assign") && stat("Unassigned", unassigned, "need a consultant", "/admin/enquiries?filter=unassigned")}
        {showContent && stat("Live packages", pubs, `${drafts} draft · ${scheduled} scheduled`, "/admin/packages")}
        {showContent && stat("Journal posts", posts, "published", "/admin/blog")}
      </div>

      {showEnq && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl">Needs a reply now</h2>
          {overdue.length ? (
            <div className="card mt-4 divide-y divide-line">
              {overdue.map((e) => (
                <Link key={e.id} href={`/admin/enquiries/${e.id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-mist/50">
                  <div className="min-w-0"><div className="font-semibold">{e.name}</div><div className="truncate text-sm text-ink/55">{e.message.slice(0, 90)}</div></div>
                  <div className="flex items-center gap-2"><StatusPill status={e.status} /><SlaBadge e={e} /></div>
                </Link>
              ))}
            </div>
          ) : <p className="alert alert-ok mt-4">Nothing overdue. Every enquiry is on track.</p>}
        </section>
      )}
      {showContent && !showEnq && (
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/admin/packages/new" className="btn">New package</Link><Link href="/admin/blog/new" className="btn btn-light">New journal post</Link></div>
      )}
    </div>
  );
}
