import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { entryStatus } from "./schema";
import { emitIfConnected } from "./tgc";
import {
  COLLECTIONS,
  isCollectionKey,
  isMediaReference,
  MEDIA_PREFIX,
  searchableText,
  SLUG_PATTERN,
  slugify,
  validateEntryData,
  type CollectionDef,
  type CollectionKey,
  type FieldDef,
} from "./collections";
import {
  adminIdentity,
  getCmsSettings,
  LOCK_TTL_MS,
  logActivity,
  randomToken,
  scheduleRevalidate,
  type AdminIdentity,
} from "./lib";
import {
  entrySearchDocument,
  rankSearchResults,
  searchExcerpt,
  seedSearchDocuments,
  SEARCHABLE_COLLECTIONS,
  toSearchPlainText,
  type SiteSearchDocument,
} from "./search";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function collectionDef(collection: string): CollectionDef {
  if (!isCollectionKey(collection)) throw new Error("Unknown content type.");
  return COLLECTIONS[collection];
}

function cleanString(value: unknown, max: number) {
  return typeof value === "string" ? value.replace(/\u0000/g, "").trim().slice(0, max) : undefined;
}

function maxFor(field: FieldDef) {
  if (field.max) return field.max;
  if (field.type === "richtext") return 40000;
  if (field.type === "textarea") return 20000;
  return 2000;
}

/** Coerces editor input to the shapes each field expects, dropping unknown keys. */
function normaliseFields(fields: FieldDef[], raw: Record<string, unknown>): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const field of fields) {
    const value = raw[field.key];
    if (value === undefined || value === null) continue;
    switch (field.type) {
      case "number": {
        const number = typeof value === "number" ? value : Number(value);
        if (value !== "" && Number.isFinite(number)) data[field.key] = number;
        break;
      }
      case "datetime": {
        const number = typeof value === "number" ? value : Date.parse(String(value));
        if (value !== "" && Number.isFinite(number)) data[field.key] = number;
        break;
      }
      case "boolean":
        data[field.key] = value === true;
        break;
      case "list":
      case "tags":
      case "references": {
        if (!Array.isArray(value)) break;
        const items = value
          .map((item) => cleanString(item, field.type === "list" ? 300 : 120))
          .filter((item): item is string => Boolean(item));
        data[field.key] = field.type === "list" ? items : [...new Set(items)];
        break;
      }
      case "gallery": {
        if (!Array.isArray(value)) break;
        data[field.key] = value
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
          .map((item) => ({
            image: cleanString(item.image, 300) ?? "",
            caption: cleanString(item.caption, 300) || undefined,
            credit: cleanString(item.credit, 120) || undefined,
            alt: cleanString(item.alt, 240) || undefined,
          }))
          .filter((item) => item.image);
        break;
      }
      case "repeater": {
        if (!Array.isArray(value) || !field.fields) break;
        data[field.key] = value
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
          .map((item) => normaliseFields(field.fields!, item))
          .filter((item) => Object.keys(item).length > 0);
        break;
      }
      case "url": {
        const href = cleanString(value, 1000);
        if (href) data[field.key] = href;
        break;
      }
      case "email": {
        const email = cleanString(value, 254)?.toLowerCase();
        if (email) data[field.key] = email;
        break;
      }
      default: {
        const text = cleanString(value, maxFor(field) + 1);
        if (text) data[field.key] = text;
      }
    }
  }
  return data;
}

function isLive(entry: Doc<"entries">) {
  return entry.status === "Published" && !entry.deletedAt;
}

function sortEntries(def: CollectionDef, entries: Doc<"entries">[]) {
  const sorted = [...entries];
  if (def.sortBy === "order") return sorted.sort((a, b) => a.order - b.order);
  const { field, direction } = def.sortBy;
  const factor = direction === "asc" ? 1 : -1;
  return sorted.sort((a, b) => {
    const left = (a.data as Record<string, unknown>)?.[field] as string | number | undefined | null;
    const right = (b.data as Record<string, unknown>)?.[field] as string | number | undefined | null;
    if (left === right) return a.order - b.order;
    if (left === undefined || left === null || left === "") return 1;
    if (right === undefined || right === null || right === "") return -1;
    return (left > right ? 1 : -1) * factor;
  });
}

async function nextOrder(ctx: MutationCtx, collection: string) {
  const last = await ctx.db
    .query("entries")
    .withIndex("by_collection_order", (q) => q.eq("collection", collection))
    .order("desc")
    .first();
  return (last?.order ?? 0) + 1;
}

async function saveEntryRevision(ctx: MutationCtx, entry: Doc<"entries">, savedBy: string) {
  await ctx.db.insert("entryRevisions", {
    entryId: entry._id,
    title: entry.title,
    slug: entry.slug,
    status: entry.status,
    data: entry.data,
    savedAt: Date.now(),
    savedBy,
  });
  const history = await ctx.db
    .query("entryRevisions")
    .withIndex("by_entry", (q) => q.eq("entryId", entry._id))
    .order("desc")
    .take(30);
  for (const old of history.slice(20)) await ctx.db.delete(old._id);
}

function revalidateTagsFor(entry: { collection: string; slug: string }, previousSlug?: string) {
  const tags = [`collection:${entry.collection}`, `entry:${entry.collection}:${entry.slug}`];
  if (previousSlug && previousSlug !== entry.slug) tags.push(`entry:${entry.collection}:${previousSlug}`);
  // Collections shown inside other pages.
  if (["testimonials", "speakers", "galleries", "downloads", "team"].includes(entry.collection)) tags.push("collection:*");
  return tags;
}

async function cancelJobs(ctx: MutationCtx, entry: Doc<"entries">) {
  for (const job of [entry.scheduledJob, entry.unpublishJob]) {
    if (!job) continue;
    const scheduled = await ctx.db.system.get(job);
    if (scheduled && scheduled.state.kind === "pending") await ctx.scheduler.cancel(job);
  }
}

/** Arranges the publish and unpublish jobs for an entry's current dates. */
async function syncSchedule(ctx: MutationCtx, entryId: Id<"entries">) {
  const entry = await ctx.db.get(entryId);
  if (!entry) return;
  await cancelJobs(ctx, entry);
  const now = Date.now();
  let scheduledJob: Id<"_scheduled_functions"> | undefined;
  let unpublishJob: Id<"_scheduled_functions"> | undefined;
  if (entry.status === "Scheduled" && entry.publishAt) {
    scheduledJob = await ctx.scheduler.runAt(Math.max(entry.publishAt, now), internal.content.applySchedule, { id: entryId, action: "publish" });
  }
  if ((entry.status === "Published" || entry.status === "Scheduled") && entry.unpublishAt && entry.unpublishAt > now) {
    unpublishJob = await ctx.scheduler.runAt(entry.unpublishAt, internal.content.applySchedule, { id: entryId, action: "unpublish" });
  }
  await ctx.db.patch(entryId, { scheduledJob, unpublishJob });
}

function assertCanPublish(identity: AdminIdentity, requireApproval: boolean) {
  if (requireApproval && identity.role !== "Owner") {
    throw new Error("Publishing needs an Owner's approval. Submit it for review instead.");
  }
}

