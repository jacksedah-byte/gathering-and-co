import { v, type Infer } from "convex/values";
import { emit } from "./tgc";
import { internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { closingCta, cmsDesign, cmsPageContent, season, siteExtras } from "./schema";
import { internal } from "./_generated/api";
import {
  adminEmails,
  adminIdentity,
  cleanText,
  EMAIL_PATTERN,
  getCmsSettings,
  logActivity,
  randomToken,
  requireIdentity,
  safeHref,
  saveSettingsRevision,
  scheduleRevalidate,
  type CmsRole,
} from "./lib";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_BOOKING_URL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";
import { COLLECTIONS } from "./collections";
import { emailConfigured, siteUrl } from "./email";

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
  v.literal("Client"),
  v.literal("Collaborator"),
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
  partnershipsEmail: v.optional(v.string()),
  whatsappNumber: v.optional(v.string()),
  bookingUrl: v.optional(v.string()),
  streetAddress: v.optional(v.string()),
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
  extras: v.optional(siteExtras),
});

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
function cleanExtras(extras: Infer<typeof siteExtras> | undefined): Infer<typeof siteExtras> {
  if (!extras) return {};
  const date = (value?: string) => (value && DATE_ONLY.test(value) ? value : undefined);
  const num = (value: number | undefined, min: number, max: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : undefined);
  const code = cleanText(extras.searchConsoleCode, 120).replace(/^.*content=["']?([^"' >]+).*$/i, "$1").replace(/[^A-Za-z0-9_-]/g, "");
  return {
    announcementStart: date(extras.announcementStart),
    announcementEnd: date(extras.announcementEnd),
    popupEnabled: !!extras.popupEnabled,
    popupTitle: cleanText(extras.popupTitle, 120),
    popupBody: cleanText(extras.popupBody, 600),
    popupImage: cleanText(extras.popupImage, 500) || undefined,
    popupButtonLabel: cleanText(extras.popupButtonLabel, 40),
    popupButtonHref: safeHref(extras.popupButtonHref ?? "") ?? "",
    popupDelaySeconds: num(extras.popupDelaySeconds, 0, 120) ?? 6,
    popupPages: cleanText(extras.popupPages, 400) || "all",
    popupFrequencyDays: num(extras.popupFrequencyDays, 0, 365) ?? 7,
    popupStart: date(extras.popupStart),
    popupEnd: date(extras.popupEnd),
    floatingContact: extras.floatingContact ?? "off",
    searchConsoleCode: code || undefined,
    structuredData: extras.structuredData !== false,
    searchEnabled: extras.searchEnabled !== false,
    seasons: extras.seasons === undefined ? undefined : extras.seasons.slice(0, 24).map(cleanSeason),
    ctas: extras.ctas === undefined ? undefined : extras.ctas.slice(0, 20).map(cleanCta),
  };
}

const CTA_ICON_NAMES = ["calendar", "layers", "megaphone", "people", "handshake", "spark", "globe", "ticket", "mic", "chart"];
function cleanCta(c: Infer<typeof closingCta>): Infer<typeof closingCta> {
  const href = (value: string) => safeHref(value) ?? "";
  return {
    id: cleanText(c.id, 60).replace(/[^A-Za-z0-9_-]/g, "") || `cta-${Date.now()}`,
    name: cleanText(c.name, 80) || "Call to action",
    enabled: !!c.enabled,
    pages: cleanText(c.pages, 600) || "all",
    kicker: cleanText(c.kicker, 80),
    headline: cleanText(c.headline, 80),
    highlight: cleanText(c.highlight, 80),
    body: cleanText(c.body, 500),
    primaryLabel: cleanText(c.primaryLabel, 50),
    primaryHref: href(c.primaryHref),
    secondaryLabel: cleanText(c.secondaryLabel, 50),
    secondaryHref: href(c.secondaryHref),
    image: cleanText(c.image, 500) || undefined,
    imageAlt: cleanText(c.imageAlt, 200),
    cards: c.cards.slice(0, 4).map((k) => ({ icon: CTA_ICON_NAMES.includes(k.icon) ? k.icon : "spark", label: cleanText(k.label, 60), href: k.href ? href(k.href) || undefined : undefined })).filter((k) => k.label),
  };
}

const THEMES = ["festive", "new-year", "eid", "diwali", "easter", "kenya", "valentines", "brand"] as const;
function cleanSeason(s: Infer<typeof season>): Infer<typeof season> {
  const date = (value?: string) => (value && DATE_ONLY.test(value) ? value : undefined);
  const href = (value: string) => safeHref(value) ?? "";
  return {
    id: cleanText(s.id, 60).replace(/[^A-Za-z0-9_-]/g, "") || `season-${Date.now()}`,
    name: cleanText(s.name, 80) || "Season",
    enabled: !!s.enabled,
    start: date(s.start),
    end: date(s.end),
    theme: THEMES.includes(s.theme) ? s.theme : "brand",
    logoAccent: s.logoAccent === "santa-hat" ? "santa-hat" : "none",
    heroEnabled: !!s.heroEnabled,
    kicker: cleanText(s.kicker, 80),
    headline: cleanText(s.headline, 80),
    highlight: cleanText(s.highlight, 80),
    body: cleanText(s.body, 500),
    primaryLabel: cleanText(s.primaryLabel, 50),
    primaryHref: href(s.primaryHref),
    secondaryLabel: cleanText(s.secondaryLabel, 50),
    secondaryHref: href(s.secondaryHref),
    noticeTitle: cleanText(s.noticeTitle, 60),
    noticeBody: cleanText(s.noticeBody, 300),
    badgeTop: cleanText(s.badgeTop, 40),
    badgeTitle: cleanText(s.badgeTitle, 60),
    badgeNote: cleanText(s.badgeNote, 80),
  };
}

/** Maximum public submissions (per form) accepted in any 10-minute window. */
const PUBLIC_FLOOD_LIMIT = 30;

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
        sections: null as string[] | null,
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
        sections: null as string[] | null,
      };
    }

    const isRoot = adminEmails().includes(email);
    const member = await ctx.db
      .query("cmsMembers")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    const now = Date.now();
    const active = isRoot || (member?.status === "Active" && (!member.inviteExpiresAt || member.inviteExpiresAt > now));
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
      sections: role === "Owner" ? null : member?.sections?.length ? member.sections : null,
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

    if (!isRoot && (!member || member.status !== "Active" || (member.inviteExpiresAt && member.inviteExpiresAt <= now))) {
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
    return record?.status === "Published" && !record.deletedAt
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
    const records = (await ctx.db.query("cmsRecords").collect()).filter((record) => !record.deletedAt);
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
    const identity = await adminIdentity(ctx, "Editor", "pages");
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
      throw new Error(slugRecord.deletedAt ? "That page address belongs to a page in the bin. Restore or delete it first." : "That page slug is already in use.");
    }
    const settings = await getCmsSettings(ctx);
    const goingLive = record.status === "Published" && existing?.status !== "Published";
    const contentChangedWhileLive = existing?.status === "Published" && record.status === "Published";
    if (settings.requireApproval && identity.role !== "Owner" && (goingLive || contentChangedWhileLive)) {
      throw new Error("Publishing needs an Owner's approval. Save it as Review and an Owner can publish it.");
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
    await scheduleRevalidate(ctx, ["pages", `page:${record.slug ?? record.recordId}`]);
  },
});

