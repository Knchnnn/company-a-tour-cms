import { handle, json } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { duplicatePackage } from "@/lib/packages";
import { logActivity } from "@/lib/activity";

export const POST = handle<{ params: { id: string } }>(async (_req, { params }) => {
  const user = await requireApiUser("content");
  const id = await duplicatePackage(params.id, user);
  await logActivity(user, "package.duplicated", "Package", id, `Duplicated from ${params.id}`);
  return json({ id }, 201);
});
