import { handle, json, readJson } from "@/lib/api";
import { requireApiUser } from "@/lib/auth";
import { quoteSchema } from "@/lib/schemas";
import { loadEnquiryFor } from "@/lib/enquiry-access";
import { createQuote } from "@/lib/quotes";

export const POST = handle<{ params: { id: string } }>(async (req, { params }) => {
  const user = await requireApiUser("enquiries");
  const e = await loadEnquiryFor(user, params.id);
  const input = quoteSchema.parse(await readJson(req));
  const out = await createQuote({ ...input, enquiryId: e.id }, user);
  return json(out, 201);
});
