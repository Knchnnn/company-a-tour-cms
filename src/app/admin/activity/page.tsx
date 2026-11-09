import type { Metadata } from "next";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Activity log" };

export default async function Activity() {
  await requirePageUser("activity");
  const rows = await db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <div className="max-w-5xl">
      <h1 className="font-serif text-3xl md:text-4xl">Activity log</h1>
      <p className="mt-2 text-sm text-ink/60">Who changed what, newest first (last 300 actions).</p>
      <div className="card mt-6 divide-y divide-line">
        {rows.map((r) => (
          <div key={r.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 px-4 py-3 md:px-5">
            <div className="min-w-0 flex-1 basis-72"><div className="text-sm"><strong>{r.actorName}</strong> <span className="text-ink/55">· {r.action}</span></div><div className="text-sm text-ink/70">{r.summary}</div></div>
            <div className="text-xs text-ink/50">{formatDate(r.createdAt, true)}</div>
          </div>
        ))}
        {!rows.length && <div className="p-10 text-center text-ink/60">Nothing yet.</div>}
      </div>
    </div>
  );
}
