"use client";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { CONSENT_CONTACT_TEXT, CONSENT_WHATSAPP_TEXT } from "@/lib/consent";

export default function EnquiryForm({ packageId, packageTitle, id = "enquiry-form" }: { packageId?: string | null; packageTitle?: string; id?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const [ref, setRef] = useState("");
  const [phone, setPhone] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    setState("sending");
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: f.get("name"), email: f.get("email"), phone: f.get("phone") || "", message: f.get("message"),
          packageId: packageId ?? null, website: f.get("website") || "",
          consentContact: f.get("consentContact") === "on", consentWhatsapp: f.get("consentWhatsapp") === "on",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send your enquiry. Please try again.");
      setRef(data.reference);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl bg-mist p-6 text-center md:p-8" role="status">
        <CheckCircle2 className="mx-auto text-forest" size={36} />
        <h3 className="mt-3 font-serif text-2xl">Thank you, we have your enquiry</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink/70">
          A travel consultant will reply within an hour during working hours (Mon–Sat, 9 am–6 pm IST). We have sent a confirmation to your email. Your reference is <strong>{ref}</strong>.
        </p>
      </div>
    );
  }

  return (
    <form id={id} onSubmit={submit} className="space-y-4" noValidate>
      {packageTitle && <p className="rounded-xl bg-mist px-4 py-3 text-sm">Enquiring about <strong>{packageTitle}</strong></p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor={`${id}-name`}>Your name</label><input id={`${id}-name`} name="name" className="field" autoComplete="name" required /></div>
        <div><label className="label" htmlFor={`${id}-email`}>Email</label><input id={`${id}-email`} name="email" type="email" inputMode="email" autoComplete="email" className="field" required /></div>
      </div>
      <div>
        <label className="label" htmlFor={`${id}-phone`}>Phone / WhatsApp <span className="font-normal text-ink/50">(optional)</span></label>
        <input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor={`${id}-message`}>Tell us about your trip</label>
        <textarea id={`${id}-message`} name="message" className="field" required minLength={10}
          placeholder="e.g. 2 adults and 1 child, 5 nights in December, budget around ₹1.2 lakh, houseboat a must" />
        <p className="hint">Dates, number of travellers and budget help us reply with the right options.</p>
      </div>
      {/* Honeypot: hidden from people, bots fill it in */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="space-y-2.5 text-sm">
        <label className="flex items-start gap-3"><input type="checkbox" name="consentContact" required className="mt-1 h-5 w-5 flex-none accent-forest" /><span>{CONSENT_CONTACT_TEXT.replace(/\(Privacy notice[^)]*\)/, "")}<a href="/privacy" className="text-forest underline underline-offset-2">Privacy notice</a></span></label>
        <label className={`flex items-start gap-3 ${phone ? "" : "opacity-50"}`}><input type="checkbox" name="consentWhatsapp" disabled={!phone} className="mt-1 h-5 w-5 flex-none accent-forest" /><span>{CONSENT_WHATSAPP_TEXT}</span></label>
      </div>
      {error && <div className="alert alert-err" role="alert">{error}</div>}
      <button className="btn w-full sm:w-auto" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send enquiry"}</button>
    </form>
  );
}
