"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, MessageCircle, Phone, Send, Sparkles } from "lucide-react";
import { api } from "@/lib/client";
import { MONTHS, formatInr } from "@/lib/format";
import { monthsLabel, totals } from "@/lib/pricing";
import type { Suggestion } from "@/lib/extract";

const INTEREST_KEYS = ["houseboat", "honeymoon", "family", "wildlife", "beach", "hills", "heritage", "ayurveda", "backwaters", "adventure", "luxury"];

export type WorkbenchProps = {
  id: string; reference: string; name: string; email: string; phone: string; message: string; source: string; status: string;
  packageInfo: { id: string; title: string; code: string; slug: string } | null;
  assigneeId: string | null; assigneeName: string | null;
  fields: { adults: number | null; children: number | null; travellers: number | null; destination: string; dates: string; month: number | null; nights: number | null; budget: number | null; budgetBasis: string; interests: string[] };
  extractedBy: string; fieldsReviewed: boolean;
  suggestions: Suggestion[]; draftReply: string;
  consentWhatsapp: boolean; consentAt: string; consentText: string;
  replies: { id: string; kind: string; channel: string; subject: string; body: string; authorName: string; delivery: string; createdAt: string }[];
  quotes: { id: string; number: string; total: number; status: string; token: string; createdAt: string }[];
  consultants: { id: string; name: string }[];
  canAssign: boolean; canErase: boolean; meId: string;
  packages: { id: string; code: string; title: string; prices: { id: string; season: string; monthFrom: number; monthTo: number; pricePerPerson: number; gstPercent: number }[] }[];
};

const num = (v: string) => (v === "" ? null : Number(v));

