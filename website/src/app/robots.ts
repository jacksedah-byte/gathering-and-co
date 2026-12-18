import type { MetadataRoute } from "next";
import { siteUrl } from "./site-url";

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/sign-in", "/callback", "/thank-you", "/signatures", "/search"],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