export const deleteRecord = mutation({
  args: { recordId: v.string() },
  handler: async (ctx, { recordId }) => {
    const identity = await adminIdentity(ctx, "Editor", "pages");
    const record = await ctx.db
      .query("cmsRecords")
      .withIndex("by_record_id", (q) => q.eq("recordId", recordId))
      .first();
    if (record && !record.deletedAt) {
      await ctx.db.patch(record._id, { deletedAt: Date.now(), deletedBy: identity.email });
      await logActivity(ctx, identity.email, "Moved to bin", record.type, record.title);
      await scheduleRevalidate(ctx, ["pages", `page:${record.slug ?? record.recordId}`]);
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
    const identity = await adminIdentity(ctx, "Editor", "pages");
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
    await scheduleRevalidate(ctx, ["pages", `page:${record.slug ?? record.recordId}`]);
    return revision.content;
  },
});

export const saveDesign = mutation({
  args: { settings: cmsDesign },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor", "design");
    const existing = await ctx.db
      .query("cmsDesign")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (existing) await saveSettingsRevision(ctx, "design", "Design & identity", existing.settings, identity.email);
    const value = {
      key: "global" as const,
      settings,
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsDesign", value);
    await logActivity(ctx, identity.email, "Updated", "Design", "Design & identity");
    await scheduleRevalidate(ctx, ["design"]);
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
      .filter((partner) => partner.published && !partner.deletedAt)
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
    const identity = await adminIdentity(ctx, "Editor", "partners");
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
    if (existing) {
      const { _id, _creationTime, ...previous } = existing;
      void _id; void _creationTime;
      await saveSettingsRevision(ctx, "partnerSettings", "Partner carousel", previous, identity.email);
      await ctx.db.patch(existing._id, value);
    } else await ctx.db.insert("partnerSettings", value);
    await logActivity(ctx, identity.email, "Updated", "Partners", "Carousel settings");
    await scheduleRevalidate(ctx, ["partners"]);
  },
});

export const listPartners = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (await ctx.db.query("partners").withIndex("by_order").order("asc").collect()).filter((partner) => !partner.deletedAt);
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
    const identity = await adminIdentity(ctx, "Editor", "partners");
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
      const { _id, _creationTime, ...previous } = existing;
      void _creationTime;
      await saveSettingsRevision(ctx, "partner", existing.name, previous, identity.email, _id);
      await ctx.db.patch(existing._id, value);
      await logActivity(ctx, identity.email, "Updated", "Partner", name);
      await scheduleRevalidate(ctx, ["partners"]);
      return existing._id;
    }

    const id = await ctx.db.insert("partners", { ...value, createdAt: now });
    await logActivity(ctx, identity.email, "Created", "Partner", name);
    await scheduleRevalidate(ctx, ["partners"]);
    return id;
  },
});