/* ------------------------------------------------------------------ */
/* Media and reference resolution for public pages                    */
/* ------------------------------------------------------------------ */

export type ResolvedMedia = {
  url: string;
  alt?: string;
  name?: string;
  mimeType?: string;
  size?: number;
  width?: number;
  height?: number;
  focalX?: number;
  focalY?: number;
};

function collectMediaRefs(value: unknown, into: Set<string>) {
  if (isMediaReference(value)) into.add(value);
  else if (Array.isArray(value)) for (const item of value) collectMediaRefs(item, into);
  else if (value && typeof value === "object") for (const item of Object.values(value)) collectMediaRefs(item, into);
}

async function resolveMedia(ctx: QueryCtx, refs: Set<string>) {
  const media: Record<string, ResolvedMedia> = {};
  for (const ref of refs) {
    const storageId = ref.slice(MEDIA_PREFIX.length) as Id<"_storage">;
    try {
      const url = await ctx.storage.getUrl(storageId);
      if (!url) continue;
      const asset = await ctx.db
        .query("mediaAssets")
        .withIndex("by_storage_id", (q) => q.eq("storageId", storageId))
        .first();
      media[ref] = {
        url,
        alt: asset?.altText,
        name: asset?.name,
        mimeType: asset?.mimeType,
        size: asset?.size,
        width: asset?.width,
        height: asset?.height,
        focalX: asset?.focalX,
        focalY: asset?.focalY,
      };
    } catch {
      // A malformed or deleted reference simply renders without its media.
    }
  }
  return media;
}

export type PublicEntry = {
  id: string;
  collection: string;
  slug: string;
  title: string;
  order: number;
  publishedAt?: number;
  updatedAt: number;
  data: Record<string, unknown>;
};

function toPublic(entry: Doc<"entries">, data?: Record<string, unknown>, title?: string): PublicEntry {
  return {
    id: entry._id,
    collection: entry.collection,
    slug: entry.slug,
    title: title ?? entry.title,
    order: entry.order,
    publishedAt: entry.publishedAt,
    updatedAt: entry.updatedAt,
    data: (data ?? entry.data) as Record<string, unknown>,
  };
}

/** Resolves the media and referenced entries a set of entries needs to render. */
async function bundle(ctx: QueryCtx, items: PublicEntry[], { includeUnpublishedRefs = false } = {}) {
  const refs: Record<string, PublicEntry> = {};
  const mediaRefs = new Set<string>();
  for (const item of items) {
    collectMediaRefs(item.data, mediaRefs);
    if (!isCollectionKey(item.collection)) continue;
    for (const field of COLLECTIONS[item.collection].fields) {
      if (field.type !== "reference" && field.type !== "references") continue;
      const value = item.data[field.key];
      const ids = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
      for (const id of ids) {
        if (typeof id !== "string" || refs[id]) continue;
        const normalised = ctx.db.normalizeId("entries", id);
        const referenced = normalised ? await ctx.db.get(normalised) : null;
        if (!referenced || referenced.deletedAt) continue;
        if (!includeUnpublishedRefs && referenced.status !== "Published") continue;
        refs[id] = toPublic(referenced);
        collectMediaRefs(referenced.data, mediaRefs);
      }
    }
  }
  return { refs, media: await resolveMedia(ctx, mediaRefs) };
}

async function isSeeded(ctx: QueryCtx, collection: string) {
  const state = await ctx.db
    .query("collectionState")
    .withIndex("by_collection", (q) => q.eq("collection", collection))
    .first();
  if (state) return true;
  const any = await ctx.db
    .query("entries")
    .withIndex("by_collection_order", (q) => q.eq("collection", collection))
    .first();
  return Boolean(any);
}

/** Seeds marked addedLater that a seeded collection has not received yet. */
async function pendingLateSeeds(ctx: QueryCtx, def: CollectionDef) {
  const late = def.seeds.filter((seed) => seed.addedLater);
  if (!late.length) return [];
  const state = await ctx.db
    .query("collectionState")
    .withIndex("by_collection", (q) => q.eq("collection", def.key))
    .first();
  const applied = new Set(state?.lateSeeds ?? []);
  const pending = [];
  for (const seed of late) {
    if (applied.has(seed.slug)) continue;
    const existing = await ctx.db
      .query("entries")
      .withIndex("by_collection_slug", (q) => q.eq("collection", def.key).eq("slug", seed.slug))
      .first();
    if (!existing) pending.push(seed);
  }
  return pending;
}

function seedToPublic(def: CollectionDef, seed: CollectionDef["seeds"][number]): PublicEntry {
  return {
    id: `seed:${def.key}:${seed.slug}`,
    collection: def.key,
    slug: seed.slug,
    title: seed.title,
    order: def.seeds.indexOf(seed) + 1,
    updatedAt: 0,
    data: seed.data,
  };
}

/* ------------------------------------------------------------------ */
/* Public queries                                                      */
/* ------------------------------------------------------------------ */

export const publicList = query({
  args: { collection: v.string() },
  handler: async (ctx, { collection }) => {
    const def = collectionDef(collection);
    const seeded = await isSeeded(ctx, collection);
    const entries = await ctx.db
      .query("entries")
      .withIndex("by_collection_status", (q) => q.eq("collection", collection).eq("status", "Published"))
      .collect();
    const items = sortEntries(def, entries.filter(isLive)).map((entry) => toPublic(entry));
    // New built-in items show on the site until the CMS imports them.
    if (seeded) for (const seed of await pendingLateSeeds(ctx, def)) items.push(seedToPublic(def, seed));
    return { seeded, items, ...(await bundle(ctx, items)) };
  },
});

export const publicGet = query({
  args: { collection: v.string(), slug: v.string() },
  handler: async (ctx, { collection, slug }) => {
    const def = collectionDef(collection);
    const seeded = await isSeeded(ctx, collection);
    const entry = await ctx.db
      .query("entries")
      .withIndex("by_collection_slug", (q) => q.eq("collection", collection).eq("slug", slug))
      .first();
    if (!entry && seeded) {
      const late = (await pendingLateSeeds(ctx, def)).find((seed) => seed.slug === slug);
      if (late) return { seeded, item: seedToPublic(def, late), refs: {}, media: {} };
    }
    if (!entry || !isLive(entry)) return { seeded, item: null, refs: {}, media: {} };
    const item = toPublic(entry);
    return { seeded, item, ...(await bundle(ctx, [item])) };
  },
});

