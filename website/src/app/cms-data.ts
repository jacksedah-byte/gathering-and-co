/**
 * Server-side reads of published CMS content for public pages.
 *
 * Results are cached and tagged, so pages stay prerendered and fast. They
 * refresh within a few minutes of a change, or straight away when Convex is
 * given SITE_URL and REVALIDATE_SECRET (see /api/revalidate). When Convex is not
 * configured or a collection has never been opened in the CMS, the content that
 * shipped with the site is used instead, so nothing ever disappears.
 */
import { ConvexHttpClient } from "convex/browser";
import { cacheLife, cacheTag } from "next/cache";
import { api } from "../../convex/_generated/api";
import { COLLECTIONS, type CollectionKey } from "../../convex/collections";
import { DEFAULT_FORMS, type FormDef, type FormKey } from "../../convex/formDefaults";
import type { CmsDesignSettings, CmsPageContent, CmsPartner, CmsPartnerSettings, CmsSiteSettings } from "./cms-content";
import { DEFAULT_SEO_SETTINGS, type SeoPublicSettings } from "./seo-settings";
import { plainText } from "./cms-plain";
import { DEFAULT_CONTACT_EMAIL, DEFAULT_PARTNERSHIPS_EMAIL } from "../../convex/siteDefaults";

export type PublicEntry = {
  id: string;
  collection: string;
  slug: string;
  title: string;
  order: number;
  publishedAt?: number;
  updatedAt: number;
  data: Record<string, unknown>;
};

export type MediaInfo = {
  url: string;
  alt?: string;
  name?: string;
  mimeType?: string;
  size?: number;
  width?: number;
  height?: number;
  focalX?: number;
  focalY?: number;
};

export type ContentBundle = {
  items: PublicEntry[];
  refs: Record<string, PublicEntry>;
  media: Record<string, MediaInfo>;
  /** False when showing the content that shipped with the site. */
  live: boolean;
};

export type EntryBundle = {
  item: PublicEntry | null;
  refs: Record<string, PublicEntry>;
  media: Record<string, MediaInfo>;
  live: boolean;
};

function client() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  return url ? new ConvexHttpClient(url) : null;
}

function seedEntries(key: CollectionKey): PublicEntry[] {
  return COLLECTIONS[key].seeds.map((seed, index) => ({
    id: `seed:${key}:${seed.slug}`,
    collection: key,
    slug: seed.slug,
    title: seed.title,
    order: index + 1,
    updatedAt: 0,
    data: seed.data,
  }));
}

export async function getCollection(key: CollectionKey): Promise<ContentBundle> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`collection:${key}`, "collection:*");
  const fallback: ContentBundle = { items: seedEntries(key), refs: {}, media: {}, live: false };
  const convex = client();
  if (!convex) return fallback;
  try {
    const result = await convex.query(api.content.publicList, { collection: key });
    if (!result.seeded) return fallback;
    return { items: result.items, refs: result.refs, media: result.media, live: true };
  } catch (error) {
    console.error(`[cms] Could not load ${key}; using built-in content. ${error instanceof Error ? error.message : ""}`);
    return fallback;
  }
}

export async function getEntry(key: CollectionKey, slug: string): Promise<EntryBundle> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`collection:${key}`, `entry:${key}:${slug}`, "collection:*");
  const seed = seedEntries(key).find((item) => item.slug === slug) ?? null;
  const fallback: EntryBundle = { item: seed, refs: {}, media: {}, live: false };
  const convex = client();
  if (!convex) return fallback;
  try {
    const result = await convex.query(api.content.publicGet, { collection: key, slug });
    if (!result.seeded) return fallback;
    return { item: result.item, refs: result.refs, media: result.media, live: true };
  } catch (error) {
    console.error(`[cms] Could not load ${key}/${slug}; using built-in content. ${error instanceof Error ? error.message : ""}`);
    return fallback;
  }
}

