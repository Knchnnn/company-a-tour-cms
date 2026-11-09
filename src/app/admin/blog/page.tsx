import Link from "next/link";
import type { Metadata } from "next";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/json";
import { formatDate } from "@/lib/format";
import StatusPill from "@/components/StatusPill";

export const metadata: Metadata = { title: "Journal" };

export default async function AdminBlog() {
  await requirePageUser("content");
  const posts = await db.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-serif text-3xl md:text-4xl">Journal</h1><Link href="/admin/blog/new" className="btn">New post</Link></div>
      <div className="mt-6 space-y-3">
        {posts.map((p) => {
          const n = parseJson<string[]>(p.relatedPackageIds, []).length;
          return (
            <Link key={p.id} href={`/admin/blog/${p.id}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 hover:shadow-soft md:p-5">
              <div className="min-w-0"><div className="flex items-center gap-2"><StatusPill status={p.status} /><span className="text-xs text-ink/50">{p.category}</span></div><div className="mt-1 text-lg font-semibold leading-snug">{p.title}</div><div className="mt-1 text-sm text-ink/55">Edited {formatDate(p.updatedAt)} · {n} related package{n === 1 ? "" : "s"}</div></div>
              <span className="text-sm text-forest">Edit →</span>
            </Link>
          );
        })}
        {!posts.length && <div className="card p-10 text-center text-ink/60">No posts yet.</div>}
      </div>
    </div>
  );
}