/** Public site search across published collections and published pages. */
export const search = query({
  args: { query: v.string() },
  handler: async (ctx, { query }) => {
    const trimmed = query.trim().slice(0, 100);
    if (trimmed.length < 2) return { query: trimmed, results: [] };

    const docs: SiteSearchDocument[] = [];
    for (const key of SEARCHABLE_COLLECTIONS) {
      const def = COLLECTIONS[key];
      const seeded = await isSeeded(ctx, key);
      if (!seeded) {
        // Matches the public pages: built-in items show until the collection is imported.
        docs.push(...seedSearchDocuments(key));
        continue;
      }
      const entries = await ctx.db
        .query("entries")
        .withIndex("by_collection_status", (q) => q.eq("collection", key).eq("status", "Published"))
        .collect();
      for (const entry of entries.filter(isLive)) {
        docs.push(entrySearchDocument(key, entry._id, entry.slug, entry.title, entry.data as Record<string, unknown>));
      }
      for (const seed of await pendingLateSeeds(ctx, def)) {
        docs.push(entrySearchDocument(key, `seed:${key}:${seed.slug}`, seed.slug, seed.title, seed.data));
      }
    }

    const seen = new Set(docs.map((doc) => doc.href));
    const skipSlugs = new Set(["thank-you", "search", "signatures"]);
    for (const record of await ctx.db.query("cmsRecords").collect()) {
      if (record.status !== "Published" || record.deletedAt || record.content.hideFromSearch) continue;
      const slug = (record.slug ?? "").replace(/^\/+/, "");
      if (skipSlugs.has(slug)) continue;
      const href = !slug || slug === "home" ? "/" : `/${slug}`;
      if (seen.has(href)) continue;
      const content = record.content;
      const text = [
        record.title,
        record.summary,
        content.title,
        content.lead,
        content.body,
        ...(content.heroProofPoints ?? []),
      ]
        .filter(Boolean)
        .join(" ");
      const title = toSearchPlainText(record.title) || record.title;
      docs.push({
        id: `page:${record.recordId}`,
        title,
        description: searchExcerpt(content.lead || record.summary || content.body || ""),
        href,
        type: "Page",
        text: `${title} ${text}`.toLowerCase(),
      });
      seen.add(href);
    }

    return { query: trimmed, results: rankSearchResults(trimmed, docs) };
  },
});

/** A draft shared through a private preview link. */
export const previewGet = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    if (token.length < 32) return null;
    const entry = await ctx.db
      .query("entries")
      .withIndex("by_preview_token", (q) => q.eq("previewToken", token))
      .first();
    if (!entry || entry.deletedAt) return null;
    const item = entry.pending
      ? toPublic(entry, entry.pending.data as Record<string, unknown>, entry.pending.title)
      : toPublic(entry);
    return { item, status: entry.status, hasPending: Boolean(entry.pending), ...(await bundle(ctx, [item], { includeUnpublishedRefs: true })) };
  },
});

/* ------------------------------------------------------------------ */
/* CMS queries                                                         */
/* ------------------------------------------------------------------ */

export const overview = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const entries = await ctx.db.query("entries").collect();
    const states = await ctx.db.query("collectionState").collect();
    const counts: Record<string, { total: number; published: number; drafts: number; review: number; scheduled: number; pending: number }> = {};
    for (const key of Object.keys(COLLECTIONS)) counts[key] = { total: 0, published: 0, drafts: 0, review: 0, scheduled: 0, pending: 0 };
    const review: { id: string; collection: string; title: string; updatedAt: number; updatedBy: string; kind: "Review" | "Changes" }[] = [];
    const upcoming: { id: string; collection: string; title: string; at: number; kind: "publish" | "unpublish" }[] = [];
    for (const entry of entries) {
      if (entry.deletedAt || !counts[entry.collection]) continue;
      const count = counts[entry.collection];
      count.total += 1;
      if (entry.status === "Published") count.published += 1;
      if (entry.status === "Draft") count.drafts += 1;
      if (entry.status === "Review") count.review += 1;
      if (entry.status === "Scheduled") count.scheduled += 1;
      if (entry.pending) count.pending += 1;
      if (entry.status === "Review") review.push({ id: entry._id, collection: entry.collection, title: entry.title, updatedAt: entry.updatedAt, updatedBy: entry.updatedBy, kind: "Review" });
      if (entry.pending) review.push({ id: entry._id, collection: entry.collection, title: entry.pending.title, updatedAt: entry.pending.submittedAt, updatedBy: entry.pending.submittedBy, kind: "Changes" });
      if (entry.status === "Scheduled" && entry.publishAt) upcoming.push({ id: entry._id, collection: entry.collection, title: entry.title, at: entry.publishAt, kind: "publish" });
      if (entry.unpublishAt && entry.unpublishAt > Date.now() && (entry.status === "Published" || entry.status === "Scheduled")) upcoming.push({ id: entry._id, collection: entry.collection, title: entry.title, at: entry.unpublishAt, kind: "unpublish" });
    }
    return {
      counts,
      seeded: states.map((state) => state.collection),
      review: review.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 20),
      upcoming: upcoming.sort((a, b) => a.at - b.at).slice(0, 20),
    };
  },
});

/** CMS-wide search: entries, pages, media and enquiries that match the words. */
export const adminSearch = query({
  args: { query: v.string() },
  handler: async (ctx, { query: raw }) => {
    await adminIdentity(ctx);
    const needle = raw.trim().toLowerCase().slice(0, 80);
    if (needle.length < 2) return [];
    const has = (...parts: unknown[]) => parts.some((part) => typeof part === "string" && part.toLowerCase().includes(needle));
    const results: { kind: string; title: string; subtitle: string; section: string; itemId: string | null }[] = [];
    const entries = await ctx.db.query("entries").collect();
    for (const entry of entries) {
      if (entry.deletedAt || !has(entry.title, entry.slug)) continue;
      const def = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection] : null;
      results.push({ kind: "entry", title: entry.title, subtitle: `${def?.singular ?? entry.collection} · ${entry.status}`, section: entry.collection, itemId: entry._id });
      if (results.length >= 25) break;
    }
    if (results.length < 25) {
      const pages = await ctx.db.query("cmsRecords").collect();
      for (const page of pages) {
        if (page.deletedAt || !has(page.title, page.slug, page.recordId)) continue;
        results.push({ kind: "page", title: page.title, subtitle: `Page · ${page.status}`, section: "pages", itemId: page.recordId });
        if (results.length >= 25) break;
      }
    }
    if (results.length < 25) {
      const media = await ctx.db.query("mediaAssets").withIndex("by_created_at").order("desc").take(1000);
      for (const asset of media) {
        if (asset.deletedAt || !has(asset.name, asset.altText, asset.folder)) continue;
        results.push({ kind: "media", title: asset.name, subtitle: `Media · ${asset.kind}${asset.folder ? ` · ${asset.folder}` : ""}`, section: "media", itemId: null });
        if (results.length >= 25) break;
      }
    }
    if (results.length < 25) {
      const enquiries = await ctx.db.query("enquiries").withIndex("by_created_at").order("desc").take(500);
      for (const row of enquiries) {
        if (!has(row.name, row.email, row.organisation)) continue;
        const application = row.kind === "application";
        results.push({ kind: application ? "application" : "enquiry", title: row.name, subtitle: `${row.email}${row.organisation ? ` · ${row.organisation}` : ""}`, section: application ? "applications" : "enquiries", itemId: row._id });
        if (results.length >= 25) break;
      }
    }
    return results;
  },
});

/* ------------------------------------------------------------------ */
/* Site checks: links, images, SEO and placeholder text                 */
/* ------------------------------------------------------------------ */

