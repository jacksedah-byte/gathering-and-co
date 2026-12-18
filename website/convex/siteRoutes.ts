/**
 * The fixed pages that always belong in the sitemap. Shared by the Next.js
 * sitemap and the CMS sitemap screen, so both show the same list.
 */
export const STATIC_ROUTES: { path: string; priority: number }[] = [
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

export const DETAIL_COLLECTIONS = ["services", "experiences", "events", "platforms", "insights", "galleries", "press", "opportunities"] as const;
