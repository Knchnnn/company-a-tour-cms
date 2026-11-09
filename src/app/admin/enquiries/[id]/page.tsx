import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import EnquiryWorkbench from "@/components/EnquiryWorkbench";
import StatusPill from "@/components/StatusPill";
import SlaBadge from "@/components/SlaBadge";
import { requirePageUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/json";
import { formatDate } from "@/lib/format";
import { fieldsFromEnquiry } from "@/lib/enquiries";
import { publicWhere, toView } from "@/lib/packages";
import type { Suggestion } from "@/lib/extract";

export const metadata: Metadata = { title: "Enquiry" };

export default async function EnquiryPage({ params }: { params: { id: string } }) {
  const user = await requirePageUser("enquiries");
  const e = await db.enquiry.findUnique({
    where: { id: params.id },
    include: { assignee: { select: { id: true, name: true } }, package: true, replies: { orderBy: { createdAt: "asc" } }, quotes: { orderBy: { createdAt: "desc" } } },
  });
  if (!e) notFound();
  if (user.role === "CONSULTANT" && e.assigneeId && e.assigneeId !== user.id) redirect("/admin/enquiries");

  const [consultants, pkgs] = await Promise.all([
    can(user.role, "assign") ? db.user.findMany({ where: { role: "CONSULTANT", active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }) : [],
    db.package.findMany({ where: publicWhere(), include: { prices: true }, orderBy: { code: "asc" } }),
  ]);
  const f = fieldsFromEnquiry(e);

  return (
    <div className="max-w-6xl">
      <Link href="/admin/enquiries" className="text-sm text-forest underline underline-offset-4">← Enquiries</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl">{e.name}</h1>
          <div className="mt-1 text-sm text-ink/55">{e.reference} · via {e.source.toLowerCase()} · {formatDate(e.createdAt, true)}</div>
        </div>
        <div className="flex items-center gap-2"><StatusPill status={e.status} /><SlaBadge e={e} /></div>
      </div>
      <EnquiryWorkbench
        key={e.updatedAt.getTime()}
        id={e.id} reference={e.reference} name={e.name} email={e.email} phone={e.phone} message={e.message} source={e.source} status={e.status}
        packageInfo={e.package ? { id: e.package.id, title: e.package.title, code: e.package.code, slug: e.package.slug } : null}
        assigneeId={e.assigneeId} assigneeName={e.assignee?.name ?? null}
        fields={{ adults: f.adults, children: f.children, travellers: f.travellers, destination: f.destination, dates: f.dates, month: f.month, nights: f.nights, budget: f.budget, budgetBasis: f.budgetBasis, interests: parseJson<string[]>(e.exInterests, []) }}
        extractedBy={e.extractedBy} fieldsReviewed={e.fieldsReviewed}
        suggestions={parseJson<Suggestion[]>(e.suggestions, [])} draftReply={e.draftReply}
        consentWhatsapp={e.consentWhatsapp} consentAt={e.consentAt ? formatDate(e.consentAt, true) : ""} consentText={e.consentText}
        replies={e.replies.map((r) => ({ id: r.id, kind: r.kind, channel: r.channel, subject: r.subject, body: r.body, authorName: r.authorName, delivery: r.delivery, createdAt: formatDate(r.createdAt, true) }))}
        quotes={e.quotes.map((q) => ({ id: q.id, number: q.number, total: q.total, status: q.status, token: q.token, createdAt: formatDate(q.createdAt) }))}
        consultants={consultants} canAssign={can(user.role, "assign")} canErase={can(user.role, "erase")} meId={user.id}
        packages={pkgs.map((p) => { const v = toView(p); return { id: v.id, code: v.code, title: v.title, prices: v.prices.map((r) => ({ id: r.id, season: r.season, monthFrom: r.monthFrom, monthTo: r.monthTo, pricePerPerson: r.pricePerPerson, gstPercent: r.gstPercent })) }; })}
      />
    </div>
  );
}