const STATIC_SITE_PATHS = new Set([
  "/", "/accessibility", "/capability-statement", "/complaints", "/confirm-subscription", "/contact",
  "/events", "/events/cancel", "/experiences", "/faqs", "/gallery", "/insights", "/media-kit",
  "/our-story", "/our-team", "/partnerships", "/platforms", "/press", "/privacy-policy", "/resources",
  "/rules-of-engagement", "/search", "/signatures", "/sign-in", "/sponsorship-prospectus", "/start-a-project",
  "/terms-and-conditions", "/thank-you", "/unsubscribe", "/what-we-do", "/work-with-us", "/your-data",
]);

function collectStrings(value: unknown, out: string[], depth = 0) {
  if (depth > 10) return;
  if (typeof value === "string") {
    out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out, depth + 1);
    return;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectStrings(item, out, depth + 1);
  }
}

type ContentIssue = { entryId: string | null; collection: string; where: string; kind: "link" | "image"; value: string; message: string };

/** Finds internal links with no matching page on the site, and image references with no file. */
async function checkContentIssues(ctx: QueryCtx): Promise<ContentIssue[]> {
  const entries = (await ctx.db.query("entries").collect()).filter((entry) => !entry.deletedAt);
  const records = (await ctx.db.query("cmsRecords").collect()).filter((record) => !record.deletedAt);
  const assets = await ctx.db.query("mediaAssets").collect();
  const activeMedia = new Set(assets.filter((asset) => !asset.deletedAt).map((asset) => asset.storageId));

  const slugsByBase = new Map<string, Set<string>>();
  for (const entry of entries) {
    const def = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection] : null;
    if (!def?.routeBase) continue;
    const set = slugsByBase.get(def.routeBase) ?? new Set<string>();
    set.add(entry.slug);
    slugsByBase.set(def.routeBase, set);
  }
  const pagePaths = new Set<string>(["/"]);
  for (const record of records) {
    const slug = (record.slug ?? "").replace(/^\/+/, "").replace(/\/+$/, "");
    pagePaths.add(!slug || slug === "home" ? "/" : `/${slug}`);
  }
  const isValidLink = (raw: string) => {
    const path = raw.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
    if (STATIC_SITE_PATHS.has(path) || pagePaths.has(path)) return true;
    for (const [base, slugs] of slugsByBase) {
      if (path.startsWith(`${base}/`)) {
        const slug = path.slice(base.length + 1);
        if (!slug.includes("/") && slugs.has(slug)) return true;
      }
    }
    return false;
  };

  const issues: ContentIssue[] = [];
  const seen = new Set<string>();
  const scan = (value: unknown, entryId: string | null, collection: string, where: string) => {
    const strings: string[] = [];
    collectStrings(value, strings);
    for (const text of strings) {
      const trimmed: string = text.trim();
      const isMedia = isMediaReference(trimmed);
      if (isMedia) {
        const storageId = trimmed.slice(MEDIA_PREFIX.length);
        if (!activeMedia.has(storageId as Id<"_storage">)) {
          const key = `${where}|image|${trimmed}`;
          if (!seen.has(key)) {
            seen.add(key);
            issues.push({ entryId, collection, where, kind: "image", value: trimmed, message: "The image was deleted or is missing." });
          }
        }
        continue;
      }
      const candidate: string = text.trim();
      if (!candidate.startsWith("/") || candidate.startsWith("//") || /\s/.test(candidate) || candidate.length > 300) continue;
      if (candidate.startsWith("/api/") || candidate.startsWith("/admin") || candidate.startsWith("/preview/") || candidate.startsWith("/resources/download/")) continue;
      if (/[{}$<>[\]]/.test(candidate)) continue;
      if (isValidLink(candidate)) continue;
      const key = `${where}|link|${candidate}`;
      if (!seen.has(key)) {
        seen.add(key);
        issues.push({ entryId, collection, where, kind: "link", value: candidate, message: "No page on the site uses this address." });
      }
    }
  };

  for (const entry of entries) {
    const def = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection] : null;
    const label = `${def?.singular ?? entry.collection}: ${entry.title}`;
    scan(entry.data, entry._id, entry.collection, label);
    if (entry.pending) scan(entry.pending.data, entry._id, entry.collection, `${label} (submitted changes)`);
  }
  for (const record of records) scan(record.content, null, "pages", `Page: ${record.title}`);
  return issues;
}

/** Broken links and missing images in every item and page, used by the editor and the overview checks. */
export const linkIssues = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await checkContentIssues(ctx);
  },
});

const PLACEHOLDER_PATTERN = /lorem ipsum|\btbd\b|to be confirmed|\btodo\b|\[insert[^\]]*\]|placeholder text|\bxxx\b/i;

/** Content checks for the overview: drafts, missing SEO, images without alt text, events without dates, placeholder text and broken links. */
export const siteChecks = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const entries = (await ctx.db.query("entries").collect()).filter((entry) => !entry.deletedAt);
    const records = (await ctx.db.query("cmsRecords").collect()).filter((record) => !record.deletedAt);
    const assets = (await ctx.db.query("mediaAssets").collect()).filter((asset) => !asset.deletedAt);
    type CheckItem = { collection: string; id: string | null; title: string; detail: string };
    const drafts: CheckItem[] = [];
    const missingSeo: CheckItem[] = [];
    const missingEventDates: CheckItem[] = [];
    const placeholders: CheckItem[] = [];

    const findPlaceholder = (texts: string[]) => texts.map((text) => text.match(PLACEHOLDER_PATTERN)?.[0]).find(Boolean);

    for (const entry of entries) {
      const def = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection] : null;
      if (entry.status === "Draft" || entry.status === "Review") {
        drafts.push({ collection: entry.collection, id: entry._id, title: entry.title, detail: entry.status === "Review" ? "Waiting for review" : "Draft" });
      }
      const data = entry.data as Record<string, unknown>;
      const hasSeoFields = Boolean(def?.fields.some((field) => field.key === "seoTitle" || field.key === "seoDescription"));
      if ((entry.status === "Published" || entry.status === "Scheduled") && hasSeoFields) {
        const missing: string[] = [];
        if (!(typeof data.seoTitle === "string" && data.seoTitle.trim())) missing.push("search title");
        if (!(typeof data.seoDescription === "string" && data.seoDescription.trim())) missing.push("search description");
        if (missing.length) missingSeo.push({ collection: entry.collection, id: entry._id, title: entry.title, detail: `No ${missing.join(" or ")}` });
      }
      if (entry.collection === "events" && (entry.status === "Published" || entry.status === "Scheduled") && typeof data.startsAt !== "number") {
        missingEventDates.push({ collection: entry.collection, id: entry._id, title: entry.title, detail: "Live event has no start date" });
      }
      const strings = [entry.title];
      collectStrings(entry.data, strings);
      const hit = findPlaceholder(strings);
      if (hit) placeholders.push({ collection: entry.collection, id: entry._id, title: entry.title, detail: `Possible placeholder text: “${hit.slice(0, 40)}”` });
    }
    for (const record of records) {
      if (record.status === "Published" && (!record.content.seoTitle || !record.content.seoDescription)) {
        const missing = [!record.content.seoTitle ? "search title" : "", !record.content.seoDescription ? "search description" : ""].filter(Boolean).join(" or ");
        missingSeo.push({ collection: "pages", id: record.recordId, title: record.title, detail: `No ${missing}` });
      }
      const strings = [record.title, record.summary ?? "", record.content.lead ?? "", record.content.body ?? ""];
      collectStrings(record.content, strings);
      const hit = findPlaceholder(strings);
      if (hit) placeholders.push({ collection: "pages", id: record.recordId, title: record.title, detail: `Possible placeholder text: “${hit.slice(0, 40)}”` });
    }
    const missingAlt: CheckItem[] = assets
      .filter((asset) => asset.kind === "image" && !asset.altText?.trim())
      .map((asset) => ({ collection: "media", id: null, title: asset.name, detail: "Image has no description (alt text)" }));
    const links: CheckItem[] = (await checkContentIssues(ctx)).map((issue) => ({
      collection: issue.collection,
      id: issue.entryId,
      title: issue.where,
      detail: `${issue.message} ${issue.value}`,
    }));
    const pack = (items: CheckItem[]) => ({ count: items.length, items: items.slice(0, 12) });
    return {
      drafts: pack(drafts),
      missingSeo: pack(missingSeo),
      missingAlt: pack(missingAlt),
      missingEventDates: pack(missingEventDates),
      placeholders: pack(placeholders),
      links: pack(links),
    };
  },
});

