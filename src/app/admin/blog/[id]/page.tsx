import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogEditor from "@/components/BlogEditor";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/json";
import { dateInputValue } from "@/lib/format";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPost({ params }: { params: { id: string } }) {
  await requirePageUser("content");
  const post = await db.blogPost.findUnique({ where: { id: params.id } });
  if (!post) notFound();
  const [packages, cats] = await Promise.all([
    db.package.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, code: true, title: true }, orderBy: { code: "asc" } }),
    db.blogPost.findMany({ select: { category: true }, distinct: ["category"] }),
  ]);
  return (
    <BlogEditor
      packages={packages} categories={cats.map((c) => c.category)}
      initial={{
        id: post.id, title: post.title, slug: post.slug, excerpt: post.excerpt, content: post.content, coverImage: post.coverImage, category: post.category,
        status: post.status as "DRAFT" | "PUBLISHED" | "SCHEDULED", publishAt: dateInputValue(post.publishAt),
        seoTitle: post.seoTitle, seoDescription: post.seoDescription, relatedPackageIds: parseJson<string[]>(post.relatedPackageIds, []),
      }}
    />
  );
}
