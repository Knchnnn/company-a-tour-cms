import { z } from "zod";
import { handle, json, readJson, ApiError } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadEnquiryFor } from "@/lib/enquiry-access";
import { sendQuote } from "@/lib/quotes";

export const POST = handle<{ params: { id: string } }>(async (req, { params }) => {
  const user = await requireApiUser("enquiries");
  const { channel } = z.object({ channel: z.enum(["EMAIL", "WHATSAPP"]).default("EMAIL") }).parse(await readJson(req));
  const q = await db.quote.findUnique({ where: { id: params.id } });
  if (!q) throw new ApiError(404, "Quote not found.");
  if (q.enquiryId) await loadEnquiryFor(user, q.enquiryId); // consultants can only send quotes on their own enquiries
  return json(await sendQuote(params.id, user, channel));
});
