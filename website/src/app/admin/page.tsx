"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { saveCmsPage } from "../cms-content";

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
  | "Settings";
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
    status: "Draft",
    updated: "Today",
  },
  {
    id: "experiences",
    slug: "experiences",
    title: "Experiences & Work",
    type: "Page",
    status: "Draft",
    updated: "Today",
  },
  {
    id: "platforms",
    slug: "platforms",
    title: "Our Platforms",
    type: "Page",
    status: "Draft",
    updated: "Today",
  },
  {
    id: "our-story",
    slug: "our-story",
    title: "Our Story",
    type: "Page",
    status: "Draft",
    updated: "Today",
  },
  {
    id: "our-team",
    slug: "our-team",
    title: "Our Team",
    type: "Page",
    status: "Draft",
    updated: "Today",
  },
  {
    id: "insights",
    slug: "insights",
    title: "Insights",
    type: "Page",
    status: "Draft",
    updated: "Today",
  },
  {
    id: "contact",
    slug: "contact",
    title: "Contact",
    type: "Page",
    status: "Draft",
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
    status: "Draft" as const,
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
};

export default function AdminPage() {
  const [activeSection, setActiveSection] = useState<Section>("Overview");
  const [records, setRecords] = useState<ContentRecord[]>(initialRecords);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All status");
  const [editing, setEditing] = useState<ContentRecord | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const stored = window.localStorage.getItem("gathering-co-admin-preview");
      if (stored) {
        try {
          setRecords(JSON.parse(stored) as ContentRecord[]);
        } catch {
          window.localStorage.removeItem("gathering-co-admin-preview");
        }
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
    setEditing({
      id,
      slug: type === "Page" ? `pages/${id}` : undefined,
      title: "",
      type,
      status: "Draft",
      updated: "Just now",
    });
    setShowEditor(true);
    setSaved(false);
  };

  const saveRecord = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || !editing.title.trim()) return;
    const slug = editing.slug || editing.id;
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
      status: updated.status === "Published" ? "Published" : "Draft",
    });
    setShowEditor(false);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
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
                  ＋ Create content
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
                    setShowEditor(true);
                  }}
                >
                  Edit homepage
                </button>
              </div>
              <div className="preview-notice">
                <span>i</span>
                <p>
                  Homepage section ordering and media are visual preview
                  controls only; the public site is currently maintained in
                  code.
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
                        setEditing({
                          id: `section-${index}`,
                          title: section,
                          type: "Page section",
                          status: "Published",
                          updated: "Today",
                        });
                        setShowEditor(true);
                      }}
                    >
                      Edit ↗
                    </button>
                  </div>
                ))}
              </section>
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
                  ＋ Add{" "}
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
            if (event.target === event.currentTarget) setShowEditor(false);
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
                onClick={() => setShowEditor(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={saveRecord}>
              <label>
                Title
                <input
                  autoFocus
                  required
                  value={editing.title}
                  onChange={(event) =>
                    setEditing({ ...editing, title: event.target.value })
                  }
                />
              </label>
              <label>
                Page URL slug
                <input
                  required
                  value={editing.slug ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, slug: event.target.value })
                  }
                  placeholder="for example, our-story"
                />
              </label>
              <label>
                Introduction / lead
                <textarea
                  rows={3}
                  value={editing.summary ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, summary: event.target.value })
                  }
                  placeholder="Use verified, approved company information."
                />
              </label>
              <label>
                Page copy
                <textarea
                  rows={9}
                  value={editing.body ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, body: event.target.value })
                  }
                  placeholder="Separate paragraphs with a blank line. Published page copy replaces the coded body for this route."
                />
              </label>
              <label>
                Image URL
                <input
                  type="url"
                  value={editing.image ?? ""}
                  onChange={(event) =>
                    setEditing({ ...editing, image: event.target.value })
                  }
                  placeholder="Use an approved image URL; uploads are not configured."
                />
              </label>
              {editing.type === "Project" && (
                <label>
                  Attribution classification
                  <select
                    required
                    value={editing.attribution ?? ""}
                    onChange={(event) =>
                      setEditing({
                        ...editing,
                        attribution: event.target.value,
                      })
                    }
                  >
                    <option value="">Select attribution</option>
                    <option>Delivered by The Gathering & Co.</option>
                    <option>Founder experience</option>
                    <option>Team experience</option>
                    <option>Collaborative delivery</option>
                    <option>Portfolio reference</option>
                  </select>
                </label>
              )}
              <label>
                Publication status
                <select
                  value={editing.status}
                  onChange={(event) =>
                    setEditing({
                      ...editing,
                      status: event.target.value as RecordState,
                    })
                  }
                >
                  <option>Draft</option>
                  <option>Review</option>
                  <option>Published</option>
                  <option>In development</option>
                </select>
              </label>
              <div className="editor-note">
                Publishing updates this route in this browser. Drafts remain
                private here. This local preview has no server database or
                authentication.
              </div>
              <div className="editor-actions">
                <button
                  type="button"
                  className="admin-secondary"
                  onClick={() => setShowEditor(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-primary">
                  Save changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {saved && (
        <div className="saved-toast">Changes saved in this browser</div>
      )}
    </div>
  );
}
