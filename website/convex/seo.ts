/**
 * Sitemap status: what the sitemap contains right now, which pages are kept
 * out of search, and a live check that the sitemap file loads on the website.
 */
import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { adminIdentity, cleanText, logActivity, safeHref, saveSettingsRevision, scheduleRevalidate } from "./lib";
import { siteUrl } from "./email";
import { COLLECTIONS } from "./collections";
import { DETAIL_COLLECTIONS, STATIC_ROUTES } from "./siteRoutes";

export const requestSitemapCheck = mutation({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx, "Editor", "pages");
    await ctx.scheduler.runAfter(0, internal.seo.runSitemapCheck, {});
  },
});

export const saveSitemapStatus = internalMutation({
  args: {
    ok: v.boolean(),
    status: v.optional(v.number()),
    urlCount: v.optional(v.number()),
    ms: v.number(),
    error: v.optional(v.string()),
  },
  handler: async (ctx, value) => {
    const existing = await ctx.db.query("sitemapStatus").withIndex("by_key", (q) => q.eq("key", "main")).first();
    const row = { key: "main" as const, checkedAt: Date.now(), ...value, error: value.error?.slice(0, 240) };
    if (existing) await ctx.db.patch(existing._id, row);
    else await ctx.db.insert("sitemapStatus", row);
  },
});

export const runSitemapCheck = internalAction({
  args: {},
  handler: async (ctx) => {
    const site = siteUrl();
    if (!site) {
      await ctx.runMutation(internal.seo.saveSitemapStatus, { ok: false, ms: 0, error: "Set SITE_URL on Convex so the website's address is known." });
      return;
    }
    const started = Date.now();
    try {
      const response = await fetch(`${site}/sitemap.xml`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
      const text = await response.text();
      const urlCount = (text.match(/<loc>/g) ?? []).length;
      await ctx.runMutation(internal.seo.saveSitemapStatus, {
        ok: response.ok,
        status: response.status,
        urlCount,
        ms: Date.now() - started,
        error: response.ok ? undefined : `The sitemap answered with status ${response.status}.`,
      });
    } catch (error) {
      await ctx.runMutation(internal.seo.saveSitemapStatus, {
        ok: false,
        ms: Date.now() - started,
        error: error instanceof Error ? error.message.slice(0, 240) : "The sitemap could not be reached.",
      });
    }
  },
});

/** What the sitemap would contain right now, built from the same data as /sitemap.xml. */
export const sitemapOverview = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    const base = siteUrl();
    const records = (await ctx.db.query("cmsRecords").collect()).filter((row) => row.status === "Published" && !row.deletedAt);
    const hiddenRecords = records.filter((row) => row.content.hideFromSearch);
    const hiddenPaths = new Set(hiddenRecords.map((row) => {
      const slug = (row.slug ?? "").replace(/^\/+/, "");
      return !slug || slug === "home" ? "/" : `/${slug}`;
    }));
    const shown = (path: string) => !hiddenPaths.has(path);
    const groups: { label: string; paths: string[] }[] = [
      { label: "Main pages", paths: STATIC_ROUTES.map((route) => route.path).filter(shown) },
    ];
    for (const key of DETAIL_COLLECTIONS) {
      const def = COLLECTIONS[key];
      const routeBase = def.routeBase;
      if (!routeBase) continue;
      const rows = await ctx.db
        .query("entries")
        .withIndex("by_collection_status", (q) => q.eq("collection", key).eq("status", "Published"))
        .collect();
      groups.push({
        label: def.label,
        paths: rows.filter((row) => !row.deletedAt).map((row) => `${routeBase}/${row.slug}`),
      });
    }
    const customPages = records
      .filter((row) => (row.slug ?? "").startsWith("pages/") && !row.content.hideFromSearch)
      .map((row) => ({ path: `/${row.slug}`, title: row.title, updatedAt: row.updatedAt }));
    const hidden = records
      .filter((row) => row.content.hideFromSearch)
      .map((row) => {
        const slug = (row.slug ?? "").replace(/^\/+/, "");
        return { path: !slug || slug === "home" ? "/" : `/${slug}`, title: row.title, reason: "No-index is switched on for this page." };
      });
    // Fixed pages that the sitemap leaves out because a no-index page shares their address.
    for (const route of STATIC_ROUTES) {
      if (hiddenPaths.has(route.path) && !records.some((row) => {
        const slug = (row.slug ?? "").replace(/^\/+/, "");
        return (!slug || slug === "home" ? "/" : `/${slug}`) === route.path && row.content.hideFromSearch;
      })) {
        hidden.push({ path: route.path, title: "Page", reason: "A no-index page covers this address." });
      }
    }
    const findings = [
      { label: "Not in the sitemap", value: "Thank you, unsubscribe, search, preview links and the admin are left out on purpose." },
      { label: "Not indexed by search engines", value: "Thank you, cancel, unsubscribe, application status, search, signatures and the admin are blocked in robots.txt." },
    ];
    const total = groups.reduce((sum, group) => sum + group.paths.length, 0) + customPages.length;
    const status = await ctx.db.query("sitemapStatus").withIndex("by_key", (q) => q.eq("key", "main")).first();
    return {
      base,
      sitemapUrl: base ? `${base}/sitemap.xml` : "/sitemap.xml",
      robotsUrl: base ? `${base}/robots.txt` : "/robots.txt",
      total,
      groups: groups.filter((group) => group.paths.length > 0),
      customPages,
      hidden,
      findings,
      status: status ?? null,
      configured: Boolean(base),
    };
  },
});