export const deletePartner = mutation({
  args: { id: v.id("partners") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "partners");
    const partner = await ctx.db.get(id);
    if (!partner || partner.deletedAt) return;
    await ctx.db.patch(id, { deletedAt: Date.now(), deletedBy: identity.email, published: false });
    await logActivity(ctx, identity.email, "Moved to bin", "Partner", partner.name);
    await scheduleRevalidate(ctx, ["partners"]);
  },
});

export const movePartner = mutation({
  args: { id: v.id("partners"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, { id, direction }) => {
    const identity = await adminIdentity(ctx, "Editor", "partners");
    const partners = (await ctx.db.query("partners").withIndex("by_order").order("asc").collect()).filter((partner) => !partner.deletedAt);
    const index = partners.findIndex((partner) => partner._id === id);
    if (index === -1) return;
    const target = direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= partners.length) return;
    const current = partners[index];
    const neighbour = partners[target];
    await ctx.db.patch(current._id, { order: neighbour.order });
    await ctx.db.patch(neighbour._id, { order: current.order });
    await logActivity(ctx, identity.email, "Reordered", "Partners", current.name);
    await scheduleRevalidate(ctx, ["partners"]);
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
      email: settings.email || DEFAULT_CONTACT_EMAIL,
      partnershipsEmail: settings.partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL,
      whatsappNumber: settings.whatsappNumber ?? "",
      bookingUrl: settings.bookingUrl ?? DEFAULT_BOOKING_URL,
      streetAddress: settings.streetAddress ?? "",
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
      extras: settings.extras ?? {},
    };
  },
});

export const getAdminSiteSettings = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const settings = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (!settings) return null;
    return {
      ...settings,
      email: settings.email || DEFAULT_CONTACT_EMAIL,
      partnershipsEmail: settings.partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL,
    };
  },
});

