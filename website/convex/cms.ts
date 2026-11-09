import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { cmsDesign, cmsPageContent } from "./schema";
import { internal } from "./_generated/api";

const recordStatus = v.union(
  v.literal("Published"),
  v.literal("Draft"),
  v.literal("Review"),
  v.literal("In development"),
);

const recordInput = v.object({
  recordId: v.string(),
  slug: v.optional(v.string()),
  title: v.string(),
  type: v.string(),
  status: recordStatus,
  updated: v.string(),
  attribution: v.optional(v.string()),
  summary: v.optional(v.string()),
  content: cmsPageContent,
});

const partnerTier = v.union(
  v.literal("Principal partner"),
  v.literal("Event partner"),
  v.literal("Programme partner"),
  v.literal("Community partner"),
  v.literal("Media partner"),
  v.literal("Sponsor"),
);

const partnerSettingsInput = v.object({
  enabled: v.boolean(),
  eyebrow: v.string(),
  heading: v.string(),
  intro: v.string(),
  speedSeconds: v.number(),
  direction: v.union(v.literal("left"), v.literal("right")),
  pauseOnHover: v.boolean(),
  grayscale: v.boolean(),
  showTier: v.boolean(),
});

const siteSettingsInput = v.object({
  companyName: v.string(),
  tagline: v.string(),
  email: v.string(),
  phone: v.string(),
  location: v.string(),
  hours: v.string(),
  socials: v.array(v.object({ label: v.string(), href: v.string() })),
  announcementEnabled: v.boolean(),
  announcementText: v.string(),
  announcementHref: v.string(),
  announcementLabel: v.string(),
  newsletterEnabled: v.boolean(),
  newsletterHeading: v.string(),
  newsletterCopy: v.string(),
  newsletterSuccess: v.string(),
});

type CmsRole = "Owner" | "Editor" | "Viewer";

const roleRank: Record<CmsRole, number> = { Viewer: 1, Editor: 2, Owner: 3 };

