import { handle, json, readJson, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { db } from "@/lib/db";
import { enquiryPatchSchema } from "@/lib/schemas";
import { loadEnquiryFor } from "@/lib/enquiry-access";
import { buildSuggestionsAndDraft, fieldsFromEnquiry } from "@/lib/enquiries";
import { logActivity } from "@/lib/activity";

type Ctx = { params: { id: string } };

export const PATCH = handle<Ctx>(async (req, { params }) => {
  const user = await requireApiUser("enquiries");
  const e = await loadEnquiryFor(user, params.id);
  const b = enquiryPatchSchema.parse(await readJson(req));
  const data: Record<string, unknown> = {};
  const notes: string[] = [];

  if (b.assigneeId !== undefined) {
    const claimingSelf = b.assigneeId === user.id && (!e.assigneeId || e.assigneeId === user.id);
    if (!can(user.role, "assign") && !claimingSelf) throw new ApiError(403, "Only an admin can assign enquiries to someone else.");
    if (b.assigneeId) {
      const target = await db.user.findUnique({ where: { id: b.assigneeId } });
      if (!target || !target.active || target.role === "EDITOR") throw new ApiError(400, "That person cannot take enquiries.");
      notes.push(`assigned to ${target.name}`);
    } else notes.push("unassigned");
    data.assigneeId = b.assigneeId;
    if (b.assigneeId && e.status === "NEW" && !b.status) data.status = "ASSIGNED";
  }
  if (b.status && b.status !== e.status) { data.status = b.status; notes.push(`status ${e.status} → ${b.status}`); }

  // Corrected extraction fields
  const fieldKeys = ["exAdults", "exChildren", "exTravellers", "exDestination", "exDates", "exMonth", "exNights", "exBudget", "exBudgetBasis"] as const;
  let fieldsTouched = false;
  for (const k of fieldKeys) if (b[k] !== undefined) { data[k] = b[k]; fieldsTouched = true; }
  if (b.exInterests) { data.exInterests = JSON.stringify(b.exInterests); fieldsTouched = true; }
  if (fieldsTouched) { data.fieldsReviewed = true; notes.push("extracted fields corrected"); }
  if (b.fieldsReviewed !== undefined) data.fieldsReviewed = b.fieldsReviewed;
  if (b.draftReply !== undefined) data.draftReply = b.draftReply;

  if (b.recompute) {
    const merged = fieldsFromEnquiry({ ...e, ...(data as object) });
    // travellers follows adults + children unless staff set it explicitly
    if (b.exTravellers === undefined && (merged.adults !== null || merged.children !== null)) merged.travellers = (merged.adults ?? 0) + (merged.children ?? 0);
    data.exTravellers = merged.travellers;
    const consultant = (data.assigneeId ? (await db.user.findUnique({ where: { id: String(data.assigneeId) } }))?.name : e.assignee?.name) ?? user.name;
    const { suggestions, draft } = await buildSuggestionsAndDraft(e.name, merged, consultant);
    data.suggestions = JSON.stringify(suggestions);
    if (b.draftReply === undefined) data.draftReply = draft;
    notes.push("suggestions refreshed");
  }

  if (!Object.keys(data).length) return json({ ok: true });
  await db.enquiry.update({ where: { id: e.id }, data });
  await logActivity(user, "enquiry.updated", "Enquiry", e.id, `${e.reference}: ${notes.join(", ") || "updated"}`);
  return json({ ok: true });
});

// Right to erasure (DPDP Act): admins can permanently delete an enquiry and its messages.
export const DELETE = handle<Ctx>(async (_req, { params }) => {
  const user = await requireApiUser("erase");
  const e = await db.enquiry.findUnique({ where: { id: params.id } });
  if (!e) throw new ApiError(404, "Enquiry not found.");
  await db.enquiry.delete({ where: { id: e.id } });
  await logActivity(user, "enquiry.erased", "Enquiry", e.id, `${e.reference} permanently deleted (data erasure)`);
  return json({ ok: true });
});