/** Draft previews are never cached: every visit reads the latest version. */
export async function getPreview(token: string) {
  const convex = client();
  if (!convex || !/^[a-f0-9]{32,80}$/.test(token)) return null;
  try {
    return await convex.query(api.content.previewGet, { token });
  } catch {
    return null;
  }
}

export async function getPageContent(slug: string): Promise<CmsPageContent | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", `page:${slug}`);
  const convex = client();
  if (!convex) return null;
  try {
    return (await convex.query(api.cms.getPublishedPage, { slug })) as CmsPageContent | null;
  } catch {
    return null;
  }
}

/** Every uploaded-image reference (convex-media:…) anywhere in a CMS value. */
function mediaRefs(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    if (value.startsWith("convex-media:")) found.add(value);
  } else if (Array.isArray(value)) {
    for (const item of value) mediaRefs(item, found);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) mediaRefs(item, found);
  }
  return found;
}

/** Web addresses for uploaded images, so the server can put them straight into the page. */
async function resolveMedia(convex: ConvexHttpClient, value: unknown): Promise<Record<string, string>> {
  const refs = [...mediaRefs(value)].slice(0, 60);
  const pairs = await Promise.all(refs.map(async (ref) => {
    try {
      const url = await convex.query(api.cms.getMediaUrl, { storageId: ref.slice("convex-media:".length) as never });
      return url ? ([ref, url] as const) : null;
    } catch {
      return null;
    }
  }));
  return Object.fromEntries(pairs.filter((pair): pair is readonly [string, string] => Boolean(pair)));
}

/** A published CMS page with its image addresses, read on the server so the first paint is already current. */
export async function getPageBundle(slug: string): Promise<{ page: CmsPageContent | null; media: Record<string, string> }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages", `page:${slug}`, "media");
  const convex = client();
  if (!convex) return { page: null, media: {} };
  try {
    const page = (await convex.query(api.cms.getPublishedPage, { slug })) as CmsPageContent | null;
    return { page, media: page ? await resolveMedia(convex, page) : {} };
  } catch {
    return { page: null, media: {} };
  }
}

/** The published design and site settings, read on the server so colours, fonts, logo and sizes are right from the first paint. */
export async function getDesignBundle(): Promise<{ design: Partial<CmsDesignSettings> | null; settings: Partial<CmsSiteSettings> | null; media: Record<string, string> }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("design", "site", "media");
  const convex = client();
  if (!convex) return { design: null, settings: null, media: {} };
  try {
    const [design, settings] = await Promise.all([
      convex.query(api.cms.getPublishedDesign, {}) as Promise<Partial<CmsDesignSettings> | null>,
      convex.query(api.cms.getSiteSettings, {}) as Promise<Partial<CmsSiteSettings> | null>,
    ]);
    return { design, settings, media: await resolveMedia(convex, design) };
  } catch {
    return { design: null, settings: null, media: {} };
  }
}

export type SiteConfig = {
  footerColumns: { title: string; links: { label: string; href: string }[] }[];
  cookieNoticeEnabled: boolean;
  cookieNoticeText: string;
  analyticsEnabled: boolean;
  seoDefaultDescription: string;
  seoDefaultImageUrl: string | null;
  organizationLegalName: string;
  companyName: string | null;
  email: string | null;
  partnershipsEmail: string | null;
  phone: string | null;
  whatsappNumber?: string | null;
  bookingUrl?: string | null;
  streetAddress?: string | null;
  location: string | null;
  socials: { label: string; href: string }[];
  logoUrl: string | null;
  searchConsoleCode?: string | null;
  structuredData?: boolean;
};

/** The public contact addresses, falling back to the defaults when nothing is saved. */
export function contactEmails(site: SiteConfig | null) {
  return {
    general: site?.email || DEFAULT_CONTACT_EMAIL,
    partnerships: site?.partnershipsEmail || DEFAULT_PARTNERSHIPS_EMAIL,
  };
}