function adminEmails() {
  return (process.env.CMS_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Maximum public submissions (per form) accepted in any 10-minute window. */
const PUBLIC_FLOOD_LIMIT = 30;

function cleanText(value: string | undefined, max = 500) {
  return (value ?? "").trim().slice(0, max);
}

function safeHref(value: string | undefined) {
  const href = (value ?? "").trim();
  if (!href) return undefined;
  if (href.startsWith("/") && !href.startsWith("//")) return href.slice(0, 500);
  if (/^https:\/\//i.test(href)) return href.slice(0, 500);
  return undefined;
}

async function requireIdentity(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Sign in to continue.");
  const email = identity.email?.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Your WorkOS access token has no email claim. Add `email` and `email_verified` to the WorkOS AuthKit JWT template so Convex can authorise this account.",
    );
  }
  const emailVerified = identity.emailVerified as unknown;
  if (emailVerified === false || emailVerified === "false") {
    throw new Error("Verify your email address before managing CMS content.");
  }
  return { email, name: identity.name ?? identity.givenName ?? email };
}

async function adminIdentity(ctx: QueryCtx | MutationCtx, minimum: CmsRole = "Viewer") {
  const identity = await requireIdentity(ctx);
  const isRoot = adminEmails().includes(identity.email);
  const member = await ctx.db
    .query("cmsMembers")
    .withIndex("by_email", (q) => q.eq("email", identity.email))
    .first();

  if (!isRoot && !member) {
    throw new Error("This account is not authorised to manage CMS content.");
  }
  if (!isRoot && member?.status !== "Active") {
    throw new Error("This CMS account has been disabled.");
  }

  const role: CmsRole = isRoot ? "Owner" : (member?.role ?? "Viewer");
  if (roleRank[role] < roleRank[minimum]) {
    throw new Error(`This action needs ${minimum.toLowerCase()} access.`);
  }

  return {
    email: identity.email,
    name: identity.name || member?.name || identity.email,
    role,
    isRoot,
    memberId: member?._id,
  };
}

async function logActivity(
  ctx: MutationCtx,
  actor: string,
  action: string,
  entity: string,
  title: string,
  detail?: string,
) {
  await ctx.db.insert("activity", {
    action,
    entity,
    title: title.slice(0, 160),
    actor,
    detail: detail?.slice(0, 240),
    createdAt: Date.now(),
  });
  const recent = await ctx.db
    .query("activity")
    .withIndex("by_created_at")
    .order("asc")
    .take(151);
  if (recent.length > 150) {
    for (const row of recent.slice(0, recent.length - 150)) await ctx.db.delete(row._id);
  }
}

async function saveRevision(
  ctx: MutationCtx,
  record: {
    recordId: string;
    title: string;
    status: Doc<"revisions">["status"];
    content: Doc<"revisions">["content"];
  },
  savedBy: string,
) {
  await ctx.db.insert("revisions", {
    recordId: record.recordId,
    title: record.title,
    status: record.status,
    content: record.content,
    savedAt: Date.now(),
    savedBy,
  });
  const history = await ctx.db
    .query("revisions")
    .withIndex("by_record_id", (q) => q.eq("recordId", record.recordId))
    .order("desc")
    .take(20);
  for (const old of history.slice(12)) await ctx.db.delete(old._id);
}

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    const email = identity?.email?.trim().toLowerCase();
    const authenticated = Boolean(identity);

    if (!authenticated) {
      return {
        authenticated: false,
        isAdmin: false,
        isOwner: false,
        email: null,
        name: null,
        role: null as CmsRole | null,
        isRoot: false,
        emailMissing: false,
        signedInAt: null,
      };
    }

    if (!email) {
      return {
        authenticated: true,
        isAdmin: false,
        isOwner: false,
        email: null,
        name: identity?.name ?? null,
        role: null as CmsRole | null,
        isRoot: false,
        emailMissing: true,
        signedInAt: null,
      };
    }

    const isRoot = adminEmails().includes(email);
    const member = await ctx.db
      .query("cmsMembers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    const active = isRoot || member?.status === "Active";
    const role: CmsRole | null = isRoot ? "Owner" : member?.role ?? null;

    return {
      authenticated: true,
      isAdmin: Boolean(active && role),
      isOwner: role === "Owner",
      email,
      name: identity?.name ?? member?.name ?? null,
      role: active ? role : null,
      isRoot,
      emailMissing: false,
      signedInAt: member?.lastSeenAt ?? null,
    };
  },
});

export const touchMember = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const isRoot = adminEmails().includes(identity.email);
    const member = await ctx.db
      .query("cmsMembers")
      .withIndex("by_email", (q) => q.eq("email", identity.email))
      .first();
    const now = Date.now();

    if (!isRoot && (!member || member.status !== "Active")) {
      throw new Error("This account is not authorised to manage CMS content.");
    }

    if (member) {
      await ctx.db.patch(member._id, { lastSeenAt: now, name: member.name || identity.name });
      return { role: member.role, isRoot };
    }

    await ctx.db.insert("cmsMembers", {
      email: identity.email,
      name: identity.name,
      role: "Owner",
      status: "Active",
      addedBy: "CMS_ADMIN_EMAILS",
      createdAt: now,
      lastSeenAt: now,
    });
    return { role: "Owner" as const, isRoot: true };
  },
});

export const getPublishedPage = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const record = await ctx.db
      .query("cmsRecords")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();
    return record?.status === "Published"
      ? { ...record.content, status: "Published" as const }
      : null;
  },
});

export const getPublishedDesign = query({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first())
      ?.settings ?? null,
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
    return (await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first())
      ?.settings ?? null;
  },
});

