import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { parseJson, type HotelStay, type ItineraryDay, type PriceRow } from "./json";
import { slugify, parseDateInput } from "./format";
import { ApiError } from "./api";
import { packageSchema, type PackageInput } from "./schemas";
import type { SuggestPkg } from "./extract";

type Actor = { id: string; name: string };

/** Packages visible to the public: published, or scheduled and due. */
export function publicWhere(now = new Date()): Prisma.PackageWhereInput {
  return { OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", publishAt: { lte: now } }] };
}
export function publicBlogWhere(now = new Date()): Prisma.BlogPostWhereInput {
  return { OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", publishAt: { lte: now } }] };
}

type DbPackage = Prisma.PackageGetPayload<{ include: { prices: true } }>;

export type PackageView = {
  id: string; code: string; slug: string; title: string; region: string; summary: string;
  durationDays: number; hotelCategory: string; coverImage: string; gallery: string[];
  itinerary: ItineraryDay[]; inclusions: string[]; exclusions: string[]; hotels: HotelStay[]; themes: string[];
  mapLat: number | null; mapLng: number | null; mapLabel: string;
  status: string; publishAt: Date | null; seoTitle: string; seoDescription: string; version: number; updatedAt: Date;
  prices: (PriceRow & { id: string })[];
};

export function toView(p: DbPackage): PackageView {
  return {
    id: p.id, code: p.code, slug: p.slug, title: p.title, region: p.region, summary: p.summary,
    durationDays: p.durationDays, hotelCategory: p.hotelCategory, coverImage: p.coverImage,
    gallery: parseJson<string[]>(p.gallery, []),
    itinerary: parseJson<ItineraryDay[]>(p.itinerary, []),
    inclusions: parseJson<string[]>(p.inclusions, []),
    exclusions: parseJson<string[]>(p.exclusions, []),
    hotels: parseJson<HotelStay[]>(p.hotels, []),
    themes: parseJson<string[]>(p.themes, []),
    mapLat: p.mapLat, mapLng: p.mapLng, mapLabel: p.mapLabel,
    status: p.status, publishAt: p.publishAt, seoTitle: p.seoTitle, seoDescription: p.seoDescription,
    version: p.version, updatedAt: p.updatedAt,
    prices: [...p.prices].sort((a, b) => a.sortOrder - b.sortOrder).map((r) => ({
      id: r.id, season: r.season, monthFrom: r.monthFrom, monthTo: r.monthTo, pricePerPerson: r.pricePerPerson, gstPercent: r.gstPercent,
    })),
  };
}

export async function listPublished(): Promise<PackageView[]> {
  const rows = await db.package.findMany({ where: publicWhere(), include: { prices: true }, orderBy: [{ region: "asc" }, { title: "asc" }] });
  return rows.map(toView);
}

export async function getPublishedBySlug(slug: string): Promise<PackageView | null> {
  const p = await db.package.findFirst({ where: { slug, ...publicWhere() }, include: { prices: true } });
  return p ? toView(p) : null;
}

export async function getPackageById(id: string): Promise<PackageView | null> {
  const p = await db.package.findUnique({ where: { id }, include: { prices: true } });
  return p ? toView(p) : null;
}

export function toSuggestPkg(p: PackageView): SuggestPkg {
  return {
    id: p.id, code: p.code, slug: p.slug, title: p.title, region: p.region, summary: p.summary,
    durationDays: p.durationDays, hotelCategory: p.hotelCategory, themes: p.themes.map((t) => t.toLowerCase()),
    text: [...p.inclusions, ...p.hotels.map((h) => `${h.name} ${h.city}`), ...p.itinerary.map((d) => d.title)].join(" ").toLowerCase(),
    prices: p.prices,
  };
}

export const regionSlug = (region: string) => slugify(region);

// --------------------------------------------------------------- write side

export type Snapshot = Omit<PackageInput, "note" | "baseVersion" | "slug"> & { slug: string; version: number };

function inputFromView(p: PackageView): PackageInput {
  return packageSchema.parse({
    code: p.code, title: p.title, slug: p.slug, region: p.region, summary: p.summary, durationDays: p.durationDays,
    hotelCategory: p.hotelCategory, coverImage: p.coverImage, gallery: p.gallery,
    itinerary: p.itinerary.map((d) => ({ title: d.title, description: d.description, meals: d.meals })),
    inclusions: p.inclusions, exclusions: p.exclusions, hotels: p.hotels, themes: p.themes,
    mapLat: p.mapLat, mapLng: p.mapLng, mapLabel: p.mapLabel, status: p.status, publishAt: p.publishAt?.toISOString() ?? null,
    seoTitle: p.seoTitle, seoDescription: p.seoDescription,
    prices: p.prices.map((r) => ({ season: r.season, monthFrom: r.monthFrom, monthTo: r.monthTo, pricePerPerson: r.pricePerPerson, gstPercent: r.gstPercent })),
  });
}

function scalarData(input: PackageInput, slug: string) {
  return {
    code: input.code,
    slug,
    title: input.title,
    region: input.region,
    summary: input.summary,
    durationDays: input.durationDays,
    hotelCategory: input.hotelCategory,
    coverImage: input.coverImage,
    gallery: JSON.stringify(input.gallery),
    itinerary: JSON.stringify(input.itinerary.map((d, i) => ({ day: i + 1, title: d.title, description: d.description, meals: d.meals }))),
    inclusions: JSON.stringify(input.inclusions),
    exclusions: JSON.stringify(input.exclusions),
    hotels: JSON.stringify(input.hotels),
    themes: JSON.stringify(input.themes.map((t) => t.toLowerCase())),
    mapLat: input.mapLat,
    mapLng: input.mapLng,
    mapLabel: input.mapLabel,
    status: input.status,
    publishAt: input.status === "SCHEDULED" ? parseDateInput(input.publishAt) ?? (input.publishAt ? new Date(input.publishAt) : null) : null,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
}

async function uniqueSlug(tx: Prisma.TransactionClient, wanted: string, ignoreId?: string): Promise<string> {
  const base = slugify(wanted) || "package";
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? base : `${base}-${i + 1}`;
    const hit = await tx.package.findUnique({ where: { slug: candidate } });
    if (!hit || hit.id === ignoreId) return candidate;
  }
  return `${base}-${Date.now()}`;
}

async function assertCodeFree(tx: Prisma.TransactionClient, code: string, ignoreId?: string) {
  const hit = await tx.package.findUnique({ where: { code } });
  if (hit && hit.id !== ignoreId) throw new ApiError(409, `Package code ${code} is already used by “${hit.title}”.`);
}

function snapshotOf(input: PackageInput, slug: string, version: number): string {
  const { note: _n, baseVersion: _b, ...rest } = input;
  void _n; void _b;
  return JSON.stringify({ ...rest, slug, version });
}

export async function createPackage(input: PackageInput, actor: Actor): Promise<string> {
  return db.$transaction(async (tx) => {
    await assertCodeFree(tx, input.code);
    const slug = await uniqueSlug(tx, input.slug || input.title);
    const created = await tx.package.create({
      data: { ...scalarData(input, slug), version: 1, prices: { create: input.prices.map((r, i) => ({ ...r, sortOrder: i })) } },
    });
    await tx.packageVersion.create({
      data: { packageId: created.id, version: 1, snapshot: snapshotOf(input, slug, 1), note: input.note || "Created", authorName: actor.name },
    });
    return created.id;
  });
}

export async function updatePackage(id: string, input: PackageInput, actor: Actor): Promise<{ version: number; slug: string }> {
  return db.$transaction(async (tx) => {
    const current = await tx.package.findUnique({ where: { id } });
    if (!current) throw new ApiError(404, "Package not found.");
    if (input.baseVersion !== undefined && input.baseVersion !== current.version) {
      throw new ApiError(409, `Someone else saved this package (version ${current.version}) while you were editing. Reload the page to see their changes.`);
    }
    await assertCodeFree(tx, input.code, id);
    const slug = await uniqueSlug(tx, input.slug || current.slug, id);
    const version = current.version + 1;
    await tx.seasonalPrice.deleteMany({ where: { packageId: id } });
    await tx.package.update({
      where: { id },
      data: { ...scalarData(input, slug), version, prices: { create: input.prices.map((r, i) => ({ ...r, sortOrder: i })) } },
    });
    await tx.packageVersion.create({
      data: { packageId: id, version, snapshot: snapshotOf(input, slug, version), note: input.note || "Edited", authorName: actor.name },
    });
    return { version, slug };
  });
}

export async function duplicatePackage(id: string, actor: Actor): Promise<string> {
  const src = await getPackageById(id);
  if (!src) throw new ApiError(404, "Package not found.");
  const base = inputFromView(src);
  return db.$transaction(async (tx) => {
    let code = `${src.code}-COPY`;
    for (let i = 2; await tx.package.findUnique({ where: { code } }); i++) code = `${src.code}-COPY${i}`;
    const input: PackageInput = { ...base, code, title: `${src.title} (copy)`, status: "DRAFT", publishAt: null, note: `Duplicated from ${src.code}` };
    const slug = await uniqueSlug(tx, input.title);
    const created = await tx.package.create({
      data: { ...scalarData(input, slug), version: 1, prices: { create: input.prices.map((r, i) => ({ ...r, sortOrder: i })) } },
    });
    await tx.packageVersion.create({ data: { packageId: created.id, version: 1, snapshot: snapshotOf(input, slug, 1), note: input.note, authorName: actor.name } });
    return created.id;
  });
}

export async function restoreVersion(id: string, version: number, actor: Actor): Promise<{ version: number }> {
  const v = await db.packageVersion.findUnique({ where: { packageId_version: { packageId: id, version } } });
  if (!v) throw new ApiError(404, "That version no longer exists.");
  const snap = parseJson<Record<string, unknown>>(v.snapshot, {});
  // A restored package comes back as a draft so nothing goes live by accident.
  const input = packageSchema.parse({ ...snap, status: "DRAFT", publishAt: null, note: `Restored from version ${version}`, baseVersion: undefined });
  const out = await updatePackage(id, input, actor);
  return { version: out.version };
}