/* ------------------------------------------------------------------ */
/* Search, sharing, verification, analytics tags and platforms        */
/* ------------------------------------------------------------------ */

const SEO_PLATFORM_KINDS = [
  "Owned website",
  "Social profile",
  "Booking & scheduling",
  "Messaging",
  "Newsletter & email",
  "Payments & commerce",
  "Publishing & content",
  "Other system",
];

const SEO_DEFAULTS = {
  indexable: true,
  defaultTitle: "The Gathering & Co. | Good things happen when people come together",
  defaultDescription:
    "We create and deliver meaningful gatherings, experiences and convenings that bring people, ideas and opportunities into the same room.",
  shareImage: undefined as string | undefined,
  twitterHandle: "",
  locale: "en_KE",
  structuredData: true,
  sitemapEnabled: true,
  robotsExtra: "",
  googleVerification: "",
  bingVerification: "",
  yandexVerification: "",
  pinterestVerification: "",
  facebookVerification: "",
  ga4Id: "",
  gtmId: "",
  metaPixelId: "",
  linkedinPartnerId: "",
  tiktokPixelId: "",
  clarityId: "",
  platforms: [] as { name: string; url: string; kind: string; note?: string }[],
};

const seoPlatformInput = v.object({ name: v.string(), url: v.string(), kind: v.string(), note: v.optional(v.string()) });

const seoSettingsInput = v.object({
  indexable: v.boolean(),
  defaultTitle: v.string(),
  defaultDescription: v.string(),
  shareImage: v.optional(v.string()),
  twitterHandle: v.string(),
  locale: v.string(),
  structuredData: v.boolean(),
  sitemapEnabled: v.boolean(),
  robotsExtra: v.string(),
  googleVerification: v.string(),
  bingVerification: v.string(),
  yandexVerification: v.string(),
  pinterestVerification: v.string(),
  facebookVerification: v.string(),
  ga4Id: v.string(),
  gtmId: v.string(),
  metaPixelId: v.string(),
  linkedinPartnerId: v.string(),
  tiktokPixelId: v.string(),
  clarityId: v.string(),
  platforms: v.array(seoPlatformInput),
});