export const migrateLegacyData = mutation({
  args: {
    records: v.array(recordInput),
    pages: v.array(v.object({ slug: v.string(), content: cmsPageContent })),
    design: cmsDesign,
  },
  handler: async (ctx, { records, pages, design }) => {
    const identity = await adminIdentity(ctx, "Editor");
    let importedRecords = 0;
    const updatedAt = Date.now();

    for (const record of records) {
      const existing = await ctx.db
        .query("cmsRecords")
        .withIndex("by_record_id", (q) => q.eq("recordId", record.recordId))
        .first();
      if (existing) continue;
      const slugRecord = record.slug
        ? await ctx.db
            .query("cmsRecords")
            .withIndex("by_slug", (q) => q.eq("slug", record.slug!))
            .first()
        : null;
      if (slugRecord) continue;
      await ctx.db.insert("cmsRecords", { ...record, updatedAt, updatedBy: identity.email });
      importedRecords += 1;
    }

    for (const page of pages) {
      const existing = await ctx.db
        .query("cmsRecords")
        .withIndex("by_slug", (q) => q.eq("slug", page.slug))
        .first();
      if (existing) {
        await ctx.db.patch(existing._id, {
          content: page.content,
          status:
            page.content.status === "Published"
              ? "Published"
              : page.content.status === "Review"
                ? "Review"
                : existing.status,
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

    const existingDesign = await ctx.db
      .query("cmsDesign")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (!existingDesign) {
      await ctx.db.insert("cmsDesign", {
        key: "global",
        settings: design,
        updatedAt,
        updatedBy: identity.email,
      });
    }
    await logActivity(ctx, identity.email, "Imported", "Workspace", "Browser content imported");
    return { importedRecords };
  },
});

export const backfillEmptyContent = mutation({
  args: {
    records: v.array(v.object({ recordId: v.string(), content: cmsPageContent })),
  },
  handler: async (ctx, { records }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const updatedAt = Date.now();
    let updatedRecords = 0;

    for (const record of records) {
      const existing = await ctx.db
        .query("cmsRecords")
        .withIndex("by_record_id", (q) => q.eq("recordId", record.recordId))
        .first();
      if (!existing || Object.keys(existing.content).length > 0) continue;
      await ctx.db.patch(existing._id, {
        content: record.content,
        updatedAt,
        updatedBy: identity.email,
      });
      updatedRecords += 1;
    }

    return { updatedRecords };
  },
});

export const saveRecord = mutation({
  args: { record: recordInput },
  handler: async (ctx, { record }) => {
    const identity = await adminIdentity(ctx, "Editor");
    if (!record.title.trim() || !record.recordId.trim()) {
      throw new Error("A title and record ID are required.");
    }
    const existing = await ctx.db
      .query("cmsRecords")
      .withIndex("by_record_id", (q) => q.eq("recordId", record.recordId))
      .first();
    const slugRecord = record.slug
      ? await ctx.db
          .query("cmsRecords")
          .withIndex("by_slug", (q) => q.eq("slug", record.slug!))
          .first()
      : null;
    if (slugRecord && slugRecord._id !== existing?._id) {
      throw new Error("That page slug is already in use.");
    }
    if (existing) {
      await saveRevision(
        ctx,
        {
          recordId: existing.recordId,
          title: existing.title,
          status: existing.status,
          content: existing.content,
        },
        identity.email,
      );
    }
    const updatedAt = Date.now();
    const value = { ...record, updatedAt, updatedBy: identity.email };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsRecords", value);
    await logActivity(
      ctx,
      identity.email,
      existing ? (record.status === "Published" ? "Published" : "Updated") : "Created",
      record.type,
      record.title,
      record.slug,
    );
  },
});

export const deleteRecord = mutation({
  args: { recordId: v.string() },
  handler: async (ctx, { recordId }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const record = await ctx.db
      .query("cmsRecords")
      .withIndex("by_record_id", (q) => q.eq("recordId", recordId))
      .first();
    if (record) {
      const revisions = await ctx.db
        .query("revisions")
        .withIndex("by_record_id", (q) => q.eq("recordId", record.recordId))
        .collect();
      for (const revision of revisions) await ctx.db.delete(revision._id);
      await ctx.db.delete(record._id);
      await logActivity(ctx, identity.email, "Deleted", record.type, record.title);
    }
  },
});

export const listRevisions = query({
  args: { recordId: v.string() },
  handler: async (ctx, { recordId }) => {
    await adminIdentity(ctx);
    const revisions = await ctx.db
      .query("revisions")
      .withIndex("by_record_id", (q) => q.eq("recordId", recordId))
      .order("desc")
      .take(20);
    return revisions;
  },
});

export const restoreRevision = mutation({
  args: { revisionId: v.id("revisions") },
  handler: async (ctx, { revisionId }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const revision = await ctx.db.get(revisionId);
    if (!revision) throw new Error("That revision no longer exists.");
    const record = await ctx.db
      .query("cmsRecords")
      .withIndex("by_record_id", (q) => q.eq("recordId", revision.recordId))
      .first();
    if (!record) throw new Error("The page for this revision no longer exists.");

    await saveRevision(
      ctx,
      {
        recordId: record.recordId,
        title: record.title,
        status: record.status,
        content: record.content,
      },
      identity.email,
    );
    await ctx.db.patch(record._id, {
      title: revision.title,
      status: revision.status,
      content: revision.content,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    });
    await logActivity(ctx, identity.email, "Restored", record.type, record.title, "Previous revision");
    return revision.content;
  },
});

export const saveDesign = mutation({
  args: { settings: cmsDesign },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const existing = await ctx.db
      .query("cmsDesign")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    const value = {
      key: "global" as const,
      settings,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsDesign", value);
    await logActivity(ctx, identity.email, "Updated", "Design", "Design & identity");
  },
});

/* ------------------------------------------------------------------ */
/* Sponsors & partners                                                 */
/* ------------------------------------------------------------------ */

export const listPublishedPartners = query({
  args: {},
  handler: async (ctx) => {
    const partners = await ctx.db
      .query("partners")
      .withIndex("by_order")
      .order("asc")
      .collect();
    return partners
      .filter((partner) => partner.published)
      .map((partner) => ({
        id: partner._id,
        name: partner.name,
        tier: partner.tier,
        logo: partner.logo ?? "",
        url: partner.url ?? "",
        description: partner.description ?? "",
        featured: partner.featured,
        order: partner.order,
      }));
  },
});

export const getPartnerSettings = query({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("partnerSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (!settings) return null;
    return {
      enabled: settings.enabled,
      eyebrow: settings.eyebrow,
      heading: settings.heading,
      intro: settings.intro,
      speedSeconds: settings.speedSeconds,
      direction: settings.direction,
      pauseOnHover: settings.pauseOnHover,
      grayscale: settings.grayscale,
      showTier: settings.showTier,
    };
  },
});

export const getAdminPartnerSettings = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (
      (await ctx.db
        .query("partnerSettings")
        .withIndex("by_key", (q) => q.eq("key", "global"))
        .first()) ?? null
    );
  },
});

export const savePartnerSettings = mutation({
  args: { settings: partnerSettingsInput },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const existing = await ctx.db
      .query("partnerSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    const value = {
      key: "global" as const,
      ...settings,
      eyebrow: cleanText(settings.eyebrow, 80),
      heading: cleanText(settings.heading, 160),
      intro: cleanText(settings.intro, 400),
      speedSeconds: Math.min(120, Math.max(8, Math.round(settings.speedSeconds))),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("partnerSettings", value);
    await logActivity(ctx, identity.email, "Updated", "Partners", "Carousel settings");
  },
});

export const listPartners = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.db.query("partners").withIndex("by_order").order("asc").collect();
  },
});

