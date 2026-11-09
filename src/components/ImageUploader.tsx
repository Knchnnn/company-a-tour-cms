"use client";
import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";

const MAX_SIDE = 2000;
const MAX_BYTES = 4 * 1024 * 1024;

// Shrinks big phone and camera photos in the browser (longest side 2000 px, JPEG), so uploads are quick and small.
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); // PNGs with transparency become white, not black
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), "image/jpeg", 0.85));
}

export default function ImageUploader({ onUploaded, label = "Upload a photo", compact = false }: { onUploaded: (url: string) => void; label?: string; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow choosing the same file again
    if (!file) return;
    setBusy(true); setError("");
    try {
      let body: Blob = file;
      try { body = await shrink(file); }
      catch {
        // Browser could not read it (for example an unusual format). Send the original if it is small and a common type.
        if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > MAX_BYTES) throw new Error("This photo could not be read. Please choose a JPG or PNG.");
      }
      if (body.size > MAX_BYTES) throw new Error("That photo is still larger than 4 MB. Choose a smaller one.");
      const form = new FormData();
      form.append("file", body, file.name.replace(/\.\w+$/, "") + ".jpg");
      const res = await fetch("/api/admin/images", { method: "POST", body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed. Please try again.");
      onUploaded(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally { setBusy(false); }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1.5">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" onChange={pick} aria-label={label} tabIndex={-1} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`btn btn-light ${compact ? "btn-sm !px-3" : "btn-sm"}`}>
        <ImagePlus size={16} aria-hidden /> {busy ? "Uploading…" : label}
      </button>
      {error && <span className="text-sm text-red-700" role="alert">{error}</span>}
    </span>
  );
}