export const saveSiteSettings = mutation({
  args: { settings: siteSettingsInput },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor", "settings");
    const email = cleanText(settings.email, 254).toLowerCase();
    if (email && !EMAIL_PATTERN.test(email)) throw new Error("Enter a valid general enquiries email.");
    const partnershipsEmail = cleanText(settings.partnershipsEmail, 254).toLowerCase();
    if (partnershipsEmail && !EMAIL_PATTERN.test(partnershipsEmail)) throw new Error("Enter a valid partnerships email.");
    const value = {
      key: "global" as const,
      companyName: cleanText(settings.companyName, 120),
      tagline: cleanText(settings.tagline, 240),
      email: email || DEFAULT_CONTACT_EMAIL,
      partnershipsEmail: partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL,
      whatsappNumber: cleanText(settings.whatsappNumber, 30).replace(/[^\d+ ]/g, ""),
      bookingUrl: (settings.bookingUrl ?? "").trim().startsWith("https://") ? safeHref(cleanText(settings.bookingUrl, 500)) ?? "" : "",
      streetAddress: cleanText(settings.streetAddress, 200),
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
      extras: cleanExtras(settings.extras),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    const existing = await ctx.db
      .query("siteSettings")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    if (existing) {
      const { _id, _creationTime, ...previous } = existing;
      void _id; void _creationTime;
      await saveSettingsRevision(ctx, "siteSettings", "Website settings", previous, identity.email);
      await ctx.db.patch(existing._id, value);
    } else await ctx.db.insert("siteSettings", value);
    await logActivity(ctx, identity.email, "Updated", "Settings", "Website settings");
    await scheduleRevalidate(ctx, ["site"]);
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
    kind: v.union(v.literal("image"), v.literal("video"), v.literal("document")),
    mimeType: v.string(),
    size: v.number(),
    altText: v.optional(v.string()),
    folder: v.optional(v.string()),
    width: v.optional(v.number()),
    height: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await adminIdentity(ctx, "Editor");
    const limit = args.kind === "video" ? 100 : args.kind === "document" ? 50 : 20;
    if (args.size <= 0 || args.size > limit * 1024 * 1024) {
      throw new Error(`${args.kind === "video" ? "Videos" : args.kind === "document" ? "Documents" : "Images"} must be smaller than ${limit} MB.`);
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
      width: args.width,
      height: args.height,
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
      .take(1000);
    return await Promise.all(
      assets.filter((asset) => !asset.deletedAt).map(async (asset) => ({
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
    focalX: v.optional(v.number()),
    focalY: v.optional(v.number()),
  },
  handler: async (ctx, { id, name, altText, folder, focalX, focalY }) => {
    const identity = await adminIdentity(ctx, "Editor", "media");
    const asset = await ctx.db.get(id);
    if (!asset) throw new Error("That media asset no longer exists.");
    const cleanAlt = cleanText(altText, 240);
    if (asset.kind === "image" && !cleanAlt) throw new Error("Add a description (alt text) before saving this image. It helps people who can't see the photo and improves search results.");
    const clamp = (value: number | undefined) => value === undefined ? undefined : Math.min(100, Math.max(0, Math.round(value)));
    await ctx.db.patch(id, {
      name: cleanText(name, 160) || asset.name,
      altText: cleanAlt || undefined,
      folder: cleanText(folder, 80) || undefined,
      focalX: clamp(focalX),
      focalY: clamp(focalY),
    });
    await scheduleRevalidate(ctx, ["media"]);
    await logActivity(ctx, identity.email, "Updated", "Media", asset.name);
  },
});

export const deleteMediaAsset = mutation({
  args: { id: v.id("mediaAssets") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "media");
    const asset = await ctx.db.get(id);
    if (!asset || asset.deletedAt) return;
    await ctx.db.patch(id, { deletedAt: Date.now(), deletedBy: identity.email });
    await logActivity(ctx, identity.email, "Moved to bin", "Media", asset.name);
  },
});

export const deleteMedia = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const identity = await adminIdentity(ctx, "Editor");
    const registered = await ctx.db
      .query("mediaAssets")
      .withIndex("by_storage_id", (q) => q.eq("storageId", storageId))
      .first();
    if (registered) throw new Error("This file is in the media library. Delete it from there instead.");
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
    sections: v.optional(v.array(v.string())),
    inviteExpiresAt: v.optional(v.number()),
  },
  handler: async (ctx, { email, name, role, status, sections, inviteExpiresAt }) => {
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
        sections: role === "Owner" ? undefined : sections?.slice(0, 40),
        inviteExpiresAt: inviteExpiresAt ?? undefined,
      });
    } else {
      await ctx.db.insert("cmsMembers", {
        email: normalizedEmail,
        name: cleanText(name, 120) || normalizedEmail,
        role,
        status,
        sections: role === "Owner" ? undefined : sections?.slice(0, 40),
        addedBy: identity.email,
        createdAt: Date.now(),
        inviteExpiresAt: inviteExpiresAt ?? undefined,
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
      .take(80);
  },
});

export const createSubscriber = mutation({
  args: {
    email: v.string(),
    source: v.string(),
    website: v.optional(v.string()),
    consentText: v.optional(v.string()),
  },
  handler: async (ctx, { email, source, website, consentText }) => {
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
    // Double opt-in: when email works, people confirm before they are added to the list.
    const doubleOptIn = emailConfigured() && Boolean(siteUrl());
    const confirmToken = randomToken();
    const confirm = async (address: string, token: string) => {
      await ctx.scheduler.runAfter(0, internal.newsletter.sendConfirmEmail, { email: address, token });
    };
    if (existing) {
      if (existing.status === "Unsubscribed") {
        if (doubleOptIn) {
          await ctx.db.patch(existing._id, {
            status: "Pending",
            updatedAt: now,
            consentAt: now,
            consentText: cleanText(consentText, 400) || "Subscribed through the website newsletter form.",
            confirmToken,
            confirmedAt: undefined,
            unsubscribeToken: existing.unsubscribeToken ?? randomToken(),
          });
          await confirm(normalizedEmail, confirmToken);
          return { created: false, pending: true };
        }
        await ctx.db.patch(existing._id, {
          status: "Subscribed",
          updatedAt: now,
          consentAt: now,
          consentText: cleanText(consentText, 400) || "Subscribed through the website newsletter form.",
          unsubscribeToken: existing.unsubscribeToken ?? randomToken(),
          confirmedAt: now,
        });
      }
      return { created: false, pending: existing.status === "Pending" };
    }
    await ctx.db.insert("subscribers", {
      email: normalizedEmail,
      source: cleanText(source, 60) || "Website",
      status: doubleOptIn ? "Pending" : "Subscribed",
      createdAt: now,
      updatedAt: now,
      consentAt: now,
      consentText: cleanText(consentText, 400) || "Subscribed through the website newsletter form.",
      unsubscribeToken: randomToken(),
      confirmToken: doubleOptIn ? confirmToken : undefined,
      confirmedAt: doubleOptIn ? undefined : now,
    });
    if (doubleOptIn) {
      await confirm(normalizedEmail, confirmToken);
      return { created: true, pending: true };
    }
    await emit(ctx, "os", "subscriber.created", { email: normalizedEmail });
    return { created: true, pending: false };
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
    await adminIdentity(ctx, "Editor", "newsletter");
    await ctx.db.patch(id, { status, updatedAt: Date.now() });
  },
});

export const deleteSubscriber = mutation({
  args: { id: v.id("subscribers") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "newsletter");
    const subscriber = await ctx.db.get(id);
    await ctx.db.delete(id);
    if (subscriber) await logActivity(ctx, identity.email, "Deleted", "Subscriber", subscriber.email);
  },
});

