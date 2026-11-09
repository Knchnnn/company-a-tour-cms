import { z } from "zod";

const url = z
  .string()
  .trim()
  .max(2000, "That image link is too long (over 2000 characters). Use a direct link to the picture, for example from Unsplash, or a link ending in .jpg or .png, not a search-result or embedded (data:) link.")
  .refine((v) => v === "" || /^https?:\/\//i.test(v) || v.startsWith("/"), "The image link must start with https://");
const month = z.coerce.number().int().min(1).max(12);
const text = (max: number) => z.string().trim().max(max);
const list = (max: number, items = 40) => z.array(text(max).min(1)).max(items);
const optInt = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(v)), z.number().int().min(0).max(100000000).nullable());

export const priceSchema = z.object({
  season: text(40).min(1, "Give each price a season name"),
  monthFrom: month,
  monthTo: month,
  pricePerPerson: z.coerce.number().int().min(1000, "Price looks too low").max(5000000),
  gstPercent: z.coerce.number().int().min(0).max(28),
});

export const packageSchema = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,20}$/, "Code: 3–20 letters, numbers or dashes, e.g. PKG-KL-07"),
    title: text(120).min(3, "Add a title"),
    slug: text(80).optional().default(""),
    region: text(60).min(2, "Add a destination, e.g. Kerala"),
    summary: text(500).default(""),
    durationDays: z.coerce.number().int().min(1).max(30),
    hotelCategory: text(30).default("3 star"),
    coverImage: url.default(""),
    gallery: z.array(url.refine((v) => v !== "", "Empty photo link")).max(12).default([]),
    itinerary: z
      .array(z.object({ title: text(120).min(1, "Every day needs a title"), description: text(1500).default(""), meals: text(60).default("") }))
      .max(30)
      .default([]),
    inclusions: list(200).default([]),
    exclusions: list(200).default([]),
    hotels: z
      .array(z.object({ name: text(100).min(1), city: text(60).default(""), nights: z.coerce.number().int().min(0).max(30).default(1), category: text(30).default("") }))
      .max(12)
      .default([]),
    themes: list(30, 12).default([]),
    mapLat: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().min(-90).max(90).nullable()).default(null),
    mapLng: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().min(-180).max(180).nullable()).default(null),
    mapLabel: text(120).default(""),
    status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED", "ARCHIVED"]).default("DRAFT"),
    publishAt: z.string().nullable().default(null),
    seoTitle: text(70).default(""),
    seoDescription: text(170).default(""),
    prices: z.array(priceSchema).max(8).default([]),
    note: text(200).optional().default(""),
    baseVersion: z.coerce.number().int().optional(),
  })
  .superRefine((p, ctx) => {
    if (p.status === "PUBLISHED" || p.status === "SCHEDULED") {
      const missing: string[] = [];
      if (!p.coverImage) missing.push("a cover photo");
      if (!p.prices.length) missing.push("at least one price");
      if (!p.itinerary.length) missing.push("at least one itinerary day");
      if (!p.summary) missing.push("a short summary");
      if (missing.length) ctx.addIssue({ code: "custom", message: `To publish, please add ${missing.join(", ")}.`, path: ["status"] });
    }
    if (p.status === "SCHEDULED" && !p.publishAt) ctx.addIssue({ code: "custom", message: "Choose the date and time to publish.", path: ["publishAt"] });
  });
export type PackageInput = z.infer<typeof packageSchema>;

export const blogSchema = z
  .object({
    title: text(140).min(3, "Add a title"),
    slug: text(100).optional().default(""),
    excerpt: text(300).default(""),
    content: text(60000).default(""),
    coverImage: url.default(""),
    category: text(40).min(2).default("Travel guides"),
    status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED"]).default("DRAFT"),
    publishAt: z.string().nullable().default(null),
    seoTitle: text(70).default(""),
    seoDescription: text(170).default(""),
    relatedPackageIds: z.array(z.string()).max(6).default([]),
  })
  .superRefine((p, ctx) => {
    if (p.status !== "DRAFT") {
      if (p.content.length < 50) ctx.addIssue({ code: "custom", message: "Write a little more before publishing.", path: ["content"] });
      if (!p.relatedPackageIds.length) ctx.addIssue({ code: "custom", message: "Pick at least one related package so readers can book.", path: ["relatedPackageIds"] });
    }
    if (p.status === "SCHEDULED" && !p.publishAt) ctx.addIssue({ code: "custom", message: "Choose the date and time to publish.", path: ["publishAt"] });
  });
