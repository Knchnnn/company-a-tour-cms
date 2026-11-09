import type { Metadata } from "next";
import AdminNav from "@/components/AdminNav";
import { requirePageUser } from "@/lib/auth";
import { can } from "@/lib/roles";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Staff workspace", template: "%s · Staff" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requirePageUser();
  const items = [
    { href: "/admin", label: "Overview", icon: "dash" as const },
    ...(can(user.role, "enquiries") ? [{ href: "/admin/enquiries", label: "Enquiries", icon: "inbox" as const }] : []),
    ...(can(user.role, "content") ? [{ href: "/admin/packages", label: "Packages", icon: "pkg" as const }, { href: "/admin/blog", label: "Journal", icon: "blog" as const }] : []),
    ...(can(user.role, "activity") ? [{ href: "/admin/activity", label: "Activity", icon: "log" as const }] : []),
  ];
  return (
    <div className="admin-shell">
      <AdminNav items={items} name={user.name} role={user.role} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
