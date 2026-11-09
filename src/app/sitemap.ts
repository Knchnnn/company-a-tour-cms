import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { publicBlogWhere, publicWhere, regionSlug } from "@/lib/packages";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = ["", "/packages", "/journal", "/enquire", "/privacy"].map((p) => ({ url: `${SITE.url}${p}`, lastModified: now, priority: p === "" ? 1 : 0.7 }));
  try {
    const [pkgs, posts] = await Promise.all([
      db.package.findMany({ where: publicWhere(), select: { slug: true, region: true, updatedAt: true } }),
      db.blogPost.findMany({ where: publicBlogWhere(), select: { slug: true, updatedAt: true } }),
    ]);
    for (const r of new Set(pkgs.map((p) => regionSlug(p.region)))) entries.push({ url: `${SITE.url}/destinations/${r}`, lastModified: now, priority: 0.8 });
    for (const p of pkgs) entries.push({ url: `${SITE.url}/packages/${p.slug}`, lastModified: p.updatedAt, priority: 0.9 });
    for (const b of posts) entries.push({ url: `${SITE.url}/journal/${b.slug}`, lastModified: b.updatedAt, priority: 0.6 });
  } catch (e) {
    console.error("[sitemap]", e);
  }
  return entries;
}
