import { randomUUID } from "node:crypto";
import { db } from "./db";
import { ApiError } from "./api";
import { getPackageById } from "./packages";
import { totals } from "./pricing";
import { deliver } from "./messaging";
import { logActivity } from "./activity";
import { formatInr } from "./format";
import type { z } from "zod";
import type { quoteSchema } from "./schemas";

type Actor = { id: string; name: string };

export async function createQuote(input: z.infer<typeof quoteSchema>, actor: Actor): Promise<{ id: string; token: string }> {
  const pkg = await getPackageById(input.packageId);
  if (!pkg) throw new ApiError(404, "Package not found.");
  // Price always comes from the package's price table, never typed in by hand.
  const row = pkg.prices.find((r) => r.id === input.priceId);
  if (!row) throw new ApiError(400, "That season price does not belong to this package.");
  const travellers = input.adults + input.children;
  const t = totals(row.pricePerPerson, row.gstPercent, travellers, input.discountPercent);
  const now = new Date();
  const number = `Q-${now.getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const token = randomUUID().replace(/-/g, "");
  const created = await db.quote.create({
    data: {
      number, token,
      enquiryId: input.enquiryId ?? null,
      packageId: pkg.id,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      adults: input.adults, children: input.children, travelDate: input.travelDate,
      season: row.season, pricePerPerson: row.pricePerPerson, gstPercent: row.gstPercent, discountPercent: input.discountPercent,
      subtotal: t.subtotal, gstAmount: t.gstAmount, total: t.total,
      notes: input.notes,
      validUntil: new Date(now.getTime() + input.validDays * 86400000),
      snapshot: JSON.stringify({
        title: pkg.title, code: pkg.code, region: pkg.region, durationDays: pkg.durationDays, hotelCategory: pkg.hotelCategory,
        coverImage: pkg.coverImage, itinerary: pkg.itinerary, inclusions: pkg.inclusions, exclusions: pkg.exclusions, hotels: pkg.hotels,
      }),
      createdByName: actor.name,
    },
  });
  await logActivity(actor, "quote.created", "Quote", created.id, `${number} for ${input.customerName}: ${formatInr(t.total)}`);
  return { id: created.id, token };
}

export async function sendQuote(id: string, actor: Actor, channel: "EMAIL" | "WHATSAPP") {
  const q = await db.quote.findUnique({ where: { id }, include: { enquiry: true } });
  if (!q) throw new ApiError(404, "Quote not found.");
  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");
  const link = `${base}/quote/${q.token}`;
  const first = q.customerName.split(/\s+/)[0];
  const body =
    `Hi ${first},\n\nYour quote ${q.number} is ready: ${link}\n\nTotal ${formatInr(q.total)} including GST, valid until ` +
    `${q.validUntil.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}. ` +
    `You can download the PDF from that page. Reply here if you would like any changes.\n\nWarm regards,\n${actor.name}\nCompany A`;
  const to = channel === "EMAIL" ? q.customerEmail || q.enquiry?.email || "" : q.enquiry?.phone || "";
  if (!to) throw new ApiError(400, channel === "EMAIL" ? "This quote has no email address." : "This enquiry has no phone number.");
  if (channel === "WHATSAPP" && !q.enquiry?.consentWhatsapp) {
    throw new ApiError(400, "The customer has not agreed to WhatsApp follow-ups. Send by email instead.");
  }
  const delivery = await deliver({ channel, to, subject: `Your quote ${q.number}`, body });
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.quote.update({ where: { id }, data: { status: "SENT" } });
    if (q.enquiryId) {
      await tx.reply.create({ data: { enquiryId: q.enquiryId, kind: "REPLY", channel, subject: `Quote ${q.number}`, body, authorName: actor.name, delivery } });
      await tx.enquiry.update({
        where: { id: q.enquiryId },
        data: { status: "QUOTED", firstResponseAt: q.enquiry?.firstResponseAt ?? now },
      });
    }
  });
  await logActivity(actor, "quote.sent", "Quote", id, `${q.number} sent by ${channel.toLowerCase()}`);
  return { link };
}