/** Today's date in Nairobi, as YYYY-MM-DD, for comparing with "Apply by" dates. */
function nairobiToday(now: number) {
  return new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
}

/** The opportunity an application is for, if it is published and still taking applications. */
async function openOpportunity(ctx: MutationCtx, slug: string, now: number) {
  const entry = await ctx.db
    .query("entries")
    .withIndex("by_collection_slug", (q) => q.eq("collection", "opportunities").eq("slug", slug))
    .first();
  let title: string;
  let data: Record<string, unknown>;
  if (entry) {
    if (entry.deletedAt || entry.status !== "Published") throw new Error("This opportunity is no longer open for applications.");
    title = entry.title;
    data = (entry.data ?? {}) as Record<string, unknown>;
  } else {
    // Built-in opportunities that have not been imported into the CMS yet.
    const seed = COLLECTIONS.opportunities.seeds.find((item) => item.slug === slug);
    if (!seed) throw new Error("We couldn't find this opportunity. Please go back and try again.");
    title = seed.title;
    data = seed.data as Record<string, unknown>;
  }
  if (data.applicationsClosed === true) throw new Error("Applications for this opportunity have closed.");
  const deadline = typeof data.deadline === "string" ? data.deadline : "";
  if (deadline && deadline < nairobiToday(now)) throw new Error("Applications for this opportunity have closed.");
  const questions = Array.isArray(data.applicationQuestions) ? data.applicationQuestions.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : [];
  return { title, questions };
}