export const savePartner = mutation({
  args: {
    partner: v.object({
      id: v.optional(v.string()),
      name: v.string(),
      tier: partnerTier,
      logo: v.optional(v.string()),
      url: v.optional(v.string()),
      description: v.optional(v.string()),
      order: v.number(),
      published: v.boolean(),
      featured: v.boolean(),
    }),
  },
  handler: async (ctx, { partner }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const name = cleanText(partner.name, 120);
    if (name.length < 2) throw new Error("Enter the partner's name.");
    const now = Date.now();
    const value = {
      name,
      tier: partner.tier,
      logo: cleanText(partner.logo, 1000) || undefined,
      url: safeHref(partner.url),
      description: cleanText(partner.description, 400) || undefined,
      order: Number.isFinite(partner.order) ? partner.order : 0,
      published: partner.published,
      featured: partner.featured,
      updatedAt: now,
      updatedBy: identity.email,
    };

    if (partner.id) {
      const existing = await ctx.db.get(partner.id as Id<"partners">);
      if (!existing) throw new Error("That partner no longer exists.");
      await ctx.db.patch(existing._id, value);
      await logActivity(ctx, identity.email, "Updated", "Partner", name);
      return existing._id;
    }

    const id = await ctx.db.insert("partners", { ...value, createdAt: now });
    await logActivity(ctx, identity.email, "Created", "Partner", name);
    return id;
  },
});

