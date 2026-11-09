// Decides what an uploaded file really is by reading its first bytes, never by trusting the file name
// or the browser's claim. SVG and anything else is refused (SVG can carry scripts).
export type ImageMime = "image/jpeg" | "image/png" | "image/webp" | "image/gif";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB, under the 4.5 MB request limit of common hosts

export function detectImageType(b: Uint8Array): ImageMime | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (ascii(0, 4) === "GIF8") return "image/gif";
  return null;
}

export function safeFilename(name: string): string {
  return name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "photo";
}
