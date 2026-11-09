import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { staffEnquirySchema } from "@/lib/schemas";
import { createEnquiry } from "@/lib/enquiries";

// Staff log an enquiry that arrived by phone / WhatsApp / email / chat so every channel lands in one inbox.
export const POST = handle(async (req) => {
  const user = await requireApiUser("enquiries");
  const b = staffEnquirySchema.parse(await readJson(req));
  const out = await createEnquiry({
    name: b.name, email: b.email, phone: b.phone, message: b.message, source: b.source, packageId: b.packageId ?? null,
    consentContact: true, consentWhatsapp: b.consentWhatsapp && !!b.phone,
    consentText: `Logged by ${user.name}: customer confirmed they agree to be contacted about this enquiry.`,
    actor: user,
  });
  return json(out, 201);
});
