"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, Link2, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/client";
import { MONTHS, slugify } from "@/lib/format";
import { coverageIssues } from "@/lib/pricing";
import StatusPill from "./StatusPill";
import DuplicateButton from "./PackageRowActions";
import ImageUploader from "./ImageUploader";

export type EditorPackage = {
  id?: string; version: number;
  code: string; title: string; slug: string; region: string; summary: string; durationDays: number; hotelCategory: string;
  coverImage: string; gallery: string[];
  itinerary: { title: string; description: string; meals: string }[];
  inclusions: string[]; exclusions: string[];
  hotels: { name: string; city: string; nights: number; category: string }[];
  themes: string[]; mapLat: string; mapLng: string; mapLabel: string;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED" | "ARCHIVED"; publishAt: string;
  seoTitle: string; seoDescription: string;
  prices: { season: string; monthFrom: number; monthTo: number; pricePerPerson: number | string; gstPercent: number | string }[];
};

export const EMPTY_PACKAGE: EditorPackage = {
  version: 0, code: "", title: "", slug: "", region: "", summary: "", durationDays: 5, hotelCategory: "3 star",
  coverImage: "", gallery: [], itinerary: [{ title: "", description: "", meals: "" }], inclusions: [], exclusions: [], hotels: [],
  themes: [], mapLat: "", mapLng: "", mapLabel: "", status: "DRAFT", publishAt: "", seoTitle: "", seoDescription: "",
  prices: [{ season: "All year", monthFrom: 1, monthTo: 12, pricePerPerson: "", gstPercent: 5 }],
};

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-20 p-5 md:p-7">
      <h2 className="font-serif text-2xl">{title}</h2>
      {hint && <p className="mb-5 mt-1 text-sm text-ink/60">{hint}</p>}
      {!hint && <div className="mb-5" />}
      {children}
    </section>
  );
}

