"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bold, Heading2, Image as ImageIcon, Italic, Link2, List, Quote } from "lucide-react";
import { api } from "@/lib/client";
import { renderMarkdown } from "@/lib/markdown";
import { slugify } from "@/lib/format";
import Photo from "./Photo";
import ImageUploader from "./ImageUploader";

export type EditorPost = {
  id?: string; title: string; slug: string; excerpt: string; content: string; coverImage: string; category: string;
  status: "DRAFT" | "PUBLISHED" | "SCHEDULED"; publishAt: string; seoTitle: string; seoDescription: string; relatedPackageIds: string[];
};
export const EMPTY_POST: EditorPost = { title: "", slug: "", excerpt: "", content: "", coverImage: "", category: "Travel guides", status: "DRAFT", publishAt: "", seoTitle: "", seoDescription: "", relatedPackageIds: [] };

type Opt = { id: string; code: string; title: string };

export default function BlogEditor({ initial, packages, categories }: { initial: EditorPost; packages: Opt[]; categories: string[] }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [dirty, setDirty] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const isNew = !initial.id;
  const set = <K extends keyof EditorPost>(k: K, v: EditorPost[K]) => { setF((p) => ({ ...p, [k]: v })); setDirty(true); };

  // Wraps the selected text, or inserts a block, like a normal word processor toolbar
  function wrap(before: string, after = before, placeholder = "text") {
    const el = ta.current; if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const sel = value.slice(s, e) || placeholder;
    set("content", value.slice(0, s) + before + sel + after + value.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  }
  function block(prefix: string, placeholder: string) {
    const el = ta.current; if (!el) return;
    const { selectionStart: s, value } = el;
    const lead = s > 0 && !value.slice(0, s).endsWith("\n\n") ? (value.slice(0, s).endsWith("\n") ? "\n" : "\n\n") : "";
    set("content", value.slice(0, s) + lead + prefix + placeholder + "\n\n" + value.slice(el.selectionEnd));
    requestAnimationFrame(() => el.focus());
  }
  function addLink() { const url = prompt("Link address (https://… or /packages/…)"); if (url) wrap("[", `](${url})`, "link text"); }
  function addImage() { const url = prompt("Image address (https://…)"); if (url) block("", `![Describe the photo](${url})`); }

  async function save(status: EditorPost["status"]) {
    setBusy(true); setMsg(null);
    const body = { ...f, status, publishAt: status === "SCHEDULED" ? f.publishAt || null : null };
    try {
      if (isNew) { const r = await api<{ id: string }>("/api/admin/blog", "POST", body); router.push(`/admin/blog/${r.id}`); router.refresh(); return; }
      await api(`/api/admin/blog/${initial.id}`, "PUT", body);
      setF((p) => ({ ...p, status })); setDirty(false); setMsg({ t: "ok", s: status === "PUBLISHED" ? "Published. The live page updates within a minute." : "Saved." }); router.refresh();
    } catch (e) { setMsg({ t: "err", s: e instanceof Error ? e.message : "Could not save" }); }
    finally { setBusy(false); }
  }

  const tool = "btn btn-light btn-sm !px-3";
  return (
    <div className="max-w-4xl">
      <Link href="/admin/blog" className="text-sm text-forest underline underline-offset-4">← All posts</Link>
      <h1 className="mb-6 mt-2 font-serif text-3xl md:text-4xl">{isNew ? "New journal post" : "Edit post"}</h1>
      <div className="space-y-5">
        <section className="card space-y-4 p-5 md:p-7">
          <div><label className="label" htmlFor="t">Title</label><input id="t" className="field" value={f.title} onChange={(e) => set("title", e.target.value)} /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="c">Category</label><input id="c" className="field" list="cats" value={f.category} onChange={(e) => set("category", e.target.value)} /><datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist></div>
            <div><label className="label" htmlFor="cv">Cover image link</label><input id="cv" className="field" value={f.coverImage} onChange={(e) => set("coverImage", e.target.value)} placeholder="https://…" />
              <div className="mt-2"><ImageUploader label="Upload cover photo" onUploaded={(url) => set("coverImage", url)} /></div></div>
          </div>
          {f.coverImage && <div className="relative h-36 w-full max-w-sm overflow-hidden rounded-xl bg-mist"><Photo src={f.coverImage} alt="Cover preview" sizes="384px" /></div>}
          <div><label className="label" htmlFor="ex">Short intro (shown in lists and on Google)</label><textarea id="ex" className="field !min-h-[80px]" maxLength={300} value={f.excerpt} onChange={(e) => set("excerpt", e.target.value)} /><p className="hint">{f.excerpt.length}/300</p></div>
        </section>

        <section className="card p-5 md:p-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif text-2xl">Story</h2>
            <div className="inline-flex rounded-full border border-line p-1 text-sm" role="tablist">
              {(["write", "preview"] as const).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-[36px] rounded-full px-4 capitalize ${tab === t ? "bg-forest text-white" : ""}`}>{t}</button>)}
            </div>
          </div>
          {tab === "write" ? (
            <>
              <div className="mb-2 flex flex-wrap gap-2" role="toolbar" aria-label="Formatting">
                <button type="button" className={tool} onClick={() => block("## ", "Heading")} aria-label="Heading"><Heading2 size={16} /></button>
                <button type="button" className={tool} onClick={() => wrap("**")} aria-label="Bold"><Bold size={16} /></button>
                <button type="button" className={tool} onClick={() => wrap("*")} aria-label="Italic"><Italic size={16} /></button>
                <button type="button" className={tool} onClick={() => block("- ", "List item")} aria-label="Bullet list"><List size={16} /></button>
                <button type="button" className={tool} onClick={() => block("> ", "A pull quote")} aria-label="Quote"><Quote size={16} /></button>
                <button type="button" className={tool} onClick={addLink} aria-label="Link"><Link2 size={16} /></button>
                <button type="button" className={tool} onClick={addImage} aria-label="Image"><ImageIcon size={16} /></button>
                <ImageUploader compact label="Upload photo" onUploaded={(url) => block("", `![Describe the photo](${url})`)} />
              </div>
              <textarea ref={ta} className="field !min-h-[420px] leading-relaxed" value={f.content} onChange={(e) => set("content", e.target.value)} aria-label="Story text" placeholder={"Write your story here. Use the buttons above for headings, bold, links and photos.\n\nLeave a blank line between paragraphs."} />
            </>
          ) : (
            <div className="prose-blog min-h-[200px] rounded-xl border border-line p-5" dangerouslySetInnerHTML={{ __html: renderMarkdown(f.content) || "<p>Nothing to preview yet.</p>" }} />
          )}
        </section>

        <section className="card p-5 md:p-7">
          <h2 className="font-serif text-2xl">Related packages</h2>
          <p className="mb-4 mt-1 text-sm text-ink/60">Readers see these trips at the end of the story. Pick at least one so a good read can turn into an enquiry.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {packages.map((p) => (
              <label key={p.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 has-[:checked]:border-forest has-[:checked]:bg-mist/60">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-forest" checked={f.relatedPackageIds.includes(p.id)} onChange={(e) => set("relatedPackageIds", e.target.checked ? [...f.relatedPackageIds, p.id] : f.relatedPackageIds.filter((x) => x !== p.id))} />
                <span className="text-sm"><span className="block text-xs font-bold text-ink/45">{p.code}</span>{p.title}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="card space-y-4 p-5 md:p-7">
          <h2 className="font-serif text-2xl">Search appearance</h2>
          <div><label className="label" htmlFor="st">Page title</label><input id="st" className="field" maxLength={70} value={f.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} placeholder={f.title} /><p className="hint">{f.seoTitle.length}/70</p></div>
          <div><label className="label" htmlFor="sd">Description</label><textarea id="sd" className="field !min-h-[80px]" maxLength={170} value={f.seoDescription} onChange={(e) => set("seoDescription", e.target.value)} placeholder={f.excerpt} /><p className="hint">{f.seoDescription.length}/170</p></div>
          <div><label className="label" htmlFor="sl">Web address</label><input id="sl" className="field" value={f.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder={slugify(f.title) || "auto-generated"} /><p className="hint">/journal/{f.slug || slugify(f.title) || "…"}</p></div>
          <div className="rounded-xl border border-line p-4"><div className="text-xs text-ink/45">Google preview</div><div className="mt-1 text-lg text-[#1a0dab]">{f.seoTitle || f.title || "Post title"}</div><div className="text-sm text-ink/60">{f.seoDescription || f.excerpt || "Your description appears here."}</div></div>
        </section>

        <section className="card space-y-3 p-5 md:p-7">
          <h2 className="font-serif text-2xl">Publish</h2>
          <div className="flex flex-wrap gap-2">{(["DRAFT", "PUBLISHED", "SCHEDULED"] as const).map((s) => <button key={s} type="button" aria-pressed={f.status === s} onClick={() => set("status", s)} className={`min-h-[40px] rounded-full border px-4 text-sm ${f.status === s ? "border-forest bg-forest text-white" : "border-line bg-white"}`}>{s.charAt(0) + s.slice(1).toLowerCase()}</button>)}</div>
          {f.status === "SCHEDULED" && <div><label className="label" htmlFor="pa">Go live on (India time)</label><input id="pa" type="datetime-local" className="field max-w-xs" value={f.publishAt} onChange={(e) => set("publishAt", e.target.value)} /></div>}
        </section>
      </div>

      <div className="sticky-bar">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="text-sm" aria-live="polite">{msg ? <span className={msg.t === "ok" ? "text-emerald-800" : "text-red-700"}>{msg.s}</span> : dirty ? <span className="text-amber-800">Unsaved changes</span> : <span className="text-ink/55">All changes saved</span>}</div>
          <div className="flex gap-2"><button className="btn btn-sm" disabled={busy} onClick={() => save(f.status)}>{busy ? "Saving…" : isNew ? "Create post" : "Save"}</button>{f.status !== "PUBLISHED" && <button className="btn btn-sm !border-ink !bg-ink" disabled={busy} onClick={() => save("PUBLISHED")}>Publish now</button>}</div>
        </div>
      </div>
    </div>
  );
}
