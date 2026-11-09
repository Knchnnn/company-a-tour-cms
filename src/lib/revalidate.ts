import { revalidatePath } from "next/cache";

/** Public pages are cached for speed; call this after any content change so they refresh immediately. */
export function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/packages");
  revalidatePath("/packages/[slug]", "page");
  revalidatePath("/destinations/[region]", "page");
  revalidatePath("/journal");
  revalidatePath("/journal/[slug]", "page");
  revalidatePath("/sitemap.xml");
}
