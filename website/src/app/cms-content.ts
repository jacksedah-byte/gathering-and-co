import { DEFAULT_BOOKING_URL } from "../../convex/siteDefaults";
import type { CmsSeason } from "./seasons";
import type { ClosingCta } from "./closing-cta";

export type CmsPageBlockType = "rich-text" | "image" | "quote" | "callout" | "faq" | "divider" | "card-grid" | "two-column" | "stats" | "video" | "tabs" | "gallery" | "logos" | "steps" | "embed" | "contact" | "countdown" | "timeline" | "pricing" | "testimonials" | "events-list" | "team-grid" | "map" | "split" | "buttons" | "ticker";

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
  targetDate?: string;
  limit?: number;
  filter?: string;
  items?: CmsPageBlockItem[];
};

export type CmsNavigationLink = { label: string; href: string; newTab?: boolean };
export type CmsNavigationItem = CmsNavigationLink & { highlight?: boolean; children?: CmsNavigationLink[] };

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
  logoText: string;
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
  headingSize: number;
  subheadingSize: number;
  bodySize: number;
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
  logoText: "the gathering&co.",
  logoImageUrl: "",
  faviconUrl: "",
  navigation: [
    { label: "What We Do", href: "/what-we-do" },
    { label: "Experiences & Work", href: "/experiences" },
    { label: "Events", href: "/events" },
    { label: "Gallery", href: "/gallery" },
    { label: "Our Platforms", href: "/platforms" },
    { label: "Our Story", href: "/our-story" },
    { label: "Our Team", href: "/our-team" },
    { label: "Insights", href: "/insights" },
    { label: "Contact", href: "/contact" },
  ],
  headerActionLabel: "Start a conversation",
  headerActionUrl: "/start-a-project",
  footerTagline: "Good things happen when people come together.",
  footerCopyright: "© 2026 The Gathering & Co. · A trading name of Kusanyiko Events (BN-EOSBKW8Z)",
  footerPrivacyUrl: "/privacy-policy",
  footerTermsUrl: "/terms-and-conditions",
  showAdminFooterLink: true,
  contentWidth: 1240,
  cornerRadius: 25,
  headingSize: 100,
  subheadingSize: 100,
  bodySize: 100,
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
  /** Keeps this page out of search engines and the sitemap. */
  hideFromSearch?: boolean;
  sections?: CmsPageBlock[];
  replaceDefaultSections?: boolean;
};

export const PARTNER_TIERS = [
  "Principal partner",
  "Event partner",
  "Programme partner",
  "Community partner",
  "Media partner",
  "Sponsor",
  "Client",
  "Collaborator",
] as const;

export type PartnerTier = (typeof PARTNER_TIERS)[number];

export type CmsPartner = {
  id: string;
  name: string;
  tier: PartnerTier;
  logo: string;
  url: string;
  description: string;
  featured: boolean;
  order: number;
};

export type CmsPartnerSettings = {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  intro: string;
  speedSeconds: number;
  direction: "left" | "right";
  pauseOnHover: boolean;
  grayscale: boolean;
  showTier: boolean;
};

export const DEFAULT_PARTNER_SETTINGS: CmsPartnerSettings = {
  enabled: true,
  eyebrow: "In good company",
  heading: "The people who help make the room.",
  intro:
    "**A growing network of partners, platforms and collaborators** who bring expertise, resources and shared purpose to co-create impactful gatherings, programmes and platforms across Kenya, Africa and beyond.",
  speedSeconds: 46,
  direction: "left",
  pauseOnHover: true,
  grayscale: true,
  showTier: true,
};

