import { z } from "zod";
import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { restoreVersion } from "@/lib/packages";
import { logActivity } from "@/lib/activity";
import { revalidatePublic } from "@/lib/revalidate";

export const POST = handle<{ params: { id: string } }>(async (req, { params }) => {
  const user = await requireApiUser("content");
  const { version } = z.object({ version: z.coerce.number().int().min(1) }).parse(await readJson(req));
  const out = await restoreVersion(params.id, version, user);
  await logActivity(user, "package.restored", "Package", params.id, `Restored version ${version} as new version ${out.version} (draft)`);
  revalidatePublic();
  return json(out);
});
