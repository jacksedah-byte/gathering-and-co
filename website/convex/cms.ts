import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { cmsDesign, cmsPageContent } from "./schema";

const recordInput = v.object({
  recordId: v.string(),
  slug: v.optional(v.string()),
  title: v.string(),
  type: v.string(),
  status: v.union(v.literal("Published"), v.literal("Draft"), v.literal("Review"), v.literal("In development")),
  updated: v.string(),
  attribution: v.optional(v.string()),
  summary: v.optional(v.string()),
  content: cmsPageContent,
});

function adminEmails() {
  return (process.env.CMS_ADMIN_EMAILS ?? "").split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
}

async function adminIdentity(ctx: { auth: { getUserIdentity: () => Promise<{ email?: string; emailVerified?: boolean; name?: string } | null> } }) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity?.email || identity.emailVerified !== true || !adminEmails().includes(identity.email.toLowerCase())) {
    throw new Error("This account is not authorized to manage CMS content.");
  }
  return { email: identity.email.toLowerCase(), name: identity.name ?? identity.email };
}

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const email = identity?.email?.toLowerCase();
    return {
      authenticated: Boolean(identity),
      isAdmin: Boolean(email && identity?.emailVerified === true && adminEmails().includes(email)),
      email: email ?? null,
      name: identity?.name ?? null,
    };
  },
});

export const getPublishedPage = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const record = await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", slug)).first();
    return record?.status === "Published" ? { ...record.content, status: "Published" as const } : null;
  },
});

export const getPublishedDesign = query({
  args: {},
  handler: async (ctx) => (await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first())?.settings ?? null,
});

export const listRecords = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const records = await ctx.db.query("cmsRecords").collect();
    return records.map((record) => ({
      ...record.content,
      id: record.recordId,
      slug: record.slug,
      title: record.title,
      type: record.type,
      status: record.status,
      updated: record.updated,
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      cmsContent: record.content,
      attribution: record.attribution,
      summary: record.summary,
    }));
  },
});

export const getAdminDesign = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first())?.settings ?? null;
  },
});

export const migrateLegacyData = mutation({
  args: {
    records: v.array(recordInput),
    pages: v.array(v.object({ slug: v.string(), content: cmsPageContent })),
    design: cmsDesign,
  },
  handler: async (ctx, { records, pages, design }) => {
    const identity = await adminIdentity(ctx);
    let importedRecords = 0;
    const updatedAt = Date.now();

    for (const record of records) {
      const existing = await ctx.db.query("cmsRecords").withIndex("by_record_id", (q) => q.eq("recordId", record.recordId)).first();
      if (existing) continue;
      const slugRecord = record.slug ? await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", record.slug!)).first() : null;
      if (slugRecord) continue;
      await ctx.db.insert("cmsRecords", { ...record, updatedAt, updatedBy: identity.email });
      importedRecords += 1;
    }

    for (const page of pages) {
      const existing = await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", page.slug)).first();
      if (existing) {
        await ctx.db.patch(existing._id, {
          content: page.content,
          status: page.content.status === "Published" ? "Published" : page.content.status === "Review" ? "Review" : existing.status,
          updatedAt,
          updatedBy: identity.email,
        });
      } else {
        await ctx.db.insert("cmsRecords", {
          recordId: `legacy-page:${page.slug}`,
          slug: page.slug,
          title: page.content.title || page.slug,
          type: "Page",
          status: page.content.status === "Published" ? "Published" : "Draft",
          updated: "Imported from browser",
          content: page.content,
          updatedAt,
          updatedBy: identity.email,
        });
        importedRecords += 1;
      }
    }

    const existingDesign = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
    if (!existingDesign) {
      await ctx.db.insert("cmsDesign", { key: "global", settings: design, updatedAt, updatedBy: identity.email });
    }
    return { importedRecords };
  },
});