export async function getSiteConfig(): Promise<SiteConfig | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("site", "design");
  const convex = client();
  if (!convex) return null;
  try {
    return (await convex.query(api.site.publicConfig, {})) as SiteConfig;
  } catch {
    return null;
  }
}

/** Published partners and their carousel settings, with logo addresses, read on the server. */
export async function getPartners(): Promise<{ partners: CmsPartner[]; settings: Partial<CmsPartnerSettings>; media: Record<string, string> }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("partners", "media");
  const convex = client();
  if (!convex) return { partners: [], settings: {}, media: {} };
  try {
    const [partners, settings] = await Promise.all([
      convex.query(api.cms.listPublishedPartners, {}) as Promise<CmsPartner[]>,
      convex.query(api.cms.getPartnerSettings, {}) as Promise<Partial<CmsPartnerSettings> | null>,
    ]);
    const refs = new Set<string>();
    for (const partner of partners) if (partner.logo?.startsWith("convex-media:")) refs.add(partner.logo);
    const pairs = await Promise.all([...refs].map(async (ref) => {
      try {
        const url = await convex.query(api.cms.getMediaUrl, { storageId: ref.slice("convex-media:".length) as never });
        return url ? ([ref, url] as const) : null;
      } catch {
        return null;
      }
    }));
    return { partners, settings: settings ?? {}, media: Object.fromEntries(pairs.filter((pair): pair is readonly [string, string] => Boolean(pair))) };
  } catch {
    return { partners: [], settings: {}, media: {} };
  }
}

/** Search, sharing, verification and tag settings for the whole website. */
export async function getSeoConfig(): Promise<SeoPublicSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag("seo", "site");
  const fallback: SeoPublicSettings = { ...DEFAULT_SEO_SETTINGS, shareImageUrl: null };
  const convex = client();
  if (!convex) return fallback;
  try {
    const value = (await convex.query(api.seo.publicSettings, {})) as Partial<SeoPublicSettings> | null;
    return { ...fallback, ...(value ?? {}) };
  } catch {
    return fallback;
  }
}

export async function getForm(key: FormKey): Promise<FormDef> {
  "use cache";
  cacheLife("minutes");
  cacheTag("forms");
  const convex = client();
  if (!convex) return DEFAULT_FORMS[key];
  try {
    return ((await convex.query(api.forms.publicForm, { key })) as FormDef | null) ?? DEFAULT_FORMS[key];
  } catch {
    return DEFAULT_FORMS[key];
  }
}

export function mediaUrl(media: Record<string, MediaInfo>, reference: unknown): string | undefined {
  if (typeof reference !== "string" || !reference) return undefined;
  if (reference.startsWith("convex-media:")) return media[reference]?.url;
  return /^https:\/\//.test(reference) ? reference : undefined;
}

/** The built-in PDFs now have always-current pages built from the CMS. */
const LIVE_DOCUMENTS: Record<string, string> = {
  "/downloads/the-gathering-and-co-capability-statement.pdf": "/capability-statement",
  "/downloads/the-gathering-and-co-sponsorship-prospectus.pdf": "/sponsorship-prospectus",
  "/downloads/roles/rules-of-engagement.pdf": "/rules-of-engagement",
};

/** The live page that replaces a built-in PDF, if there is one. */
export function liveDocumentFor(url: string): string | undefined {
  const path = url.replace(/^https:\/\/(www\.)?thegatheringandco\.online(?=\/)/, "");
  if (LIVE_DOCUMENTS[path]) return LIVE_DOCUMENTS[path];
  const role = path.match(/^\/downloads\/roles\/([a-z0-9-]+)\.pdf$/);
  return role ? `/opportunities/${role[1]}/document` : undefined;
}

/** A link to an uploaded file or a file URL; links to this website become site-relative. */
export function fileHref(media: Record<string, MediaInfo>, reference: unknown): string | undefined {
  const url = mediaUrl(media, reference);
  if (!url) return undefined;
  const relative = url.replace(/^https:\/\/(www\.)?thegatheringandco\.online(?=\/)/, "");
  return liveDocumentFor(relative) ?? relative;
}

