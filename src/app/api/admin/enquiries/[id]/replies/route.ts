import { handle, json, readJson, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { replySchema } from "@/lib/schemas";
import { loadEnquiryFor } from "@/lib/enquiry-access";
import { deliver } from "@/lib/messaging";
import { logActivity } from "@/lib/activity";

export const POST = handle<{ params: { id: string } }>(async (req, { params }) => {
  const user = await requireApiUser("enquiries");
  const e = await loadEnquiryFor(user, params.id);
  const b = replySchema.parse(await readJson(req));

  if (b.kind === "NOTE") {
    await db.reply.create({ data: { enquiryId: e.id, kind: "NOTE", channel: "INTERNAL", body: b.body, authorName: user.name, delivery: "NONE" } });
    await logActivity(user, "enquiry.note", "Enquiry", e.id, `${e.reference}: internal note added`);
    return json({ ok: true }, 201);
  }

  // Customer-facing reply: needs a destination, and WhatsApp needs recorded consent
  if (b.channel === "WHATSAPP") {
    if (!e.phone) throw new ApiError(400, "This enquiry has no phone number.");
    if (!e.consentWhatsapp) throw new ApiError(400, "The customer has not agreed to WhatsApp follow-ups. Reply by email instead.");
  } else if (!e.email) throw new ApiError(400, "This enquiry has no email address. Use WhatsApp (if consent was given) or phone.");

  const delivery = await deliver({ channel: b.channel, to: b.channel === "EMAIL" ? e.email : e.phone, subject: b.subject, body: b.body });
  const now = new Date();
  await db.$transaction([
    db.reply.create({ data: { enquiryId: e.id, kind: "REPLY", channel: b.channel, subject: b.subject, body: b.body, authorName: user.name, delivery } }),
    db.enquiry.update({
      where: { id: e.id },
      data: {
        firstResponseAt: e.firstResponseAt ?? now,
        status: e.status === "NEW" || e.status === "ASSIGNED" ? "CONTACTED" : e.status,
        assigneeId: e.assigneeId ?? (user.role === "CONSULTANT" ? user.id : null),
      },
    }),
  ]);
  await logActivity(user, "enquiry.replied", "Enquiry", e.id, `${e.reference}: reply sent by ${b.channel.toLowerCase()}`);
  return json({ ok: true }, 201);
});
