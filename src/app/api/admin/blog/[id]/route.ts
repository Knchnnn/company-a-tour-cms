import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { blogSchema } from "@/lib/schemas";
import { saveBlog } from "@/lib/blog";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/activity";
import { revalidatePublic } from "@/lib/revalidate";

type Ctx = { params: { id: string } };

export const PUT = handle<Ctx>(async (req, { params }) => {
  const user = await requireApiUser("content");
  const input = blogSchema.parse(await readJson(req));
  await saveBlog(params.id, input, user);
  await logActivity(user, "blog.updated", "BlogPost", params.id, `${input.title} (${input.status})`);
  revalidatePublic();
  return json({ ok: true });
});

export const DELETE = handle<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser("content");
  const post = await db.blogPost.delete({ where: { id: params.id } });
  await logActivity(user, "blog.deleted", "BlogPost", params.id, post.title);
  revalidatePublic();
  return json({ ok: true });
});