export const createEnquiry = mutation({
  args: {
    kind: v.union(v.literal("project"), v.literal("partnership"), v.literal("collaborator"), v.literal("application"), v.literal("complaint"), v.literal("privacy")),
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
    consentText: v.optional(v.string()),
    answers: v.optional(v.array(v.object({ label: v.string(), value: v.string() }))),
    opportunity: v.optional(v.string()),
    sourcePath: v.optional(v.string()),
    landingPath: v.optional(v.string()),
    utmSource: v.optional(v.string()),
    utmMedium: v.optional(v.string()),
    utmCampaign: v.optional(v.string()),
    website: v.optional(v.string()),
    /** The form the visitor used, so its own auto-reply can be sent. */
    formKey: v.optional(v.string()),
    attachments: v.optional(v.array(v.object({ label: v.string(), fileName: v.string(), storageId: v.id("_storage") }))),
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
    let opportunityTitle: string | undefined;
    if (submission.kind === "application") {
      const slug = cleanText(submission.opportunity, 120);
      if (!slug) throw new Error("Choose an opportunity to apply for.");
      opportunityTitle = (await openOpportunity(ctx, slug, now)).title;
      const earlier = await ctx.db.query("enquiries").withIndex("by_email", (q) => q.eq("email", email)).collect();
      if (earlier.some((row) => row.kind === "application" && row.opportunity === slug && row.reviewStage !== "Withdrawn")) {
        throw new Error("You've already applied for this opportunity. We'll be in touch. To update your application, email us.");
      }
    } else if (recent.some((row) => row.email === email && row.createdAt > now - 2 * 60_000)) {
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
      consentText: optional(submission.consentText, 400) ?? "I agree that my information can be used to respond to this enquiry.",
      answers: submission.answers
        ?.map((answer) => ({ label: cleanText(answer.label, 200), value: cleanText(answer.value, 5000) }))
        .filter((answer) => answer.label && answer.value)
        .slice(0, 30),
      opportunity: optional(submission.opportunity, 120),
      sourcePath: optional(submission.sourcePath, 300),
      landingPath: optional(submission.landingPath, 300),
      utmSource: optional(submission.utmSource, 80),
      utmMedium: optional(submission.utmMedium, 80),
      utmCampaign: optional(submission.utmCampaign, 120),
    };
    const attachments = [];
    for (const file of (submission.attachments ?? []).slice(0, 3)) {
      const held = await ctx.db.query("enquiryUploads").withIndex("by_storage", (q) => q.eq("storageId", file.storageId)).first();
      const meta = held ? await ctx.db.system.get(file.storageId) : null;
      if (!held || !meta) throw new Error("One of your files has expired. Please attach it again.");
      await ctx.db.delete(held._id);
      attachments.push({ label: cleanText(file.label, 120) || "File", fileName: cleanText(file.fileName, 160) || "file", storageId: file.storageId, contentType: meta.contentType, size: meta.size });
    }
    const id = await ctx.db.insert("enquiries", {
      ...enquiry,
      ...(attachments.length ? { attachments } : {}),
      ...(opportunityTitle ? { opportunityTitle, reviewStage: "New" as const } : {}),
      status: "New",
      stage: "New",
      lastActivityAt: now,
      createdAt: now,
    });
    // A form can have its own reply email; when it does, it replaces the general acknowledgement.
    let autoReplied = false;
    const formKey = cleanText(submission.formKey, 60);
    if (formKey) {
      const form = await ctx.db.query("forms").withIndex("by_key", (q) => q.eq("key", formKey)).first();
      if (form?.autoReplyEnabled && form.autoReplyBody?.trim()) {
        autoReplied = true;
        await ctx.scheduler.runAfter(0, internal.notify.formAutoReply, {
          to: email,
          name,
          subject: form.autoReplySubject?.trim() || form.title,
          body: form.autoReplyBody,
          kind: enquiry.kind,
        });
      }
    }
    // GatherOS: applications become applicants, everything else becomes a lead.
    if (enquiry.kind === "application") await emit(ctx, "os", "application.created", { name: enquiry.name, email: enquiry.email, phone: enquiry.phone, opportunity: opportunityTitle ?? enquiry.type });
    else await emit(ctx, "os", "lead.created", { kind: enquiry.kind, name: enquiry.name, email: enquiry.email, phone: enquiry.phone, organisation: enquiry.organisation, subject: enquiry.type, message: enquiry.message, landingPath: enquiry.landingPath });
    await ctx.scheduler.runAfter(0, internal.notify.newEnquiry, {
      kind: enquiry.kind,
      name: enquiry.name,
      email: enquiry.email,
      organisation: enquiry.organisation,
      phone: enquiry.phone,
      type: opportunityTitle ?? enquiry.type,
      message: enquiry.message,
      files: attachments.length || undefined,
      acknowledged: autoReplied || undefined,
    });
    return id;
  },
});

