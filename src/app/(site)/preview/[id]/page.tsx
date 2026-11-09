import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PackageView from "@/components/PackageView";
import { getPackageById } from "@/lib/packages";
import { currentUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { verifyPreviewToken } from "@/lib/preview";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

// Shows the saved package exactly as travellers will see it, even if it is still a draft.
// Open to signed-in editors, or anyone holding a signed share link (valid 7 days).
export default async function Preview({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const user = await currentUser();
  const allowed = (user && can(user.role, "content")) || (await verifyPreviewToken(searchParams.t, params.id));
  if (!allowed) notFound();
  const p = await getPackageById(params.id);
  if (!p) notFound();
  return (
    <>
      <div className="sticky top-16 z-40 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-sm text-amber-900">
        Preview · version {p.version} · status <strong>{p.status.toLowerCase()}</strong>{p.publishAt ? ` (goes live ${formatDate(p.publishAt, true)})` : ""} · saved {formatDate(p.updatedAt, true)}. Only people with this link can see it.
      </div>
      <PackageView p={p} preview />
    </>
  );
}
