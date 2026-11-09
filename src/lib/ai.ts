import { z } from "zod";
import { monthName } from "./format";
import type { Extracted } from "./extract";

const aiSchema = z.object({
  adults: z.number().int().min(0).max(100).nullable().optional(),
  children: z.number().int().min(0).max(100).nullable().optional(),
  destination: z.string().max(100).optional(),
  month: z.number().int().min(1).max(12).nullable().optional(),
  nights: z.number().int().min(1).max(30).nullable().optional(),
  budget: z.number().min(1000).max(100000000).nullable().optional(),
  budgetBasis: z.enum(["TOTAL", "PER_PERSON", ""]).optional(),
  interests: z.array(z.string().max(30)).max(12).optional(),
  mustHave: z.array(z.string().max(30)).max(12).optional(),
});

/**
 * Optional OpenAI pass that refines the rules-based extraction. It only ever returns facts
 * the customer wrote (dates, travellers, destination, budget). Prices never come from here.
 * Any failure or timeout returns null and the rules-based result is used.
 */
export async function aiRefine(message: string, base: Extracted): Promise<Extracted | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Extract trip details from a travel enquiry for a South India tour operator. Return JSON with keys: adults, children (integers or null), destination (string), month (1-12 or null), nights (integer or null), budget (rupees as a number or null; convert lakh=100000), budgetBasis (TOTAL, PER_PERSON or empty string), interests (array of lowercase words), mustHave (subset of interests the customer says are essential). Use null when the message does not say. Never guess and never mention prices.",
          },
          { role: "user", content: message.slice(0, 3000) },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = aiSchema.safeParse(JSON.parse(data.choices?.[0]?.message?.content ?? "{}"));
    if (!parsed.success) return null;
    const a = parsed.data;
    const adults = a.adults ?? base.adults;
    const children = a.children ?? base.children;
    const month = a.month ?? base.month;
    return {
      ...base,
      adults,
      children,
      travellers: adults !== null || children !== null ? (adults ?? 0) + (children ?? 0) : base.travellers,
      destination: a.destination?.trim() || base.destination,
      month,
      dates: month && month !== base.month ? monthName(month) : base.dates,
      nights: a.nights ?? base.nights,
      budget: a.budget ?? base.budget,
      budgetBasis: a.budgetBasis ?? base.budgetBasis,
      interests: a.interests?.length ? a.interests.map((s) => s.toLowerCase()) : base.interests,
      mustHave: a.mustHave ? a.mustHave.map((s) => s.toLowerCase()) : base.mustHave,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