async function withFileUrls(ctx: QueryCtx, rows: Doc<"enquiries">[]) {
  return await Promise.all(rows.map(async (row) => row.attachments?.length
    ? { ...row, attachments: await Promise.all(row.attachments.map(async (file) => ({ ...file, url: await ctx.storage.getUrl(file.storageId) }))) }
    : row));
}

/** Project, partnership and collaborator enquiries. Applications have their own list. */
export const listEnquiries = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("enquiries").withIndex("by_created_at").order("desc").collect();
    return await withFileUrls(ctx, rows.filter((row) => row.kind !== "application"));
  },
});

/** Applications to opportunities, newest first. */
export const listApplications = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("enquiries").withIndex("by_kind", (q) => q.eq("kind", "application")).order("desc").collect();
    return await withFileUrls(ctx, rows);
  },
});

/* Files sent with public forms ---------------------------------------- */

const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
const ATTACHMENT_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "image/jpeg",
  "image/png",
];

/** A one-time upload address for a file sent with a public form. */
export const generateEnquiryUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    const recent = await ctx.db
      .query("enquiryUploads")
      .withIndex("by_created_at", (q) => q.gte("createdAt", Date.now() - 10 * 60_000))
      .take(61);
    if (recent.length > 60) throw new Error("We're receiving a lot of files right now. Please try again in a few minutes.");
    return await ctx.storage.generateUploadUrl();
  },
});

/** Checks an uploaded file and holds it until the form is sent. */
export const registerEnquiryUpload = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    const meta = await ctx.db.system.get(storageId);
    if (!meta) throw new Error("The file didn't upload. Please try again.");
    const type = (meta.contentType ?? "").split(";")[0].trim().toLowerCase();
    if (meta.size > ATTACHMENT_MAX_BYTES || !ATTACHMENT_TYPES.includes(type)) {
      await ctx.storage.delete(storageId);
      throw new Error("Files must be a PDF, Word, PowerPoint, Excel, JPG or PNG file of 10 MB or less.");
    }
    const existing = await ctx.db.query("enquiryUploads").withIndex("by_storage", (q) => q.eq("storageId", storageId)).first();
    if (!existing) await ctx.db.insert("enquiryUploads", { storageId, createdAt: Date.now() });
    return storageId;
  },
});

/** Deletes files that were uploaded but never sent with a form. */
export const purgeUnsentUploads = internalMutation({
  args: {},
  handler: async (ctx) => {
    const old = await ctx.db
      .query("enquiryUploads")
      .withIndex("by_created_at", (q) => q.lt("createdAt", Date.now() - 6 * 60 * 60_000))
      .take(200);
    for (const row of old) {
      await ctx.storage.delete(row.storageId).catch(() => undefined);
      await ctx.db.delete(row._id);
    }
  },
});

async function deleteEnquiryFiles(ctx: MutationCtx, enquiry: Doc<"enquiries">) {
  for (const file of enquiry.attachments ?? []) await ctx.storage.delete(file.storageId).catch(() => undefined);
}

export const updateEnquiryStatus = mutation({
  args: {
    id: v.id("enquiries"),
    status: v.union(v.literal("New"), v.literal("In progress"), v.literal("Closed")),
  },
  handler: async (ctx, { id, status }) => {
    const identity = await adminIdentity(ctx, "Editor", "enquiries");
    await ctx.db.patch(id, { status, lastActivityAt: Date.now() });
    await logActivity(ctx, identity.email, "Updated", "Enquiry", status);
  },
});

export const deleteEnquiry = mutation({
  args: { id: v.id("enquiries") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const notes = await ctx.db.query("enquiryNotes").withIndex("by_enquiry", (q) => q.eq("enquiryId", id)).collect();
    for (const note of notes) await ctx.db.delete(note._id);
    const enquiry = await ctx.db.get(id);
    if (enquiry) await deleteEnquiryFiles(ctx, enquiry);
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Deleted", "Enquiry", "Enquiry record");
  },
});

/* ---------------- Page heroes: the photo and wording at the top of every page ---------------- */

