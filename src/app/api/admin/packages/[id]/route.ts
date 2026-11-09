import { handle, json, readJson, ApiError } from "@/lib/api";
import { db } from "@/lib/db";
import { requireApiUser } from "@/lib/auth";
import { packageSchema } from "@/lib/schemas";
import { updatePackage } from "@/lib/packages";
import { logActivity } from "@/lib/activity";
import { revalidatePublic } from "@/lib/revalidate";

type Ctx = { params: { id: string } };

export const PUT = handle<Ctx>(async (req, { params }) => {
  const user = await requireApiUser("content");
  const input = packageSchema.parse(await readJson(req));
  const out = await updatePackage(params.id, input, user);
  await logActivity(user, "package.updated", "Package", params.id, `${input.code} → v${out.version} (${input.status})${input.note ? ": " + input.note : ""}`);
  revalidatePublic();
  return json(out);
});

// Permanent delete: admins only. Packages that already have quotes must be archived instead,
// so a customer's quote link never loses its package.
export const DELETE = handle<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser("erase");
  const pkg = await db.package.findUnique({ where: { id: params.id }, include: { _count: { select: { quotes: true } } } });
  if (!pkg) throw new ApiError(404, "Package not found.");
  if (pkg._count.quotes > 0) {
    throw new ApiError(409, `${pkg.code} has ${pkg._count.quotes} quote(s) sent to customers, so it cannot be deleted. Archive it instead to hide it from the website.`);
  }
  await db.package.delete({ where: { id: pkg.id } }); // prices and versions are removed with it; enquiries keep their text
  await logActivity(user, "package.deleted", "Package", pkg.id, `${pkg.code} · ${pkg.title} permanently deleted`);
  revalidatePublic();
  return json({ ok: true });
});
