"use client";

import { createContext, useContext } from "react";
import { COLLECTION_KEYS, type CollectionKey } from "../../../convex/collections";

export type CmsRole = "Owner" | "Editor" | "Viewer";

export type CmsViewer = {
  email: string | null;
  name: string | null;
  role: CmsRole | null;
  isAdmin: boolean;
  isOwner: boolean;
  isRoot: boolean;
  emailMissing: boolean;
  sections?: string[] | null;
};

export type SectionId =
  | "overview"
  | "pages"
  | "homepage"
  | "heroes"
  | CollectionKey
  | "registrations"
  | "partners"
  | "media"
  | "enquiries"
  | "people"
  | "applications"
  | "subscribers"
  | "newsletter"
  | "forms"
  | "analytics"
  | "design"
  | "settings"
  | "seo"
  | "redirects"
  | "sitemap"
  | "health"
  | "access"
  | "privacy"
  | "connections"
  | "bin"
  | "activity"
  | "calendar"
  | "board"
  | "replace";

export type NavItem = { id: SectionId; label: string; icon: string; area?: string; ownerOnly?: boolean };

/** Animated icon for each CMS section (see ../animated-icon). The text glyph in NAV is the fallback. */
export const NAV_ICONS: Partial<Record<SectionId, import("../animated-icon").IconName>> = {
  overview: "home", pages: "fileText", homepage: "layout", heroes: "image", services: "briefcase", experiences: "star",
  platforms: "layers", insights: "bookOpen", sections: "columns", events: "calendar", registrations: "checkCircle",
  speakers: "microphone", galleries: "camera", team: "users", testimonials: "messageSquare", partners: "award",
  packages: "package", appearances: "microphone2", opportunities: "zap", applications: "edit", downloads: "download",
  press: "rss", faqs: "help", media: "folder", enquiries: "inbox", people: "user", subscribers: "mail", newsletter: "send",
  forms: "clipboard", analytics: "barChart", design: "penTool", settings: "settings", seo: "globe", redirects: "cornerUpRight",
  sitemap: "grid", health: "activity", access: "lock", privacy: "shield", connections: "link", bin: "trash2", activity: "clock",
  calendar: "calendar", board: "clipboard", replace: "edit",
};
export type NavGroup = { label: string | null; items: NavItem[] };

