import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Photo from "@/components/Photo";
import PackageCard from "@/components/PackageCard";
import JsonLd from "@/components/JsonLd";
import { db } from "@/lib/db";
import { publicBlogWhere, publicWhere, toView } from "@/lib/packages";
import { parseJson } from "@/lib/json";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/format";
import { SITE } from "@/lib/site";

export const revalidate = 60;
type Props = { params: { slug: string } };

const getPost = (slug: string) => db.blogPost.findFirst({ where: { slug, ...publicBlogWhere() } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost(params.slug).catch(() => null);
  if (!post) return { title: "Story not found", robots: { index: false } };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  return {
    title, description, alternates: { canonical: `/journal/${post.slug}` },
    openGraph: { title, description, type: "article", images: post.coverImage ? [{ url: post.coverImage }] : undefined },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await getPost(params.slug);
  if (!post) notFound();
  const ids = parseJson<string[]>(post.relatedPackageIds, []);
  const related = ids.length
    ? (await db.package.findMany({ where: { AND: [publicWhere(), { id: { in: ids } }] }, include: { prices: true } })).map(toView)
    : [];
  return (
    <article>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description: post.excerpt, image: post.coverImage || undefined, datePublished: post.createdAt.toISOString(), dateModified: post.updatedAt.toISOString(), author: { "@type": "Organization", name: SITE.name }, mainEntityOfPage: `${SITE.url}/journal/${post.slug}` }} />
      <header className="container-x max-w-3xl pt-10 md:pt-14">
        <Link href="/journal" className="eyebrow hover:underline">{post.category}</Link>
        <h1 className="mt-3 font-serif text-4xl leading-tight md:text-5xl">{post.title}</h1>
        <p className="mt-4 text-sm text-ink/55">{formatDate(post.createdAt)}{post.authorName ? ` · ${post.authorName}` : ""}</p>
      </header>
      {post.coverImage && (
        <div className="container-x mt-8 max-w-5xl"><div className="relative aspect-[16/9] overflow-hidden rounded-3xl bg-mist"><Photo src={post.coverImage} alt={post.title} priority sizes="(max-width: 1024px) 96vw, 1000px" /></div></div>
      )}
      <div className="container-x mt-10 max-w-3xl">
        <div className="prose-blog" dangerouslySetInnerHTML={{ __html: renderMarkdown(post.content) }} />
      </div>
      {related.length > 0 && (
        <section className="container-x mt-16 border-t border-line pt-12" aria-labelledby="trips">
          <h2 id="trips" className="font-serif text-3xl">Plan this trip</h2>
          <p className="mt-2 text-ink/65">Trips that fit what you just read.</p>
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map((p) => <PackageCard key={p.id} p={p} />)}</div>
        </section>
      )}
    </article>
  );
}
