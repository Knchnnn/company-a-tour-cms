import { handle, json, readJson, ApiError } from "@/lib/api";
import { publicEnquirySchema } from "@/lib/schemas";
import { createEnquiry } from "@/lib/enquiries";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CONSENT_CONTACT_TEXT, CONSENT_WHATSAPP_TEXT } from "@/lib/consent";

export const POST = handle(async (req) => {
  if (!rateLimit(`enq:${clientIp(req)}`, 5, 10 * 60_000)) throw new ApiError(429, "You have sent several enquiries just now. Please wait a few minutes or call us.");
  const body = publicEnquirySchema.parse(await readJson(req));
  if (body.website) return json({ reference: "ENQ-RECEIVED" }); // honeypot: pretend success, store nothing
  const { reference } = await createEnquiry({
    name: body.name, email: body.email, phone: body.phone, message: body.message, source: "WEBSITE",
    packageId: body.packageId ?? null,
    consentContact: true, consentWhatsapp: body.consentWhatsapp && !!body.phone,
    consentText: CONSENT_CONTACT_TEXT + (body.consentWhatsapp ? " + " + CONSENT_WHATSAPP_TEXT : ""),
  });
  return json({ reference }, 201);
});
