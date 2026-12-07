import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { footerColumn } from "./schema";
import { COLLECTIONS, isCollectionKey, isMediaReference, MEDIA_PREFIX } from "./collections";
import {
  adminIdentity,
  cleanText,
  DEFAULT_CMS_SETTINGS,
  EMAIL_PATTERN,
  getCmsSettings,
  logActivity,
  safeHref,
  saveSettingsRevision,
  scheduleRevalidate,
} from "./lib";
import { DEFAULT_BOOKING_URL, DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "./siteDefaults";

const DAY_MS = 24 * 60 * 60 * 1000;
const BIN_DAYS = 30;

/* ------------------------------------------------------------------ */
/* Cache refresh                                                       */
/* ------------------------------------------------------------------ */

export const revalidate = internalAction({
  args: { tags: v.array(v.string()) },
  handler: async (_ctx, { tags }) => {
    const site = process.env.SITE_URL?.replace(/\/+$/, "");
    const secret = process.env.REVALIDATE_SECRET;
    if (!site || !secret) return;
    try {
      const response = await fetch(`${site}/api/revalidate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        body: JSON.stringify({ tags }),
      });
      if (!response.ok) console.error("Revalidate failed", response.status, await response.text());
    } catch (error) {
      console.error("Revalidate request failed", error);
    }
  },
});

/* ------------------------------------------------------------------ */
/* Workspace settings                                                  */
/* ------------------------------------------------------------------ */

async function mediaUrl(ctx: QueryCtx, reference: string | undefined) {
  if (!isMediaReference(reference)) return reference && /^https:\/\//.test(reference) ? reference : null;
  try {
    return await ctx.storage.getUrl(reference.slice(MEDIA_PREFIX.length) as Id<"_storage">);
  } catch {
    return null;
  }
}

/** Everything the public layout needs about the site, in one request. */
export const publicConfig = query({
  args: {},
  handler: async (ctx) => {
    const settings = await getCmsSettings(ctx);
    const site = await ctx.db.query("siteSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
    const design = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
    return {
      footerColumns: settings.footerColumns,
      cookieNoticeEnabled: settings.cookieNoticeEnabled,
      cookieNoticeText: settings.cookieNoticeText,
      analyticsEnabled: settings.analyticsEnabled,
      seoDefaultDescription: settings.seoDefaultDescription,
      seoDefaultImageUrl: await mediaUrl(ctx, settings.seoDefaultImage),
      organizationLegalName: settings.organizationLegalName,
      companyName: site?.companyName ?? null,
      email: site?.email || DEFAULT_CONTACT_EMAIL,
      partnershipsEmail: site?.partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL,
      phone: site?.phone ?? null,
      whatsappNumber: site?.whatsappNumber || null,
      bookingUrl: site ? site.bookingUrl ?? DEFAULT_BOOKING_URL : DEFAULT_BOOKING_URL,
      streetAddress: site?.streetAddress || null,
      location: site?.location ?? null,
      socials: site?.socials ?? [],
      logoUrl: await mediaUrl(ctx, design?.settings.logoImageUrl),
      searchConsoleCode: site?.extras?.searchConsoleCode ?? null,
      structuredData: site?.extras?.structuredData !== false,
    };
  },
});

/** Published pages for the sitemap: pages made in the CMS, and any page hidden from search. */
export const sitemapPages = query({
  args: {},
  handler: async (ctx) => {
    const records = await ctx.db.query("cmsRecords").withIndex("by_status", (q) => q.eq("status", "Published")).collect();
    const live = records.filter((r) => !r.deletedAt && r.slug);
    return {
      custom: live.filter((r) => r.slug!.startsWith("pages/") && !r.content.hideFromSearch).map((r) => ({ slug: r.slug!, updatedAt: r.updatedAt })),
      hidden: live.filter((r) => r.content.hideFromSearch).map((r) => r.slug!),
    };
  },
});

export const getAdminCmsSettings = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const settings = await getCmsSettings(ctx);
    return { ...settings, seoDefaultImageUrl: await mediaUrl(ctx, settings.seoDefaultImage) };
  },
});

export const saveCmsSettings = mutation({
  args: {
    settings: v.object({
      requireApproval: v.boolean(),
      enquiryRetentionMonths: v.number(),
      registrationRetentionMonths: v.number(),
      analyticsEnabled: v.boolean(),
      cookieNoticeEnabled: v.boolean(),
      cookieNoticeText: v.string(),
      seoDefaultDescription: v.string(),
      seoDefaultImage: v.optional(v.string()),
      organizationLegalName: v.string(),
      footerColumns: v.array(footerColumn),
    }),
  },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor", "settings");
    const current = await getCmsSettings(ctx);
    const ownerOnlyChanged =
      settings.requireApproval !== current.requireApproval ||
      settings.enquiryRetentionMonths !== current.enquiryRetentionMonths ||
      settings.registrationRetentionMonths !== current.registrationRetentionMonths ||
      settings.analyticsEnabled !== current.analyticsEnabled;
    if (ownerOnlyChanged && identity.role !== "Owner") {
      throw new Error("Only an Owner can change approval, retention or analytics settings.");
    }
    const months = (value: number) => Math.min(120, Math.max(0, Math.round(value)));
    const value = {
      key: "global" as const,
      requireApproval: settings.requireApproval,
      enquiryRetentionMonths: months(settings.enquiryRetentionMonths),
      registrationRetentionMonths: months(settings.registrationRetentionMonths),
      analyticsEnabled: settings.analyticsEnabled,
      cookieNoticeEnabled: settings.cookieNoticeEnabled,
      cookieNoticeText: cleanText(settings.cookieNoticeText, 500) || DEFAULT_CMS_SETTINGS.cookieNoticeText,
      seoDefaultDescription: cleanText(settings.seoDefaultDescription, 200) || DEFAULT_CMS_SETTINGS.seoDefaultDescription,
      seoDefaultImage: isMediaReference(settings.seoDefaultImage) ? settings.seoDefaultImage : undefined,
      organizationLegalName: cleanText(settings.organizationLegalName, 160) || DEFAULT_CMS_SETTINGS.organizationLegalName,
      footerColumns: settings.footerColumns.slice(0, 5).map((column) => ({
        title: cleanText(column.title, 40),
        links: column.links
          .map((link) => ({ label: cleanText(link.label, 60), href: safeHref(link.href) ?? "" }))
          .filter((link) => link.label && link.href)
          .slice(0, 12),
      })).filter((column) => column.title),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    const existing = await ctx.db.query("cmsSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
    await saveSettingsRevision(ctx, "cmsSettings", "Workspace settings", current, identity.email);
    if (existing) await ctx.db.patch(existing._id, value);
    else await ctx.db.insert("cmsSettings", value);
    await logActivity(ctx, identity.email, "Updated", "Settings", "Workspace settings");
    await scheduleRevalidate(ctx, ["site"]);
  },
});

/* ------------------------------------------------------------------ */
/* Saved versions of settings                                          */
/* ------------------------------------------------------------------ */

export const listSettingsRevisions = query({
  args: { kind: v.string(), refId: v.optional(v.string()) },
  handler: async (ctx, { kind, refId }) => {
    await adminIdentity(ctx);
    const rows = await ctx.db
      .query("settingsRevisions")
      .withIndex("by_kind", (q) => q.eq("kind", kind).eq("refId", refId))
      .order("desc")
      .take(12);
    return rows.map((row) => ({ id: row._id, label: row.label, savedAt: row.savedAt, savedBy: row.savedBy }));
  },
});

export const restoreSettingsRevision = mutation({
  args: { id: v.id("settingsRevisions") },
  handler: async (ctx, { id }) => {
    const revision = await ctx.db.get(id);
    if (!revision) throw new Error("That version no longer exists.");
    const area = revision.kind === "design" ? "design" : revision.kind.startsWith("partner") ? "partners" : revision.kind.startsWith("form") ? "forms" : "settings";
    const identity = await adminIdentity(ctx, revision.kind === "cmsSettings" ? "Owner" : "Editor", area);
    const snapshot = revision.snapshot as Record<string, unknown>;
    const now = Date.now();
    switch (revision.kind) {
      case "design": {
        const row = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
        if (row) {
          await saveSettingsRevision(ctx, "design", "Design & identity", row.settings, identity.email);
          await ctx.db.patch(row._id, { settings: snapshot as Doc<"cmsDesign">["settings"], updatedAt: now, updatedBy: identity.email });
        }
        break;
      }
      case "siteSettings":
      case "partnerSettings":
      case "cmsSettings": {
        const table = revision.kind;
        const row = await ctx.db.query(table).withIndex("by_key", (q) => q.eq("key", "global")).first();
        if (row) {
          const { _id, _creationTime, ...current } = row;
          void _creationTime;
          await saveSettingsRevision(ctx, revision.kind, revision.label, current, identity.email);
          await ctx.db.patch(_id, { ...snapshot, key: "global", updatedAt: now, updatedBy: identity.email } as never);
        }
        break;
      }
      case "partner": {
        const partnerId = revision.refId ? ctx.db.normalizeId("partners", revision.refId) : null;
        const row = partnerId ? await ctx.db.get(partnerId) : null;
        if (!row) throw new Error("That partner no longer exists.");
        const { _id, _creationTime, ...current } = row;
        void _creationTime;
        await saveSettingsRevision(ctx, "partner", row.name, current, identity.email, _id);
        await ctx.db.patch(_id, { ...snapshot, updatedAt: now, updatedBy: identity.email } as never);
        break;
      }
      default: {
        if (!revision.kind.startsWith("form:")) throw new Error("This version can't be restored.");
        const key = revision.kind.slice(5);
        const row = await ctx.db.query("forms").withIndex("by_key", (q) => q.eq("key", key)).first();
        if (!row) throw new Error("That form no longer exists.");
        const { _id, _creationTime, ...current } = row;
        void _creationTime;
        await saveSettingsRevision(ctx, revision.kind, revision.label, current, identity.email);
        await ctx.db.patch(_id, { ...snapshot, key, updatedAt: now, updatedBy: identity.email } as never);
      }
    }
    await logActivity(ctx, identity.email, "Restored a version", "Settings", revision.label);
    await scheduleRevalidate(ctx, ["site", "design", "partners", "forms"]);
  },
});

/* ------------------------------------------------------------------ */
/* Redirects                                                           */
/* ------------------------------------------------------------------ */

function normalisePath(value: string) {
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return null;
  const path = trimmed.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return path.toLowerCase().slice(0, 300);
}

export const publicRedirects = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("redirects").collect();
    return rows.map((row) => ({ from: row.from, to: row.to, permanent: row.permanent }));
  },
});

export const recordRedirectHit = mutation({
  args: { from: v.string() },
  handler: async (ctx, { from }) => {
    const path = normalisePath(from);
    if (!path) return;
    const row = await ctx.db.query("redirects").withIndex("by_from", (q) => q.eq("from", path)).first();
    if (row) await ctx.db.patch(row._id, { hits: row.hits + 1, lastHitAt: Date.now() });
  },
});

export const listRedirects = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return (await ctx.db.query("redirects").collect()).sort((a, b) => a.from.localeCompare(b.from));
  },
});

export const saveRedirect = mutation({
  args: { id: v.optional(v.id("redirects")), from: v.string(), to: v.string(), permanent: v.boolean(), note: v.optional(v.string()) },
  handler: async (ctx, { id, from, to, permanent, note }) => {
    const identity = await adminIdentity(ctx, "Editor", "redirects");
    const fromPath = normalisePath(from);
    if (!fromPath || fromPath === "/") throw new Error("The old address must start with / and can't be the homepage.");
    if (/^\/(admin|api|sign-in|callback|_next)(\/|$)/.test(fromPath)) throw new Error("That address is reserved and can't be redirected.");
    const target = safeHref(to);
    if (!target) throw new Error("The new address must start with / or https://.");
    if (normalisePath(target) === fromPath) throw new Error("A redirect can't point to itself.");
    const clash = await ctx.db.query("redirects").withIndex("by_from", (q) => q.eq("from", fromPath)).first();
    if (clash && clash._id !== id) throw new Error("There is already a redirect from that address.");
    // Refuse simple loops: A → B while B → A.
    const reverse = target.startsWith("/") ? await ctx.db.query("redirects").withIndex("by_from", (q) => q.eq("from", normalisePath(target)!)).first() : null;
    if (reverse && normalisePath(reverse.to) === fromPath) throw new Error("This would create a redirect loop.");
    const value = { from: fromPath, to: target, permanent, note: cleanText(note, 200) || undefined, updatedBy: identity.email };
    if (id) {
      const existing = await ctx.db.get(id);
      if (!existing) throw new Error("That redirect no longer exists.");
      await ctx.db.patch(id, value);
    } else {
      await ctx.db.insert("redirects", { ...value, hits: 0, createdAt: Date.now() });
    }
    await logActivity(ctx, identity.email, id ? "Updated" : "Created", "Redirect", `${fromPath} → ${target}`);
  },
});

export const deleteRedirect = mutation({
  args: { id: v.id("redirects") },
  handler: async (ctx, { id }) => {
    const identity = await adminIdentity(ctx, "Editor", "redirects");
    const row = await ctx.db.get(id);
    if (!row) return;
    await ctx.db.delete(id);
    await logActivity(ctx, identity.email, "Deleted", "Redirect", `${row.from} → ${row.to}`);
  },
});

/* ------------------------------------------------------------------ */
/* Analytics (anonymous, cookie-free)                                  */
/* ------------------------------------------------------------------ */

function nairobiDay(at: number) {
  return new Date(at + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const BOT_PATTERN = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|linkedin|headless/i;

export const trackView = mutation({
  args: { path: v.string(), referrer: v.optional(v.string()), utmSource: v.optional(v.string()), host: v.optional(v.string()), agent: v.optional(v.string()) },
  handler: async (ctx, { path, referrer, utmSource, host, agent }) => {
    if (agent && BOT_PATTERN.test(agent)) return;
    const settings = await getCmsSettings(ctx);
    if (!settings.analyticsEnabled) return;
    const cleanPath = normalisePath(path);
    if (!cleanPath || /^\/(admin|preview|sign-in|callback|api)(\/|$)/.test(cleanPath)) return;
    const day = nairobiDay(Date.now());

    const row = await ctx.db.query("pageViews").withIndex("by_day_path", (q) => q.eq("day", day).eq("path", cleanPath)).first();
    if (row) await ctx.db.patch(row._id, { views: row.views + 1 });
    else {
      const rowsToday = await ctx.db.query("pageViews").withIndex("by_day", (q) => q.eq("day", day)).take(600);
      if (rowsToday.length >= 600) return;
      await ctx.db.insert("pageViews", { day, path: cleanPath, views: 1 });
    }

    let source = cleanText(utmSource, 60).toLowerCase();
    if (!source && referrer) {
      try {
        const referrerHost = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
        if (referrerHost && referrerHost !== (host ?? "").replace(/^www\./, "").toLowerCase()) source = referrerHost.slice(0, 80);
        else return; // Internal navigation is not a new visit source.
      } catch {
        source = "";
      }
    }
    source ||= "direct";
    const sourceRow = await ctx.db.query("trafficSources").withIndex("by_day_source", (q) => q.eq("day", day).eq("source", source)).first();
    if (sourceRow) await ctx.db.patch(sourceRow._id, { views: sourceRow.views + 1 });
    else {
      const sourcesToday = await ctx.db.query("trafficSources").withIndex("by_day", (q) => q.eq("day", day)).take(300);
      if (sourcesToday.length < 300) await ctx.db.insert("trafficSources", { day, source, views: 1 });
    }
  },
});

const GOALS = ["whatsapp", "call", "email", "book-call", "start-project", "register", "download"] as const;
export const GOAL_LABELS: Record<string, string> = {
  whatsapp: "WhatsApp chats started",
  call: "Phone calls started",
  email: "Email links clicked",
  "book-call": "Call bookings opened",
  "start-project": "Start a project clicked",
  register: "Event registration clicked",
  download: "Downloads",
};

/** Counts one goal action (no personal data: only the goal, the page and the day). */
export const trackGoal = mutation({
  args: { goal: v.string(), path: v.string(), agent: v.optional(v.string()) },
  handler: async (ctx, { goal, path, agent }) => {
    if (agent && BOT_PATTERN.test(agent)) return;
    if (!(GOALS as readonly string[]).includes(goal)) return;
    const settings = await getCmsSettings(ctx);
    if (!settings.analyticsEnabled) return;
    const cleanPath = normalisePath(path);
    if (!cleanPath || /^\/(admin|preview|sign-in|callback|api)(\/|$)/.test(cleanPath)) return;
    const day = nairobiDay(Date.now());
    const row = await ctx.db.query("goalEvents").withIndex("by_day_goal_path", (q) => q.eq("day", day).eq("goal", goal).eq("path", cleanPath)).first();
    if (row) await ctx.db.patch(row._id, { count: row.count + 1 });
    else {
      const today = await ctx.db.query("goalEvents").withIndex("by_day", (q) => q.eq("day", day)).take(400);
      if (today.length < 400) await ctx.db.insert("goalEvents", { day, goal, path: cleanPath, count: 1 });
    }
  },
});

export const analyticsSummary = query({
  args: { days: v.number() },
  handler: async (ctx, { days }) => {
    await adminIdentity(ctx);
    const span = Math.min(365, Math.max(7, Math.round(days)));
    const now = Date.now();
    const dayKeys = Array.from({ length: span }, (_, index) => nairobiDay(now - (span - 1 - index) * DAY_MS));
    const first = dayKeys[0];
    const views = await ctx.db.query("pageViews").withIndex("by_day", (q) => q.gte("day", first)).collect();
    const sources = await ctx.db.query("trafficSources").withIndex("by_day", (q) => q.gte("day", first)).collect();
    const since = now - span * DAY_MS;
    const enquiries = await ctx.db.query("enquiries").withIndex("by_created_at", (q) => q.gte("createdAt", since)).collect();
    const registrations = await ctx.db.query("registrations").withIndex("by_created_at", (q) => q.gte("createdAt", since)).collect();

    const viewsByDay = new Map(dayKeys.map((day) => [day, 0]));
    const enquiriesByDay = new Map(dayKeys.map((day) => [day, 0]));
    const pages = new Map<string, number>();
    for (const row of views) {
      viewsByDay.set(row.day, (viewsByDay.get(row.day) ?? 0) + row.views);
      pages.set(row.path, (pages.get(row.path) ?? 0) + row.views);
    }
    const sourceTotals = new Map<string, number>();
    for (const row of sources) sourceTotals.set(row.source, (sourceTotals.get(row.source) ?? 0) + row.views);
    const enquirySources = new Map<string, number>();
    const enquiryPages = new Map<string, number>();
    const landingPages = new Map<string, number>();
    const goalRows = await ctx.db.query("goalEvents").withIndex("by_day", (q) => q.gte("day", first)).collect();
    const goalTotals = new Map<string, number>();
    const goalPages = new Map<string, number>();
    for (const row of goalRows) {
      goalTotals.set(row.goal, (goalTotals.get(row.goal) ?? 0) + row.count);
      goalPages.set(row.path, (goalPages.get(row.path) ?? 0) + row.count);
    }
    for (const enquiry of enquiries) {
      const day = nairobiDay(enquiry.createdAt);
      enquiriesByDay.set(day, (enquiriesByDay.get(day) ?? 0) + 1);
      const source = enquiry.utmSource ?? "website";
      enquirySources.set(source, (enquirySources.get(source) ?? 0) + 1);
      if (enquiry.sourcePath) enquiryPages.set(enquiry.sourcePath, (enquiryPages.get(enquiry.sourcePath) ?? 0) + 1);
      if (enquiry.landingPath) landingPages.set(enquiry.landingPath, (landingPages.get(enquiry.landingPath) ?? 0) + 1);
    }
    const top = (map: Map<string, number>, limit = 10) =>
      [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([label, count]) => ({ label, count }));
    const totalViews = [...viewsByDay.values()].reduce((sum, value) => sum + value, 0);
    return {
      days: dayKeys.map((day) => ({ day, views: viewsByDay.get(day) ?? 0, enquiries: enquiriesByDay.get(day) ?? 0 })),
      totalViews,
      totalEnquiries: enquiries.length,
      totalRegistrations: registrations.length,
      conversion: totalViews ? enquiries.length / totalViews : 0,
      topPages: top(pages),
      topSources: top(sourceTotals),
      enquirySources: top(enquirySources),
      enquiryPages: top(enquiryPages),
      landingPages: top(landingPages),
      goals: GOALS.map((goal) => ({ goal, label: GOAL_LABELS[goal], count: goalTotals.get(goal) ?? 0 })),
      goalPages: top(goalPages),
    };
  },
});

/* ------------------------------------------------------------------ */
/* Bin                                                                 */
/* ------------------------------------------------------------------ */

type BinKind = "entry" | "page" | "partner" | "media";

export const listBin = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const items: { kind: BinKind; id: string; title: string; type: string; deletedAt: number; deletedBy: string; purgeAt: number }[] = [];
    const push = (kind: BinKind, id: string, title: string, type: string, deletedAt: number, deletedBy?: string) =>
      items.push({ kind, id, title, type, deletedAt, deletedBy: deletedBy ?? "", purgeAt: deletedAt + BIN_DAYS * DAY_MS });
    for (const entry of await ctx.db.query("entries").withIndex("by_deleted_at", (q) => q.gt("deletedAt", 0)).collect()) {
      push("entry", entry._id, entry.title, isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection].singular : entry.collection, entry.deletedAt!, entry.deletedBy);
    }
    for (const record of await ctx.db.query("cmsRecords").collect()) {
      if (record.deletedAt) push("page", record._id, record.title, record.type, record.deletedAt, record.deletedBy);
    }
    for (const partner of await ctx.db.query("partners").collect()) {
      if (partner.deletedAt) push("partner", partner._id, partner.name, "Partner", partner.deletedAt, partner.deletedBy);
    }
    for (const asset of await ctx.db.query("mediaAssets").collect()) {
      if (asset.deletedAt) push("media", asset._id, asset.name, "Media", asset.deletedAt, asset.deletedBy);
    }
    return items.sort((a, b) => b.deletedAt - a.deletedAt);
  },
});

async function binRow(ctx: MutationCtx, kind: BinKind, id: string) {
  const table = kind === "entry" ? "entries" : kind === "page" ? "cmsRecords" : kind === "partner" ? "partners" : "mediaAssets";
  const normalised = ctx.db.normalizeId(table, id);
  const row = normalised ? await ctx.db.get(normalised) : null;
  if (!row || !("deletedAt" in row) || !row.deletedAt) throw new Error("That item is no longer in the bin.");
  return row as Doc<"entries"> | Doc<"cmsRecords"> | Doc<"partners"> | Doc<"mediaAssets">;
}

export const restoreFromBin = mutation({
  args: { kind: v.union(v.literal("entry"), v.literal("page"), v.literal("partner"), v.literal("media")), id: v.string() },
  handler: async (ctx, { kind, id }) => {
    const row = await binRow(ctx, kind, id);
    const area = kind === "entry" ? (row as Doc<"entries">).collection : kind === "page" ? "pages" : kind === "partner" ? "partners" : "media";
    const identity = await adminIdentity(ctx, "Editor", area);
    if (kind === "entry") {
      const entry = row as Doc<"entries">;
      const clash = await ctx.db.query("entries").withIndex("by_collection_slug", (q) => q.eq("collection", entry.collection).eq("slug", entry.slug)).collect();
      if (clash.some((other) => other._id !== entry._id && !other.deletedAt)) {
        throw new Error("Another item now uses this web address. Change that item's address first.");
      }
      // Restored items come back as drafts so nothing goes live by surprise.
      await ctx.db.patch(entry._id, { deletedAt: undefined, deletedBy: undefined, status: entry.status === "Published" || entry.status === "Scheduled" ? "Draft" : entry.status, publishAt: undefined });
    } else if (kind === "page") {
      const record = row as Doc<"cmsRecords">;
      await ctx.db.patch(record._id, { deletedAt: undefined, deletedBy: undefined, status: record.status === "Published" ? "Draft" : record.status });
    } else {
      await ctx.db.patch(row._id as Id<"partners"> & Id<"mediaAssets">, { deletedAt: undefined, deletedBy: undefined });
    }
    const title = "title" in row ? row.title : "name" in row ? row.name : "Item";
    await logActivity(ctx, identity.email, "Restored from bin", kind === "entry" ? "Content" : kind, title);
  },
});

async function purgeRow(ctx: MutationCtx, kind: BinKind, row: Doc<"entries"> | Doc<"cmsRecords"> | Doc<"partners"> | Doc<"mediaAssets">) {
  if (kind === "entry") {
    const revisions = await ctx.db.query("entryRevisions").withIndex("by_entry", (q) => q.eq("entryId", row._id as Id<"entries">)).collect();
    for (const revision of revisions) await ctx.db.delete(revision._id);
    const registrations = await ctx.db.query("registrations").withIndex("by_event", (q) => q.eq("eventId", row._id as Id<"entries">)).collect();
    for (const registration of registrations) await ctx.db.delete(registration._id);
  }
  if (kind === "page") {
    const record = row as Doc<"cmsRecords">;
    const revisions = await ctx.db.query("revisions").withIndex("by_record_id", (q) => q.eq("recordId", record.recordId)).collect();
    for (const revision of revisions) await ctx.db.delete(revision._id);
  }
  if (kind === "media") {
    try {
      await ctx.storage.delete((row as Doc<"mediaAssets">).storageId);
    } catch {
      // Already gone from storage.
    }
  }
  await ctx.db.delete(row._id);
}

export const purgeFromBin = mutation({
  args: { kind: v.union(v.literal("entry"), v.literal("page"), v.literal("partner"), v.literal("media")), id: v.string() },
  handler: async (ctx, { kind, id }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const row = await binRow(ctx, kind, id);
    const title = "title" in row ? row.title : "name" in row ? row.name : "Item";
    await purgeRow(ctx, kind, row);
    await logActivity(ctx, identity.email, "Deleted permanently", kind === "entry" ? "Content" : kind, title);
  },
});

export const purgeExpiredBin = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - BIN_DAYS * DAY_MS;
    for (const entry of await ctx.db.query("entries").withIndex("by_deleted_at", (q) => q.gt("deletedAt", 0).lt("deletedAt", cutoff)).collect()) {
      await purgeRow(ctx, "entry", entry);
    }
    for (const record of await ctx.db.query("cmsRecords").collect()) if (record.deletedAt && record.deletedAt < cutoff) await purgeRow(ctx, "page", record);
    for (const partner of await ctx.db.query("partners").collect()) if (partner.deletedAt && partner.deletedAt < cutoff) await purgeRow(ctx, "partner", partner);
    for (const asset of await ctx.db.query("mediaAssets").collect()) if (asset.deletedAt && asset.deletedAt < cutoff) await purgeRow(ctx, "media", asset);
    const now = Date.now();
    for (const lock of await ctx.db.query("locks").collect()) if (lock.at < now - 10 * 60_000) await ctx.db.delete(lock._id);
  },
});

/* ------------------------------------------------------------------ */
/* Media usage and replacement                                        */
/* ------------------------------------------------------------------ */

function replaceRefs(value: unknown, from: string, to: string): { value: unknown; changed: boolean } {
  if (value === from) return { value: to, changed: true };
  if (Array.isArray(value)) {
    let changed = false;
    const next = value.map((item) => {
      const result = replaceRefs(item, from, to);
      changed ||= result.changed;
      return result.value;
    });
    return { value: changed ? next : value, changed };
  }
  if (value && typeof value === "object") {
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      const result = replaceRefs(item, from, to);
      changed ||= result.changed;
      next[key] = result.value;
    }
    return { value: changed ? next : value, changed };
  }
  return { value, changed: false };
}

function contains(value: unknown, reference: string): boolean {
  return replaceRefs(value, reference, "").changed;
}

/** Where each media file is used, keyed by its storage ID. */
export const mediaUsage = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const usage: Record<string, string[]> = {};
    const note = (value: unknown, label: string) => {
      const found = new Set<string>();
      const walk = (item: unknown) => {
        if (isMediaReference(item)) found.add(item.slice(MEDIA_PREFIX.length));
        else if (Array.isArray(item)) item.forEach(walk);
        else if (item && typeof item === "object") Object.values(item).forEach(walk);
      };
      walk(value);
      for (const id of found) (usage[id] ??= []).push(label);
    };
    for (const entry of await ctx.db.query("entries").collect()) {
      if (entry.deletedAt) continue;
      const type = isCollectionKey(entry.collection) ? COLLECTIONS[entry.collection].singular : entry.collection;
      note(entry.data, `${type}: ${entry.title}`);
      if (entry.pending) note(entry.pending.data, `${type}: ${entry.title} (pending changes)`);
    }
    for (const record of await ctx.db.query("cmsRecords").collect()) if (!record.deletedAt) note(record.content, `Page: ${record.title}`);
    for (const partner of await ctx.db.query("partners").collect()) if (!partner.deletedAt) note(partner.logo, `Partner: ${partner.name}`);
    const design = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
    if (design) note(design.settings, "Design & identity");
    const settings = await getCmsSettings(ctx);
    note(settings.seoDefaultImage, "Default link preview image");
    for (const campaign of await ctx.db.query("campaigns").collect()) note(campaign.body, `Newsletter: ${campaign.subject}`);
    return usage;
  },
});

export const replaceMediaEverywhere = mutation({
  args: { from: v.id("mediaAssets"), toStorageId: v.id("_storage") },
  handler: async (ctx, { from, toStorageId }) => {
    const identity = await adminIdentity(ctx, "Editor", "media");
    const asset = await ctx.db.get(from);
    if (!asset) throw new Error("That file no longer exists.");
    const oldRef = `${MEDIA_PREFIX}${asset.storageId}`;
    const newRef = `${MEDIA_PREFIX}${toStorageId}`;
    let updated = 0;
    for (const entry of await ctx.db.query("entries").collect()) {
      const data = replaceRefs(entry.data, oldRef, newRef);
      const pending = entry.pending ? replaceRefs(entry.pending, oldRef, newRef) : { value: undefined, changed: false };
      if (data.changed || pending.changed) {
        await ctx.db.patch(entry._id, { data: data.value, ...(pending.changed ? { pending: pending.value as Doc<"entries">["pending"] } : {}) });
        updated += 1;
      }
    }
    for (const record of await ctx.db.query("cmsRecords").collect()) {
      const content = replaceRefs(record.content, oldRef, newRef);
      if (content.changed) {
        await ctx.db.patch(record._id, { content: content.value as Doc<"cmsRecords">["content"] });
        updated += 1;
      }
    }
    for (const partner of await ctx.db.query("partners").collect()) {
      if (partner.logo === oldRef) {
        await ctx.db.patch(partner._id, { logo: newRef });
        updated += 1;
      }
    }
    const design = await ctx.db.query("cmsDesign").withIndex("by_key", (q) => q.eq("key", "global")).first();
    if (design && contains(design.settings, oldRef)) {
      await ctx.db.patch(design._id, { settings: replaceRefs(design.settings, oldRef, newRef).value as Doc<"cmsDesign">["settings"] });
      updated += 1;
    }
    const settingsRow = await ctx.db.query("cmsSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
    if (settingsRow?.seoDefaultImage === oldRef) {
      await ctx.db.patch(settingsRow._id, { seoDefaultImage: newRef });
      updated += 1;
    }
    // The new file inherits the old one's description and folder.
    const replacement = await ctx.db.query("mediaAssets").withIndex("by_storage_id", (q) => q.eq("storageId", toStorageId)).first();
    if (replacement) {
      await ctx.db.patch(replacement._id, {
        altText: replacement.altText ?? asset.altText,
        folder: replacement.folder ?? asset.folder,
        focalX: asset.focalX,
        focalY: asset.focalY,
      });
    }
    await ctx.db.patch(from, { deletedAt: Date.now(), deletedBy: identity.email });
    await logActivity(ctx, identity.email, "Replaced", "Media", asset.name, `${updated} places updated`);
    await scheduleRevalidate(ctx, ["collection:*", "pages", "design", "partners", "site"]);
    return { updated };
  },
});

/* ------------------------------------------------------------------ */
/* Personal data requests and retention                               */
/* ------------------------------------------------------------------ */

async function personalData(ctx: QueryCtx, email: string) {
  const normalised = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalised)) throw new Error("Enter a valid email address.");
  const subscribers = await ctx.db.query("subscribers").withIndex("by_email", (q) => q.eq("email", normalised)).collect();
  const enquiries = await ctx.db.query("enquiries").withIndex("by_email", (q) => q.eq("email", normalised)).collect();
  const notes = (await Promise.all(enquiries.map((enquiry) => ctx.db.query("enquiryNotes").withIndex("by_enquiry", (q) => q.eq("enquiryId", enquiry._id)).collect()))).flat();
  const registrations = await ctx.db.query("registrations").withIndex("by_email", (q) => q.eq("email", normalised)).collect();
  const members = await ctx.db.query("cmsMembers").withIndex("by_email", (q) => q.eq("email", normalised)).collect();
  return { email: normalised, subscribers, enquiries, notes, registrations, members };
}

export const findPersonalData = query({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    await adminIdentity(ctx, "Owner");
    const found = await personalData(ctx, email);
    const eventTitles = new Map<string, string>();
    for (const registration of found.registrations) {
      const event = await ctx.db.get(registration.eventId);
      eventTitles.set(registration._id, event?.title ?? "Deleted event");
    }
    return {
      email: found.email,
      export: {
        exportedAt: new Date().toISOString(),
        email: found.email,
        newsletter: found.subscribers.map(({ email: subscriberEmail, source, status, createdAt, consentAt, consentText }) => ({ email: subscriberEmail, source, status, subscribedAt: new Date(createdAt).toISOString(), consentAt: consentAt ? new Date(consentAt).toISOString() : null, consentText: consentText ?? null })),
        enquiries: found.enquiries.map(({ _id, _creationTime, ownerEmail, ...rest }) => {
          void _creationTime; void ownerEmail;
          return { ...rest, createdAt: new Date(rest.createdAt).toISOString(), notes: found.notes.filter((note) => note.enquiryId === _id).map((note) => ({ kind: note.kind, body: note.body, at: new Date(note.createdAt).toISOString() })) };
        }),
        eventRegistrations: found.registrations.map((registration) => ({ event: eventTitles.get(registration._id), name: registration.name, email: registration.email, phone: registration.phone ?? null, organisation: registration.organisation ?? null, status: registration.status, registeredAt: new Date(registration.createdAt).toISOString(), checkedInAt: registration.checkedInAt ? new Date(registration.checkedInAt).toISOString() : null, consentText: registration.consentText })),
      },
      counts: { subscribers: found.subscribers.length, enquiries: found.enquiries.length, registrations: found.registrations.length, cmsAccount: found.members.length },
    };
  },
});

export const erasePersonalData = mutation({
  args: { email: v.string(), confirm: v.string() },
  handler: async (ctx, { email, confirm }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const found = await personalData(ctx, email);
    if (confirm.trim().toLowerCase() !== found.email) throw new Error("Type the email address again to confirm.");
    if (found.members.length) throw new Error("This address has CMS access. Remove it under Team & Access first.");
    for (const row of found.notes) await ctx.db.delete(row._id);
    for (const row of found.enquiries) {
      for (const file of row.attachments ?? []) await ctx.storage.delete(file.storageId).catch(() => undefined);
      await ctx.db.delete(row._id);
    }
    for (const row of found.subscribers) await ctx.db.delete(row._id);
    for (const row of found.registrations) await ctx.db.delete(row._id);
    const [name, domain] = found.email.split("@");
    await logActivity(ctx, identity.email, "Erased personal data", "Data request", `${name.slice(0, 2)}…@${domain}`, `${found.enquiries.length} enquiries, ${found.subscribers.length} subscriptions, ${found.registrations.length} registrations`);
    return { enquiries: found.enquiries.length, subscribers: found.subscribers.length, registrations: found.registrations.length };
  },
});

export const applyRetention = internalMutation({
  args: {},
  handler: async (ctx) => {
    const settings = await getCmsSettings(ctx);
    const now = Date.now();
    let removed = 0;
    if (settings.enquiryRetentionMonths > 0) {
      const cutoff = now - settings.enquiryRetentionMonths * 30 * DAY_MS;
      const old = await ctx.db.query("enquiries").withIndex("by_created_at", (q) => q.lt("createdAt", cutoff)).take(200);
      for (const enquiry of old) {
        if ((enquiry.lastActivityAt ?? enquiry.createdAt) >= cutoff) continue;
        const notes = await ctx.db.query("enquiryNotes").withIndex("by_enquiry", (q) => q.eq("enquiryId", enquiry._id)).collect();
        for (const note of notes) await ctx.db.delete(note._id);
        for (const file of enquiry.attachments ?? []) await ctx.storage.delete(file.storageId).catch(() => undefined);
        await ctx.db.delete(enquiry._id);
        removed += 1;
      }
    }
    if (settings.registrationRetentionMonths > 0) {
      const cutoff = now - settings.registrationRetentionMonths * 30 * DAY_MS;
      const old = await ctx.db.query("registrations").withIndex("by_created_at", (q) => q.lt("createdAt", cutoff)).take(500);
      for (const registration of old) {
        const event = await ctx.db.get(registration.eventId);
        const data = (event?.data ?? {}) as Record<string, unknown>;
        const endedAt = typeof data.endsAt === "number" ? data.endsAt : typeof data.startsAt === "number" ? data.startsAt : 0;
        if (event && endedAt > cutoff) continue;
        await ctx.db.delete(registration._id);
        removed += 1;
      }
    }
    if (removed) await logActivity(ctx, "Retention rule", "Deleted", "Personal data", `${removed} old records`, "Automatic retention");
    // Keep a year of daily analytics.
    const oldestDay = nairobiDay(now - 400 * DAY_MS);
    for (const row of await ctx.db.query("pageViews").withIndex("by_day", (q) => q.lt("day", oldestDay)).take(500)) await ctx.db.delete(row._id);
    for (const row of await ctx.db.query("trafficSources").withIndex("by_day", (q) => q.lt("day", oldestDay)).take(500)) await ctx.db.delete(row._id);
  },
});

/* ------------------------------------------------------------------ */
/* Backup export                                                       */
/* ------------------------------------------------------------------ */

export const exportBackup = query({
  args: { includePersonalData: v.boolean() },
  handler: async (ctx, { includePersonalData }) => {
    const identity = await adminIdentity(ctx, "Owner");
    const strip = <T extends { _id: unknown; _creationTime: unknown }>(rows: T[]) => rows.map(({ _creationTime, ...rest }) => { void _creationTime; return rest; });
    const media = await ctx.db.query("mediaAssets").collect();
    const backup: Record<string, unknown> = {
      format: "gathering-and-co-cms-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      exportedBy: identity.email,
      entries: strip((await ctx.db.query("entries").collect()).filter((entry) => !entry.deletedAt)),
      pages: strip((await ctx.db.query("cmsRecords").collect()).filter((record) => !record.deletedAt)),
      design: strip(await ctx.db.query("cmsDesign").collect()),
      siteSettings: strip(await ctx.db.query("siteSettings").collect()),
      cmsSettings: strip(await ctx.db.query("cmsSettings").collect()),
      partners: strip((await ctx.db.query("partners").collect()).filter((partner) => !partner.deletedAt)),
      partnerSettings: strip(await ctx.db.query("partnerSettings").collect()),
      forms: strip(await ctx.db.query("forms").collect()),
      redirects: strip(await ctx.db.query("redirects").collect()),
      replyTemplates: strip(await ctx.db.query("replyTemplates").collect()),
      media: await Promise.all(
        media.filter((asset) => !asset.deletedAt).map(async ({ _creationTime, ...asset }) => {
          void _creationTime;
          return { ...asset, url: await ctx.storage.getUrl(asset.storageId) };
        }),
      ),
    };
    if (includePersonalData) {
      backup.subscribers = strip(await ctx.db.query("subscribers").collect());
      backup.enquiries = strip(await ctx.db.query("enquiries").collect());
      backup.enquiryNotes = strip(await ctx.db.query("enquiryNotes").collect());
      backup.registrations = strip(await ctx.db.query("registrations").collect());
      backup.campaigns = strip(await ctx.db.query("campaigns").collect());
    }
    return backup;
  },
});

export const logBackup = mutation({
  args: { includePersonalData: v.boolean() },
  handler: async (ctx, { includePersonalData }) => {
    const identity = await adminIdentity(ctx, "Owner");
    await logActivity(ctx, identity.email, "Downloaded backup", "Workspace", includePersonalData ? "Content and personal data" : "Content only");
  },
});

/* ------------------------------------------------------------------ */
/* Download counts                                                     */
/* ------------------------------------------------------------------ */

/** Counts a download and returns the file address to send the visitor to. */
export const recordDownload = mutation({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const entryId = ctx.db.normalizeId("entries", id);
    const entry = entryId ? await ctx.db.get(entryId) : null;
    if (!entry || entry.collection !== "downloads" || entry.status !== "Published" || entry.deletedAt) return null;
    const file = (entry.data as Record<string, unknown>).file;
    if (!isMediaReference(file)) return null;
    const url = await ctx.storage.getUrl(file.slice(MEDIA_PREFIX.length) as Id<"_storage">);
    if (!url) return null;
    const key = `download:${entry._id}`;
    const counter = await ctx.db.query("counters").withIndex("by_key", (q) => q.eq("key", key)).first();
    if (counter) await ctx.db.patch(counter._id, { count: counter.count + 1 });
    else await ctx.db.insert("counters", { key, count: 1 });
    return url;
  },
});

export const downloadCounts = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const rows = await ctx.db.query("counters").collect();
    return Object.fromEntries(rows.filter((row) => row.key.startsWith("download:")).map((row) => [row.key.slice(9), row.count]));
  },
});
