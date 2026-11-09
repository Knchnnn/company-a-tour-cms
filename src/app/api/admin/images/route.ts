import { handle, json, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { detectImageType, MAX_UPLOAD_BYTES, safeFilename } from "@/lib/image-type";
import { logActivity } from "@/lib/activity";

// Photo upload for editors and admins. The browser shrinks the picture first; the server re-checks everything.
export const POST = handle(async (req) => {
  const user = await requireApiUser("content");
  let form: FormData;
  try { form = await req.formData(); } catch { throw new ApiError(400, "The upload must be sent as a form with a file."); }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new ApiError(400, "Choose a photo to upload.");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "That photo is larger than 4 MB. Choose a smaller one.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = detectImageType(bytes);
  if (!mime) throw new ApiError(415, "Only JPG, PNG, WebP or GIF photos can be uploaded.");
  const row = await db.image.create({ data: { filename: safeFilename(file.name), mime, size: bytes.length, data: Buffer.from(bytes), uploadedByName: user.name } });
  await logActivity(user, "image.uploaded", "Image", row.id, `${row.filename} (${Math.round(bytes.length / 1024)} KB)`);
  return json({ url: `/api/images/${row.id}` }, 201);
});
