import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { packageSchema } from "@/lib/schemas";
import { createPackage } from "@/lib/packages";
import { logActivity } from "@/lib/activity";
import { revalidatePublic } from "@/lib/revalidate";

export const POST = handle(async (req) => {
  const user = await requireApiUser("content");
  const input = packageSchema.parse(await readJson(req));
  const id = await createPackage(input, user);
  await logActivity(user, "package.created", "Package", id, `${input.code} · ${input.title} (${input.status})`);
  revalidatePublic();
  return json({ id }, 201);
});