export type BlogInput = z.infer<typeof blogSchema>;

const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => v === "" || /^\+?[\d\s-]{7,16}$/.test(v), "Enter a valid phone number")
  .default("");

export const publicEnquirySchema = z.object({
  name: text(80).min(2, "Please enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email").max(120),
  phone,
  message: text(2000).min(10, "Tell us a little about your trip (at least 10 characters)"),
  packageId: z.string().optional().nullable(),
  consentContact: z.literal(true, { errorMap: () => ({ message: "Please tick the consent box so we can reply to you" }) }),
  consentWhatsapp: z.boolean().default(false),
  website: z.string().max(0).optional().default(""), // honeypot
});
export type PublicEnquiryInput = z.infer<typeof publicEnquirySchema>;

export const staffEnquirySchema = z.object({
  name: text(80).min(2),
  email: z.string().trim().toLowerCase().email().max(120),
  phone,
  message: text(2000).min(5, "Paste or type the customer's message"),
  source: z.enum(["WHATSAPP", "CHAT", "EMAIL", "PHONE", "WEBSITE"]),
  packageId: z.string().optional().nullable(),
  consentAttested: z.literal(true, { errorMap: () => ({ message: "Confirm that the customer agreed to be contacted" }) }),
  consentWhatsapp: z.boolean().default(false),
});

export const inboundSchema = z.object({
  name: text(80).min(1),
  email: z.string().trim().toLowerCase().email().or(z.literal("")).default(""),
  phone,
  message: text(4000).min(2),
  source: z.enum(["WHATSAPP", "CHAT", "EMAIL", "PHONE"]),
  consentContact: z.boolean().default(false),
  consentWhatsapp: z.boolean().default(false),
});

export const enquiryPatchSchema = z.object({
  status: z.enum(["NEW", "ASSIGNED", "CONTACTED", "QUOTED", "WON", "LOST"]).optional(),
  assigneeId: z.string().nullable().optional(),
  exAdults: optInt.optional(),
  exChildren: optInt.optional(),
  exTravellers: optInt.optional(),
  exDestination: text(100).optional(),
  exDates: text(100).optional(),
  exMonth: z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().min(1).max(12).nullable()).optional(),
  exNights: optInt.optional(),
  exBudget: optInt.optional(),
  exBudgetBasis: z.enum(["TOTAL", "PER_PERSON", ""]).optional(),
  exInterests: z.array(text(30)).max(12).optional(),
  fieldsReviewed: z.boolean().optional(),
  draftReply: text(5000).optional(),
  recompute: z.boolean().optional(),
});

export const replySchema = z.object({
  kind: z.enum(["REPLY", "NOTE"]),
  channel: z.enum(["EMAIL", "WHATSAPP"]).default("EMAIL"),
  subject: text(150).optional().default(""),
  body: text(5000).min(2, "Write a message first"),
});

export const quoteSchema = z.object({
  enquiryId: z.string().nullable().optional(),
  packageId: z.string().min(1, "Choose a package"),
  priceId: z.string().min(1, "Choose a season price"),
  customerName: text(80).min(2),
  customerEmail: z.string().trim().email().or(z.literal("")).default(""),
  adults: z.coerce.number().int().min(1).max(50),
  children: z.coerce.number().int().min(0).max(50).default(0),
  travelDate: text(60).default(""),
  discountPercent: z.coerce.number().int().min(0).max(15).default(0),
  notes: text(1000).default(""),
  validDays: z.coerce.number().int().min(1).max(60).default(7),
});
