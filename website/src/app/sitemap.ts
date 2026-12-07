import type { MetadataRoute } from "next";
import { getCollection, getSitemapPages } from "./cms-data";
import { siteUrl } from "./site-url";
import { COLLECTIONS, type CollectionKey } from "../../convex/collections";

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/what-we-do", priority: 0.9 },
  { path: "/experiences", priority: 0.9 },
  { path: "/events", priority: 0.9 },
  { path: "/platforms", priority: 0.8 },
  { path: "/partnerships", priority: 0.8 },
  { path: "/our-story", priority: 0.7 },
  { path: "/our-team", priority: 0.7 },
  { path: "/insights", priority: 0.7 },
  { path: "/gallery", priority: 0.6 },
  { path: "/resources", priority: 0.5 },
  { path: "/press", priority: 0.5 },
  { path: "/media-kit", priority: 0.4 },
  { path: "/faqs", priority: 0.5 },
  { path: "/start-a-project", priority: 0.8 },
  { path: "/work-with-us", priority: 0.6 },
  { path: "/contact", priority: 0.7 },
  { path: "/privacy-policy", priority: 0.2 },
  { path: "/terms-and-conditions", priority: 0.2 },
  { path: "/accessibility", priority: 0.2 },
  { path: "/complaints", priority: 0.2 },
  { path: "/your-data", priority: 0.2 },
];

const DETAIL_COLLECTIONS: CollectionKey[] = ["services", "experiences", "events", "platforms", "insights", "galleries", "press", "opportunities"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const pages = await getSitemapPages();
  const hidden = new Set(pages.hidden.map((slug) => (slug === "home" ? "/" : `/${slug}`)));
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.filter(({ path }) => !hidden.has(path)).map(({ path, priority }) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: "weekly",
    priority,
  }));
  for (const key of DETAIL_COLLECTIONS) {
    const routeBase = COLLECTIONS[key].routeBase;
    if (!routeBase) continue;
    const { items } = await getCollection(key);
    for (const item of items) {
      entries.push({
        url: `${base}${routeBase}/${item.slug}`,
        lastModified: item.updatedAt ? new Date(item.updatedAt) : undefined,
        changeFrequency: "monthly",
        priority: key === "events" || key === "services" ? 0.7 : 0.6,
      });
    }
  }
  for (const page of pages.custom) {
    entries.push({ url: `${base}/${page.slug}`, lastModified: new Date(page.updatedAt), changeFrequency: "monthly", priority: 0.6 });
  }
  return entries;
}