export const deletePartner = mutation({
  args: { id: v.id("partners") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const partner = await ctx.db.get(id);
    if (!partner) return;
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Deleted", "Partner", partner.name);
  },
});

export const movePartner = mutation({
  args: { id: v.id("partners"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, { id, direction }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const partners = await ctx.db.query("partners").withIndex("by_order").order("asc").collect();
    const index = partners.findIndex((partner) => partner._id === id);
    if (index === -1) return;
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= partners.length) return;
    const current = partners[index];
    const neighbour = partners[target];
    await ctx.db.patch(current._id, { order: neighbour.order });
    await ctx.db.patch(neighbour._id, { order: current.order });
    await logActivity(ctx, identity.email, "Reordered", "Partners", current.name);
  },
});

/* ------------------------------------------------------------------ */
/* Site settings                                                       */
/* ------------------------------------------------------------------ */

export const getSiteSettings = query({
  args: {},
  handler: async (ctx) => {
    const settings = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (!settings) return null;
    return {
      companyName: settings.companyName,
      tagline: settings.tagline,
      email: settings.email,
      phone: settings.phone,
      location: settings.location,
      hours: settings.hours,
      socials: settings.socials,
      announcementEnabled: settings.announcementEnabled,
      announcementText: settings.announcementText,
      announcementHref: settings.announcementHref,
      announcementLabel: settings.announcementLabel,
      newsletterEnabled: settings.newsletterEnabled,
      newsletterHeading: settings.newsletterHeading,
      newsletterCopy: settings.newsletterCopy,
      newsletterSuccess: settings.newsletterSuccess,
    };
  },
});

export const getAdminSiteSettings = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (
      (await ctx.db
        .query("siteSettings")
        .withIndex("by_key", (q) => q.eq("key", "global"))
        .first()) ?? null
    );
  },
});

export const saveSiteSettings = mutation({
  args: { settings: siteSettingsInput },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const email = cleanText(settings.email, 254);
    if (email && !EMAIL_PATTERN.test(email)) throw new Error("Enter a valid contact email.");
    const value = {
      key: "global" as const,
      companyName: cleanText(settings.companyName, 120),
      tagline: cleanText(settings.tagline, 240),
      email,
      phone: cleanText(settings.phone, 60),
      location: cleanText(settings.location, 120),
      hours: cleanText(settings.hours, 120),
      socials: settings.socials
        .map((social) => ({
          label: cleanText(social.label, 40),
          href: safeHref(social.href) ?? "",
        }))
        .filter((social) => social.label && social.href)
        .slice(0, 8),
      announcementEnabled: settings.announcementEnabled,
      announcementText: cleanText(settings.announcementText, 160),
      announcementHref: safeHref(settings.announcementHref) ?? "",
      announcementLabel: cleanText(settings.announcementLabel, 40),
      newsletterEnabled: settings.newsletterEnabled,
      newsletterHeading: cleanText(settings.newsletterHeading, 120),
      newsletterCopy: cleanText(settings.newsletterCopy, 300),
      newsletterSuccess: cleanText(settings.newsletterSuccess, 200),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    const existing = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("siteSettings", value);
    await logActivity(ctx, identity.email, "Updated", "Settings", "Website settings");
  },
});

/* ------------------------------------------------------------------ */
/* Media library                                                       */
/* ------------------------------------------------------------------ */

export const generateMediaUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx, "Editor");
    return await ctx.storage.generateUploadUrl();
  },
});

export const getMediaUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => await ctx.storage.getUrl(storageId),
});

export const registerMediaAsset = mutation({
  args: {
    storageId: v.id("_storage"),
    name: v.string(),
    kind: v.union(v.literal("image"), v.literal("video")),
    mimeType: v.string(),
    size: v.number(),
    altText: v.optional(v.string()),
    folder: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await adminIdentity(ctx, "Editor");
    if (args.size <= 0 || args.size > 100 * 1024 * 1024) {
      throw new Error("Uploads must be smaller than 100 MB.");
    }
    const existing = await ctx.db
      .query("mediaAssets")
      .withIndex("by_storage_id", (q) => q.eq("storageId", args.storageId))
      .first();
    if (existing) return existing._id;
    return await ctx.db.insert("mediaAssets", {
      storageId: args.storageId,
      name: cleanText(args.name, 160) || "Untitled media",
      kind: args.kind,
      mimeType: cleanText(args.mimeType, 120),
      size: args.size,
      altText: cleanText(args.altText, 240) || undefined,
      folder: cleanText(args.folder, 80) || undefined,
      createdAt: Date.now(),
      uploadedBy: identity.email,
    });
  },
});