export const listEntries = query({
  args: { collection: v.string() },
  handler: async (ctx, { collection }) => {
    await adminIdentity(ctx);
    const def = collectionDef(collection);
    const entries = (
      await ctx.db
        .query("entries")
        .withIndex("by_collection_order", (q) => q.eq("collection", collection))
        .collect()
    ).filter((entry) => !entry.deletedAt);
    const now = Date.now();
    const locks = await ctx.db.query("locks").collect();
    const lockByResource = new Map(locks.filter((lock) => lock.at > now - LOCK_TTL_MS).map((lock) => [lock.resource, lock]));
    const imageField = def.fields.find((field) => field.type === "image" && field.group === "Media");
    const sorted = sortEntries(def, entries);
    return await Promise.all(
      sorted.map(async (entry) => {
        const data = entry.data as Record<string, unknown>;
        const image = imageField ? data[imageField.key] : undefined;
        let thumbnail: string | null = null;
        if (isMediaReference(image)) {
          try {
            thumbnail = await ctx.storage.getUrl(image.slice(MEDIA_PREFIX.length) as Id<"_storage">);
          } catch {
            thumbnail = null;
          }
        }
        const lock = lockByResource.get(`entry:${entry._id}`);
        return {
          id: entry._id,
          title: entry.title,
          slug: entry.slug,
          status: entry.status,
          order: entry.order,
          subtitle: def.subtitleField ? data[def.subtitleField] ?? null : null,
          group: typeof data.group === "string" ? data.group : null,
          category: collection === "events" && typeof data.eventType === "string" ? data.eventType : null,
          publishAt: entry.publishAt,
          unpublishAt: entry.unpublishAt,
          updatedAt: entry.updatedAt,
          updatedBy: entry.updatedBy,
          hasPending: Boolean(entry.pending),
          hasPreview: Boolean(entry.previewToken),
          thumbnail,
          lockedBy: lock ? { email: lock.email, name: lock.name } : null,
          search: searchableText(entry.title, data),
        };
      }),
    );
  },
});

export const getEntry = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    await adminIdentity(ctx);
    const entryId = ctx.db.normalizeId("entries", id);
    const entry = entryId ? await ctx.db.get(entryId) : null;
    if (!entry || entry.deletedAt) return null;
    const revisions = await ctx.db
      .query("entryRevisions")
      .withIndex("by_entry", (q) => q.eq("entryId", entry._id))
      .order("desc")
      .take(20);
    return {
      id: entry._id,
      collection: entry.collection,
      title: entry.title,
      slug: entry.slug,
      status: entry.status,
      data: entry.data as Record<string, unknown>,
      publishAt: entry.publishAt,
      unpublishAt: entry.unpublishAt,
      publishedAt: entry.publishedAt,
      previewToken: entry.previewToken ?? null,
      pending: entry.pending ?? null,
      createdAt: entry.createdAt,
      createdBy: entry.createdBy,
      updatedAt: entry.updatedAt,
      updatedBy: entry.updatedBy,
      revisions: revisions.map((revision) => ({
        id: revision._id,
        title: revision.title,
        status: revision.status,
        savedAt: revision.savedAt,
        savedBy: revision.savedBy,
      })),
    };
  },
});

/** Options for reference pickers: every entry of a collection, any status. */
export const referenceOptions = query({
  args: { collection: v.string() },
  handler: async (ctx, { collection }) => {
    await adminIdentity(ctx);
    const def = collectionDef(collection);
    const entries = (
      await ctx.db
        .query("entries")
        .withIndex("by_collection_order", (q) => q.eq("collection", collection))
        .collect()
    ).filter((entry) => !entry.deletedAt);
    return sortEntries(def, entries).map((entry) => ({ id: entry._id, title: entry.title, status: entry.status }));
  },
});

/* ------------------------------------------------------------------ */
/* CMS mutations                                                       */
/* ------------------------------------------------------------------ */

/**
 * Copies a collection's current website content into the CMS the first time
 * it is opened, so nothing visible changes when the site switches over.
 */
export const seedCollection = mutation({
  args: { collection: v.string() },
  handler: async (ctx, { collection }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const def = collectionDef(collection);
    if (await isSeeded(ctx, collection)) {
      // Already imported: add only built-in items written since then, once each.
      const late = await pendingLateSeeds(ctx, def);
      if (!late.length) return { seeded: 0 };
      const now = Date.now();
      let order = await nextOrder(ctx, collection);
      for (const seed of late) {
        await ctx.db.insert("entries", {
          collection,
          slug: seed.slug,
          title: seed.title,
          status: "Published",
          order: order++,
          data: normaliseFields(def.fields, { ...seed.data }),
          publishedAt: now,
          createdAt: now,
          createdBy: identity.email,
          updatedAt: now,
          updatedBy: identity.email,
        });
      }
      const state = await ctx.db
        .query("collectionState")
        .withIndex("by_collection", (q) => q.eq("collection", collection))
        .first();
      const lateSeeds = [...(state?.lateSeeds ?? []), ...late.map((seed) => seed.slug)];
      if (state) await ctx.db.patch(state._id, { lateSeeds });
      else await ctx.db.insert("collectionState", { collection, seededAt: now, seededBy: identity.email, lateSeeds });
      await logActivity(ctx, identity.email, "Imported", def.label, `${late.length} new built-in ${late.length === 1 ? "item" : "items"}`);
      await scheduleRevalidate(ctx, [`collection:${collection}`]);
      return { seeded: late.length };
    }
    const now = Date.now();
    let order = 1;
    for (const seed of def.seeds) {
      const data: Record<string, unknown> = { ...seed.data };
      // Bring across hero images and search settings saved on the old page records.
      if (def.routeBase) {
        const legacy = await ctx.db
          .query("cmsRecords")
          .withIndex("by_slug", (q) => q.eq("slug", `${def.routeBase!.slice(1)}/${seed.slug}`))
          .first();
        const content = legacy && !legacy.deletedAt && legacy.status === "Published" ? legacy.content : undefined;
        if (content) {
          const imageKey = def.fields.find((field) => field.type === "image" && field.group === "Media")?.key;
          if (imageKey && isMediaReference(content.image)) data[imageKey] = content.image;
          if (content.seoTitle) data.seoTitle = content.seoTitle;
          if (content.seoDescription) data.seoDescription = content.seoDescription;
          if (isMediaReference(content.socialImage)) data.socialImage = content.socialImage;
        }
      }
      await ctx.db.insert("entries", {
        collection,
        slug: seed.slug,
        title: seed.title,
        status: "Published",
        order: order++,
        data: normaliseFields(def.fields, data),
        publishedAt: now,
        createdAt: now,
        createdBy: identity.email,
        updatedAt: now,
        updatedBy: identity.email,
      });
    }
    await ctx.db.insert("collectionState", { collection, seededAt: now, seededBy: identity.email, lateSeeds: def.seeds.filter((seed) => seed.addedLater).map((seed) => seed.slug) });
    if (def.seeds.length) {
      await logActivity(ctx, identity.email, "Imported", def.label, `${def.seeds.length} existing ${def.seeds.length === 1 ? "item" : "items"}`);
    }
    await scheduleRevalidate(ctx, [`collection:${collection}`]);
    return { seeded: def.seeds.length };
  },
});

