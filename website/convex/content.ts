import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { entryStatus } from "./schema";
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