export function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : [];
}

export function refList(bundle: { refs: Record<string, PublicEntry> }, value: unknown): PublicEntry[] {
  const ids = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return ids.map((id) => (typeof id === "string" ? bundle.refs[id] : undefined)).filter((item): item is PublicEntry => Boolean(item));
}

/** Metadata built from an entry's search fields, falling back to its own words. */
const DEFAULT_SHARE_IMAGE = { url: "/brand/og-image.png", width: 1200, height: 630, alt: "The Gathering & Co." };

/** A title that fits in search results (about 65 characters): drops the section name, then the company name, when too long. */
function fitTitle(name: string, suffix: string) {
  const full = `${name} | ${suffix}`;
  if (full.length <= 65) return full;
  const short = `${name} | The Gathering & Co.`;
  return short.length <= 65 ? short : name;
}

export function entryMetadata(entry: PublicEntry, media: Record<string, MediaInfo>, { titleSuffix, description, path }: { titleSuffix: string; description: string; path?: string }) {
  const name = plainText(entry.title);
  const title = plainText(str(entry.data.seoTitle)) || fitTitle(name, titleSuffix);
  const summary = plainText(str(entry.data.seoDescription) || description) || `${name}, from The Gathering & Co. in Nairobi, Kenya.`;
  const image = mediaUrl(media, entry.data.socialImage) ?? mediaUrl(media, entry.data.coverImage) ?? mediaUrl(media, entry.data.image);
  const images = image ? [{ url: image }] : [DEFAULT_SHARE_IMAGE];
  return {
    title,
    description: summary,
    ...(path ? { alternates: { canonical: path } } : {}),
    openGraph: { title, description: summary, images, ...(path ? { url: path } : {}) },
    twitter: { card: "summary_large_image" as const, title, description: summary, images: images.map((i) => i.url) },
  };
}

/** Merges a CMS page's search settings over the page's built-in metadata. */
export async function pageMetadata(slug: string, fallback: { title: string; description: string }) {
  const { page, media } = await getPageBundle(slug);
  const title = plainText(page?.seoTitle) || plainText(page?.title) && slug.startsWith("pages/") && `${plainText(page?.title)} | The Gathering & Co.` || fallback.title;
  const description = plainText(page?.seoDescription) || plainText(page?.lead) && slug.startsWith("pages/") && plainText(page?.lead) || fallback.description;
  const path = slug === "home" ? "/" : `/${slug}`;
  const ref = page?.socialImage;
  const custom = typeof ref === "string" ? (ref.startsWith("convex-media:") ? media[ref] : /^https:\/\//.test(ref) ? ref : undefined) : undefined;
  const image = custom ? { url: custom, width: 1200, height: 630, alt: title } : DEFAULT_SHARE_IMAGE;
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(page?.hideFromSearch ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title, description, url: path, images: [image] },
    twitter: { card: "summary_large_image" as const, title, description, images: [image.url] },
  };
}

/** Pages made in the CMS and pages hidden from search, for the sitemap. */
export async function getSitemapPages(): Promise<{ custom: { slug: string; updatedAt: number }[]; hidden: string[] }> {
  "use cache";
  cacheLife("minutes");
  cacheTag("pages");
  const convex = client();
  if (!convex) return { custom: [], hidden: [] };
  try {
    return await convex.query(api.site.sitemapPages, {});
  } catch {
    return { custom: [], hidden: [] };
  }
}

/** Slugs to prerender. Cache Components needs at least one, so an empty collection yields a placeholder that 404s. */
export async function slugParams(key: CollectionKey): Promise<string[]> {
  const { items } = await getCollection(key);
  return items.length ? items.map((item) => item.slug) : ["_"];
}

/** The current time, cached briefly so pages can still be prerendered. */
export async function cachedNow(): Promise<number> {
  "use cache";
  cacheLife("minutes");
  return Date.now();
}
