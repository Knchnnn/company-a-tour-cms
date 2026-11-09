import type { Metadata } from "next";
import JournalBrowser from "@/components/JournalBrowser";
import { db } from "@/lib/db";
import { publicBlogWhere } from "@/lib/packages";
import { formatDate } from "@/lib/format";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "Journal – Kerala & South India travel guides",
  description: "Travel guides, seasonal tips and stories from Kerala and South India, each linked to trips you can book.",
  alternates: { canonical: "/journal" },
};

export default async function JournalPage() {
  const posts = await db.blogPost.findMany({ where: publicBlogWhere(), orderBy: { createdAt: "desc" } }).catch(() => []);
  const items = posts.map((p) => ({ slug: p.slug, title: p.title, excerpt: p.excerpt, coverImage: p.coverImage, category: p.category, date: formatDate(p.createdAt) }));
  return (
    <div className="container-x py-10 md:py-14">
      <h1 className="font-serif text-4xl md:text-5xl">Journal</h1>
      <p className="mb-8 mt-3 max-w-xl text-ink/65">Guides and stories to help you choose when, where and how to travel.</p>
      <JournalBrowser posts={items} categories={[...new Set(posts.map((p) => p.category))]} />
    </div>
  );
}