const saveArgs = {
  id: v.optional(v.string()),
  collection: v.string(),
  title: v.string(),
  slug: v.string(),
  status: entryStatus,
  publishAt: v.optional(v.number()),
  unpublishAt: v.optional(v.number()),
  data: v.any(),
};

/* ------------------------------------------------------------------ */
/* Social Studio: new public items become ideas to promote             */
/* ------------------------------------------------------------------ */

const STUDIO_PATHS: Record<string, string | null> = {
  insights: "/insights/", events: "/events/", press: "/press/", galleries: "/gallery/",
  opportunities: "/opportunities/", experiences: "/experiences/", testimonials: null, appearances: null,
};

async function tellStudio(ctx: MutationCtx, entry: { collection: string; title: string; slug: string; data?: unknown }) {
  if (!(entry.collection in STUDIO_PATHS)) return;
  const data = (entry.data ?? {}) as Record<string, unknown>;
  const text = (k: string) => (typeof data[k] === "string" ? (data[k] as string).trim() : "");
  const base = (process.env.SITE_URL || "https://thegatheringandco.online").replace(/\/+$/, "");
  const path = STUDIO_PATHS[entry.collection];
  await emitIfConnected(ctx, "social", "content.published", {
    ref: `${entry.collection}:${entry.slug}`,
    collection: entry.collection,
    title: entry.title,
    url: path ? `${base}${path}${entry.slug}` : base,
    summary: (text("excerpt") || text("summary") || text("shortDescription") || text("description") || text("quote")).slice(0, 400) || null,
    date: text("date") || text("startDate") || text("startsOn") || null,
    venue: text("venue") || text("location") || null,
  });
}

export const saveEntry = mutation({
  args: saveArgs,
  handler: async (ctx, args) => {
    const def = collectionDef(args.collection);
    const identity = await adminIdentity(ctx, "Editor", args.collection);
    const settings = await getCmsSettings(ctx);
    const title = args.title.trim().slice(0, 200);
    if (title.length < 2) throw new Error(`Give this ${def.singular.toLowerCase()} a ${def.titleLabel ?? "title"}.`);
    const slug = (args.slug.trim() || slugify(title)).toLowerCase();
    if (!SLUG_PATTERN.test(slug) || slug.length > 80) {
      throw new Error("The web address can only use lowercase letters, numbers and hyphens.");
    }
    const rawData = args.data && typeof args.data === "object" && !Array.isArray(args.data) ? (args.data as Record<string, unknown>) : {};
    const data = normaliseFields(def.fields, rawData);

    const existingId = args.id ? ctx.db.normalizeId("entries", args.id) : null;
    const existing = existingId ? await ctx.db.get(existingId) : null;
    if (args.id && (!existing || existing.collection !== args.collection || existing.deletedAt)) {
      throw new Error("This item no longer exists. It may have been moved to the bin.");
    }

    const clash = await ctx.db
      .query("entries")
      .withIndex("by_collection_slug", (q) => q.eq("collection", args.collection).eq("slug", slug))
      .first();
    if (clash && clash._id !== existing?._id) {
      throw new Error(
        clash.deletedAt
          ? "That web address belongs to an item in the bin. Restore it or choose another address."
          : "Another item already uses that web address.",
      );
    }

    const goingLive = args.status === "Published" || args.status === "Scheduled";
    const problems = validateEntryData(def, data, { forPublish: goingLive });
    if (problems.length) throw new Error(problems.join(" "));
    if (args.status === "Scheduled" && (!args.publishAt || args.publishAt <= Date.now())) {
      throw new Error("Choose a future date and time to publish.");
    }
    if (args.unpublishAt && args.publishAt && args.unpublishAt <= args.publishAt) {
      throw new Error("The unpublish date must come after the publish date.");
    }

    const now = Date.now();
    const needsApproval = settings.requireApproval && identity.role !== "Owner";

    // Editors changing a live item: keep the live version and submit the changes.
    if (existing && needsApproval && (existing.status === "Published" || existing.status === "Scheduled")) {
      if (args.status !== existing.status || slug !== existing.slug) {
        throw new Error("Only an Owner can change the status or web address of a live item.");
      }
      await ctx.db.patch(existing._id, {
        pending: { title, data, submittedBy: identity.email, submittedAt: now },
        updatedAt: now,
        updatedBy: identity.email,
      });
      await logActivity(ctx, identity.email, "Submitted changes", def.singular, title);
      return { id: existing._id, slug, pending: true };
    }
    if (needsApproval && (goingLive || args.status === "Archived")) assertCanPublish(identity, true);

    const publishedAt = args.status === "Published" ? existing?.publishedAt && existing.status === "Published" ? existing.publishedAt : now : existing?.publishedAt;
    const value = {
      title,
      slug,
      status: args.status,
      data,
      publishAt: args.status === "Scheduled" ? args.publishAt : undefined,
      unpublishAt: args.unpublishAt && args.unpublishAt > now ? args.unpublishAt : undefined,
      publishedAt,
      updatedAt: now,
      updatedBy: identity.email,
    };

    let id: Id<"entries">;
    if (existing) {
      await saveEntryRevision(ctx, existing, identity.email);
      await ctx.db.patch(existing._id, { ...value, pending: undefined });
      id = existing._id;
    } else {
      id = await ctx.db.insert("entries", {
        ...value,
        collection: args.collection,
        order: await nextOrder(ctx, args.collection),
        createdAt: now,
        createdBy: identity.email,
      });
      if (!(await ctx.db.query("collectionState").withIndex("by_collection", (q) => q.eq("collection", args.collection)).first())) {
        await ctx.db.insert("collectionState", { collection: args.collection, seededAt: now, seededBy: identity.email });
      }
    }
    await syncSchedule(ctx, id);

    const action = !existing
      ? "Created"
      : args.status !== existing.status
        ? args.status === "Published" ? "Published" : args.status === "Scheduled" ? "Scheduled" : args.status === "Review" ? "Submitted for review" : args.status === "Archived" ? "Archived" : "Unpublished"
        : "Updated";
    await logActivity(ctx, identity.email, action, def.singular, title);
    if (args.status === "Published" && existing?.status !== "Published" && !existing?.publishedAt) await tellStudio(ctx, { collection: args.collection, title, slug, data });
    if (existing?.status === "Published" || args.status === "Published") {
      await scheduleRevalidate(ctx, revalidateTagsFor({ collection: args.collection, slug }, existing?.slug));
    }
    return { id, slug, pending: false };
  },
});

