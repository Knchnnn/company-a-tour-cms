import { timingSafeEqual } from "node:crypto";
import { handle, json, readJson, ApiError } from "@/lib/api";
import { inboundSchema } from "@/lib/schemas";
import { createEnquiry } from "@/lib/enquiries";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// For WhatsApp / chat / email forwarders (Zapier, Make, a WhatsApp Business webhook...).
// Send header  x-webhook-secret: <INBOUND_WEBHOOK_SECRET>  and a JSON body (see inboundSchema).
export const POST = handle(async (req) => {
  const secret = process.env.INBOUND_WEBHOOK_SECRET;
  if (!secret) throw new ApiError(503, "Inbound webhook is not enabled.");
  const given = req.headers.get("x-webhook-secret") ?? "";
  const a = Buffer.from(given), b = Buffer.from(secret);
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new ApiError(401, "Invalid webhook secret.");
  if (!rateLimit(`inbound:${clientIp(req)}`, 120, 60_000)) throw new ApiError(429, "Slow down.");
  const body = inboundSchema.parse(await readJson(req));
  const { id, reference } = await createEnquiry({
    ...body, packageId: null,
    consentText: `Customer contacted us first via ${body.source.toLowerCase()}; consent to reply on the same channel is implied.`,
  });
  return json({ id, reference }, 201);
});
