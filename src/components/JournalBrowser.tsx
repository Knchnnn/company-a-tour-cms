"use client";
import { useState } from "react";
import Link from "next/link";
import Photo from "./Photo";

export type JournalItem = { slug: string; title: string; excerpt: string; coverImage: string; category: string; date: string };

export default function JournalBrowser({ posts, categories }: { posts: JournalItem[]; categories: string[] }) {
  const [cat, setCat] = useState("All");
  const shown = cat === "All" ? posts : posts.filter((p) => p.category === cat);
  return (
    <div>
      {categories.length > 1 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Category">
          {["All", ...categories].map((c) => (
            <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c}
              className={`min-h-[40px] flex-none rounded-full border px-4 text-sm ${cat === c ? "border-forest bg-forest text-white" : "border-line bg-white hover:bg-mist"}`}>{c}</button>
          ))}
        </div>
      )}
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p, i) => (
          <Link key={p.slug} href={`/journal/${p.slug}`} className="group">
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-mist"><Photo src={p.coverImage} alt={p.title} priority={i < 3} sizes="(max-width: 640px) 92vw, 380px" className="transition duration-500 group-hover:scale-[1.03]" /></div>
            <div className="eyebrow mt-4">{p.category} · {p.date}</div>
            <h2 className="mt-1.5 font-serif text-xl leading-snug group-hover:underline">{p.title}</h2>
            <p className="mt-2 line-clamp-2 text-sm text-ink/60">{p.excerpt}</p>
          </Link>
        ))}
      </div>
      {!shown.length && <p className="mt-8 text-ink/60">No stories here yet.</p>}
    </div>
  );
}
