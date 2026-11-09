import type { Enquiry, Prisma } from "@prisma/client";
import { db } from "./db";
import { parseJson } from "./json";
import { computeDueAt } from "./sla";
import {
  ackTemplate, buildDraft, decodeInterests, encodeInterests, extractFields, suggestPackages,
  type Extracted, type Suggestion,
} from "./extract";
import { aiRefine } from "./ai";
import { listPublished, toSuggestPkg } from "./packages";
import { deliver } from "./messaging";
import { logActivity } from "./activity";
import { PRIVACY_VERSION } from "./consent";

type Actor = { id: string; name: string } | null;

export function fieldsFromEnquiry(e: Pick<Enquiry, "exAdults" | "exChildren" | "exTravellers" | "exDestination" | "exDates" | "exMonth" | "exNights" | "exBudget" | "exBudgetBasis" | "exInterests">): Extracted {
  const { interests, mustHave } = decodeInterests(parseJson<string[]>(e.exInterests, []));
  return {
    adults: e.exAdults, children: e.exChildren, travellers: e.exTravellers, destination: e.exDestination,
    month: e.exMonth, dates: e.exDates, nights: e.exNights, budget: e.exBudget,
    budgetBasis: (e.exBudgetBasis as Extracted["budgetBasis"]) || "", interests, mustHave,
  };
}

export function fieldsToColumns(f: Extracted) {
  return {
    exAdults: f.adults, exChildren: f.children, exTravellers: f.travellers, exDestination: f.destination,
    exDates: f.dates, exMonth: f.month, exNights: f.nights, exBudget: f.budget, exBudgetBasis: f.budgetBasis,
    exInterests: JSON.stringify(encodeInterests(f.interests, f.mustHave)),
  };
}

/** Suggestions and the reply draft are always derived from the (possibly corrected) fields and the price table. */
export async function buildSuggestionsAndDraft(name: string, f: Extracted, consultant: string) {
  const pkgs = (await listPublished()).map(toSuggestPkg);
  const suggestions: Suggestion[] = suggestPackages(f, pkgs);
  const draft = buildDraft({ name, fields: f, suggestions, consultant });
  return { suggestions, draft };
}

export async function extractForMessage(message: string): Promise<{ fields: Extracted; by: "rules" | "openai" }> {
  const pkgs = await listPublished();
  const places = [...new Set(pkgs.flatMap((p) => [p.region, ...p.title.split(/,| and /i).map((s) => s.trim().split(" ")[0])]))].filter((s) => s.length > 3);
  const rules = extractFields(message, { places });
  const refined = await aiRefine(message, rules);
  return refined ? { fields: refined, by: "openai" } : { fields: rules, by: "rules" };
}

const OPEN: string[] = ["NEW", "ASSIGNED", "CONTACTED"];

/** Consultant with the fewest open enquiries gets the next one. */
export async function pickConsultant(): Promise<{ id: string; name: string } | null> {
  const consultants = await db.user.findMany({
    where: { role: "CONSULTANT", active: true },
    select: { id: true, name: true, _count: { select: { enquiries: { where: { status: { in: OPEN } } } } } },
  });
  if (!consultants.length) return null;
  consultants.sort((a, b) => a._count.enquiries - b._count.enquiries || a.name.localeCompare(b.name));
  return { id: consultants[0].id, name: consultants[0].name };
}

function newReference(): string {
  const t = Date.now().toString(36).slice(-4).toUpperCase();
  const r = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `ENQ-${new Date().getFullYear()}-${t}${r}`;
}

export async function createEnquiry(args: {
  name: string; email: string; phone: string; message: string;
  source: "WEBSITE" | "CHAT" | "WHATSAPP" | "EMAIL" | "PHONE";
  packageId?: string | null;
  consentContact: boolean; consentWhatsapp: boolean; consentText: string;
  actor?: Actor;
}): Promise<{ id: string; reference: string }> {
  const pkg = args.packageId ? await db.package.findUnique({ where: { id: args.packageId } }) : null;
  const text = pkg ? `${args.message}\n\n[Enquiring about: ${pkg.title} (${pkg.code})]` : args.message;
  const { fields, by } = await extractForMessage(text);
  // If the enquiry came from a package page, that package's destination is known even if the message is brief.
  if (pkg && !fields.destination) fields.destination = pkg.region;

  const consultant = await pickConsultant();
  const { suggestions, draft } = await buildSuggestionsAndDraft(args.name, fields, consultant?.name ?? "Team Company A");
  const now = new Date();
  const reference = newReference();
  const ack = ackTemplate(args.name, reference);
  // Instant acknowledgement from a fixed template: email if we have one, otherwise WhatsApp when it arrived there.
  const ackChannel: "EMAIL" | "WHATSAPP" | null = args.email ? "EMAIL" : args.phone && args.source === "WHATSAPP" ? "WHATSAPP" : null;

  const data: Prisma.EnquiryCreateInput = {
    reference,
    name: args.name,
    email: args.email,
    phone: args.phone,
    message: args.message,
    source: args.source,
    status: consultant ? "ASSIGNED" : "NEW",
    ...(pkg ? { package: { connect: { id: pkg.id } } } : {}),
    ...(consultant ? { assignee: { connect: { id: consultant.id } } } : {}),
    ...fieldsToColumns(fields),
    extractedBy: by,
    suggestions: JSON.stringify(suggestions),
    draftReply: draft,
    consentContact: args.consentContact,
    consentWhatsapp: args.consentWhatsapp,
    consentAt: args.consentContact ? now : null,
    consentText: args.consentText + ` [v${PRIVACY_VERSION}]`,
    dueAt: computeDueAt(now),
    ackSentAt: ackChannel ? now : null,
    replies: ackChannel
      ? { create: { kind: "ACK", channel: ackChannel, subject: ack.subject, body: ack.body, authorName: "Auto-reply", delivery: "MOCK_SENT" } }
      : undefined,
  };
  const created = await db.enquiry.create({ data });
  if (ackChannel) await deliver({ channel: ackChannel, to: ackChannel === "EMAIL" ? args.email : args.phone, subject: ack.subject, body: ack.body });
  await logActivity(args.actor ?? null, "enquiry.created", "Enquiry", created.id, `${reference} via ${args.source}${consultant ? ` → ${consultant.name}` : " (unassigned)"}`);
  return { id: created.id, reference };
}
