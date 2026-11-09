/**
 * The canonical public URL of the website, used for metadata, the sitemap and
 * robots.txt. Set NEXT_PUBLIC_SITE_URL to the production domain; on Vercel the
 * production domain is picked up automatically when it is not set.
 */
export function siteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}