export const DEFAULT_PARTNERS: CmsPartner[] = [
  {
    id: "partner-generation-mental-health",
    name: "Generation Mental Health",
    tier: "Community partner",
    logo: "",
    url: "",
    description: "Youth mental health convening community",
    featured: true,
    order: 1,
  },
  {
    id: "partner-africa-childcare-forum",
    name: "Africa Childcare Forum",
    tier: "Event partner",
    logo: "",
    url: "",
    description: "Regional policy and practice convening",
    featured: true,
    order: 2,
  },
  {
    id: "partner-tedx-riara",
    name: "TEDxRiaraUniversity",
    tier: "Programme partner",
    logo: "",
    url: "",
    description: "Ideas platform and speaker programme",
    featured: false,
    order: 3,
  },
  {
    id: "partner-fuckup-nights",
    name: "FuckUp Nights Nairobi",
    tier: "Community partner",
    logo: "",
    url: "",
    description: "Honest stories of failure and building",
    featured: false,
    order: 4,
  },
  {
    id: "partner-tedx-countdown",
    name: "TEDx Countdown",
    tier: "Programme partner",
    logo: "",
    url: "",
    description: "Climate ideas and local action",
    featured: false,
    order: 5,
  },
  {
    id: "partner-gathering-summit",
    name: "The Gathering Summit",
    tier: "Principal partner",
    logo: "",
    url: "",
    description: "The flagship convening concept",
    featured: true,
    order: 6,
  },
];

export type CmsSocialLink = { label: string; href: string };

export type CmsSiteSettings = {
  companyName: string;
  tagline: string;
  email: string;
  partnershipsEmail: string;
  /** International format, e.g. +254 7xx xxx xxx. Shows the WhatsApp button when set. */
  whatsappNumber: string;
  /** A calendar booking page (Calendly, Cal.com, Google). Shows "Book a call" when set. */
  bookingUrl: string;
  streetAddress: string;
  phone: string;
  location: string;
  hours: string;
  socials: CmsSocialLink[];
  announcementEnabled: boolean;
  announcementText: string;
  announcementHref: string;
  announcementLabel: string;
  newsletterEnabled: boolean;
  newsletterHeading: string;
  newsletterCopy: string;
  newsletterSuccess: string;
  extras?: CmsSiteExtras;
};

export type CmsSiteExtras = {
  /** Holidays and occasions; missing means the built-in festive season. */
  seasons?: CmsSeason[];
  /** Calls to action above the footer; missing means the built-in homepage one. */
  ctas?: ClosingCta[];
  announcementStart?: string;
  announcementEnd?: string;
  popupEnabled?: boolean;
  popupTitle?: string;
  popupBody?: string;
  popupImage?: string;
  popupButtonLabel?: string;
  popupButtonHref?: string;
  popupDelaySeconds?: number;
  /** "all", or paths one per line / comma-separated (a trailing * matches a section). */
  popupPages?: string;
  popupFrequencyDays?: number;
  popupStart?: string;
  popupEnd?: string;
  floatingContact?: "off" | "whatsapp" | "booking" | "both";
  searchConsoleCode?: string;
  structuredData?: boolean;
  /** Shows the Search link in the header and mobile menu. On unless switched off. */
  searchEnabled?: boolean;
};

/** True when today (in Nairobi) is within the optional start and end dates (YYYY-MM-DD). */
export function withinDates(start?: string, end?: string, now = new Date()) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  if (start && today < start) return false;
  if (end && today > end) return false;
  return true;
}

export const DEFAULT_SITE_SETTINGS: CmsSiteSettings = {
  companyName: "The Gathering & Co.",
  tagline: "Good things happen when people come together.",
  email: "hello@thegatheringandco.online",
  partnershipsEmail: "partnerships@thegatheringandco.online",
  whatsappNumber: "",
  bookingUrl: DEFAULT_BOOKING_URL,
  streetAddress: "",
  phone: "",
  location: "Nairobi, Kenya",
  hours: "Monday–Friday · 09:00–17:00 EAT",
  socials: [],
  announcementEnabled: false,
  announcementText: "The Gathering Summit: expressions of interest are open.",
  announcementHref: "/contact",
  announcementLabel: "Read more",
  newsletterEnabled: true,
  newsletterHeading: "Notes from the room.",
  newsletterCopy:
    "Occasional letters on gatherings, ideas and what The Gathering & Co. is building next.",
  newsletterSuccess: "You’re on the list. We’ll be in touch.",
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
