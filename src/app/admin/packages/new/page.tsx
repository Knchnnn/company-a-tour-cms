import type { Metadata } from "next";
import PackageEditor, { EMPTY_PACKAGE } from "@/components/PackageEditor";
import { requirePageUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New package" };

export default async function NewPackage() {
  await requirePageUser("content");
  return <PackageEditor initial={EMPTY_PACKAGE} />;
}
