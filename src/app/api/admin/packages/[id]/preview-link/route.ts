import { handle, json } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { signPreviewToken } from "@/lib/preview";

// A shareable link (valid 7 days) so a manager without a login can review a draft.
export const POST = handle<{ params: { id: string } }>(async (_req, { params }) => {
  await requireApiUser("content");
  const token = await signPreviewToken(params.id);
  const base = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
  return json({ url: `${base}/preview/${params.id}?t=${token}` });
});
