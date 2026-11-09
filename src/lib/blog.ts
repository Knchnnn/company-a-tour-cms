import { db } from "./db";
import { slugify, parseDateInput } from "./format";
import { ApiError } from "./api";
import type { BlogInput } from "./schemas";

export async function saveBlog(id: string | null, input: BlogInput, actor: { id: string; name: string }): Promise<string> {
  const base = slugify(input.slug || input.title) || "post";
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await db.blogPost.findUnique({ where: { slug } });
    if (!hit || hit.id === id) break;
    slug = `${base}-${i}`;
    if (i > 50) throw new ApiError(409, "Could not find a free web address for this post.");
  }
  const data = {
    slug, title: input.title, excerpt: input.excerpt, content: input.content, coverImage: input.coverImage,
    category: input.category, status: input.status,
    publishAt: input.status === "SCHEDULED" ? parseDateInput(input.publishAt) ?? (input.publishAt ? new Date(input.publishAt) : null) : null,
    seoTitle: input.seoTitle, seoDescription: input.seoDescription,
    relatedPackageIds: JSON.stringify(input.relatedPackageIds), authorName: actor.name,
  };
  if (id) {
    await db.blogPost.update({ where: { id }, data });
    return id;
  }
  return (await db.blogPost.create({ data })).id;
}