const heroFields = v.object({
  image: v.optional(v.string()),
  title: v.optional(v.string()),
  lead: v.optional(v.string()),
  heroEyebrow: v.optional(v.string()),
  primaryActionLabel: v.optional(v.string()),
  primaryActionUrl: v.optional(v.string()),
  secondaryActionLabel: v.optional(v.string()),
  secondaryActionUrl: v.optional(v.string()),
  heroProofPoints: v.optional(v.array(v.string())),
  heroCaptionOne: v.optional(v.string()),
  heroCaptionTwo: v.optional(v.string()),
  heroBottomLeft: v.optional(v.string()),
  heroBottomRight: v.optional(v.string()),
});

/** The saved hero of every page that has one, keyed by its address. */
export const listHeroes = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const records = (await ctx.db.query("cmsRecords").collect()).filter((record) => !record.deletedAt && record.slug);
    return Object.fromEntries(records.map((record) => [record.slug!, {
      recordId: record.recordId,
      status: record.status,
      updatedAt: record.updatedAt,
      updatedBy: record.updatedBy,
      content: record.content,
    }]));
  },
});

/**
 * Saves a page's hero and puts it live. Only the hero changes: the page's other wording,
 * builder sections and search settings stay as they are. Empty fields fall back to the built-in hero.
 */
export const saveHero = mutation({
  args: { slug: v.string(), pageName: v.string(), hero: heroFields },
  handler: async (ctx, { slug, pageName, hero }) => {
    const identity = await adminIdentity(ctx, "Editor", "pages");
    const cleanSlug = slug.trim().replace(/^\/+|\/+$/g, "") || "home";
    if (!/^[a-z0-9][a-z0-9/-]*$/.test(cleanSlug)) throw new Error("That page address is not valid.");
    const tidy = (value: string | undefined) => (value && value.trim() ? value.trim() : undefined);
    const fields = {
      image: tidy(hero.image),
      title: tidy(hero.title),
      lead: tidy(hero.lead),
      heroEyebrow: tidy(hero.heroEyebrow),
      primaryActionLabel: tidy(hero.primaryActionLabel),
      primaryActionUrl: tidy(hero.primaryActionUrl),
      secondaryActionLabel: tidy(hero.secondaryActionLabel),
      secondaryActionUrl: tidy(hero.secondaryActionUrl),
      heroProofPoints: hero.heroProofPoints?.map((point) => point.trim()).filter(Boolean),
      heroCaptionOne: tidy(hero.heroCaptionOne),
      heroCaptionTwo: tidy(hero.heroCaptionTwo),
      heroBottomLeft: tidy(hero.heroBottomLeft),
      heroBottomRight: tidy(hero.heroBottomRight),
    };
    if (fields.heroProofPoints && !fields.heroProofPoints.length) fields.heroProofPoints = undefined;
    const existing = await ctx.db.query("cmsRecords").withIndex("by_slug", (q) => q.eq("slug", cleanSlug)).first();
    const settings = await getCmsSettings(ctx);
    if (settings.requireApproval && identity.role !== "Owner") {
      throw new Error("Publishing needs an Owner's approval. Ask an Owner to update this hero.");
    }
    const now = Date.now();
    if (existing && !existing.deletedAt) {
      await saveRevision(ctx, { recordId: existing.recordId, title: existing.title, status: existing.status, content: existing.content }, identity.email);
      const content = { ...existing.content };
      for (const [key, value] of Object.entries(fields)) {
        if (value === undefined) delete (content as Record<string, unknown>)[key];
        else (content as Record<string, unknown>)[key] = value;
      }
      await ctx.db.patch(existing._id, { content: { ...content, status: "Published" }, status: "Published", updated: "Just now", updatedAt: now, updatedBy: identity.email });
    } else {
      if (existing?.deletedAt) throw new Error("This page is in the bin. Restore it first, or delete it for good.");
      const content: Record<string, unknown> = { status: "Published" };
      for (const [key, value] of Object.entries(fields)) if (value !== undefined) content[key] = value;
      await ctx.db.insert("cmsRecords", {
        recordId: `hero-${cleanSlug.replace(/\//g, "-")}`,
        slug: cleanSlug,
        title: pageName.trim().slice(0, 120) || cleanSlug,
        type: "Page",
        status: "Published",
        updated: "Just now",
        updatedAt: now,
        updatedBy: identity.email,
        content: content as Doc<"cmsRecords">["content"],
      });
    }
    await logActivity(ctx, identity.email, "Updated hero", "Page", pageName, cleanSlug);
    await scheduleRevalidate(ctx, ["pages", `page:${cleanSlug}`]);
    return { slug: cleanSlug };
  },
});
