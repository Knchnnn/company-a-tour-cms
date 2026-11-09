import { db } from "./db";
import { ApiError } from "./api";
import type { SessionUser } from "./auth";

/** Admins see everything. Consultants may open their own and unassigned enquiries, never a colleague's. */
export async function loadEnquiryFor(user: SessionUser, id: string) {
  const e = await db.enquiry.findUnique({ where: { id }, include: { assignee: { select: { id: true, name: true } } } });
  if (!e) throw new ApiError(404, "Enquiry not found.");
  if (user.role === "CONSULTANT" && e.assigneeId && e.assigneeId !== user.id) {
    throw new ApiError(403, `This enquiry is assigned to ${e.assignee?.name ?? "a colleague"}.`);
  }
  return e;
}