export const setEntryStatus = mutation({
  args: { id: v.id("entries"), status: entryStatus, publishAt: v.optional(v.number()) },
  handler: async (ctx, { id, status, publishAt }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt) throw new Error("This item no longer exists.");
    const def = collectionDef(entry.collection);
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    const settings = await getCmsSettings(ctx);
    const touchesLive = status === "Published" || status === "Scheduled" || status === "Archived" || entry.status === "Published" || entry.status === "Scheduled";
    if (touchesLive) assertCanPublish(identity, settings.requireApproval);
    if (status === "Published" || status === "Scheduled") {
      const problems = validateEntryData(def, entry.data as Record<string, unknown>, { forPublish: true });
      if (problems.length) throw new Error(problems.join(" "));
    }
    if (status === "Scheduled" && (!publishAt || publishAt <= Date.now())) throw new Error("Choose a future date and time to publish.");
    if (status === entry.status && status !== "Scheduled") return;
    await saveEntryRevision(ctx, entry, identity.email);
    const now = Date.now();
    await ctx.db.patch(id, {
      status,
      publishAt: status === "Scheduled" ? publishAt : undefined,
      publishedAt: status === "Published" ? now : entry.publishedAt,
      updatedAt: now,
      updatedBy: identity.email,
    });
    await syncSchedule(ctx, id);
    if (status === "Published" && !entry.publishedAt) await tellStudio(ctx, entry);
    await logActivity(ctx, identity.email, status === "Published" ? "Published" : status === "Scheduled" ? "Scheduled" : status === "Archived" ? "Archived" : status === "Review" ? "Submitted for review" : "Unpublished", def.singular, entry.title);
    await scheduleRevalidate(ctx, revalidateTagsFor(entry));
  },
});

/** Owner decision on changes an Editor submitted to a live item. */
export const resolvePending = mutation({
  args: { id: v.id("entries"), approve: v.boolean() },
  handler: async (ctx, { id, approve }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt || !entry.pending) throw new Error("There are no changes waiting on this item.");
    const def = collectionDef(entry.collection);
    const identity = await adminIdentity(ctx, "Owner");
    if (!approve) {
      await ctx.db.patch(id, { pending: undefined });
      await logActivity(ctx, identity.email, "Declined changes", def.singular, entry.title, `From ${entry.pending.submittedBy}`);
      return;
    }
    const data = entry.pending.data as Record<string, unknown>;
    const problems = validateEntryData(def, data, { forPublish: entry.status === "Published" || entry.status === "Scheduled" });
    if (problems.length) throw new Error(problems.join(" "));
    await saveEntryRevision(ctx, entry, identity.email);
    await ctx.db.patch(id, {
      title: entry.pending.title,
      data,
      pending: undefined,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    });
    await logActivity(ctx, identity.email, "Approved changes", def.singular, entry.pending.title, `From ${entry.pending.submittedBy}`);
    await scheduleRevalidate(ctx, revalidateTagsFor(entry));
  },
});

export const duplicateEntry = mutation({
  args: { id: v.id("entries") },
  handler: async (ctx, { id }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt) throw new Error("This item no longer exists.");
    const def = collectionDef(entry.collection);
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    let slug = `${entry.slug}-copy`.slice(0, 80);
    for (let n = 2; await ctx.db.query("entries").withIndex("by_collection_slug", (q) => q.eq("collection", entry.collection).eq("slug", slug)).first(); n += 1) {
      slug = `${entry.slug}-copy-${n}`.slice(0, 80);
    }
    const now = Date.now();
    const copy = await ctx.db.insert("entries", {
      collection: entry.collection,
      slug,
      title: `${entry.title} (copy)`.slice(0, 200),
      status: "Draft",
      order: await nextOrder(ctx, entry.collection),
      data: entry.pending?.data ?? entry.data,
      createdAt: now,
      createdBy: identity.email,
      updatedAt: now,
      updatedBy: identity.email,
    });
    await logActivity(ctx, identity.email, "Duplicated", def.singular, entry.title);
    return copy;
  },
});

/** Publish, unpublish or move several items to the bin from a list. Items that fail checks are skipped. */
export const bulkEntries = mutation({
  args: { collection: v.string(), ids: v.array(v.id("entries")), action: v.union(v.literal("publish"), v.literal("unpublish"), v.literal("bin")) },
  handler: async (ctx, { collection, ids, action }) => {
    const def = collectionDef(collection);
    const identity = await adminIdentity(ctx, "Editor", collection);
    const settings = await getCmsSettings(ctx);
    const ownerOnly = settings.requireApproval && identity.role !== "Owner";
    if (action === "publish" && ownerOnly) throw new Error("Only an Owner can publish items.");
    if (action === "unpublish" && ownerOnly) throw new Error("Only an Owner can unpublish live items.");
    let done = 0;
    let skipped = 0;
    for (const id of ids) {
      const entry = await ctx.db.get(id);
      if (!entry || entry.deletedAt || entry.collection !== collection) continue;
      if (action === "publish") {
        if (entry.status === "Published") continue;
        const problems = validateEntryData(def, entry.data as Record<string, unknown>, { forPublish: true });
        if (problems.length || entry.pending) { skipped += 1; continue; }
        await saveEntryRevision(ctx, entry, identity.email);
        await ctx.db.patch(id, { status: "Published", publishedAt: entry.publishedAt ?? Date.now(), updatedAt: Date.now(), updatedBy: identity.email });
        if (!entry.publishedAt) await tellStudio(ctx, entry);
        await scheduleRevalidate(ctx, revalidateTagsFor(entry));
      } else if (action === "unpublish") {
        if (entry.status !== "Published") continue;
        await saveEntryRevision(ctx, entry, identity.email);
        await ctx.db.patch(id, { status: "Draft", updatedAt: Date.now(), updatedBy: identity.email });
        await scheduleRevalidate(ctx, revalidateTagsFor(entry));
      } else {
        if (ownerOnly && (entry.status === "Published" || entry.status === "Scheduled")) { skipped += 1; continue; }
        await cancelJobs(ctx, entry);
        await ctx.db.patch(id, { deletedAt: Date.now(), deletedBy: identity.email, previewToken: undefined, scheduledJob: undefined, unpublishJob: undefined });
      }
      done += 1;
    }
    if (done) {
      await logActivity(ctx, identity.email, action === "bin" ? "Moved to bin" : action === "publish" ? "Published" : "Unpublished", def.label, `${done} ${done === 1 ? "item" : "items"}`);
      await scheduleRevalidate(ctx, [`collection:${collection}`]);
    }
    return { done, skipped };
  },
});