export const listMediaAssets = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const assets = await ctx.db
      .query("mediaAssets")
      .withIndex("by_created_at")
      .order("desc")
      .take(200);
    return await Promise.all(
      assets.map(async (asset) => ({
        ...asset,
        url: (await ctx.storage.getUrl(asset.storageId)) ?? "",
      })),
    );
  },
});

export const updateMediaAsset = mutation({
  args: {
    id: v.id("mediaAssets"),
    name: v.string(),
    altText: v.optional(v.string()),
    folder: v.optional(v.string()),
  },
  handler: async (ctx, { id, name, altText, folder }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const asset = await ctx.db.get(id);
    if (!asset) throw new Error("That media asset no longer exists.");
    await ctx.db.patch(id, {
      name: cleanText(name, 160) || asset.name,
      altText: cleanText(altText, 240) || undefined,
      folder: cleanText(folder, 80) || undefined,
    });
    await logActivity(ctx, identity.email, "Updated", "Media", asset.name);
  },
});

export const deleteMediaAsset = mutation({
  args: { id: v.id("mediaAssets") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const asset = await ctx.db.get(id);
    if (!asset) return;
    await ctx.storage.delete(asset.storageId);
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Deleted", "Media", asset.name);
  },
});

export const deleteMedia = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const identity = await adminIdentity(ctx, "Editor");
    await ctx.storage.delete(storageId as Id<"_storage">);
    await logActivity(ctx, identity.email, "Deleted", "Media", String(storageId));
  },
});

/* ------------------------------------------------------------------ */
/* Team & access                                                       */
/* ------------------------------------------------------------------ */

export const listMembers = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rootEmails = adminEmails();
    const members = await ctx.db.query("cmsMembers").collect();
    return {
      members: members
        .filter((member) => !rootEmails.includes(member.email))
        .sort((a, b) => b.createdAt - a.createdAt),
      rootEmails,
    };
  },
});

export const saveMember = mutation({
  args: {
    email: v.string(),
    name: v.string(),
    role: v.union(v.literal("Owner"), v.literal("Editor"), v.literal("Viewer")),
    status: v.union(v.literal("Active"), v.literal("Disabled")),
  },
  handler: async (ctx, { email, name, role, status }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const normalizedEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) throw new Error("Enter a valid email address.");
    if (normalizedEmail === identity.email && status === "Disabled") {
      throw new Error("You cannot disable your own CMS access.");
    }
    const existing = await ctx.db
      .query("cmsMembers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();
    if (existing) {
      await ctx.db.patch(existing._id, {
        name: cleanText(name, 120) || normalizedEmail,
        role,
        status,
      });
    } else {
      await ctx.db.insert("cmsMembers", {
        email: normalizedEmail,
        name: cleanText(name, 120) || normalizedEmail,
        role,
        status,
        addedBy: identity.email,
        createdAt: Date.now(),
      });
    }
    await logActivity(ctx, identity.email, existing ? "Updated" : "Invited", "Access", normalizedEmail, role);
  },
});

export const deleteMember = mutation({
  args: { id: v.id("cmsMembers") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const member = await ctx.db.get(id);
    if (!member) return;
    if (member.email === identity.email) throw new Error("You cannot remove your own CMS access.");
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Removed", "Access", member.email);
  },
});

/* ------------------------------------------------------------------ */
/* Activity, subscribers & enquiries                                   */
/* ------------------------------------------------------------------ */

export const listActivity = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.db
      .query("activity")
      .withIndex("by_created_at")
      .order("desc")
      .take(40);
  },
});