export const NAV: NavGroup[] = [
  { label: null, items: [{ id: "overview", label: "Overview", icon: "⌂" }] },
  {
    label: "Plan",
    items: [
      { id: "calendar", label: "Content calendar", icon: "◷" },
      { id: "board", label: "Editorial board", icon: "☑" },
      { id: "replace", label: "Find and replace", icon: "⌕" },
    ],
  },
  {
    label: "Website",
    items: [
      { id: "pages", label: "Pages", icon: "▤", area: "pages" },
      { id: "homepage", label: "Homepage", icon: "◫", area: "pages" },
      { id: "heroes", label: "Hero images & banners", icon: "◩", area: "pages" },
      { id: "services", label: "Services", icon: "✳", area: "services" },
      { id: "experiences", label: "Experiences", icon: "◌", area: "experiences" },
      { id: "platforms", label: "Platforms", icon: "⌑", area: "platforms" },
      { id: "insights", label: "Insights", icon: "≡", area: "insights" },
      { id: "sections", label: "Page sections", icon: "▥", area: "sections" },
    ],
  },
  {
    label: "Events",
    items: [
      { id: "events", label: "Events", icon: "◷", area: "events" },
      { id: "registrations", label: "Registrations", icon: "✓", area: "registrations" },
      { id: "speakers", label: "Speakers", icon: "◎", area: "speakers" },
      { id: "galleries", label: "Galleries", icon: "▦", area: "galleries" },
    ],
  },
  {
    label: "Company",
    items: [
      { id: "team", label: "Team", icon: "♙", area: "team" },
      { id: "testimonials", label: "Testimonials", icon: "❝", area: "testimonials" },
      { id: "partners", label: "Partners", icon: "❖", area: "partners" },
      { id: "packages", label: "Packages", icon: "◇", area: "packages" },
      { id: "appearances", label: "Speaking & moderation", icon: "◉", area: "appearances" },
      { id: "opportunities", label: "Opportunities", icon: "✦", area: "opportunities" },
      { id: "applications", label: "Applications", icon: "✍", area: "applications" },
    ],
  },
  {
    label: "Resources",
    items: [
      { id: "downloads", label: "Downloads", icon: "⇩", area: "downloads" },
      { id: "press", label: "Press", icon: "✎", area: "press" },
      { id: "faqs", label: "FAQs", icon: "?", area: "faqs" },
      { id: "media", label: "Media library", icon: "▧", area: "media" },
    ],
  },
  {
    label: "Audience",
    items: [
      { id: "enquiries", label: "Enquiries", icon: "↘", area: "enquiries" },
      { id: "people", label: "People", icon: "♟" },
      { id: "subscribers", label: "Subscribers", icon: "✉", area: "newsletter" },
      { id: "newsletter", label: "Newsletter", icon: "✈", area: "newsletter" },
      { id: "forms", label: "Forms", icon: "☰", area: "forms" },
      { id: "analytics", label: "Analytics", icon: "▁▃▅" },
    ],
  },
  {
    label: "Admin",
    items: [
      { id: "design", label: "Design & identity", icon: "◉", area: "design" },
      { id: "settings", label: "Settings", icon: "⚙", area: "settings" },
      { id: "seo", label: "SEO & integrations", icon: "◎", area: "settings" },
      { id: "redirects", label: "Redirects", icon: "↪", area: "redirects" },
      { id: "sitemap", label: "Sitemap", icon: "⌘", area: "pages" },
      { id: "health", label: "Site health", icon: "♥" },
      { id: "access", label: "Team & access", icon: "⚿" },
      { id: "privacy", label: "Data & privacy", icon: "⛨", ownerOnly: true },
      { id: "connections", label: "Connections", icon: "⇄", ownerOnly: true },
      { id: "bin", label: "Bin", icon: "🗑" },
      { id: "activity", label: "Activity", icon: "↺" },
    ],
  },
];

export const ALL_ITEMS = NAV.flatMap((group) => group.items);
export const SECTION_IDS = new Set<string>(ALL_ITEMS.map((item) => item.id));

export function isSectionId(value: string | null): value is SectionId {
  return Boolean(value && SECTION_IDS.has(value));
}

export function isCollectionSection(value: string): value is CollectionKey {
  return (COLLECTION_KEYS as readonly string[]).includes(value);
}

/** Permission areas an Owner can grant to Editors, in the order shown on the access screen. */
export const AREA_LABELS: { area: string; label: string }[] = [
  { area: "pages", label: "Pages & homepage" },
  ...COLLECTION_KEYS.map((key) => ({ area: key, label: ALL_ITEMS.find((item) => item.id === key)?.label ?? key })),
  { area: "registrations", label: "Registrations" },
  { area: "partners", label: "Partners" },
  { area: "media", label: "Media library" },
  { area: "enquiries", label: "Enquiries" },
  { area: "applications", label: "Applications" },
  { area: "newsletter", label: "Subscribers & newsletter" },
  { area: "forms", label: "Forms" },
  { area: "design", label: "Design & identity" },
  { area: "settings", label: "Settings" },
  { area: "redirects", label: "Redirects" },
];

export type CmsContextValue = {
  viewer: CmsViewer;
  role: CmsRole;
  section: SectionId;
  itemId: string | null;
  navigate: (section: SectionId, itemId?: string | null, options?: { replace?: boolean }) => void;
  openItem: (itemId: string | null, options?: { replace?: boolean }) => void;
  /** Whether this person may change things in an area (Editors may be limited to some areas). */
  canEdit: (area?: string) => boolean;
  isOwner: boolean;
  /** Registers an "unsaved changes" guard checked before navigating away. */
  setDirty: (dirty: boolean) => void;
};

export const CmsContext = createContext<CmsContextValue | null>(null);

export function useCms() {
  const value = useContext(CmsContext);
  if (!value) throw new Error("useCms must be used inside the CMS");
  return value;
}