export default function PackageEditor({ initial, canDelete = false }: { initial: EditorPackage; canDelete?: boolean }) {
  const router = useRouter();
  const [f, setF] = useState<EditorPackage>(initial);
  const [version, setVersion] = useState(initial.version);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [note, setNote] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [galText, setGalText] = useState(initial.gallery.join("\n"));
  const isNew = !initial.id;

  const set = <K extends keyof EditorPackage>(k: K, v: EditorPackage[K]) => { setF((p) => ({ ...p, [k]: v })); setDirty(true); };
  const issues = useMemo(() => coverageIssues(f.prices.map((p) => ({ season: p.season, monthFrom: Number(p.monthFrom), monthTo: Number(p.monthTo), pricePerPerson: Number(p.pricePerPerson) || 0, gstPercent: Number(p.gstPercent) || 0 }))), [f.prices]);

  function payload(status: EditorPackage["status"]) {
    return {
      code: f.code, title: f.title, slug: f.slug, region: f.region, summary: f.summary, durationDays: Number(f.durationDays),
      hotelCategory: f.hotelCategory, coverImage: f.coverImage, gallery: f.gallery, itinerary: f.itinerary,
      inclusions: f.inclusions, exclusions: f.exclusions, hotels: f.hotels, themes: f.themes,
      mapLat: f.mapLat === "" ? null : Number(f.mapLat), mapLng: f.mapLng === "" ? null : Number(f.mapLng), mapLabel: f.mapLabel,
      status, publishAt: status === "SCHEDULED" ? f.publishAt || null : null, seoTitle: f.seoTitle, seoDescription: f.seoDescription,
      prices: f.prices.map((p) => ({ season: p.season, monthFrom: Number(p.monthFrom), monthTo: Number(p.monthTo), pricePerPerson: Number(p.pricePerPerson), gstPercent: Number(p.gstPercent) })),
      note, baseVersion: isNew ? undefined : version,
    };
  }

  async function save(status: EditorPackage["status"] = f.status) {
    setBusy(true); setMsg(null);
    try {
      if (isNew) {
        const r = await api<{ id: string }>("/api/admin/packages", "POST", payload(status));
        router.push(`/admin/packages/${r.id}?saved=1`);
        router.refresh();
        return;
      }
      const r = await api<{ version: number; slug: string }>(`/api/admin/packages/${initial.id}`, "PUT", payload(status));
      setVersion(r.version); setF((p) => ({ ...p, status, slug: r.slug })); setDirty(false); setNote("");
      setMsg({ type: "ok", text: status === "PUBLISHED" ? `Published. Saved as version ${r.version}; the live page updates within a minute.` : `Saved as version ${r.version}.` });
      router.refresh();
    } catch (e) {
      setMsg({ type: "err", text: e instanceof Error ? e.message : "Could not save." });
    } finally { setBusy(false); }
  }

  async function remove() {
    if (!confirm(`Permanently delete “${f.title}”?\n\nThis cannot be undone. If you only want to hide it from the website, use Archived instead.`)) return;
    setBusy(true); setMsg(null);
    try { await api(`/api/admin/packages/${initial.id}`, "DELETE"); router.push("/admin/packages"); router.refresh(); }
    catch (e) { setMsg({ type: "err", text: e instanceof Error ? e.message : "Could not delete." }); setBusy(false); }
  }

  async function share() {
    try {
      const r = await api<{ url: string }>(`/api/admin/packages/${initial.id}/preview-link`, "POST");
      setShareUrl(r.url);
      await navigator.clipboard?.writeText(r.url).catch(() => undefined);
    } catch (e) { setMsg({ type: "err", text: e instanceof Error ? e.message : "Could not create link." }); }
  }

  const move = <T,>(arr: T[], i: number, d: number) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const c = [...arr]; [c[i], c[j]] = [c[j], c[i]]; return c; };

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/admin/packages" className="text-sm text-forest underline underline-offset-4">← All packages</Link>
          <h1 className="mt-2 font-serif text-3xl md:text-4xl">{isNew ? "New package" : f.title || "Edit package"}</h1>
          {!isNew && <div className="mt-2 flex items-center gap-2 text-sm text-ink/60"><StatusPill status={f.status} /> version {version}</div>}
        </div>
        {!isNew && <div className="flex flex-wrap gap-2"><DuplicateButton id={initial.id!} /></div>}
      </div>

      <nav className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 text-sm md:mx-0 md:px-0" aria-label="Sections">
        {[["basics", "Basics"], ["prices", "Prices"], ["itinerary", "Itinerary"], ["included", "Included"], ["hotels", "Hotels"], ["photos", "Photos & map"], ["seo", "Search"], ["publish", "Publish"]].map(([id, l]) => (
          <a key={id} href={`#${id}`} className="flex min-h-[38px] flex-none items-center rounded-full border border-line bg-white px-3.5 hover:bg-mist">{l}</a>
        ))}
      </nav>

      <div className="mt-6 space-y-5" onChange={() => setDirty(true)}>
        <Section id="basics" title="Basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label className="label" htmlFor="title">Title</label><input id="title" className="field" value={f.title} onChange={(e) => { set("title", e.target.value); }} placeholder="Munnar, Thekkady and Alleppey houseboat" /></div>
            <div><label className="label" htmlFor="code">Package code</label><input id="code" className="field uppercase" value={f.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="PKG-KL-07" /></div>
            <div><label className="label" htmlFor="region">Destination</label><input id="region" className="field" value={f.region} onChange={(e) => set("region", e.target.value)} placeholder="Kerala" /></div>
            <div><label className="label" htmlFor="days">Days</label><input id="days" type="number" inputMode="numeric" min={1} max={30} className="field" value={f.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} /></div>
            <div><label className="label" htmlFor="hc">Hotel category</label><select id="hc" className="field" value={f.hotelCategory} onChange={(e) => set("hotelCategory", e.target.value)}>{["3 star", "4 star", "5 star", "Mixed", "Homestays"].map((o) => <option key={o}>{o}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="summary">Short summary</label><textarea id="summary" className="field" value={f.summary} maxLength={500} onChange={(e) => set("summary", e.target.value)} placeholder="Two or three sentences travellers will read first." /><p className="hint">{f.summary.length}/500</p></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="themes">Themes</label><input id="themes" className="field" value={f.themes.join(", ")} onChange={(e) => set("themes", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} placeholder="houseboat, hills, family, honeymoon" /><p className="hint">Comma separated. Used for search and for matching enquiries (for example &ldquo;houseboat&rdquo;).</p></div>
          </div>
        </Section>

        <Section id="prices" title="Prices by season" hint="Per person, twin sharing. Add a row for each season; months can wrap the year (Oct to Mar).">
          <div className="space-y-3">
            {f.prices.map((p, i) => (
              <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-line p-3 md:grid-cols-[1.2fr_1fr_1fr_1fr_90px_auto] md:items-end">
                <div className="col-span-2 md:col-span-1"><label className="label">Season</label><input className="field" value={p.season} onChange={(e) => set("prices", f.prices.map((x, j) => (j === i ? { ...x, season: e.target.value } : x)))} placeholder="Peak" /></div>
                <div><label className="label">From</label><select className="field" value={p.monthFrom} onChange={(e) => set("prices", f.prices.map((x, j) => (j === i ? { ...x, monthFrom: Number(e.target.value) } : x)))}>{MONTHS.map((m, k) => <option key={m} value={k + 1}>{m}</option>)}</select></div>
                <div><label className="label">To</label><select className="field" value={p.monthTo} onChange={(e) => set("prices", f.prices.map((x, j) => (j === i ? { ...x, monthTo: Number(e.target.value) } : x)))}>{MONTHS.map((m, k) => <option key={m} value={k + 1}>{m}</option>)}</select></div>
                <div><label className="label">₹ per person</label><input className="field" type="number" inputMode="numeric" min={0} value={p.pricePerPerson} onChange={(e) => set("prices", f.prices.map((x, j) => (j === i ? { ...x, pricePerPerson: e.target.value } : x)))} /></div>
                <div><label className="label">GST %</label><input className="field" type="number" inputMode="numeric" min={0} max={28} value={p.gstPercent} onChange={(e) => set("prices", f.prices.map((x, j) => (j === i ? { ...x, gstPercent: e.target.value } : x)))} /></div>
                <button type="button" className="btn btn-danger btn-sm col-span-2 md:col-span-1" onClick={() => set("prices", f.prices.filter((_, j) => j !== i))} aria-label="Remove price"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => set("prices", [...f.prices, { season: "", monthFrom: 1, monthTo: 12, pricePerPerson: "", gstPercent: f.prices[0]?.gstPercent ?? 5 }])}><Plus size={15} /> Add season</button>
          {issues.length > 0 && <div className="alert alert-warn mt-4 space-y-1">{issues.map((m) => <div key={m}>{m}</div>)}</div>}
        </Section>

        <Section id="itinerary" title="Day-wise itinerary" hint="One card per day. Travellers see these in order.">
          <div className="space-y-3">
            {f.itinerary.map((d, i) => (
              <div key={i} className="rounded-xl border border-line p-4">
                <div className="mb-3 flex items-center justify-between"><div className="eyebrow">Day {i + 1}</div>
                  <div className="flex gap-1">
                    <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={() => set("itinerary", move(f.itinerary, i, -1))} aria-label="Move up"><ArrowUp size={16} /></button>
                    <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={() => set("itinerary", move(f.itinerary, i, 1))} aria-label="Move down"><ArrowDown size={16} /></button>
                    <button type="button" className="btn btn-ghost btn-sm !px-2 !text-red-700" onClick={() => set("itinerary", f.itinerary.filter((_, j) => j !== i))} aria-label="Remove day"><Trash2 size={16} /></button>
                  </div></div>
                <div className="space-y-3">
                  <input className="field" placeholder="Title, e.g. Arrive Kochi, drive to Munnar" value={d.title} onChange={(e) => set("itinerary", f.itinerary.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} aria-label={`Day ${i + 1} title`} />
                  <textarea className="field" placeholder="What happens this day" value={d.description} onChange={(e) => set("itinerary", f.itinerary.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} aria-label={`Day ${i + 1} description`} />
                  <input className="field" placeholder="Meals, e.g. Breakfast, Dinner" value={d.meals} onChange={(e) => set("itinerary", f.itinerary.map((x, j) => (j === i ? { ...x, meals: e.target.value } : x)))} aria-label={`Day ${i + 1} meals`} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-light btn-sm" onClick={() => set("itinerary", [...f.itinerary, { title: "", description: "", meals: "" }])}><Plus size={15} /> Add day</button>
            {f.itinerary.length !== Number(f.durationDays) && <span className="text-sm text-amber-800">Package says {f.durationDays} days, itinerary has {f.itinerary.length}.</span>}
          </div>
        </Section>

        <Section id="included" title="What is included" hint="One item per line.">
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="label" htmlFor="inc">Included</label><textarea id="inc" className="field !min-h-[160px]" defaultValue={f.inclusions.join("\n")} onChange={(e) => set("inclusions", lines(e.target.value))} placeholder={"Airport pickup and drop\nDaily breakfast and dinner\nAC vehicle for all transfers"} /></div>
            <div><label className="label" htmlFor="exc">Not included</label><textarea id="exc" className="field !min-h-[160px]" defaultValue={f.exclusions.join("\n")} onChange={(e) => set("exclusions", lines(e.target.value))} placeholder={"Flights\nPersonal expenses\nEntry fees"} /></div>
          </div>
        </Section>

        <Section id="hotels" title="Hotels">
          <div className="space-y-3">
            {f.hotels.map((h, i) => (
              <div key={i} className="grid grid-cols-2 gap-3 rounded-xl border border-line p-3 md:grid-cols-[1.4fr_1fr_80px_1fr_auto] md:items-end">
                <div className="col-span-2 md:col-span-1"><label className="label">Hotel</label><input className="field" value={h.name} onChange={(e) => set("hotels", f.hotels.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} /></div>
                <div><label className="label">City</label><input className="field" value={h.city} onChange={(e) => set("hotels", f.hotels.map((x, j) => (j === i ? { ...x, city: e.target.value } : x)))} /></div>
                <div><label className="label">Nights</label><input className="field" type="number" inputMode="numeric" min={0} value={h.nights} onChange={(e) => set("hotels", f.hotels.map((x, j) => (j === i ? { ...x, nights: Number(e.target.value) } : x)))} /></div>
                <div><label className="label">Category</label><input className="field" value={h.category} onChange={(e) => set("hotels", f.hotels.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)))} placeholder="4 star" /></div>
                <button type="button" className="btn btn-danger btn-sm col-span-2 md:col-span-1" onClick={() => set("hotels", f.hotels.filter((_, j) => j !== i))} aria-label="Remove hotel"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => set("hotels", [...f.hotels, { name: "", city: "", nights: 1, category: f.hotelCategory }])}><Plus size={15} /> Add hotel</button>
        </Section>

        <Section id="photos" title="Photos and map" hint="Upload photos or paste image links. Large landscape photos work best.">
          <div className="space-y-4">
            <div><label className="label" htmlFor="cover">Cover photo link</label><input id="cover" className="field" value={f.coverImage} onChange={(e) => set("coverImage", e.target.value)} placeholder="https://…" />
              <div className="mt-2"><ImageUploader label="Upload cover photo" onUploaded={(url) => set("coverImage", url)} /></div>
              <p className="hint">Upload a photo from your computer or phone, or paste a direct link to a picture. Links over 2000 characters are not accepted.</p>
              {f.coverImage && /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.coverImage} alt="Cover preview" className="mt-3 h-36 w-full max-w-sm rounded-xl object-cover" />}</div>
            <div><label className="label" htmlFor="gal">More photos (one link per line)</label><textarea id="gal" className="field" value={galText} onChange={(e) => { setGalText(e.target.value); set("gallery", lines(e.target.value)); }} />
              <div className="mt-2"><ImageUploader label="Upload a photo" onUploaded={(url) => { const t = (galText.trim() ? galText.replace(/\n*$/, "\n") : "") + url; setGalText(t); set("gallery", lines(t)); }} /></div></div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div><label className="label" htmlFor="lat">Map latitude</label><input id="lat" className="field" inputMode="decimal" value={f.mapLat} onChange={(e) => set("mapLat", e.target.value)} placeholder="10.0889" /></div>
              <div><label className="label" htmlFor="lng">Map longitude</label><input id="lng" className="field" inputMode="decimal" value={f.mapLng} onChange={(e) => set("mapLng", e.target.value)} placeholder="77.0595" /></div>
              <div><label className="label" htmlFor="ml">Map label</label><input id="ml" className="field" value={f.mapLabel} onChange={(e) => set("mapLabel", e.target.value)} placeholder="Munnar" /></div>
            </div>
            <p className="hint">Tip: in Google Maps or openstreetmap.org, right-click a place and copy its coordinates.</p>
          </div>
        </Section>

        <Section id="seo" title="Search appearance" hint="How this page looks on Google. Leave blank to use the title and summary.">
          <div className="space-y-4">
            <div><label className="label" htmlFor="st">Page title</label><input id="st" className="field" maxLength={70} value={f.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={f.title} /><p className="hint">{f.seoTitle.length}/70</p></div>
            <div><label className="label" htmlFor="sd">Description</label><textarea id="sd" className="field !min-h-[84px]" maxLength={170} value={f.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} /><p className="hint">{f.seoDescription.length}/170</p></div>
            <div><label className="label" htmlFor="slug">Web address</label><input id="slug" className="field" value={f.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder={slugify(f.title) || "auto-generated"} /><p className="hint">/packages/{f.slug || slugify(f.title) || "…"} (changing it after publishing breaks old links)</p></div>
          </div>
        </Section>

        <Section id="publish" title="Publish">
          <div className="space-y-3">
            {([["DRAFT", "Draft", "Only staff can see it."], ["PUBLISHED", "Published", "Live on the website."], ["SCHEDULED", "Scheduled", "Goes live automatically at the time you choose."], ["ARCHIVED", "Archived", "Hidden from the website, kept for reference."]] as const).map(([v, l, d]) => (
              <label key={v} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-forest has-[:checked]:bg-mist/60">
                <input type="radio" name="status" className="mt-1 h-5 w-5 accent-forest" checked={f.status === v} onChange={() => set("status", v)} /><span><span className="font-semibold">{l}</span><span className="block text-sm text-ink/60">{d}</span></span>
              </label>
            ))}
            {f.status === "SCHEDULED" && (<div><label className="label" htmlFor="pa">Go live on (India time)</label><input id="pa" type="datetime-local" className="field max-w-xs" value={f.publishAt} onChange={(e) => set("publishAt", e.target.value)} /></div>)}
            <div><label className="label" htmlFor="note">What did you change? <span className="font-normal text-ink/50">(optional, shown in version history)</span></label><input id="note" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Peak season price raised to ₹34,000" /></div>
          </div>
        </Section>

        {!isNew && canDelete && (
          <section className="card border-red-100 p-5 md:p-7" aria-labelledby="danger">
            <h2 id="danger" className="font-serif text-2xl text-red-800">Delete this package</h2>
            <p className="mb-4 mt-1 text-sm text-ink/60">Removes the package, its prices and its version history for good. To just take it off the website, choose <strong>Archived</strong> above instead.</p>
            <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={remove}><Trash2 size={15} /> Delete permanently</button>
          </section>
        )}
      </div>

      <div className="sticky-bar">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 text-sm" aria-live="polite">
            {msg ? <span className={msg.type === "ok" ? "text-emerald-800" : "text-red-700"}>{msg.text}</span> : dirty ? <span className="text-amber-800">Unsaved changes</span> : <span className="text-ink/55">All changes saved</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {!isNew && <Link href={`/preview/${initial.id}`} target="_blank" className="btn btn-light btn-sm"><Eye size={15} /> Preview</Link>}
            {!isNew && <button type="button" onClick={share} className="btn btn-light btn-sm"><Link2 size={15} /> Share preview</button>}
            <button type="button" className="btn btn-sm" disabled={busy} onClick={() => save()}>{busy ? "Saving…" : isNew ? "Create package" : "Save changes"}</button>
            {f.status !== "PUBLISHED" && <button type="button" className="btn btn-sm !bg-ink !border-ink" disabled={busy} onClick={() => save("PUBLISHED")}>Publish now</button>}
          </div>
        </div>
        {shareUrl && <div className="mx-auto mt-2 max-w-4xl break-all rounded-lg bg-mist px-3 py-2 text-xs">Link copied (valid 7 days): {shareUrl}</div>}
      </div>
    </div>
  );
}