export default function EnquiryWorkbench(p: WorkbenchProps) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [fields, setFields] = useState(p.fields);
  const [draft, setDraft] = useState(p.draftReply);
  const [channel, setChannel] = useState<"EMAIL" | "WHATSAPP">("EMAIL");
  const [subject, setSubject] = useState(`Re: your Company A enquiry (${p.reference})`);
  const [note, setNote] = useState("");
  const [qOpen, setQOpen] = useState(p.quotes.length === 0);

  async function run<T>(key: string, fn: () => Promise<T>, ok?: string) {
    setBusy(key); setMsg(null);
    try { const r = await fn(); if (ok) setMsg({ t: "ok", s: ok }); router.refresh(); return r; }
    catch (e) { setMsg({ t: "err", s: e instanceof Error ? e.message : "Something went wrong" }); }
    finally { setBusy(""); }
  }

  const setF = <K extends keyof typeof fields>(k: K, v: (typeof fields)[K]) => setFields((x) => ({ ...x, [k]: v }));
  const state = (k: string) => (fields.interests.includes(`${k}!`) ? "must" : fields.interests.includes(k) ? "on" : "off");
  const cycle = (k: string) => {
    const s = state(k);
    const rest = fields.interests.filter((i) => i.replace(/!$/, "") !== k);
    setF("interests", s === "off" ? [...rest, k] : s === "on" ? [...rest, `${k}!`] : rest);
  };

  const fieldPayload = () => ({
    exAdults: fields.adults, exChildren: fields.children, exDestination: fields.destination, exDates: fields.dates,
    exMonth: fields.month, exNights: fields.nights, exBudget: fields.budget, exBudgetBasis: fields.budgetBasis,
    exInterests: fields.interests, recompute: true,
  });

  // ---- quote builder
  const initialPkg = p.packageInfo?.id ?? p.suggestions[0]?.packageId ?? p.packages[0]?.id ?? "";
  const [q, setQ] = useState({ packageId: initialPkg, priceId: "", adults: p.fields.adults ?? p.fields.travellers ?? 2, children: p.fields.children ?? 0, discount: 0, notes: "", validDays: 7, travelDate: p.fields.dates });
  const qPkg = p.packages.find((x) => x.id === q.packageId);
  const qPrice = qPkg?.prices.find((r) => r.id === q.priceId) ?? qPkg?.prices.find((r) => p.fields.month && (r.monthFrom <= r.monthTo ? p.fields.month >= r.monthFrom && p.fields.month <= r.monthTo : p.fields.month >= r.monthFrom || p.fields.month <= r.monthTo)) ?? qPkg?.prices[0];
  const qTotals = qPrice ? totals(qPrice.pricePerPerson, qPrice.gstPercent, q.adults + q.children, q.discount) : null;

  // What the reader could not find. Shown so staff know where the AI is unsure; it disappears as fields are filled in.
  const unsure = [
    !fields.destination && "destination",
    fields.month === null && "travel month",
    fields.travellers === null && fields.adults === null && "number of travellers",
    fields.nights === null && "length of stay",
    fields.budget === null && "budget",
    fields.budget !== null && !fields.budgetBasis && "whether the budget is total or per person",
  ].filter(Boolean) as string[];

  const open = (s: string) => ["NEW", "ASSIGNED", "CONTACTED", "QUOTED"].includes(s);
  const timeline = useMemo(() => p.replies, [p.replies]);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        {msg && <div className={`alert ${msg.t === "ok" ? "alert-ok" : "alert-err"}`} role={msg.t === "err" ? "alert" : "status"}>{msg.s}</div>}

        {/* Original message beside extracted fields */}
        <section className="card p-5 md:p-6" aria-labelledby="ex">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="ex" className="font-serif text-2xl">What the customer wrote</h2>
            <span className="pill pill-grey"><Sparkles size={12} className="mr-1" aria-hidden />read by {p.extractedBy === "openai" ? "AI" : "rules"}{p.fieldsReviewed ? " · checked by staff" : " · please check"}</span>
          </div>
          {unsure.length > 0 && <p className="alert alert-warn mt-4" role="status"><strong>Not sure about:</strong> {unsure.join(", ")}. Fill these in below if the customer said, or ask them in your reply.</p>}
          <div className="mt-4 grid gap-5 md:grid-cols-2">
            <div>
              <div className="eyebrow mb-2">Original message</div>
              <p className="whitespace-pre-line rounded-xl bg-mist/60 p-4 text-[15px] leading-relaxed">{p.message}</p>
              {p.packageInfo && <p className="mt-3 text-sm">About: <Link className="text-forest underline" href={`/packages/${p.packageInfo.slug}`} target="_blank">{p.packageInfo.title}</Link> ({p.packageInfo.code})</p>}
            </div>
            <div>
              <div className="eyebrow mb-2">Extracted details (editable)</div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="label" htmlFor="f-ad">Adults</label><input id="f-ad" className="field" type="number" inputMode="numeric" min={0} value={fields.adults ?? ""} onChange={(e) => setF("adults", num(e.target.value))} /></div>
                <div><label className="label" htmlFor="f-ch">Children</label><input id="f-ch" className="field" type="number" inputMode="numeric" min={0} value={fields.children ?? ""} onChange={(e) => setF("children", num(e.target.value))} /></div>
                <div><label className="label" htmlFor="f-nt">Nights</label><input id="f-nt" className="field" type="number" inputMode="numeric" min={0} value={fields.nights ?? ""} onChange={(e) => setF("nights", num(e.target.value))} /></div>
                <div className="col-span-3"><label className="label" htmlFor="f-de">Destination</label><input id="f-de" className="field" value={fields.destination} onChange={(e) => setF("destination", e.target.value)} /></div>
                <div className="col-span-2"><label className="label" htmlFor="f-mo">Travel month</label><select id="f-mo" className="field" value={fields.month ?? ""} onChange={(e) => setF("month", num(e.target.value))}><option value="">Not stated</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></div>
                <div><label className="label" htmlFor="f-dt">Dates</label><input id="f-dt" className="field" value={fields.dates} onChange={(e) => setF("dates", e.target.value)} /></div>
                <div className="col-span-2"><label className="label" htmlFor="f-bu">Budget (₹)</label><input id="f-bu" className="field" type="number" inputMode="numeric" min={0} value={fields.budget ?? ""} onChange={(e) => setF("budget", num(e.target.value))} /></div>
                <div><label className="label" htmlFor="f-bb">Basis</label><select id="f-bb" className="field" value={fields.budgetBasis} onChange={(e) => setF("budgetBasis", e.target.value)}><option value="">Unclear</option><option value="TOTAL">Total</option><option value="PER_PERSON">Per person</option></select></div>
              </div>
              <div className="mt-3"><div className="label">Interests <span className="font-normal text-ink/50">(tap: on, must-have ★, off)</span></div>
                <div className="flex flex-wrap gap-2">{INTEREST_KEYS.map((k) => { const s = state(k); return <button type="button" key={k} onClick={() => cycle(k)} aria-pressed={s !== "off"} className={`min-h-[36px] rounded-full border px-3 text-sm ${s === "must" ? "border-forest bg-forest text-white" : s === "on" ? "border-forest bg-mist text-forest" : "border-line bg-white text-ink/60"}`}>{k}{s === "must" ? " ★" : ""}</button>; })}</div></div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button className="btn btn-sm" disabled={!!busy} onClick={() => run("fields", () => api(`/api/admin/enquiries/${p.id}`, "PATCH", fieldPayload()), "Saved. Suggestions and the draft reply were refreshed from your corrections.")}>{busy === "fields" ? "Saving…" : "Save & refresh suggestions"}</button>
            <button className="btn btn-light btn-sm" disabled={!!busy} onClick={() => { if (confirm("Re-read the original message? This replaces the details above and the draft reply.")) run("analyse", () => api(`/api/admin/enquiries/${p.id}/analyse`, "POST"), "Message re-read."); }}>Re-read message</button>
          </div>
        </section>

        {/* Suggestions */}
        <section aria-labelledby="sg">
          <h2 id="sg" className="font-serif text-2xl">Best-fit packages</h2>
          <p className="mt-1 text-sm text-ink/60">Ranked from the details above. Prices come only from each package&apos;s price table.</p>
          {p.suggestions.length ? (
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {p.suggestions.map((s, i) => (
                <div key={s.packageId} className="card flex flex-col p-4">
                  <div className="eyebrow">#{i + 1} · {s.code}</div>
                  <div className="mt-1 font-semibold leading-snug">{s.title}</div>
                  <ul className="mt-2 list-disc space-y-0.5 pl-4 text-sm text-ink/65">{s.reasons.slice(0, 4).map((r) => <li key={r}>{r}</li>)}</ul>
                  <div className="mt-3 text-sm">{s.pricePerPerson ? <><strong>{formatInr(s.pricePerPerson)}</strong> pp{s.season ? ` · ${s.season}` : ""}<div className="text-ink/55">≈ {formatInr(s.estimatedTotal)} for {s.travellersAssumed} incl. GST</div></> : "No price for this month"}</div>
                  <div className="mt-auto flex gap-2 pt-4"><button className="btn btn-light btn-sm" onClick={() => { setQ((x) => ({ ...x, packageId: s.packageId, priceId: "" })); setQOpen(true); document.getElementById("qb")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Quote this</button><Link href={`/packages/${s.slug}`} target="_blank" className="btn btn-ghost btn-sm">View</Link></div>
                </div>
              ))}
            </div>
          ) : <p className="alert alert-warn mt-4">No package matches closely. Check the details above, or pick a package in the quote builder.</p>}
        </section>

        {/* Reply */}
        <section className="card p-5 md:p-6" aria-labelledby="rp">
          <h2 id="rp" className="font-serif text-2xl">Reply</h2>
          <p className="mt-1 text-sm text-ink/60">The draft is a starting point. Nothing is sent until you press Send.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr]">
            <div><label className="label" htmlFor="ch">Send by</label><select id="ch" className="field" value={channel} onChange={(e) => setChannel(e.target.value as "EMAIL" | "WHATSAPP")}><option value="EMAIL">Email</option><option value="WHATSAPP" disabled={!p.consentWhatsapp || !p.phone}>WhatsApp{!p.consentWhatsapp ? " (no consent)" : ""}</option></select></div>
            <div><label className="label" htmlFor="sj">Subject</label><input id="sj" className="field" value={subject} disabled={channel === "WHATSAPP"} onChange={(e) => setSubject(e.target.value)} /></div>
          </div>
          <label className="label mt-3" htmlFor="dr">Message</label>
          <textarea id="dr" className="field !min-h-[260px] font-mono text-[14px]" value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn" disabled={!!busy || draft.trim().length < 2} onClick={() => run("send", () => api(`/api/admin/enquiries/${p.id}/replies`, "POST", { kind: "REPLY", channel, subject, body: draft }), "Reply sent.")}><Send size={15} /> {busy === "send" ? "Sending…" : "Send reply"}</button>
            <button className="btn btn-light" disabled={!!busy} onClick={() => run("draft", () => api(`/api/admin/enquiries/${p.id}`, "PATCH", { draftReply: draft }), "Draft saved.")}>Save draft</button>
          </div>
        </section>

        {/* Timeline */}
        <section aria-labelledby="tl">
          <h2 id="tl" className="font-serif text-2xl">Conversation</h2>
          <ol className="mt-4 space-y-3">
            {timeline.map((r) => (
              <li key={r.id} className={`rounded-2xl border p-4 ${r.kind === "NOTE" ? "border-amber-200 bg-amber-50" : r.kind === "ACK" ? "border-line bg-mist/50" : "border-line bg-white"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink/55">
                  <span className="font-semibold text-ink/75">{r.kind === "NOTE" ? "Internal note" : r.kind === "ACK" ? "Automatic acknowledgement" : `Reply by ${r.authorName}`} · {r.authorName && r.kind === "NOTE" ? r.authorName : r.channel.toLowerCase()}</span><span>{r.createdAt}{r.delivery === "MOCK_SENT" ? " · simulated send" : ""}</span>
                </div>
                {r.subject && <div className="mt-1 text-sm font-semibold">{r.subject}</div>}
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{r.body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4"><label className="label" htmlFor="nt">Add an internal note</label>
            <div className="flex gap-2"><textarea id="nt" className="field !min-h-[70px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Only staff see this" />
              <button className="btn btn-light self-end" disabled={!!busy || note.trim().length < 2} onClick={async () => { await run("note", () => api(`/api/admin/enquiries/${p.id}/replies`, "POST", { kind: "NOTE", body: note })); setNote(""); }}>Add</button></div></div>
        </section>
      </div>

      {/* Sidebar */}
      <aside className="space-y-5">
        <section className="card p-5">
          <h2 className="font-semibold">{p.name}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center gap-2"><Mail size={15} className="text-ink/45" aria-hidden /><a href={`mailto:${p.email}`} className="break-all underline underline-offset-2">{p.email || "—"}</a></li>
            {p.phone && <li className="flex items-center gap-2"><Phone size={15} className="text-ink/45" aria-hidden /><a href={`tel:${p.phone}`} className="underline underline-offset-2">{p.phone}</a></li>}
            <li className="flex items-center gap-2 text-ink/60"><MessageCircle size={15} className="text-ink/45" aria-hidden />WhatsApp follow-up: {p.consentWhatsapp ? "customer agreed" : "no consent, do not use"}</li>
          </ul>
          <details className="mt-3 text-xs text-ink/55"><summary className="cursor-pointer">Consent record</summary><p className="mt-2">{p.consentAt ? `Given ${p.consentAt}. ` : ""}{p.consentText}</p></details>
        </section>

        <section className="card space-y-4 p-5">
          <div><label className="label" htmlFor="st">Status</label>
            <select id="st" className="field" value={p.status} onChange={(e) => run("status", () => api(`/api/admin/enquiries/${p.id}`, "PATCH", { status: e.target.value }), "Status updated.")}>{["NEW", "ASSIGNED", "CONTACTED", "QUOTED", "WON", "LOST"].map((s) => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}</select></div>
          <div><label className="label" htmlFor="as">Consultant</label>
            {p.canAssign ? (
              <select id="as" className="field" value={p.assigneeId ?? ""} onChange={(e) => run("assign", () => api(`/api/admin/enquiries/${p.id}`, "PATCH", { assigneeId: e.target.value || null }), "Assignment updated.")}><option value="">Unassigned</option>{p.consultants.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            ) : p.assigneeId === p.meId ? <p className="text-sm">You</p> : p.assigneeId ? <p className="text-sm">{p.assigneeName}</p> : (
              <button className="btn btn-light btn-sm w-full" disabled={!!busy} onClick={() => run("claim", () => api(`/api/admin/enquiries/${p.id}`, "PATCH", { assigneeId: p.meId }), "This enquiry is now yours.")}>Take this enquiry</button>
            )}</div>
        </section>

        <section className="card space-y-3 p-5" aria-labelledby="qb">
          <h2 id="qb" className="font-semibold">Quote</h2>
          {p.quotes.length > 0 && (
            <ul className="divide-y divide-line text-sm">
              {p.quotes.map((x) => (
                <li key={x.id} className="space-y-2 py-3 first:pt-0">
                  <div className="flex items-center justify-between gap-2"><span className="font-semibold">{x.number}</span><span>{formatInr(x.total)}</span></div>
                  <div className="flex flex-wrap items-center gap-2"><span className="pill">{x.status.toLowerCase()}</span><Link href={`/quote/${x.token}`} target="_blank" className="text-forest underline underline-offset-2">Open / PDF</Link></div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn btn-light btn-sm" disabled={!!busy} onClick={() => run("sq" + x.id, () => api(`/api/admin/quotes/${x.id}/send`, "POST", { channel: "EMAIL" }), "Quote sent by email.")}>Email</button>
                    <button className="btn btn-light btn-sm" disabled={!!busy || !p.consentWhatsapp || !p.phone} onClick={() => run("sw" + x.id, () => api(`/api/admin/quotes/${x.id}/send`, "POST", { channel: "WHATSAPP" }), "Quote sent on WhatsApp.")}>WhatsApp</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <details open={qOpen} onToggle={(e) => setQOpen((e.currentTarget as HTMLDetailsElement).open)}>
            <summary className="cursor-pointer text-sm font-semibold text-forest">Build a new quote</summary>
            <div className="mt-3 space-y-3">
              <div><label className="label" htmlFor="qp">Package</label><select id="qp" className="field" value={q.packageId} onChange={(e) => setQ({ ...q, packageId: e.target.value, priceId: "" })}>{p.packages.map((x) => <option key={x.id} value={x.id}>{x.code} · {x.title}</option>)}</select></div>
              <div><label className="label" htmlFor="qs">Season price</label><select id="qs" className="field" value={qPrice?.id ?? ""} onChange={(e) => setQ({ ...q, priceId: e.target.value })}>{qPkg?.prices.map((r) => <option key={r.id} value={r.id}>{r.season} ({monthsLabel(r.monthFrom, r.monthTo)}) · {formatInr(r.pricePerPerson)}</option>)}</select></div>
              <div className="grid grid-cols-3 gap-2">
                <div><label className="label" htmlFor="qa">Adults</label><input id="qa" className="field" type="number" inputMode="numeric" min={1} value={q.adults} onChange={(e) => setQ({ ...q, adults: Number(e.target.value) })} /></div>
                <div><label className="label" htmlFor="qc">Children</label><input id="qc" className="field" type="number" inputMode="numeric" min={0} value={q.children} onChange={(e) => setQ({ ...q, children: Number(e.target.value) })} /></div>
                <div><label className="label" htmlFor="qd">Disc. %</label><input id="qd" className="field" type="number" inputMode="numeric" min={0} max={15} value={q.discount} onChange={(e) => setQ({ ...q, discount: Number(e.target.value) })} /></div>
              </div>
              <div><label className="label" htmlFor="qt">Travel dates</label><input id="qt" className="field" value={q.travelDate} onChange={(e) => setQ({ ...q, travelDate: e.target.value })} /></div>
              <div><label className="label" htmlFor="qn">Notes for the customer</label><textarea id="qn" className="field !min-h-[70px]" value={q.notes} onChange={(e) => setQ({ ...q, notes: e.target.value })} /></div>
              {qTotals && <div className="rounded-xl bg-mist/70 p-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{formatInr(qTotals.subtotal)}</span></div><div className="flex justify-between"><span>GST {qPrice?.gstPercent}%</span><span>{formatInr(qTotals.gstAmount)}</span></div><div className="mt-1 flex justify-between text-base font-bold"><span>Total</span><span>{formatInr(qTotals.total)}</span></div></div>}
              <button className="btn w-full" disabled={!!busy || !qPrice} onClick={() => run("quote", () => api(`/api/admin/enquiries/${p.id}/quotes`, "POST", { packageId: q.packageId, priceId: qPrice!.id, customerName: p.name, customerEmail: p.email, adults: q.adults, children: q.children, travelDate: q.travelDate, discountPercent: q.discount, notes: q.notes, validDays: q.validDays }), "Quote created. You can now email it.")}>Create quote</button>
            </div>
          </details>
        </section>

        {p.canErase && (
          <section className="card p-5">
            <h2 className="text-sm font-semibold">Data erasure</h2>
            <p className="mt-1 text-xs text-ink/55">If the customer asks for their data to be deleted, remove this enquiry and its messages permanently.</p>
            <button className="btn btn-danger btn-sm mt-3" disabled={!!busy} onClick={async () => { if (!confirm("Permanently delete this enquiry and all its messages? This cannot be undone.")) return; try { await api(`/api/admin/enquiries/${p.id}`, "DELETE"); router.push("/admin/enquiries"); router.refresh(); } catch (e) { setMsg({ t: "err", s: e instanceof Error ? e.message : "Failed" }); } }}>Delete permanently</button>
          </section>
        )}
        {open(p.status) ? null : <p className="text-xs text-ink/50">This enquiry is closed.</p>}
      </aside>
    </div>
  );
}
