import type { Metadata } from "next";
import BlogEditor, { EMPTY_POST } from "@/components/BlogEditor";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "New post" };

export default async function NewPost() {
  await requirePageUser("content");
  const [packages, cats] = await Promise.all([
    db.package.findMany({ where: { status: { not: "ARCHIVED" } }, select: { id: true, code: true, title: true }, orderBy: { code: "asc" } }),
    db.blogPost.findMany({ select: { category: true }, distinct: ["category"] }),
  ]);
  return <BlogEditor initial={EMPTY_POST} packages={packages} categories={cats.map((c) => c.category)} />;
}
