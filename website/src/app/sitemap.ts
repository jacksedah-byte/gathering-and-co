import type { MetadataRoute } from "next";
import { experiences } from "./experience-data";
import { generateStaticParams as platformParams } from "./platforms/[platform]/page";
import { generateStaticParams as serviceParams } from "./what-we-do/[service]/page";
import { siteUrl } from "./site-url";

const STATIC_ROUTES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/what-we-do", priority: 0.9 },
  { path: "/experiences", priority: 0.9 },
  { path: "/platforms", priority: 0.8 },
  { path: "/partnerships", priority: 0.8 },
  { path: "/our-story", priority: 0.7 },
  { path: "/our-team", priority: 0.7 },
  { path: "/insights", priority: 0.6 },
  { path: "/start-a-project", priority: 0.8 },
  { path: "/work-with-us", priority: 0.6 },
  { path: "/contact", priority: 0.7 },
  { path: "/privacy-policy", priority: 0.2 },
  { path: "/terms-and-conditions", priority: 0.2 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const entry = (path: string, priority: number): MetadataRoute.Sitemap[number] => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: "monthly",
    priority,
  });

  return [
    ...STATIC_ROUTES.map(({ path, priority }) => entry(path, priority)),
    ...serviceParams().map(({ service }) => entry(`/what-we-do/${service}`, 0.7)),
    ...experiences.map(({ slug }) => entry(`/experiences/${slug}`, 0.7)),
    ...platformParams().map(({ platform }) => entry(`/platforms/${platform}`, 0.6)),
  ];
}
