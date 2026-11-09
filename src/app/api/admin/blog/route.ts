import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { blogSchema } from "@/lib/schemas";
import { saveBlog } from "@/lib/blog";
import { logActivity } from "@/lib/activity";
import { revalidatePublic } from "@/lib/revalidate";

export const POST = handle(async (req) => {
  const user = await requireApiUser("content");
  const input = blogSchema.parse(await readJson(req));
  const id = await saveBlog(null, input, user);
  await logActivity(user, "blog.created", "BlogPost", id, `${input.title} (${input.status})`);
  revalidatePublic();
  return json({ id }, 201);
});
