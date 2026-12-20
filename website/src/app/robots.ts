import type { MetadataRoute } from "next";
import { getSeoConfig } from "./cms-data";
import { siteUrl } from "./site-url";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = siteUrl();
  const seo = await getSeoConfig();
  if (seo.indexable === false) {
    return { rules: { userAgent: "*", disallow: "/" }, host: base };
  }
  const extra = (seo.robotsExtra ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^(Disallow|Allow):\s*\S+$/i.test(line));
  const addedDisallow = extra.filter((line) => /^Disallow:/i.test(line)).map((line) => line.replace(/^Disallow:\s*/i, ""));
  const addedAllow = extra.filter((line) => /^Allow:/i.test(line)).map((line) => line.replace(/^Allow:\s*/i, ""));
  return {
    rules: {
      userAgent: "*",
      allow: ["/", ...addedAllow],
      disallow: ["/admin", "/sign-in", "/callback", "/thank-you", "/signatures", "/search", ...addedDisallow],
    },
    ...(seo.sitemapEnabled === false ? {} : { sitemap: `${base}/sitemap.xml` }),
    host: base,
  };
}
