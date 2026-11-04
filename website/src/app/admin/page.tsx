"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  DEFAULT_CMS_DESIGN,
  readCmsDesign,
  readCmsPages,
  saveCmsPreviewPage,
  clearCmsPreviewPage,
  saveCmsDesign,
  saveCmsPage,
  type CmsDesignSettings,
  type CmsPageBlock,
  type CmsPageBlockType,
} from "../cms-content";

type Section =
  | "Overview"
  | "Pages"
  | "Homepage"
  | "Services"
  | "Experiences"
  | "Platforms"
  | "Our Team"
  | "Insights"
  | "Enquiries"
  | "Settings"
  | "Design & Identity";
type RecordState = "Published" | "Draft" | "In development" | "Review";
type ContentRecord = {
  id: string;
  title: string;
  type: string;
  status: RecordState;
  updated: string;
  slug?: string;
  attribution?: string;
  summary?: string;
  body?: string;
  image?: string;
  sections?: CmsPageBlock[];
  replaceDefaultSections?: boolean;
  seoTitle?: string;
  seoDescription?: string;
  socialImage?: string;
};

const serviceSlugs = [
  "event-strategy",
  "conferences-and-convenings",
  "event-management-and-production",
  "brand-experiences",
  "partnerships-and-community",
  "event-communications",
];

