"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export default function LogEnquiryForm({ packages }: { packages: { id: string; code: string; title: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const f = new FormData(e.currentTarget);
    try {
      const r = await api<{ id: string }>("/api/admin/enquiries", "POST", {
        source: f.get("source"), name: f.get("name"), email: f.get("email"), phone: f.get("phone") || "", message: f.get("message"),
        packageId: f.get("packageId") || null, consentAttested: f.get("consent") === "on", consentWhatsapp: f.get("wa") === "on",
      });
      router.push(`/admin/enquiries/${r.id}`); router.refresh();
    } catch (e2) { setErr(e2 instanceof Error ? e2.message : "Could not save"); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="card max-w-2xl space-y-4 p-5 md:p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="source">Came in by</label><select id="source" name="source" className="field" defaultValue="PHONE"><option value="PHONE">Phone call</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option><option value="CHAT">Website chat</option></select></div>
        <div><label className="label" htmlFor="packageId">Package (optional)</label><select id="packageId" name="packageId" className="field" defaultValue=""><option value="">Not specified</option>{packages.map((p) => <option key={p.id} value={p.id}>{p.code} · {p.title}</option>)}</select></div>
        <div><label className="label" htmlFor="name">Customer name</label><input id="name" name="name" className="field" required /></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" inputMode="email" className="field" required /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" type="tel" inputMode="tel" className="field" /></div>
      </div>
      <div><label className="label" htmlFor="message">Their message / what they asked for</label><textarea id="message" name="message" className="field" required /><p className="hint">Paste the message as written. The system reads dates, travellers and budget from it.</p></div>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-forest" />The customer agreed to be contacted about this enquiry.</label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" name="wa" className="mt-1 h-5 w-5 accent-forest" />They also agreed to WhatsApp follow-ups.</label>
      {err && <div className="alert alert-err" role="alert">{err}</div>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Log enquiry"}</button>
    </form>
  );
}
