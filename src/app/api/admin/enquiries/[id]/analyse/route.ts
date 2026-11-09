import { handle, json } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadEnquiryFor } from "@/lib/enquiry-access";
import { buildSuggestionsAndDraft, extractForMessage, fieldsToColumns } from "@/lib/enquiries";
import { logActivity } from "@/lib/activity";

// Re-reads the original message and replaces the extracted fields, suggestions and draft.
export const POST = handle<{ params: { id: string } }>(async (_req, { params }) => {
  const user = await requireApiUser("enquiries");
  const e = await loadEnquiryFor(user, params.id);
  const pkg = e.packageId ? await db.package.findUnique({ where: { id: e.packageId } }) : null;
  const { fields, by } = await extractForMessage(pkg ? `${e.message}\n\n[Enquiring about: ${pkg.title}]` : e.message);
  if (pkg && !fields.destination) fields.destination = pkg.region;
  const { suggestions, draft } = await buildSuggestionsAndDraft(e.name, fields, e.assignee?.name ?? user.name);
  await db.enquiry.update({
    where: { id: e.id },
    data: { ...fieldsToColumns(fields), extractedBy: by, fieldsReviewed: false, suggestions: JSON.stringify(suggestions), draftReply: draft },
  });
  await logActivity(user, "enquiry.analysed", "Enquiry", e.id, `${e.reference}: re-extracted (${by})`);
  return json({ ok: true, by });
});