export const createSubscriber = mutation({
  args: { email: v.string(), source: v.string(), website: v.optional(v.string()) },
  handler: async (ctx, { email, source, website }) => {
    if (website?.trim()) return { created: false };
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      throw new Error("Enter a valid email address.");
    }
    const existing = await ctx.db
      .query("subscribers")
      .withIndex("by_email", (q) => q.eq("email", normalizedEmail))
      .first();
    const now = Date.now();
    if (!existing) {
      const recent = await ctx.db
        .query("subscribers")
        .withIndex("by_created_at", (q) => q.gte("createdAt", now - 10 * 60_000))
        .take(PUBLIC_FLOOD_LIMIT + 1);
      if (recent.length > PUBLIC_FLOOD_LIMIT) {
        throw new Error("We're receiving a lot of signups right now. Please try again in a few minutes.");
      }
    }
    if (existing) {
      if (existing.status === "Unsubscribed") {
        await ctx.db.patch(existing._id, { status: "Subscribed", updatedAt: now });
      }
      return { created: false };
    }
    await ctx.db.insert("subscribers", {
      email: normalizedEmail,
      source: cleanText(source, 60) || "Website",
      status: "Subscribed",
      createdAt: now,
      updatedAt: now,
    });
    return { created: true };
  },
});

export const listSubscribers = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await ctx.db
      .query("subscribers")
      .withIndex("by_created_at")
      .order("desc")
      .take(500);
  },
});

export const updateSubscriberStatus = mutation({
  args: {
    id: v.id("subscribers"),
    status: v.union(v.literal("Subscribed"), v.literal("Unsubscribed")),
  },
  handler: async (ctx, { id, status }) => {
    await adminIdentity(ctx, "Editor");
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
  },
});

export const deleteSubscriber = mutation({
  args: { id: v.id("subscribers") },
  handler: async (ctx, { id }) => {
    await adminIdentity(ctx, "Editor");
    await ctx.db.delete(id);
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
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      throw new Error("Enter a valid email address.");
    }
    if (message.length < 5 || message.length > 10000) {
      throw new Error("Your message must be between 5 and 10,000 characters.");
    }

    const now = Date.now();
    const recent = await ctx.db
      .query("enquiries")
      .withIndex("by_created_at", (q) => q.gte("createdAt", now - 10 * 60_000))
      .take(PUBLIC_FLOOD_LIMIT + 1);
    if (recent.length > PUBLIC_FLOOD_LIMIT) {
      throw new Error("We're receiving a lot of enquiries right now. Please try again in a few minutes.");
    }
    if (recent.some((row) => row.email === email && row.createdAt > now - 2 * 60_000)) {
      throw new Error("We've just received an enquiry from this email address. We'll be in touch soon.");
    }

    const optional = (value: string | undefined, max = 500) => cleanText(value, max) || undefined;
    const enquiry = {
      kind: submission.kind,
      name,
      email,
      message,
      consent: submission.consent,
      organisation: optional(submission.organisation, 200),
      phone: optional(submission.phone, 40),
      type: optional(submission.type, 120),
      location: optional(submission.location, 200),
      timeframe: optional(submission.timeframe, 200),
      audience: optional(submission.audience, 200),
      platform: optional(submission.platform, 200),
      area: optional(submission.area, 120),
      portfolio: safeHref(submission.portfolio),
      summary: optional(submission.summary, 1000),
    };
    const id = await ctx.db.insert("enquiries", { ...enquiry, status: "New", createdAt: now });
    await ctx.scheduler.runAfter(0, internal.notify.newEnquiry, {
      kind: enquiry.kind,
      name: enquiry.name,
      email: enquiry.email,
      organisation: enquiry.organisation,
      phone: enquiry.phone,
      type: enquiry.type,
      message: enquiry.message,
    });
    return id;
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
  args: {
    id: v.id("enquiries"),
    status: v.union(v.literal("New"), v.literal("In progress"), v.literal("Closed")),
  },
  handler: async (ctx, { id, status }) => {
    const identity = await adminIdentity(ctx, "Editor");
    await ctx.db.patch(id, { status });
    await logActivity(ctx, identity.email, "Updated", "Enquiry", status);
  },
});

export const deleteEnquiry = mutation({
  args: { id: v.id("enquiries") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor");
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Deleted", "Enquiry", "Enquiry record");
  },
});