const initialRecords: ContentRecord[] = [
  {
    id: "home",
    slug: "home",
    title: "Home",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "what-we-do",
    slug: "what-we-do",
    title: "What We Do",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "experiences",
    slug: "experiences",
    title: "Experiences & Work",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "platforms",
    slug: "platforms",
    title: "Our Platforms",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "our-story",
    slug: "our-story",
    title: "Our Story",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "our-team",
    slug: "our-team",
    title: "Our Team",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "insights",
    slug: "insights",
    title: "Insights",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  {
    id: "contact",
    slug: "contact",
    title: "Contact",
    type: "Page",
    status: "Published",
    updated: "Today",
  },
  ...[
    ["start-a-project", "Start a Project"],
    ["partnerships", "Partnerships"],
    ["work-with-us", "Work With Us"],
    ["privacy-policy", "Privacy Notice"],
    ["terms-and-conditions", "Terms & Conditions"],
    ["thank-you", "Thank You"],
    [
      "experiences/generation-mental-health-conference",
      "Generation Mental Health Conference",
    ],
    ["experiences/africa-childcare-forum-2026", "Africa Childcare Forum 2026"],
    ["experiences/tedx-riara-university", "TEDxRiaraUniversity"],
    ["experiences/gor-mahia-book-launch", "Gor Mahia Book Launch"],
    ["platforms/fuckup-nights-nairobi", "FuckUp Nights Nairobi"],
    ["platforms/tedx-countdown", "TEDx Countdown"],
    ["platforms/the-gathering-summit", "The Gathering Summit"],
    ...serviceSlugs.map((slug) => [
      `what-we-do/${slug}`,
      slug
        .replaceAll("-", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase()),
    ]),
  ].map(([slug, title]) => ({
    id: slug,
    slug,
    title,
    type: "Page",
    status: "Published" as const,
    updated: "Today",
  })),
  ...[
    "Event Strategy & Concept Development",
    "Conferences & Convenings",
    "Event Management & Production",
    "Brand Experiences & Activations",
    "Partnerships & Community Engagement",
    "Event Communications & Content",
  ].map((title, index) => ({
    id: `service-${index}`,
    slug: `what-we-do/${serviceSlugs[index]}`,
    title,
    type: "Service",
    status: "Published" as const,
    updated: "Today",
  })),
  {
    id: "generation-mental-health",
    slug: "experiences/generation-mental-health-conference",
    title: "Generation Mental Health Conference",
    type: "Project",
    status: "Published",
    updated: "Today",
    attribution: "Founder experience",
    summary: "Conference Chair. 300+ participants across 25+ countries.",
  },
  {
    id: "africa-childcare",
    slug: "experiences/africa-childcare-forum-2026",
    title: "Africa Childcare Forum 2026",
    type: "Project",
    status: "Published",
    updated: "Today",
    attribution: "Founder experience",
    summary: "Event Social Media Lead. Mombasa, Kenya, 13–15 October 2026.",
  },
  {
    id: "tedx-riara",
    slug: "experiences/tedx-riara-university",
    title: "TEDxRiaraUniversity",
    type: "Project",
    status: "Published",
    updated: "Today",
    attribution: "Founder experience",
    summary:
      "Previous experience in event organisation and speaker coordination.",
  },
  {
    id: "gor-mahia",
    slug: "experiences/gor-mahia-book-launch",
    title: "Gor Mahia Book Launch",
    type: "Project",
    status: "Draft",
    updated: "Today",
    attribution: "Founder experience",
    summary:
      "Event Management Team. Additional responsibilities not specified.",
  },
  {
    id: "fun-nights",
    slug: "platforms/fuckup-nights-nairobi",
    title: "FuckUp Nights Nairobi",
    type: "Platform",
    status: "In development",
    updated: "Today",
    summary: "Subject to licensing and chapter arrangements.",
  },
  {
    id: "tedx-countdown",
    slug: "platforms/tedx-countdown",
    title: "TEDx Countdown",
    type: "Platform",
    status: "Draft",
    updated: "Today",
    summary: "Proposed; subject to relevant permissions and licensing.",
  },
  {
    id: "gathering-summit",
    slug: "platforms/the-gathering-summit",
    title: "The Gathering Summit",
    type: "Platform",
    status: "In development",
    updated: "Today",
    summary: "Proposed flagship convening concept.",
  },
  {
    id: "jack-sedah",
    title: "Jack Sedah Jr.",
    type: "Team member",
    status: "Published",
    updated: "Today",
    summary: "Founder & Chief Executive Officer",
  },
  {
    id: "marvin-oyoo",
    title: "Marvin Dennis Omondi Oyoo",
    type: "Team member",
    status: "Published",
    updated: "Today",
    summary: "Director of Operations & Event Production",
  },
];

const sections: Section[] = [
  "Overview",
  "Pages",
  "Homepage",
  "Services",
  "Experiences",
  "Platforms",
  "Our Team",
  "Insights",
  "Enquiries",
  "Settings",
  "Design & Identity",
];
const icons: Record<Section, string> = {
  Overview: "⌂",
  Pages: "▤",
  Homepage: "◫",
  Services: "✳",
  Experiences: "◌",
  Platforms: "⌑",
  "Our Team": "♙",
  Insights: "≡",
  Enquiries: "↗",
  Settings: "⚙",
  "Design & Identity": "◉",
};

const pageLayouts: Record<string, Omit<CmsPageBlock, "id">[]> = {
  blank: [],
  editorial: [
    { type: "rich-text", eyebrow: "THE STORY", title: "Start with a clear point of view.", body: "Introduce the subject and what readers should understand." },
    { type: "two-column", eyebrow: "IN CONTEXT", title: "The idea behind the work.", body: "Explain the central idea in a little more detail.", items: [{ body: "Add the supporting context, perspective, or detail in this column." }] },
    { type: "quote", body: "Add a considered statement worth carrying forward.", eyebrow: "A guiding thought" },
    { type: "callout", eyebrow: "CONTINUE THE CONVERSATION", title: "Bring the next idea to life.", body: "Invite visitors to take a clear next step.", linkLabel: "Start a conversation", linkUrl: "/contact" },
  ],
  service: [
    { type: "rich-text", eyebrow: "THE SERVICE", title: "A clear outcome, thoughtfully delivered.", body: "Describe the need this service answers and how you approach it." },
    { type: "card-grid", eyebrow: "CAPABILITIES", title: "What the work can include.", items: [{ label: "01", title: "Strategy", body: "Describe the planning and direction." }, { label: "02", title: "Experience", body: "Describe the guest and audience experience." }, { label: "03", title: "Delivery", body: "Describe the production and coordination." }] },
    { type: "two-column", eyebrow: "HOW WE WORK", title: "Purpose before production.", body: "Explain the method and key decisions.", items: [{ body: "Share what collaboration with the team looks like." }] },
    { type: "callout", eyebrow: "NEXT STEP", title: "Let’s talk about what you’re planning.", body: "Share a short invitation to start a project.", linkLabel: "Start a project", linkUrl: "/start-a-project" },
  ],
  caseStudy: [
    { type: "stats", eyebrow: "AT A GLANCE", title: "The gathering in context.", items: [{ value: "01", label: "Add a verified outcome" }, { value: "02", label: "Add a second measure" }, { value: "03", label: "Add a third measure" }] },
    { type: "two-column", eyebrow: "THE BRIEF", title: "What needed to happen.", body: "Explain the situation and the objective.", items: [{ body: "Describe the response, your role, and collaborators." }] },
    { type: "image", eyebrow: "THE EXPERIENCE", title: "Show the room and the people.", body: "Add approved photography and a concise caption." },
    { type: "card-grid", eyebrow: "DELIVERY", title: "The details that made it work.", items: [{ label: "01", title: "Programme", body: "Describe the programme and its flow." }, { label: "02", title: "People", body: "Describe speakers, guests, and collaborators." }] },
    { type: "quote", body: "Add a verified participant or organiser reflection.", eyebrow: "A reflection" },
  ],
  platform: [
    { type: "rich-text", eyebrow: "THE PLATFORM", title: "An idea people can return to.", body: "Explain the concept, its audience, and what it makes possible." },
    { type: "card-grid", eyebrow: "THE EXPERIENCE", title: "How the gathering comes together.", items: [{ label: "01", title: "The conversation", body: "Describe the central theme." }, { label: "02", title: "The community", body: "Describe who it is for." }, { label: "03", title: "The format", body: "Describe how people take part." }] },
    { type: "faq", eyebrow: "CURRENT STATUS", title: "A few useful details.", items: [{ question: "Is this platform confirmed?", answer: "State whether it is proposed, in development, or operating." }, { question: "Who is it for?", answer: "Describe the intended community." }] },
    { type: "callout", eyebrow: "GET INVOLVED", title: "Interested in the idea?", body: "Invite a licensing, partnership, or community conversation.", linkLabel: "Contact the team", linkUrl: "/contact" },
  ],
};

function makePageLayout(name: string): CmsPageBlock[] {
  return (pageLayouts[name] ?? pageLayouts.editorial).map((block) => ({ ...block, id: crypto.randomUUID() })) as CmsPageBlock[];
}

function cmsSlugForRecord(record: ContentRecord) {
  const rawSlug = record.slug || record.id;
  const customPage = record.type === "Page" && !initialRecords.some((item) => item.id === record.id);
  return customPage && !rawSlug.startsWith("pages/") ? `pages/${rawSlug}` : rawSlug;
}

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState<Section>("Overview");
  const [records, setRecords] = useState<ContentRecord[]>(initialRecords);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All status");
  const [editing, setEditing] = useState<ContentRecord | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editorTab, setEditorTab] = useState<"Content" | "Builder" | "SEO">("Content");
  const [design, setDesign] = useState<CmsDesignSettings>(DEFAULT_CMS_DESIGN);
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");
  const [layoutPreset, setLayoutPreset] = useState("editorial");
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const previewDraftSlugRef = useRef<string | null>(null);
  const addBlock = (type: CmsPageBlockType) => {
    const defaults: Record<CmsPageBlockType, Partial<CmsPageBlock>> = {
      "rich-text": { eyebrow: "Section label", title: "A thoughtful heading", body: "Add your page copy here." },
      image: { eyebrow: "Image description", title: "A visual moment", body: "Add a short caption or supporting copy." },
      quote: { body: "Add a quote or statement.", eyebrow: "Attribution" },
      callout: { eyebrow: "Next step", title: "Bring people together.", body: "Add a clear invitation.", linkLabel: "Start a conversation", linkUrl: "/contact" },
      faq: { eyebrow: "Questions", title: "Frequently asked questions", items: [{ question: "Add a question", answer: "Add its answer." }] },
      divider: {},
      "card-grid": { eyebrow: "Selected work", title: "A few things we make possible.", items: [{ label: "01", title: "A gathering", body: "Describe this item." }] },
      "two-column": { eyebrow: "Our perspective", title: "Start with a reason.", body: "Write the first column here.", items: [{ body: "Write the supporting second column here." }] },
      stats: { eyebrow: "By the numbers", title: "A little perspective.", items: [{ value: "01", label: "Add a metric" }] },
      video: { eyebrow: "Watch", title: "A moment from the gathering.", videoUrl: "" },
    };
    const block: CmsPageBlock = { id: crypto.randomUUID(), type, ...defaults[type] };
    setEditing((current) => current ? { ...current, sections: [...(current.sections ?? []), block] } : current);
  };
  useEffect(() => {
    if (!showEditor || !editing) return;
    const slug = cmsSlugForRecord(editing);
    if (previewDraftSlugRef.current && previewDraftSlugRef.current !== slug) {
      clearCmsPreviewPage(previewDraftSlugRef.current);
    }
    previewDraftSlugRef.current = slug;
    const timer = window.setTimeout(() => saveCmsPreviewPage(slug, {
      title: editing.title,
      lead: editing.summary,
      body: editing.body,
      image: editing.image,
      sections: editing.sections,
      replaceDefaultSections: editing.replaceDefaultSections,
      seoTitle: editing.seoTitle,
      seoDescription: editing.seoDescription,
      socialImage: editing.socialImage,
      status: "Published",
    }), 100);
    return () => window.clearTimeout(timer);
  }, [editing, showEditor]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = window.localStorage.getItem("gathering-co-admin-preview");
      setDesign(readCmsDesign());
      const publicPages = readCmsPages();
      const hydrateRecord = (record: ContentRecord): ContentRecord => {
        const page = record.slug ? publicPages[record.slug] : undefined;
        if (!page) return record;
        return {
          ...record,
          title: page.title ?? record.title,
          summary: page.lead ?? record.summary,
          body: page.body,
          image: page.image,
          sections: page.sections,
          replaceDefaultSections: page.replaceDefaultSections,
          seoTitle: page.seoTitle,
          seoDescription: page.seoDescription,
          socialImage: page.socialImage,
          status: page.status ?? record.status,
        };
      };
      if (stored) {
        try {
          setRecords((JSON.parse(stored) as ContentRecord[]).map(hydrateRecord));
        } catch {
          window.localStorage.removeItem("gathering-co-admin-preview");
          setRecords(initialRecords.map(hydrateRecord));
        }
      } else {
        setRecords(initialRecords.map(hydrateRecord));
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const persist = (next: ContentRecord[]) => {
    setRecords(next);
    window.localStorage.setItem(
      "gathering-co-admin-preview",
      JSON.stringify(next),
    );
  };

  const visibleRecords = useMemo(() => {
    let result = records;
    if (
      activeSection !== "Overview" &&
      activeSection !== "Homepage" &&
      activeSection !== "Settings" &&
      activeSection !== "Enquiries"
    ) {
      const typeBySection: Partial<Record<Section, string>> = {
        Pages: "Page",
        Services: "Service",
        Experiences: "Project",
        Platforms: "Platform",
        "Our Team": "Team member",
        Insights: "Article",
      };
      result = result.filter(
        (record) => record.type === typeBySection[activeSection],
      );
    }
    if (filter !== "All status")
      result = result.filter((record) => record.status === filter);
    if (query.trim())
      result = result.filter((record) =>
        `${record.title} ${record.type} ${record.attribution ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
      );
    return result;
  }, [activeSection, filter, query, records]);

  const count = (status: RecordState) =>
    records.filter((record) => record.status === status).length;
  const createRecord = () => {
    const id = crypto.randomUUID();
    const type =
      activeSection === "Services"
        ? "Service"
        : activeSection === "Experiences"
          ? "Project"
          : activeSection === "Platforms"
            ? "Platform"
            : activeSection === "Our Team"
              ? "Team member"
              : activeSection === "Insights"
                ? "Article"
                : "Page";
    const starter = activeSection === "Services" ? "service" : activeSection === "Experiences" ? "caseStudy" : activeSection === "Platforms" ? "platform" : "editorial";
    setLayoutPreset(starter);
    setEditing({
      id,
      slug: type === "Page" ? `pages/${id}` : undefined,
      title: "",
      type,
      status: "Draft",
      updated: "Just now",
      sections: makePageLayout(starter),
      replaceDefaultSections: true,
    });
    setShowEditor(true);
    setSaved(false);
    setEditorTab("Content");
  };

  const updateBlock = (id: string, patch: Partial<CmsPageBlock>) => {
    setEditing((current) => current ? {
      ...current,
      sections: (current.sections ?? []).map((block) => block.id === id ? { ...block, ...patch } : block),
    } : current);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    setEditing((current) => {
      if (!current?.sections) return current;
      const target = index + direction;
      if (target < 0 || target >= current.sections.length) return current;
      const sections = [...current.sections];
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...current, sections };
    });
  };

  const saveDesign = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveCmsDesign(design);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
  };

  const saveRecord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const slug = cmsSlugForRecord(editing);
    if (records.some((record) => record.id !== editing.id && record.slug === slug)) {
      window.alert("That page slug is already in use.");
      return;
    }
    const updated = { ...editing, slug, updated: "Just now" };
    const exists = records.some((record) => record.id === editing.id);
    persist(
      exists
        ? records.map((record) => (record.id === editing.id ? updated : record))
        : [updated, ...records],
    );
    saveCmsPage(slug, {
      title: updated.title,
      lead: updated.summary,
      body: updated.body,
      image: updated.image,
      sections: updated.sections,
      replaceDefaultSections: updated.replaceDefaultSections,
      seoTitle: updated.seoTitle,
      seoDescription: updated.seoDescription,
      socialImage: updated.socialImage,
      status: updated.status === "Published" ? "Published" : "Draft",
    });
    clearCmsPreviewPage(slug);
    previewDraftSlugRef.current = null;
    setShowEditor(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
  };

  const closeEditor = () => {
    if (editing) clearCmsPreviewPage(cmsSlugForRecord(editing));
    previewDraftSlugRef.current = null;
    setShowEditor(false);
  };

  const importCurrentLayout = () => {
    const document = previewFrameRef.current?.contentDocument;
    const root = document?.querySelector("main");
    if (!root) return;
    const elements = [...root.querySelectorAll<HTMLElement>([
      ":scope > section:not(.reference-hero)",
      ":scope > .reference-subpage-body > section",
    ].join(","))];
    const imported = elements.map((element): CmsPageBlock | undefined => {
      const title = element.querySelector("h2, h3")?.textContent?.trim() ?? "";
      const eyebrow = element.querySelector(".reference-kicker, .eyebrow")?.textContent?.trim() ?? "";
      const questions = [...element.querySelectorAll("details")].map((detail) => ({
        question: detail.querySelector("summary")?.textContent?.trim() ?? "",
        answer: detail.querySelector("p")?.textContent?.trim() ?? "",
      }));
      const cards = [...element.querySelectorAll<HTMLElement>(".experience-card, .process-card, .platform-chip, .route-card, .capability-row, .service-row, .service-tab, .principle-line, .principle-row, .process-row, .purpose-row, .platform-feature, .route-list-item, .leader-tile")];
      const imageElement = element.querySelector<HTMLElement>(".reference-cta-photo, .experience-photo, .project-art, .service-detail-photo, .subpage-photo img");
      const image = imageElement?.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1]
        ?? imageElement?.getAttribute("src")
        ?? element.querySelector<HTMLImageElement>("img")?.src;
      const body = [...element.querySelectorAll("p")]
        .filter((paragraph) => !paragraph.closest("article"))
        .map((paragraph) => paragraph.textContent?.trim())
        .filter(Boolean)
        .join("\n\n");
      const id = crypto.randomUUID();
      if (questions.length) return { id, type: "faq", eyebrow, title, items: questions };
      if (cards.length) return {
        id,
        type: "card-grid",
        eyebrow,
        title,
        items: cards.map((card, index) => ({
          label: card.querySelector(".experience-tag, .platform-chip-index, .process-card-number, .experience-card-number, .purpose-index")?.textContent?.trim() ?? String(index + 1).padStart(2, "0"),
          title: card.querySelector("h2, h3, h4, .platform-chip-title, .capability-title")?.textContent?.trim() ?? card.querySelector("p")?.textContent?.trim() ?? "",
          body: [...card.querySelectorAll("p")].map((paragraph) => paragraph.textContent?.trim()).filter(Boolean).join("\n\n") || card.textContent?.trim() || "",
        })),
      };
      if (element.querySelector("blockquote")) return { id, type: "quote", eyebrow, title, body: element.querySelector("blockquote")?.textContent?.trim() };
      if (element.querySelector("video, .film-placeholder, .subpage-video")) return { id, type: "video", eyebrow, title, body };
      if (element.matches(".reference-cta, .route-cta, .story-ambition, .route-banner, .service-next")) {
        const action = element.querySelector<HTMLAnchorElement>("a");
        return { id, type: "callout", eyebrow, title, body, linkLabel: action?.textContent?.trim(), linkUrl: action?.getAttribute("href") ?? undefined };
      }
      if (!title && !body) return undefined;
      if (element.querySelector(".subpage-media-grid, figure, .film-placeholder")) return { id, type: "image", eyebrow, title, body, image };
      return { id, type: "rich-text", eyebrow, title, body };
    }).filter((block): block is CmsPageBlock => Boolean(block));

    if (!imported.length) {
      window.alert("This page has no importable content sections. Add a section from the builder instead.");
      return;
    }
    setEditing((current) => current ? { ...current, sections: imported, replaceDefaultSections: true } : current);
  };

  const previewPath = (record: ContentRecord) => {
    const slug = cmsSlugForRecord(record);
    return slug === "home" ? "/" : `/${slug.replace(/^\/+/, "")}`;
  };

  const togglePublish = (record: ContentRecord) => {
    const status: RecordState =
      record.status === "Published" ? "Draft" : "Published";
    const updated = { ...record, status, updated: "Just now" };
    persist(
      records.map((item) =>
        item.id === record.id ? updated : item,
      ),
    );
    if (record.slug) {
      saveCmsPage(record.slug, {
        title: updated.title,
        lead: updated.summary,
        body: updated.body,
        image: updated.image,
        sections: record.sections,
        replaceDefaultSections: record.replaceDefaultSections,
        seoTitle: record.seoTitle,
        seoDescription: record.seoDescription,
        socialImage: record.socialImage,
        status: status === "Published" ? "Published" : "Draft",
      });
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link
          className="admin-brand"
          href="/"
          aria-label="The Gathering and Co. public site"
        >
          <span className="admin-brand-mark">TG</span>
          <span>
            THE GATHERING
            <br />
            <b>& CO.</b>
          </span>
        </Link>
        <div className="admin-workspace">
          <span className="workspace-initial">G</span>
          <span>
            <b>Gathering & Co.</b>
            <small>Workspace preview</small>
          </span>
          <span className="workspace-chevron">⌄</span>
        </div>
        <p className="admin-nav-label">WORKSPACE</p>
        <nav className="admin-nav" aria-label="Admin sections">
          {sections.map((section) => (
            <button
              className={activeSection === section ? "admin-nav-active" : ""}
              key={section}
              onClick={() => {
                setActiveSection(section);
                setFilter("All status");
              }}
            >
              <span>{icons[section]}</span>
              {section}
              {section === "Enquiries" && <i>0</i>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="admin-user-avatar">GS</span>
          <span>
            <b>Admin preview</b>
            <small>Local browser data</small>
          </span>
          <Link href="/" aria-label="View public website">
            ↗
          </Link>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-breadcrumb">Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <b>{activeSection}</b>
          </div>
          <div className="admin-top-actions">
            <span className="preview-badge">
              <i />
              PREVIEW MODE
            </span>
            <Link href="/">
              View website <span>↗</span>
            </Link>
            <span className="admin-avatar">GS</span>
          </div>
        </header>
        <div className="admin-content">
          {activeSection === "Overview" ? (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">TUESDAY, 3 NOVEMBER 2026</p>
                  <h1>Good morning.</h1>
                  <p className="admin-title-sub">
                    A clear view of your content and activity.
                  </p>
                </div>
                <button className="admin-primary" onClick={createRecord}>
                  + Create content
                </button>
              </div>
              <div className="preview-notice">
                <span>i</span>
                <p>
                  <b>Local preview workspace.</b> Changes are saved in this
                  browser only. Database, secure sign-in, email and multi-user
                  permissions are not connected.
                </p>
              </div>
              <div className="admin-stats">
                <article>
                  <span>Published content</span>
                  <b>{count("Published")}</b>
                  <small>Across pages and collections</small>
                  <i>↗</i>
                </article>
                <article>
                  <span>Drafts</span>
                  <b>{count("Draft")}</b>
                  <small>Content in progress</small>
                  <i>◷</i>
                </article>
                <article>
                  <span>In development</span>
                  <b>{count("In development")}</b>
                  <small>Platform concepts</small>
                  <i>◌</i>
                </article>
                <article>
                  <span>Enquiries</span>
                  <b>0</b>
                  <small>No records in this preview</small>
                  <i>↗</i>
                </article>
              </div>
              <div className="admin-dashboard-grid">
                <section className="admin-box">
                  <div className="admin-box-heading">
                    <div>
                      <p className="admin-kicker">CONTENT</p>
                      <h2>Recently updated</h2>
                    </div>
                    <button onClick={() => setActiveSection("Pages")}>
                      View all <span>↗</span>
                    </button>
                  </div>
                  <div className="recent-list">
                    {records.slice(0, 6).map((record) => (
                      <div className="recent-row" key={record.id}>
                        <span
                          className={`record-icon record-${record.type.toLowerCase().replaceAll(" ", "-")}`}
                        >
                          {record.type === "Project"
                            ? "◌"
                            : record.type === "Page"
                              ? "▤"
                              : record.type === "Service"
                                ? "✳"
                                : "◈"}
                        </span>
                        <span className="recent-name">
                          <b>{record.title}</b>
                          <small>
                            {record.type} · Edited{" "}
                            {record.updated.toLowerCase()}
                          </small>
                        </span>
                        <span
                          className={`status-chip status-${record.status.toLowerCase().replaceAll(" ", "-")}`}
                        >
                          {record.status}
                        </span>
                        <button
                          aria-label={`Edit ${record.title}`}
                          onClick={() => {
                            setEditing(record);
                            setShowEditor(true);
                          }}
                        >
                          ···
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="admin-box quick-box">
                  <div className="admin-box-heading">
                    <div>
                      <p className="admin-kicker">SHORTCUTS</p>
                      <h2>Quick actions</h2>
                    </div>
                  </div>
                  <button
                    className="quick-action"
                    onClick={() => {
                      setActiveSection("Homepage");
                      setEditing(records[0]);
                      setShowEditor(true);
                    }}
                  >
                    <span>◫</span>
                    <b>Edit homepage</b>
                    <i>↗</i>
                  </button>
                  <button
                    className="quick-action"
                    onClick={() => {
                      setActiveSection("Experiences");
                      createRecord();
                    }}
                  >
                    <span>◌</span>
                    <b>Add an experience</b>
                    <i>↗</i>
                  </button>
                  <button
                    className="quick-action"
                    onClick={() => {
                      setActiveSection("Insights");
                      createRecord();
                    }}
                  >
                    <span>≡</span>
                    <b>Write an article</b>
                    <i>↗</i>
                  </button>
                  <button
                    className="quick-action"
                    onClick={() => setActiveSection("Enquiries")}
                  >
                    <span>↗</span>
                    <b>Review enquiries</b>
                    <i>↗</i>
                  </button>
                </section>
              </div>
              <section className="admin-box checklist-box">
                <div>
                  <p className="admin-kicker">PRE-LAUNCH CHECKLIST</p>
                  <h2>Before this goes live</h2>
                </div>
                <div className="checklist-items">
                  <span>
                    <i>01</i>Confirm public contact details
                  </span>
                  <span>
                    <i>02</i>Add approved portraits and imagery
                  </span>
                  <span>
                    <i>03</i>Connect a database and secure authentication
                  </span>
                  <span>
                    <i>04</i>Review project attributions and permissions
                  </span>
                </div>
              </section>
            </>
          ) : activeSection === "Homepage" ? (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">WEBSITE CONTENT</p>
                  <h1>Homepage</h1>
                  <p className="admin-title-sub">
                    Manage the message and sections visitors see first.
                  </p>
                </div>
                <button
                  className="admin-primary"
                  onClick={() => {
                    setEditing(
                      records.find((record) => record.id === "home") ?? null,
                    );
                    setEditorTab("Content");
                    setShowEditor(true);
                  }}
                >
                  Edit homepage
                </button>
              </div>
              <div className="preview-notice">
                <span>i</span>
                <p>
                  Edit hero content in Content, or replace the coded sections
                  with your own ordered layout in Page Builder.
                </p>
              </div>
              <section className="admin-box home-editor-list">
                {[
                  "Hero statement",
                  "The reason we gather",
                  "What we do",
                  "Selected experiences",
                  "Our approach",
                  "Our platforms",
                  "Our story",
                  "Our people",
                  "Insights",
                  "Closing call to action",
                ].map((section, index) => (
                  <div className="home-editor-row" key={section}>
                    <span className="drag-dots">⠿</span>
                    <span className="home-section-index">0{index + 1}</span>
                    <b>{section}</b>
                    <span className="home-enabled">Visible</span>
                    <button
                      onClick={() => {
                        setEditing(records.find((record) => record.id === "home") ?? null);
                        setEditorTab(index === 0 ? "Content" : "Builder");
                        setShowEditor(true);
                      }}
                    >
                      Open editor ↗
                    </button>
                  </div>
                ))}
              </section>
            </>
          ) : activeSection === "Design & Identity" ? (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">PUBLIC WEBSITE</p>
                  <h1>Design & identity</h1>
                  <p className="admin-title-sub">Shape the visual system shared by every published page.</p>
                </div>
                <button className="admin-secondary" type="button" onClick={() => setDesign(DEFAULT_CMS_DESIGN)}>Reset to defaults</button>
              </div>
              <div className="preview-notice">
                <span>i</span>
                <p><b>Browser-local preview.</b> Applied changes update the public site in this browser. Uploaded favicon images are stored locally in this browser only.</p>
              </div>
              <form className="design-workspace" onSubmit={saveDesign}>
                <section className="admin-box design-preview" style={{
                  "--preview-paper": design.paper,
                  "--preview-ink": design.ink,
                  "--preview-accent": design.accent,
                  "--preview-dark": design.dark,
                  "--preview-font": `\"${design.font}\", sans-serif`,
                  "--preview-display-font": `\"${design.displayFont}\", sans-serif`,
                  "--preview-radius": `${design.cornerRadius}px`,
                } as React.CSSProperties}>
                  <div className="design-preview-bar"><span>LIVE STYLE SAMPLE</span><span style={design.logoImageUrl ? { backgroundImage: `url("${design.logoImageUrl}")` } : undefined}>{design.logoImageUrl ? "" : design.logoMark || "TG"}</span></div>
                  <div className="design-preview-body">
                    <p className="reference-kicker">The Gathering & Co.</p>
                    <h2>Make room for <em>good things.</em></h2>
                    <p>Purposeful gatherings begin with a reason, and grow through people.</p>
                    <span>Start a conversation <b>↗</b></span>
                  </div>
                </section>
                <section className="admin-box design-panel">
                  <div className="admin-box-heading"><div><p className="admin-kicker">01 / BRAND PALETTE</p><h2>Color system</h2></div></div>
                  <div className="design-color-grid">
                    {([
                      ["paper", "Page background"],
                      ["paperDeep", "Soft background"],
                      ["ink", "Primary text"],
                      ["muted", "Supporting text"],
                      ["accent", "Accent color"],
                      ["accentSoft", "Soft accent"],
                      ["dark", "Dark background"],
                      ["darkAlt", "Alternate dark"],
                    ] as const).map(([key, label]) => (
                      <label className="design-color-field" key={key}>
                        <span className="design-swatch" style={{ backgroundColor: design[key] }} />
                        <span>{label}<small>{design[key]}</small></span>
                        <input aria-label={label} type="color" value={design[key]} onChange={(event) => setDesign({ ...design, [key]: event.target.value })} />
                      </label>
                    ))}
                  </div>
                </section>
                <section className="admin-box design-panel">
                  <div className="admin-box-heading"><div><p className="admin-kicker">02 / TYPOGRAPHY & LAYOUT</p><h2>Type and proportion</h2></div></div>
                  <div className="design-controls-grid">
                    <label>Body font<select value={design.font} onChange={(event) => setDesign({ ...design, font: event.target.value })}><option>Host Grotesk</option><option>Open Sans</option><option>Montserrat</option><option>DM Serif Display</option><option>Georgia</option><option>Arial</option></select></label>
                    <label>Display font<select value={design.displayFont} onChange={(event) => setDesign({ ...design, displayFont: event.target.value })}><option>Host Grotesk</option><option>DM Serif Display</option><option>Open Sans</option><option>Montserrat</option><option>Georgia</option><option>Arial</option></select></label>
                    <label>Content width <output>{design.contentWidth}px</output><input type="range" min="880" max="1500" step="20" value={design.contentWidth} onChange={(event) => setDesign({ ...design, contentWidth: Number(event.target.value) })} /></label>
                    <label>Corner radius <output>{design.cornerRadius}px</output><input type="range" min="0" max="40" step="1" value={design.cornerRadius} onChange={(event) => setDesign({ ...design, cornerRadius: Number(event.target.value) })} /></label>
                  </div>
                </section>
                <section className="admin-box design-panel">
                  <div className="admin-box-heading"><div><p className="admin-kicker">03 / SITE IDENTITY</p><h2>Logo mark and browser icon</h2></div></div>
                  <div className="design-identity-grid">
                    <label>Navigation logo mark<input maxLength={3} value={design.logoMark} onChange={(event) => setDesign({ ...design, logoMark: event.target.value })} placeholder="Leave blank to use the woven mark" /><small>Enter up to three characters, or choose a mark below.</small></label>
                    <div className="design-mark-options" aria-label="Logo mark presets">{["TG", "✳", "◉", "&", ""].map((mark, index) => <button type="button" className={design.logoMark === mark ? "design-mark-active" : ""} key={`${mark}-${index}`} aria-label={mark || "Use original woven mark"} onClick={() => setDesign({ ...design, logoMark: mark })}>{mark || "Original"}</button>)}</div>
                    <label>Navigation logo image URL<input type="url" value={design.logoImageUrl.startsWith("data:") ? "" : design.logoImageUrl} onChange={(event) => setDesign({ ...design, logoImageUrl: event.target.value })} placeholder="https://example.com/logo-mark.png" /><small>A transparent square PNG, SVG, or WebP works best.</small></label>
                    <label>Or upload a logo icon<input type="file" accept="image/png,image/svg+xml,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (file.size > 512_000) {
                        window.alert("Choose a logo image smaller than 500 KB.");
                        event.target.value = "";
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setDesign((current) => ({ ...current, logoImageUrl: String(reader.result) }));
                      reader.readAsDataURL(file);
                    }} /><small>Stored in this browser only; maximum file size 500 KB.</small></label>
                    <button className="design-remove-logo" type="button" disabled={!design.logoImageUrl} onClick={() => setDesign({ ...design, logoImageUrl: "" })}>Remove logo image</button>
                    <label className="design-favicon-field">Favicon image URL<input type="url" value={design.faviconUrl.startsWith("data:") ? "" : design.faviconUrl} onChange={(event) => setDesign({ ...design, faviconUrl: event.target.value })} placeholder="https://example.com/favicon.png" /><small>PNG, SVG, ICO, or another browser-supported icon URL.</small></label>
                    <label className="design-favicon-field">Or choose an icon file<input type="file" accept="image/png,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,image/webp" onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      if (file.size > 512_000) {
                        window.alert("Choose a favicon smaller than 500 KB.");
                        event.target.value = "";
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setDesign((current) => ({ ...current, faviconUrl: String(reader.result) }));
                      reader.readAsDataURL(file);
                    }} /><small>Files are stored in this browser. Keep the image under 500 KB.</small></label>
                    <div className="favicon-preview" aria-label="Favicon preview"><span className="favicon-preview-icon" style={design.faviconUrl ? { backgroundImage: `url("${design.faviconUrl}")` } : undefined}>{design.faviconUrl ? "" : design.logoMark || "TG"}</span><span>Gathering & Co.</span><button type="button" disabled={!design.faviconUrl} onClick={() => setDesign({ ...design, faviconUrl: "" })}>Remove favicon</button></div>
                  </div>
                </section>
                <section className="admin-box design-panel design-navigation-panel">
                  <div className="admin-box-heading"><div><p className="admin-kicker">04 / GLOBAL CONTENT</p><h2>Navigation and footer</h2></div></div>
                  <div className="design-controls-grid design-global-copy">
                    <label>Header action label<input value={design.headerActionLabel} onChange={(event) => setDesign({ ...design, headerActionLabel: event.target.value })} /></label>
                    <label>Header action URL<input value={design.headerActionUrl} onChange={(event) => setDesign({ ...design, headerActionUrl: event.target.value })} placeholder="/start-a-project" /></label>
                    <label className="design-footer-tagline">Footer tagline<input value={design.footerTagline} onChange={(event) => setDesign({ ...design, footerTagline: event.target.value })} /></label>
                  </div>
                  <div className="design-navigation-list">
                    <div className="design-navigation-heading"><span>PUBLIC MENU</span><button type="button" onClick={() => setDesign({ ...design, navigation: [...design.navigation, { label: "New page", href: "/pages/new-page" }] })}>+ Add link</button></div>
                    {design.navigation.map((item, index) => <div className="design-navigation-item" key={`${index}-${item.href}`}>
                      <label><span>Label</span><input value={item.label} onChange={(event) => setDesign({ ...design, navigation: design.navigation.map((navItem, i) => i === index ? { ...navItem, label: event.target.value } : navItem) })} /></label>
                      <label><span>URL</span><input value={item.href} onChange={(event) => setDesign({ ...design, navigation: design.navigation.map((navItem, i) => i === index ? { ...navItem, href: event.target.value } : navItem) })} placeholder="/pages/your-page" /></label>
                      <div><button type="button" aria-label="Move link up" disabled={index === 0} onClick={() => setDesign({ ...design, navigation: design.navigation.map((navItem, i, all) => i === index - 1 ? all[index] : i === index ? all[index - 1] : navItem) })}>↑</button><button type="button" aria-label="Move link down" disabled={index === design.navigation.length - 1} onClick={() => setDesign({ ...design, navigation: design.navigation.map((navItem, i, all) => i === index + 1 ? all[index] : i === index ? all[index + 1] : navItem) })}>↓</button><button type="button" aria-label={`Remove ${item.label || "navigation"} link`} onClick={() => setDesign({ ...design, navigation: design.navigation.filter((_, i) => i !== index) })}>×</button></div>
                    </div>)}
                  </div>
                </section>
                <div className="design-save-row"><span>Changes are applied to the public pages when saved.</span><button className="admin-primary" type="submit">Apply design changes</button></div>
              </form>
            </>
          ) : activeSection === "Settings" ? (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">WORKSPACE</p>
                  <h1>Website settings</h1>
                  <p className="admin-title-sub">
                    Manage company information and launch configuration.
                  </p>
                </div>
              </div>
              <div className="preview-notice">
                <span>i</span>
                <p>
                  Production settings are not configured. Do not enter
                  credentials or sensitive information in this local preview.
                </p>
              </div>
              <section className="admin-box settings-box">
                <h2>Company profile</h2>
                <label>
                  Company name
                  <input defaultValue="The Gathering & Co." />
                </label>
                <label>
                  Primary location
                  <input defaultValue="Nairobi, Kenya" />
                </label>
                <label>
                  Public email
                  <input placeholder="Add a verified company email" />
                </label>
                <label>
                  Phone number
                  <input placeholder="Add a verified company phone number" />
                </label>
                <button
                  className="admin-primary"
                  onClick={() => setSaved(true)}
                >
                  Save settings
                </button>
              </section>
            </>
          ) : activeSection === "Enquiries" ? (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">BUSINESS DEVELOPMENT</p>
                  <h1>Enquiries</h1>
                  <p className="admin-title-sub">
                    Review and track incoming conversations.
                  </p>
                </div>
              </div>
              <section className="admin-box empty-admin">
                <span>↗</span>
                <h2>No enquiry records</h2>
                <p>
                  Public forms are not connected to a database yet, so
                  submissions will not appear here.
                </p>
                <button
                  className="admin-secondary"
                  onClick={() => setActiveSection("Settings")}
                >
                  View launch requirements
                </button>
              </section>
            </>
          ) : (
            <>
              <div className="admin-page-title">
                <div>
                  <p className="admin-kicker">CONTENT MANAGEMENT</p>
                  <h1>{activeSection}</h1>
                  <p className="admin-title-sub">
                    Manage and review {activeSection.toLowerCase()} content.
                  </p>
                </div>
                <button className="admin-primary" onClick={createRecord}>
                  + Add{" "}
                  {activeSection === "Experiences"
                    ? "experience"
                    : activeSection === "Our Team"
                      ? "profile"
                      : activeSection === "Insights"
                        ? "article"
                        : activeSection.slice(0, -1).toLowerCase()}
                </button>
              </div>
              <div className="admin-list-controls">
                <label className="admin-search">
                  <span>⌕</span>
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={`Search ${activeSection.toLowerCase()}...`}
                  />
                </label>
                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                >
                  <option>All status</option>
                  <option>Published</option>
                  <option>Draft</option>
                  <option>In development</option>
                  <option>Review</option>
                </select>
                <button
                  className="admin-secondary"
                  onClick={() => setFilter("All status")}
                >
                  Filters ↘
                </button>
              </div>
              <section className="admin-box table-box">
                <div className="admin-table-head">
                  <span>NAME</span>
                  <span>TYPE</span>
                  <span>STATUS</span>
                  <span>ATTRIBUTION</span>
                  <span>UPDATED</span>
                  <span />
                </div>
                {visibleRecords.length ? (
                  visibleRecords.map((record) => (
                    <div className="admin-table-row" key={record.id}>
                      <button
                        className="record-title"
                        onClick={() => {
                          setEditing(record);
                          setShowEditor(true);
                        }}
                      >
                        <b>{record.title}</b>
                        {record.summary && <small>{record.summary}</small>}
                      </button>
                      <span>{record.type}</span>
                      <span
                        className={`status-chip status-${record.status.toLowerCase().replaceAll(" ", "-")}`}
                      >
                        {record.status}
                      </span>
                      <span className="table-attribution">
                        {record.attribution ?? "—"}
                      </span>
                      <span>{record.updated}</span>
                      <button
                        className="row-action"
                        aria-label={`Toggle publication status for ${record.title}`}
                        onClick={() => togglePublish(record)}
                      >
                        {record.status === "Published"
                          ? "Unpublish"
                          : "Publish"}
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="table-empty">
                    No {activeSection.toLowerCase()} match this view. Add a
                    record or change your filters.
                  </div>
                )}
              </section>
            </>
          )}
          <div className="admin-footer">
            <span>THE GATHERING & CO. · ADMIN PREVIEW</span>
            <span>Content stored locally in this browser</span>
          </div>
        </div>
      </main>

      {showEditor && editing && (
        <div
          className="editor-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeEditor();
          }}
        >
          <section
            className="editor-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="editor-title"
          >
            <div className="editor-heading">
              <div>
                <p className="admin-kicker">{editing.type.toUpperCase()}</p>
                <h2 id="editor-title">
                  {records.some((record) => record.id === editing.id)
                    ? "Edit content"
                    : "Create content"}
                </h2>
              </div>
              <button
                aria-label="Close editor"
                onClick={closeEditor}
              >
                ×
              </button>
            </div>
            <div className="editor-tabs" role="tablist" aria-label="Page editor">
              {(["Content", "Builder", "SEO"] as const).map((tab) => <button type="button" role="tab" aria-selected={editorTab === tab} className={editorTab === tab ? "editor-tab-active" : ""} key={tab} onClick={() => setEditorTab(tab)}>{tab}{tab === "Builder" && <span>{editing.sections?.length ?? 0}</span>}</button>)}
            </div>
            <div className="editor-workspace-grid">
            <form className="editor-form" onSubmit={saveRecord}>
              {editorTab === "Content" && <div className="editor-fields">
                <label>Title<input autoFocus required value={editing.title} onChange={(event) => setEditing({ ...editing, title: event.target.value })} /></label>
                <label>Page URL slug<input required={editing.type === "Page"} value={editing.slug ?? ""} onChange={(event) => setEditing({ ...editing, slug: event.target.value })} placeholder={editing.type === "Page" ? "pages/about-us or our-story" : "Optional route key"} /><small>Existing routes use their current path. New pages publish at /pages/your-slug.</small></label>
                <label>Introduction / lead<textarea rows={3} value={editing.summary ?? ""} onChange={(event) => setEditing({ ...editing, summary: event.target.value })} placeholder="A concise introduction for the page." /></label>
                <label>Page copy<textarea rows={7} value={editing.body ?? ""} onChange={(event) => setEditing({ ...editing, body: event.target.value })} placeholder="Separate paragraphs with a blank line. Use Builder for designed sections and layouts." /></label>
                <label>Hero image URL<input type="url" value={editing.image ?? ""} onChange={(event) => setEditing({ ...editing, image: event.target.value })} placeholder="https://example.com/approved-image.jpg" /></label>
                {editing.type === "Project" && <label>Attribution classification<select required value={editing.attribution ?? ""} onChange={(event) => setEditing({ ...editing, attribution: event.target.value })}><option value="">Select attribution</option><option>Delivered by The Gathering & Co.</option><option>Founder experience</option><option>Team experience</option><option>Collaborative delivery</option><option>Portfolio reference</option></select></label>}
                <label>Publication status<select value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as RecordState })}><option>Draft</option><option>Review</option><option>Published</option><option>In development</option></select></label>
                <div className="editor-note">Published content updates the matching public route in this browser. Drafts stay private here; database and authentication are not connected.</div>
              </div>}
              {editorTab === "Builder" && <div className="cms-builder-editor">
                <div className="builder-intro"><div><p className="admin-kicker">VISUAL PAGE BUILDER</p><h3>Build the whole page</h3><p>Start from a page layout or import this route’s existing sections. Preview updates as you edit.</p></div><label className="builder-replace-toggle"><input type="checkbox" checked={editing.replaceDefaultSections ?? false} onChange={(event) => setEditing({ ...editing, replaceDefaultSections: event.target.checked })} /><span><b>Use builder sections on publish</b><small>Replace the coded page content after the hero.</small></span></label></div>
                <div className="builder-preset-bar">
                  <label>Start with a page layout<select value={layoutPreset} onChange={(event) => setLayoutPreset(event.target.value)}><option value="editorial">Editorial / about</option><option value="service">Service page</option><option value="caseStudy">Experience / case study</option><option value="platform">Platform / event</option><option value="blank">Blank canvas</option></select></label>
                  <button type="button" className="admin-secondary" onClick={() => setEditing({ ...editing, sections: makePageLayout(layoutPreset), replaceDefaultSections: true })}>Load layout</button>
                  <button type="button" className="builder-import-current" onClick={importCurrentLayout}>Import this page’s content</button>
                  <span>{editing.sections?.length ?? 0} sections · changes preview live</span>
                </div>
                <div className="builder-layout">
                  <div className="builder-controls">
                    <div className="builder-add-blocks"><span>Add a section</span>{([ ["rich-text", "Text"], ["two-column", "Split copy"], ["image", "Image"], ["card-grid", "Card grid"], ["stats", "Metrics"], ["quote", "Quote"], ["callout", "Call to action"], ["faq", "FAQ"], ["video", "Video"], ["divider", "Divider"] ] as [CmsPageBlockType, string][]).map(([type, label]) => <button type="button" key={type} onClick={() => addBlock(type)}><b>+</b>{label}</button>)}</div>
                    {(editing.sections ?? []).map((block, index) => <article className="builder-block-card" key={block.id}>
                      <div className="builder-block-heading"><span><i>{String(index + 1).padStart(2, "0")}</i>{block.type.replaceAll("-", " ")}</span><div><button type="button" aria-label="Move section up" disabled={index === 0} onClick={() => moveBlock(index, -1)}>↑</button><button type="button" aria-label="Move section down" disabled={index === (editing.sections?.length ?? 0) - 1} onClick={() => moveBlock(index, 1)}>↓</button><button type="button" aria-label="Remove section" onClick={() => setEditing({ ...editing, sections: (editing.sections ?? []).filter((item) => item.id !== block.id) })}>×</button></div></div>
                      {block.type !== "divider" && <div className="builder-block-fields">
                        {block.type !== "quote" && <label>Section label<input value={block.eyebrow ?? ""} onChange={(event) => updateBlock(block.id, { eyebrow: event.target.value })} /></label>}
                        {block.type !== "quote" && <label>Heading<input value={block.title ?? ""} onChange={(event) => updateBlock(block.id, { title: event.target.value })} /></label>}
                        <label>{block.type === "quote" ? "Quote" : "Text"}<textarea rows={4} value={block.body ?? ""} onChange={(event) => updateBlock(block.id, { body: event.target.value })} /></label>
                        {block.type === "image" && <label>Image URL<input type="url" value={block.image ?? ""} onChange={(event) => updateBlock(block.id, { image: event.target.value })} placeholder="https://example.com/image.jpg" /></label>}
                        {block.type === "video" && <><label>Video URL<input type="url" value={block.videoUrl ?? ""} onChange={(event) => updateBlock(block.id, { videoUrl: event.target.value })} placeholder="https://example.com/video.mp4" /></label><label>Poster image URL<input type="url" value={block.image ?? ""} onChange={(event) => updateBlock(block.id, { image: event.target.value })} placeholder="https://example.com/poster.jpg" /></label></>}
                        {block.type === "two-column" && <label>Supporting column<textarea rows={4} value={block.items?.[0]?.body ?? ""} onChange={(event) => updateBlock(block.id, { items: [{ ...(block.items?.[0] ?? {}), body: event.target.value }] })} /></label>}
                        {block.type === "card-grid" && <div className="builder-faq-fields"><span>Cards</span>{(block.items ?? []).map((item, itemIndex) => <div key={`${block.id}-card-${itemIndex}`}><label>Card label<input value={item.label ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((card, i) => i === itemIndex ? { ...card, label: event.target.value } : card) })} /></label><label>Heading<input value={item.title ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((card, i) => i === itemIndex ? { ...card, title: event.target.value } : card) })} /></label><label>Copy<textarea rows={2} value={item.body ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((card, i) => i === itemIndex ? { ...card, body: event.target.value } : card) })} /></label><label>Image URL<input type="url" value={item.image ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((card, i) => i === itemIndex ? { ...card, image: event.target.value } : card) })} /></label><button type="button" onClick={() => updateBlock(block.id, { items: (block.items ?? []).filter((_, i) => i !== itemIndex) })}>Remove card</button></div>)}<button type="button" className="builder-add-faq" onClick={() => updateBlock(block.id, { items: [...(block.items ?? []), { label: String((block.items?.length ?? 0) + 1).padStart(2, "0"), title: "New card", body: "Card description." }] })}>+ Add card</button></div>}
                        {block.type === "stats" && <div className="builder-faq-fields"><span>Metrics</span>{(block.items ?? []).map((item, itemIndex) => <div className="builder-link-fields" key={`${block.id}-metric-${itemIndex}`}><label>Value<input value={item.value ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((metric, i) => i === itemIndex ? { ...metric, value: event.target.value } : metric) })} /></label><label>Label<input value={item.label ?? ""} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((metric, i) => i === itemIndex ? { ...metric, label: event.target.value } : metric) })} /></label><button type="button" onClick={() => updateBlock(block.id, { items: (block.items ?? []).filter((_, i) => i !== itemIndex) })}>Remove metric</button></div>)}<button type="button" className="builder-add-faq" onClick={() => updateBlock(block.id, { items: [...(block.items ?? []), { value: "00", label: "New metric" }] })}>+ Add metric</button></div>}
                        {block.type === "faq" && <div className="builder-faq-fields"><span>Questions</span>{(block.items ?? []).map((item, itemIndex) => <div key={`${block.id}-faq-${itemIndex}`}><label>Question<input value={item.question} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((faq, i) => i === itemIndex ? { ...faq, question: event.target.value } : faq) })} /></label><label>Answer<textarea rows={2} value={item.answer} onChange={(event) => updateBlock(block.id, { items: (block.items ?? []).map((faq, i) => i === itemIndex ? { ...faq, answer: event.target.value } : faq) })} /></label><button type="button" onClick={() => updateBlock(block.id, { items: (block.items ?? []).filter((_, i) => i !== itemIndex) })}>Remove question</button></div>)}<button type="button" className="builder-add-faq" onClick={() => updateBlock(block.id, { items: [...(block.items ?? []), { question: "", answer: "" }] })}>+ Add question</button></div>}
                        {(block.type === "rich-text" || block.type === "callout") && <div className="builder-link-fields"><label>Link label<input value={block.linkLabel ?? ""} onChange={(event) => updateBlock(block.id, { linkLabel: event.target.value })} /></label><label>Link URL<input value={block.linkUrl ?? ""} onChange={(event) => updateBlock(block.id, { linkUrl: event.target.value })} placeholder="/contact" /></label></div>}
                        <div className="builder-style-fields"><label>Text alignment<select value={block.textAlign ?? "left"} onChange={(event) => updateBlock(block.id, { textAlign: event.target.value as CmsPageBlock["textAlign"] })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><label>Section spacing<select value={block.spacing ?? "standard"} onChange={(event) => updateBlock(block.id, { spacing: event.target.value as CmsPageBlock["spacing"] })}><option value="compact">Compact</option><option value="standard">Standard</option><option value="generous">Generous</option></select></label></div>
                        <div className="builder-background-field"><label>Background<input aria-label="Section background" type="color" value={block.background ?? "#faf5f0"} onChange={(event) => updateBlock(block.id, { background: event.target.value })} /></label><button type="button" onClick={() => updateBlock(block.id, { background: undefined })}>Use site default</button><label>Text color<input aria-label="Section text color" type="color" value={block.textColor ?? "#1b1411"} onChange={(event) => updateBlock(block.id, { textColor: event.target.value })} /></label><button type="button" onClick={() => updateBlock(block.id, { textColor: undefined })}>Default text</button></div>
                      </div>}
                    </article>)}
                    {!editing.sections?.length && <div className="builder-empty">Add a section to begin. Your existing page stays intact until you enable the full-page body option.</div>}
                  </div>
                </div>
              </div>}
              {editorTab === "SEO" && <div className="editor-fields editor-seo-fields"><p className="admin-kicker">SEARCH & SOCIAL SHARING</p><h3>Search appearance</h3><label>Browser title<input value={editing.seoTitle ?? ""} onChange={(event) => setEditing({ ...editing, seoTitle: event.target.value })} placeholder={editing.title || "Page title"} /></label><label>Search description<textarea rows={4} value={editing.seoDescription ?? ""} onChange={(event) => setEditing({ ...editing, seoDescription: event.target.value })} placeholder="A clear summary for search results and link previews." /></label><label>Social sharing image URL<input type="url" value={editing.socialImage ?? ""} onChange={(event) => setEditing({ ...editing, socialImage: event.target.value })} placeholder={editing.image || "https://example.com/social-image.jpg"} /></label><p className="editor-note">Metadata is updated in this browser preview when the page is published.</p></div>}
              <div className="editor-actions">
                <button
                  type="button"
                  className="admin-secondary"
                  onClick={closeEditor}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-primary">
                  Save changes
                </button>
              </div>
            </form>
            <aside className={`builder-preview-wrap builder-preview-${previewViewport}`}>
              <div className="builder-preview-toolbar">
                <div className="builder-viewport-switch" role="group" aria-label="Preview size">
                  <button type="button" aria-pressed={previewViewport === "desktop"} onClick={() => setPreviewViewport("desktop")}>Desktop</button>
                  <button type="button" aria-pressed={previewViewport === "mobile"} onClick={() => setPreviewViewport("mobile")}>Mobile</button>
                </div>
                <button type="button" className="builder-import-layout" onClick={importCurrentLayout}>Import current page content</button>
                <Link href={previewPath(editing)} target="_blank" rel="noreferrer">Open page ↗</Link>
              </div>
              <div className={`builder-preview-canvas builder-preview-canvas-${previewViewport}`}>
                <iframe
                  key={`${editing.slug || editing.id}-${previewViewport}`}
                  ref={previewFrameRef}
                  className={`builder-live-frame builder-live-frame-${previewViewport}`}
                  title={`Live preview of ${editing.title || "untitled page"}`}
                  src={`${previewPath(editing)}?cmsPreview=1`}
                />
              </div>
            </aside>
            </div>
          </section>
        </div>
      )}
      {saved && (
        <div className="saved-toast">Changes saved in this browser</div>
      )}
    </div>
  );
}