function verificationCode(value: string | undefined) {
  return cleanText(value, 200)
    .replace(/^.*content=["']?([^"' >]+).*$/i, "$1")
    .replace(/[^A-Za-z0-9_.-]/g, "")
    .slice(0, 120);
}

function tagId(value: string | undefined, pattern: RegExp, label: string) {
  const id = cleanText(value, 80).toUpperCase();
  if (!id) return "";
  if (!pattern.test(id)) throw new Error(`${label} does not look right. Check the ID and try again.`);
  return id;
}

function cleanRobotsExtra(value: string | undefined) {
  const lines = cleanText(value, 4000)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines
    .filter((line) => line.length <= 160 && /^(?:Disallow|Allow|Crawl-delay):\s*\S+$/i.test(line))
    .slice(0, 40)
    .join("\n");
}

async function shareImageUrl(ctx: QueryCtx, reference: string | undefined) {
  if (!reference) return null;
  if (reference.startsWith("convex-media:")) {
    try {
      return await ctx.storage.getUrl(reference.slice("convex-media:".length) as Id<"_storage">);
    } catch {
      return null;
    }
  }
  return /^https:\/\//.test(reference) || reference.startsWith("/") ? reference : null;
}

async function seoRow(ctx: QueryCtx) {
  const row = await ctx.db.query("seoSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
  const value = row
    ? {
        indexable: row.indexable,
        defaultTitle: row.defaultTitle,
        defaultDescription: row.defaultDescription,
        shareImage: row.shareImage,
        twitterHandle: row.twitterHandle,
        locale: row.locale,
        structuredData: row.structuredData,
        sitemapEnabled: row.sitemapEnabled,
        robotsExtra: row.robotsExtra,
        googleVerification: row.googleVerification,
        bingVerification: row.bingVerification,
        yandexVerification: row.yandexVerification,
        pinterestVerification: row.pinterestVerification,
        facebookVerification: row.facebookVerification,
        ga4Id: row.ga4Id,
        gtmId: row.gtmId,
        metaPixelId: row.metaPixelId,
        linkedinPartnerId: row.linkedinPartnerId,
        tiktokPixelId: row.tiktokPixelId,
        clarityId: row.clarityId,
        platforms: row.platforms,
      }
    : SEO_DEFAULTS;
  return { ...value, shareImageUrl: await shareImageUrl(ctx, value.shareImage) };
}

/** Public: what the website uses for meta tags, robots, structured data and tracking tags. */
export const publicSettings = query({
  args: {},
  handler: async (ctx) => await seoRow(ctx),
});

/** CMS: the full settings for the SEO & integrations screen. */
export const getAdminSettings = query({
  args: {},
  handler: async (ctx) => {
    await adminIdentity(ctx);
    return await seoRow(ctx);
  },
});

export const saveSettings = mutation({
  args: { settings: seoSettingsInput },
  handler: async (ctx, { settings }) => {
    const identity = await adminIdentity(ctx, "Editor", "settings");
    const ga4Id = tagId(settings.ga4Id, /^G-[A-Z0-9]{4,20}$/, "The Google Analytics 4 measurement ID (it starts with G-)");
    const gtmId = tagId(settings.gtmId, /^GTM-[A-Z0-9]{4,16}$/, "The Google Tag Manager ID (it starts with GTM-)");
    const metaPixelId = tagId(settings.metaPixelId, /^\d{5,20}$/, "The Meta Pixel ID (numbers only)");
    const linkedinPartnerId = tagId(settings.linkedinPartnerId, /^\d{4,20}$/, "The LinkedIn Insight Tag partner ID (numbers only)");
    const tiktokPixelId = tagId(settings.tiktokPixelId, /^[A-Z0-9]{8,30}$/, "The TikTok Pixel ID");
    const clarityId = tagId(settings.clarityId, /^[A-Z0-9]{6,20}$/, "The Microsoft Clarity project ID");
    const locale = cleanText(settings.locale, 20).replace(/[^A-Za-z_]/g, "").slice(0, 10) || "en_KE";
    const shareImage = cleanText(settings.shareImage, 1000) || undefined;
    const value = {
      key: "global" as const,
      indexable: settings.indexable,
      defaultTitle: cleanText(settings.defaultTitle, 120) || SEO_DEFAULTS.defaultTitle,
      defaultDescription: cleanText(settings.defaultDescription, 320) || SEO_DEFAULTS.defaultDescription,
      shareImage,
      twitterHandle: cleanText(settings.twitterHandle, 40).replace(/^@+/, "").replace(/[^A-Za-z0-9_]/g, "").slice(0, 15),
      locale,
      structuredData: settings.structuredData,
      sitemapEnabled: settings.sitemapEnabled,
      robotsExtra: cleanRobotsExtra(settings.robotsExtra),
      googleVerification: verificationCode(settings.googleVerification),
      bingVerification: verificationCode(settings.bingVerification),
      yandexVerification: verificationCode(settings.yandexVerification),
      pinterestVerification: verificationCode(settings.pinterestVerification),
      facebookVerification: verificationCode(settings.facebookVerification),
      ga4Id,
      gtmId,
      metaPixelId,
      linkedinPartnerId,
      tiktokPixelId,
      clarityId,
      platforms: settings.platforms
        .map((platform) => ({
          name: cleanText(platform.name, 80),
          url: safeHref(platform.url) ?? "",
          kind: SEO_PLATFORM_KINDS.includes(platform.kind) ? platform.kind : "Other system",
          note: cleanText(platform.note, 160) || undefined,
        }))
        .filter((platform) => platform.name && /^https:\/\//i.test(platform.url))
        .slice(0, 40),
      updatedAt: Date.now(),
      updatedBy: identity.email,
    };
    const existing = await ctx.db.query("seoSettings").withIndex("by_key", (q) => q.eq("key", "global")).first();
    if (existing) {
      const { _id, _creationTime, ...previous } = existing;
      void _id; void _creationTime;
      await saveSettingsRevision(ctx, "seoSettings", "SEO & integrations", previous, identity.email);
      await ctx.db.patch(existing._id, value);
    } else await ctx.db.insert("seoSettings", value);
    await logActivity(ctx, identity.email, "Updated", "SEO & integrations", "Search, sharing and platform settings");
    await scheduleRevalidate(ctx, ["seo", "site"]);
  },
});
