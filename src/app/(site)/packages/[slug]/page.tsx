import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PackageView from "@/components/PackageView";
import { getPublishedBySlug, publicBlogWhere } from "@/lib/packages";
import { db } from "@/lib/db";
import { lowestPrice } from "@/lib/pricing";
import { formatInr } from "@/lib/format";

export const revalidate = 60;

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublishedBySlug(params.slug).catch(() => null);
  if (!p) return { title: "Package not found", robots: { index: false } };
  const from = lowestPrice(p.prices);
  const title = p.seoTitle || `${p.title} – ${p.durationDays} days`;
  const description = p.seoDescription || `${p.summary.slice(0, 120)}${from ? ` From ${formatInr(from.pricePerPerson)} per person.` : ""}`.trim();
  return {
    title, description,
    alternates: { canonical: `/packages/${p.slug}` },
    openGraph: { title, description, type: "website", images: p.coverImage ? [{ url: p.coverImage }] : undefined },
  };
}

export default async function PackagePage({ params }: Props) {
  const p = await getPublishedBySlug(params.slug);
  if (!p) notFound();
  const stories = await db.blogPost.findMany({
    where: { AND: [publicBlogWhere(), { relatedPackageIds: { contains: p.id } }] },
    orderBy: { createdAt: "desc" }, take: 4,
    select: { slug: true, title: true, excerpt: true, coverImage: true, category: true },
  });
  return <PackageView p={p} stories={stories} />;
}
