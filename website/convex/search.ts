/**
 * Site search: shared by the Convex search query and the browser fallback used
 * when the CMS backend is not connected. Keep this file free of server imports.
 */
import { COLLECTIONS, isCollectionKey, searchableText, type CollectionKey } from "./collections";

/** Collections whose published items have their own public page or section. */
export const SEARCHABLE_COLLECTIONS = [
  "team",
  "experiences",
  "services",
  "platforms",
  "insights",
  "events",
  "galleries",
  "packages",
  "downloads",
  "press",
  "opportunities",
  "appearances",
  "faqs",
] as const;

export type SearchableCollection = (typeof SEARCHABLE_COLLECTIONS)[number];

export type SiteSearchResult = {
  id: string;
  title: string;
  description: string;
  href: string;
  type: string;
};

export type SiteSearchDocument = SiteSearchResult & { text: string };

const DETAIL_COLLECTIONS = new Set<string>([
  "experiences",
  "services",
  "platforms",
  "insights",
  "events",
  "galleries",
  "press",
  "opportunities",
]);

const DESCRIPTION_KEYS = [
  "description",
  "summary",
  "excerpt",
  "promise",
  "lead",
  "role",
  "shortBio",
  "answer",
  "theme",
  "topic",
  "subtitle",
  "intro",
  "bio",
  "body",
] as const;

const MAX_DESCRIPTION = 170;
const MAX_QUERY = 100;
const MAX_TOKENS = 6;

/** Drops markdown and HTML marks, leaving readable words. */
export function toSearchPlainText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A short plain-text excerpt, cut at a word when possible. */
export function searchExcerpt(value: unknown, max = MAX_DESCRIPTION): string {
  const text = toSearchPlainText(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max * 0.6 ? space : max).trim()}…`;
}

function descriptionFor(data: Record<string, unknown>): string {
  for (const key of DESCRIPTION_KEYS) {
    const text = searchExcerpt(data[key]);
    if (text) return text;
  }
  return "";
}

/** Where a visitor should land when they choose this result. */
export function searchHref(collection: string, slug: string, data: Record<string, unknown>): string {
  if (!isCollectionKey(collection)) return "/";
  const def = COLLECTIONS[collection];
  if (DETAIL_COLLECTIONS.has(collection) && def.routeBase) return `${def.routeBase}/${slug}`;
  if (collection === "faqs") {
    const topic = toSearchPlainText(data.topic).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${def.listPath ?? "/faqs"}${topic ? `#${topic}` : ""}`;
  }
  return def.listPath ?? "/";
}

export function entrySearchDocument(
  collection: string,
  id: string,
  slug: string,
  title: string,
  data: Record<string, unknown>,
): SiteSearchDocument {
  const key: CollectionKey | null = isCollectionKey(collection) ? collection : null;
  const cleanTitle = toSearchPlainText(title) || title;
  return {
    id,
    title: cleanTitle,
    description: descriptionFor(data),
    href: searchHref(collection, slug, data),
    type: key ? COLLECTIONS[key].singular : "Page",
    text: searchableText(title, data),
  };
}

/** Built-in content for collections that have not been imported into the CMS yet. */
export function seedSearchDocuments(only?: SearchableCollection): SiteSearchDocument[] {
  const keys = only ? [only] : [...SEARCHABLE_COLLECTIONS];
  const docs: SiteSearchDocument[] = [];
  for (const key of keys) {
    for (const seed of COLLECTIONS[key].seeds) {
      docs.push(entrySearchDocument(key, `seed:${key}:${seed.slug}`, seed.slug, seed.title, seed.data));
    }
  }
  return docs;
}

function tokensFor(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .slice(0, MAX_TOKENS);
}

/**
 * Ranks search documents for a visitor's query. Every word in the query must
 * appear somewhere in the item; title matches rank above body matches.
 */
export function rankSearchResults(query: string, docs: SiteSearchDocument[], limit = 30): SiteSearchResult[] {
  const needle = query.trim().slice(0, MAX_QUERY).toLowerCase();
  if (needle.length < 2) return [];
  const words = tokensFor(needle);
  if (!words.length) return [];

  const scored: { doc: SiteSearchDocument; score: number }[] = [];
  for (const doc of docs) {
    const title = doc.title.toLowerCase();
    const haystack = `${title} ${doc.text} ${doc.type.toLowerCase()}`;
    if (!words.every((word) => haystack.includes(word))) continue;

    let score = 0;
    if (title === needle) score += 100;
    else if (title.startsWith(needle)) score += 60;
    else if (title.includes(needle)) score += 35;

    const titleWords = tokensFor(title);
    for (const word of words) {
      if (titleWords.some((titleWord) => titleWord.startsWith(word))) score += 8;
      else score += 2;
    }
    scored.push({ doc, score });
  }

  return scored
    .sort((left, right) => right.score - left.score || left.doc.title.localeCompare(right.doc.title))
    .slice(0, limit)
    .map(({ doc }) => ({
      id: doc.id,
      title: doc.title,
      description: doc.description,
      href: doc.href,
      type: doc.type,
    }));
}
