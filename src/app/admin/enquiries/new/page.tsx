import type { Metadata } from "next";
import Link from "next/link";
import LogEnquiryForm from "@/components/LogEnquiryForm";
import { requirePageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { publicWhere } from "@/lib/packages";

export const metadata: Metadata = { title: "Log an enquiry" };

export default async function NewEnquiry() {
  await requirePageUser("enquiries");
  const packages = await db.package.findMany({ where: publicWhere(), select: { id: true, code: true, title: true }, orderBy: { code: "asc" } });
  return (
    <div>
      <Link href="/admin/enquiries" className="text-sm text-forest underline underline-offset-4">← Enquiries</Link>
      <h1 className="mb-6 mt-2 font-serif text-3xl md:text-4xl">Log an enquiry</h1>
      <LogEnquiryForm packages={packages} />
    </div>
  );
}
