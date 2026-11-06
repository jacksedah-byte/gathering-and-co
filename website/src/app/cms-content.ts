export type CmsPageBlockType = "rich-text" | "image" | "quote" | "callout" | "faq" | "divider" | "card-grid" | "two-column" | "stats" | "video" | "tabs";

export type CmsPageBlockItem = {
  question?: string;
  answer?: string;
  title?: string;
  body?: string;
  image?: string;
  imageAlt?: string;
  label?: string;
  value?: string;
  href?: string;
  linkLabel?: string;
  features?: string[];
};

export type CmsPageBlock = {
  id: string;
  type: CmsPageBlockType;
  eyebrow?: string;
  title?: string;
  body?: string;
  image?: string;
  videoUrl?: string;
  linkLabel?: string;
  linkUrl?: string;
  background?: string;
  textColor?: string;
  textAlign?: "left" | "center" | "right";
  spacing?: "compact" | "standard" | "generous";
  items?: CmsPageBlockItem[];
};

export type CmsNavigationItem = { label: string; href: string };

export type CmsDesignSettings = {
  paper: string;
  paperDeep: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  dark: string;
  darkAlt: string;
  font: string;
  displayFont: string;
  logoMark: string;
  logoImageUrl: string;
  faviconUrl: string;
  navigation: CmsNavigationItem[];
  headerActionLabel: string;
  headerActionUrl: string;
  footerTagline: string;
  footerCopyright: string;
  footerPrivacyUrl: string;
  footerTermsUrl: string;
  showAdminFooterLink: boolean;
  contentWidth: number;
  cornerRadius: number;
};

export const DEFAULT_CMS_DESIGN: CmsDesignSettings = {
  paper: "#faf5f0",
  paperDeep: "#eee5dc",
  ink: "#1b1411",
  muted: "#66574f",
  accent: "#33cc7a",
  accentSoft: "#bacde0",
  dark: "#1f3954",
  darkAlt: "#2e241f",
  font: "Host Grotesk",
  displayFont: "Host Grotesk",
  logoMark: "",
  logoImageUrl: "",
  faviconUrl: "",
  navigation: [
    { label: "Home", href: "/" },
    { label: "What We Do", href: "/what-we-do" },
    { label: "Experiences & Work", href: "/experiences" },
    { label: "Our Platforms", href: "/platforms" },
    { label: "Our Story", href: "/our-story" },
    { label: "Our Team", href: "/our-team" },
    { label: "Insights", href: "/insights" },
    { label: "Contact", href: "/contact" },
  ],
  headerActionLabel: "Start a conversation",
  headerActionUrl: "/start-a-project",
  footerTagline: "Good things happen when people come together.",
  footerCopyright: "© 2026 The Gathering & Co.",
  footerPrivacyUrl: "/privacy-policy",
  footerTermsUrl: "/terms-and-conditions",
  showAdminFooterLink: true,
  contentWidth: 1240,
  cornerRadius: 25,
};

export type CmsPageContent = {
  title?: string;
  lead?: string;
  body?: string;
  image?: string;
  heroEyebrow?: string;
  primaryActionLabel?: string;
  primaryActionUrl?: string;
  secondaryActionLabel?: string;
  secondaryActionUrl?: string;
  heroProofPoints?: string[];
  heroCaptionOne?: string;
  heroCaptionTwo?: string;
  heroBottomLeft?: string;
  heroBottomRight?: string;
  status?: "Published" | "Draft" | "Review";
  seoTitle?: string;
  seoDescription?: string;
  socialImage?: string;
  sections?: CmsPageBlock[];
  replaceDefaultSections?: boolean;
};

export const CMS_PAGE_STORAGE_KEY = "gathering-co-public-pages-v1";
export const CMS_PAGE_EVENT = "gathering-co-public-pages-updated";
export const CMS_PREVIEW_PAGE_STORAGE_KEY = "gathering-co-page-previews-v1";
export const CMS_DESIGN_STORAGE_KEY = "gathering-co-site-design-v1";
export const CMS_DESIGN_EVENT = "gathering-co-site-design-updated";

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

export function deleteCmsPage(slug: string) {
  if (typeof window === "undefined") return;
  const pages = readCmsPages();
  delete pages[slug];
  window.localStorage.setItem(CMS_PAGE_STORAGE_KEY, JSON.stringify(pages));
  window.dispatchEvent(new Event(CMS_PAGE_EVENT));
}

export function readCmsPreviewPages(): Record<string, CmsPageContent> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(CMS_PREVIEW_PAGE_STORAGE_KEY) ?? "{}") as Record<string, CmsPageContent>;
  } catch {
    window.localStorage.removeItem(CMS_PREVIEW_PAGE_STORAGE_KEY);
    return {};
  }
}

export function saveCmsPreviewPage(slug: string, page: CmsPageContent) {
  if (typeof window === "undefined") return;
  const pages = readCmsPreviewPages();
  pages[slug] = page;
  window.localStorage.setItem(CMS_PREVIEW_PAGE_STORAGE_KEY, JSON.stringify(pages));
  window.dispatchEvent(new Event(CMS_PAGE_EVENT));
}

export function clearCmsPreviewPage(slug: string) {
  if (typeof window === "undefined") return;
  const pages = readCmsPreviewPages();
  delete pages[slug];
  window.localStorage.setItem(CMS_PREVIEW_PAGE_STORAGE_KEY, JSON.stringify(pages));
  window.dispatchEvent(new Event(CMS_PAGE_EVENT));
}

export function readCmsDesign(): CmsDesignSettings {
  if (typeof window === "undefined") return DEFAULT_CMS_DESIGN;
  try {
    const stored = JSON.parse(window.localStorage.getItem(CMS_DESIGN_STORAGE_KEY) ?? "{}") as Partial<CmsDesignSettings>;
    return { ...DEFAULT_CMS_DESIGN, ...stored };
  } catch {
    window.localStorage.removeItem(CMS_DESIGN_STORAGE_KEY);
    return DEFAULT_CMS_DESIGN;
  }
}

export function saveCmsDesign(settings: CmsDesignSettings) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CMS_DESIGN_STORAGE_KEY, JSON.stringify(settings));
  window.dispatchEvent(new Event(CMS_DESIGN_EVENT));
}

export function safeCmsHref(href: string) {
  const value = href.trim();
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (/^(https:\/\/|mailto:|tel:)/i.test(value)) return value;
  return "";
}
