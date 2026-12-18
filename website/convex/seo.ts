/**
 * Sitemap status: what the sitemap contains right now, which pages are kept
 * out of search, and a live check that the sitemap file loads on the website.
 */
import { v } from "convex/values";
import { internalAction, internalMutation, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { adminIdentity } from "./lib";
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
