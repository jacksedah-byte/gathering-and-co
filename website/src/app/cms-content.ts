export type CmsPageContent = {
  title?: string;
  lead?: string;
  body?: string;
  image?: string;
  status?: "Published" | "Draft" | "Review";
};

export const CMS_PAGE_STORAGE_KEY = "gathering-co-public-pages-v1";
export const CMS_PAGE_EVENT = "gathering-co-public-pages-updated";

export function readCmsPages(): Record<string, CmsPageContent> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(CMS_PAGE_STORAGE_KEY) ?? "{}") as Record<string, CmsPageContent>;
  } catch {
    window.localStorage.removeItem(CMS_PAGE_STORAGE_KEY);
    return {};
  }
}

export function saveCmsPage(slug: string, page: CmsPageContent) {
  if (typeof window === "undefined") return;
  const pages = readCmsPages();
  pages[slug] = page;
  window.localStorage.setItem(CMS_PAGE_STORAGE_KEY, JSON.stringify(pages));
  window.dispatchEvent(new Event(CMS_PAGE_EVENT));
}
