import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PackageEditor from "@/components/PackageEditor";
import VersionHistory from "@/components/VersionHistory";
import { requirePageUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { db } from "@/lib/db";
import { getPackageById } from "@/lib/packages";
import { toEditor } from "@/lib/editor-data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Edit package" };

export default async function EditPackage({ params }: { params: { id: string } }) {
  const user = await requirePageUser("content");
  const p = await getPackageById(params.id);
  if (!p) notFound();
  const versions = await db.packageVersion.findMany({ where: { packageId: p.id }, orderBy: { version: "desc" }, take: 50 });
  return (
    <>
      {/* key forces a fresh editor after a restore so the form shows the restored data */}
      <PackageEditor key={p.version} initial={toEditor(p)} canDelete={can(user.role, "erase")} />
      <VersionHistory packageId={p.id} versions={versions.map((v) => ({ version: v.version, note: v.note, authorName: v.authorName, createdAt: formatDate(v.createdAt, true), current: v.version === p.version }))} />
    </>
  );
}
