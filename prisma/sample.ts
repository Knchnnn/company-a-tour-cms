/* Loads realistic demo content: packages, journal posts, enquiries in different stages, and a sent quote.
   Run after `npm run setup`. Refuses to run if packages already exist, so it never mixes with real content
   (use `npm run db:clear` first if you want to reload).                                                    */
import { PrismaClient } from "@prisma/client";
import { packageSchema } from "../src/lib/schemas";
import { createPackage, getPackageById } from "../src/lib/packages";
import { createEnquiry } from "../src/lib/enquiries";
import { createQuote, sendQuote } from "../src/lib/quotes";
import { CONSENT_CONTACT_TEXT, CONSENT_WHATSAPP_TEXT } from "../src/lib/consent";
import { ENQUIRIES, PACKAGES, POSTS } from "./sample-data";

const db = new PrismaClient();

async function main() {
  const editor = await db.user.findUnique({ where: { email: "editor@companya.test" } });
  const riya = await db.user.findUnique({ where: { email: "riya@companya.test" } });
  if (!editor || !riya) throw new Error("Staff accounts are missing. Run `npm run setup` first.");
  if ((await db.package.count()) > 0 || (await db.enquiry.count()) > 0) {
    console.log("The database already has content, so the demo data was not loaded. Run `npm run db:clear` first to reload it.");
    return;
  }

  for (const p of PACKAGES) await createPackage(packageSchema.parse({ ...p, note: "Demo data" }), editor);

  for (const b of POSTS) {
    const ids: string[] = [];
    for (const code of b.related) { const pk = await db.package.findUnique({ where: { code } }); if (pk) ids.push(pk.id); }
    await db.blogPost.create({ data: { slug: b.slug, title: b.title, excerpt: b.excerpt, content: b.content, coverImage: b.coverImage, category: b.category, status: b.status, seoTitle: b.seoTitle, seoDescription: b.seoDescription, relatedPackageIds: JSON.stringify(ids), authorName: editor.name } });
  }

  const made: Record<string, string> = {};
  for (const e of ENQUIRIES) {
    const r = await createEnquiry({
      name: e.name, email: e.email, phone: e.phone, message: e.message, source: e.source,
      consentContact: true, consentWhatsapp: e.wa && !!e.phone,
      consentText: e.source === "WEBSITE" ? CONSENT_CONTACT_TEXT + (e.wa ? " + " + CONSENT_WHATSAPP_TEXT : "") : `Customer contacted us first via ${e.source.toLowerCase()}; consent to reply on the same channel is implied.`,
    });
    made[e.key] = r.id;
  }

  // Move a few enquiries along so the inbox shows every stage.
  const now = new Date();
  // 1. The brief's sample enquiry: replied to, then quoted
  const brief = await db.enquiry.findUniqueOrThrow({ where: { id: made.brief } });
  await db.$transaction([
    db.reply.create({ data: { enquiryId: brief.id, kind: "REPLY", channel: "EMAIL", subject: `Re: your Company A enquiry (${brief.reference})`, body: brief.draftReply, authorName: riya.name, delivery: "MOCK_SENT" } }),
    db.enquiry.update({ where: { id: brief.id }, data: { assigneeId: riya.id, status: "CONTACTED", firstResponseAt: new Date(brief.createdAt.getTime() + 18 * 60000) } }),
  ]);
  const pkg = await getPackageById((await db.package.findUniqueOrThrow({ where: { code: "PKG-KL-07" } })).id);
  const peak = pkg!.prices.find((p) => p.season === "Peak")!;
  const q = await createQuote({ enquiryId: brief.id, packageId: pkg!.id, priceId: peak.id, customerName: brief.name, customerEmail: brief.email, adults: 2, children: 1, travelDate: "December", discountPercent: 0, notes: "Child rate to be confirmed on booking. Houseboat is a private deluxe boat.", validDays: 7 }, riya);
  await sendQuote(q.id, riya, "EMAIL");
  // 2. Honeymoon request: booked
  await db.enquiry.update({ where: { id: made.honeymoon }, data: { status: "WON", assigneeId: riya.id, firstResponseAt: new Date(now.getTime() - 3600000) } });
  // 3. German group wanting 10 days (longer than any package): waiting over an hour, so it shows as overdue
  await db.enquiry.update({ where: { id: made.group }, data: { dueAt: new Date(now.getTime() - 90 * 60000) } });

  const [p, b, e] = await Promise.all([db.package.count(), db.blogPost.count(), db.enquiry.count()]);
  console.log(`Demo data loaded: ${p} packages, ${b} posts, ${e} enquiries, 1 quote. Sign in at /login as admin@companya.test.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