export const reorderEntries = mutation({
  args: { collection: v.string(), ids: v.array(v.id("entries")) },
  handler: async (ctx, { collection, ids }) => {
    const def = collectionDef(collection);
    const identity = await adminIdentity(ctx, "Editor", collection);
    let order = 1;
    for (const id of ids) {
      const entry = await ctx.db.get(id);
      if (!entry || entry.collection !== collection) continue;
      if (entry.order !== order) await ctx.db.patch(id, { order });
      order += 1;
    }
    await logActivity(ctx, identity.email, "Reordered", def.label, `${ids.length} items`);
    await scheduleRevalidate(ctx, [`collection:${collection}`]);
  },
});

export const deleteEntry = mutation({
  args: { id: v.id("entries") },
  handler: async (ctx, { id }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt) return;
    const def = collectionDef(entry.collection);
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    const settings = await getCmsSettings(ctx);
    if (entry.status === "Published" || entry.status === "Scheduled") assertCanPublish(identity, settings.requireApproval);
    await cancelJobs(ctx, entry);
    await ctx.db.patch(id, { deletedAt: Date.now(), deletedBy: identity.email, previewToken: undefined, scheduledJob: undefined, unpublishJob: undefined });
    await logActivity(ctx, identity.email, "Moved to bin", def.singular, entry.title);
    if (entry.status === "Published") await scheduleRevalidate(ctx, revalidateTagsFor(entry));
  },
});

export const restoreEntryRevision = mutation({
  args: { revisionId: v.id("entryRevisions") },
  handler: async (ctx, { revisionId }) => {
    const revision = await ctx.db.get(revisionId);
    if (!revision) throw new Error("That version no longer exists.");
    const entry = await ctx.db.get(revision.entryId);
    if (!entry || entry.deletedAt) throw new Error("The item for this version no longer exists.");
    const def = collectionDef(entry.collection);
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    const settings = await getCmsSettings(ctx);
    if (entry.status === "Published" || entry.status === "Scheduled") assertCanPublish(identity, settings.requireApproval);
    await saveEntryRevision(ctx, entry, identity.email);
    await ctx.db.patch(entry._id, {
      title: revision.title,
      data: revision.data,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    });
    await logActivity(ctx, identity.email, "Restored a version", def.singular, revision.title);
    await scheduleRevalidate(ctx, revalidateTagsFor(entry));
  },
});

export const createPreviewLink = mutation({
  args: { id: v.id("entries"), regenerate: v.optional(v.boolean()) },
  handler: async (ctx, { id, regenerate }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt) throw new Error("This item no longer exists.");
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    if (entry.previewToken && !regenerate) return entry.previewToken;
    const token = randomToken();
    await ctx.db.patch(id, { previewToken: token });
    await logActivity(ctx, identity.email, "Created preview link", collectionDef(entry.collection).singular, entry.title);
    return token;
  },
});

export const revokePreviewLink = mutation({
  args: { id: v.id("entries") },
  handler: async (ctx, { id }) => {
    const entry = await ctx.db.get(id);
    if (!entry) return;
    const identity = await adminIdentity(ctx, "Editor", entry.collection);
    await ctx.db.patch(id, { previewToken: undefined });
    await logActivity(ctx, identity.email, "Turned off preview link", collectionDef(entry.collection).singular, entry.title);
  },
});

/** Runs at an entry's scheduled publish or unpublish time. */
export const applySchedule = internalMutation({
  args: { id: v.id("entries"), action: v.union(v.literal("publish"), v.literal("unpublish")) },
  handler: async (ctx, { id, action }) => {
    const entry = await ctx.db.get(id);
    if (!entry || entry.deletedAt) return;
    const now = Date.now();
    const def = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection as CollectionKey] : null;
    if (action === "publish") {
      if (entry.status !== "Scheduled" || !entry.publishAt || entry.publishAt > now + 1000) return;
      await ctx.db.patch(id, { status: "Published", publishedAt: now, scheduledJob: undefined, updatedAt: now });
      await logActivity(ctx, "Schedule", "Published", def?.singular ?? entry.collection, entry.title);
      if (!entry.publishedAt) await tellStudio(ctx, entry);
    } else {
      if (!entry.unpublishAt || entry.unpublishAt > now + 1000) return;
      await ctx.db.patch(id, { status: "Archived", unpublishAt: undefined, unpublishJob: undefined, updatedAt: now });
      await logActivity(ctx, "Schedule", "Archived", def?.singular ?? entry.collection, entry.title);
    }
    await scheduleRevalidate(ctx, revalidateTagsFor(entry));
  },
});

/* ------------------------------------------------------------------ */
/* Edit locks                                                          */
/* ------------------------------------------------------------------ */

/** Marks the caller as editing `resource` and reports anyone else editing it. */
export const heartbeat = mutation({
  args: { resource: v.string() },
  handler: async (ctx, { resource }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const now = Date.now();
    const locks = await ctx.db.query("locks").withIndex("by_resource", (q) => q.eq("resource", resource)).collect();
    let mine = false;
    const others: { email: string; name: string; at: number }[] = [];
    for (const lock of locks) {
      if (lock.at < now - LOCK_TTL_MS) {
        await ctx.db.delete(lock._id);
      } else if (lock.email === identity.email) {
        mine = true;
        await ctx.db.patch(lock._id, { at: now });
      } else {
        others.push({ email: lock.email, name: lock.name, at: lock.at });
      }
    }
    if (!mine) await ctx.db.insert("locks", { resource: resource.slice(0, 200), email: identity.email, name: identity.name, at: now });
    return others;
  },
});

export const releaseLock = mutation({
  args: { resource: v.string() },
  handler: async (ctx, { resource }) => {
    const identity = await adminIdentity(ctx, "Viewer");
    const locks = await ctx.db.query("locks").withIndex("by_resource", (q) => q.eq("resource", resource)).collect();
    for (const lock of locks) if (lock.email === identity.email) await ctx.db.delete(lock._id);
  },
});


/** Email wording kept in Page sections, with the built-in wording as a fallback. */
export const emailWording = internalQuery({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const entry = await ctx.db
      .query("entries")
      .withIndex("by_collection_slug", (q) => q.eq("collection", "sections").eq("slug", slug))
      .first();
    const live = entry && isLive(entry) ? (entry.data as Record<string, unknown>) : null;
    const seed = COLLECTIONS.sections.seeds.find((item) => item.slug === slug)?.data ?? {};
    const data = live ?? seed;
    return {
      hidden: data.hidden === true,
      heading: typeof data.heading === "string" ? data.heading : "",
      body: typeof data.body === "string" ? data.body : "",
    };
  },
});
