"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { api } from "@/lib/client";

export default function DuplicateButton({ id, label = "Duplicate" }: { id: string; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function dup() {
    setBusy(true);
    try { const r = await api<{ id: string }>(`/api/admin/packages/${id}/duplicate`, "POST"); router.push(`/admin/packages/${r.id}`); router.refresh(); }
    catch (e) { alert(e instanceof Error ? e.message : "Could not duplicate"); setBusy(false); }
  }
  return <button onClick={dup} disabled={busy} className="btn btn-light btn-sm"><Copy size={14} aria-hidden /> {busy ? "Copying…" : label}</button>;
}
