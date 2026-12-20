import type { MetadataRoute } from "next";
import { getCollection, getSeoConfig, getSitemapPages } from "./cms-data";
import { siteUrl } from "./site-url";
import { COLLECTIONS } from "../../convex/collections";
import { DETAIL_COLLECTIONS, STATIC_ROUTES } from "../../convex/siteRoutes";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const seo = await getSeoConfig();
  if (seo.sitemapEnabled === false) return [];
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