export const backfillEmptyContent = mutation({
  args: {
    records: v.array(v.object({ recordId: v.string(), content: cmsPageContent })),
  },
  handler: async (ctx, { records }) => {
    const identity = await adminIdentity(ctx);
    const updatedAt = Date.now();
    let updatedRecords = 0;

    for (const record of records) {
      const existing = await ctx.db.query("cmsRecords").withIndex("by_record_id", (q) => q.eq("recordId", record.recordId)).first();
      if (!existing || Object.keys(existing.content).length > 0) continue;
      await ctx.db.patch(existing._id, { content: record.content, updatedAt, updatedBy: identity.email });
      updatedRecords += 1;
    }

    return { updatedRecords };
  },
});

export const saveRecord = mutation({
  args: { record: recordInput },
  handler: async (ctx, { record }) => {
    const identity = await adminIdentity(ctx);
    if (!record.title.trim() || !record.recordId.trim()) throw new Error("A title and record ID are required.");
    const existing = await ctx.db.query("cmsRecords").withIndex("by_record_id", (q) => q.eq("recordId", record.recordId)).first();
    const slugRecord = record.slug ? await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", record.slug!)).first() : null;
    if (slugRecord && slugRecord._id !== existing?._id) throw new Error("That page slug is already in use.");
    const updatedAt = Date.now();
    const value = { ...record, updatedAt, updatedBy: identity.email };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsRecords", value);
  },
});

export const deleteRecord = mutation({
  args: { recordId: v.string() },
  handler: async (ctx, { recordId }) => {
    await adminIdentity(ctx);
    const record = await ctx.db.query("cmsRecords").withIndex("by_record_id", (q) => q.eq("recordId", recordId)).first();
    if (record) await ctx.db.delete(record._id);
  },
});

export const saveDesign = mutation({
  args: { settings: cmsDesign },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx);
    const existing = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
    const value = { key: "global" as const, settings, updatedAt: Date.now(), updatedBy: identity.email };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsDesign", value);
  },
});

export const generateMediaUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const getMediaUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => await ctx.storage.getUrl(storageId),
});

export const deleteMedia = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    await adminIdentity(ctx);
    await ctx.storage.delete(storageId as Id<"_storage">);
  },
});

export const createEnquiry = mutation({
  args: {
    kind: v.union(v.literal("project"), v.literal("partnership"), v.literal("collaborator")),
    name: v.string(),
    organisation: v.optional(v.string()),
    email: v.string(),
    phone: v.optional(v.string()),
    type: v.optional(v.string()),
    location: v.optional(v.string()),
    timeframe: v.optional(v.string()),
    audience: v.optional(v.string()),
    platform: v.optional(v.string()),
    area: v.optional(v.string()),
    portfolio: v.optional(v.string()),
    summary: v.optional(v.string()),
    message: v.string(),
    consent: v.literal(true),
    website: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { website, ...submission } = args;
    if (website?.trim()) return null;
    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();
    const message = args.message.trim();
    if (name.length < 2 || name.length > 160) throw new Error("Enter a valid name.");
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    if (message.length < 5 || message.length > 10000) throw new Error("Your message must be between 5 and 10,000 characters.");
    return await ctx.db.insert("enquiries", { ...submission, name, email, message, status: "New", createdAt: Date.now() });
  },
});

export const listEnquiries = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.db.query("enquiries").withIndex("by_created_at").order("desc").collect();
  },
});

export const updateEnquiryStatus = mutation({
  args: { id: v.id("enquiries"), status: v.union(v.literal("New"), v.literal("In progress"), v.literal("Closed")) },
  handler: async (ctx, { id, status }) => {
    await adminIdentity(ctx);
    await ctx.db.patch(id, { status });
  },
});

export const deleteEnquiry = mutation({
  args: { id: v.id("enquiries") },
  handler: async (ctx, { id }) => {
    await adminIdentity(ctx);
    await ctx.db.delete(id);
  },
});