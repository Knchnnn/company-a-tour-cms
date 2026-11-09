import { db } from "@/lib/db";

// Public: uploaded photos appear on the public site. Images never change once saved, so cache them for a year.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const etag = `"${params.id}"`;
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
  const img = await db.image.findUnique({ where: { id: params.id }, select: { data: true, mime: true } }).catch(() => null);
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
