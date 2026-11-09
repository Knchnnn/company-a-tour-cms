"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { History } from "lucide-react";
import { api } from "@/lib/client";

export type VersionRow = { version: number; note: string; authorName: string; createdAt: string; current: boolean };

export default function VersionHistory({ packageId, versions }: { packageId: string; versions: VersionRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState("");
  async function restore(v: number) {
    if (!confirm(`Restore version ${v}? It comes back as a draft and the current version stays in history.`)) return;
    setBusy(v); setErr("");
    try { await api(`/api/admin/packages/${packageId}/restore`, "POST", { version: v }); router.refresh(); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not restore"); }
    finally { setBusy(null); }
  }
  return (
    <section className="card mt-5 max-w-4xl p-5 md:p-7" aria-labelledby="vh">
      <h2 id="vh" className="flex items-center gap-2 font-serif text-2xl"><History size={20} aria-hidden /> Version history</h2>
      <p className="mb-4 mt-1 text-sm text-ink/60">Every save is kept. Restoring brings an old version back as a draft.</p>
      {err && <div className="alert alert-err mb-3" role="alert">{err}</div>}
      <ul className="divide-y divide-line">
        {versions.map((v) => (
          <li key={v.version} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0"><div className="text-sm font-semibold">Version {v.version}{v.current && <span className="pill ml-2">Current</span>}</div><div className="text-sm text-ink/60">{v.note || "—"} · {v.authorName || "—"} · {v.createdAt}</div></div>
            {!v.current && <button className="btn btn-light btn-sm" disabled={busy !== null} onClick={() => restore(v.version)}>{busy === v.version ? "Restoring…" : "Restore"}</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
