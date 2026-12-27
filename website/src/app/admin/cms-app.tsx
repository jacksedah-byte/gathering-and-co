"use client";

import { BoardPanel, CalendarPanel, ReplacePanel } from "./workbench-panels";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type React from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useCmsAuth } from "../cms-runtime-provider";
import { COLLECTIONS } from "../../../convex/collections";
import { CmsUiProvider, useUi } from "./cms-ui";
import {
  ALL_ITEMS,
  CmsContext,
  NAV,
  isCollectionSection,
  isSectionId,
  useCms,
  type CmsContextValue,
  type CmsViewer,
  type SectionId,
  NAV_ICONS,
} from "./cms-context";
import { CollectionPanel } from "./collection-panel";
import { AnimatedIcon, IconTrigger } from "../animated-icon";
import { OverviewPanel } from "./overview-panel";
import { EnquiriesPanel } from "./enquiries-panel";
import PeoplePanel from "./people-panel";
import { ApplicationsPanel } from "./applications-panel";
import { RegistrationsPanel } from "./registrations-panel";
import { NewsletterPanel } from "./newsletter-panel";
import { FormsPanel } from "./forms-panel";
import { AnalyticsPanel } from "./analytics-panel";
import { RedirectsPanel, BinPanel, ActivityPanel, PrivacyPanel } from "./admin-panels";
import HealthPanel from "./health-panel";
import SitemapPanel from "./sitemap-panel";
import SeoPanel from "./seo-panel";
import ConnectionsPanel from "./connections-panel";
import { readStaffChoice, writeStaffChoice } from "../staff-visit";
import { SettingsArea } from "./workspace-settings-panel";
import MediaPanel from "./media-panel";
import AccessPanel from "./access-panel";
import SubscribersPanel from "./subscribers-panel";
import PartnersPanel from "./partners-panel";
import { PagesWorkspace } from "./legacy-pages";
import HeroesPanel from "./heroes-panel";

function readLocation(): { section: SectionId; itemId: string | null } {
  if (typeof window === "undefined") return { section: "overview", itemId: null };
  const params = new URLSearchParams(window.location.search);
  const section = params.get("s");
  return { section: isSectionId(section) ? section : "overview", itemId: params.get("id") };
}

export function CmsApp({ viewer }: { viewer: CmsViewer }) {
  return <CmsUiProvider><CmsShell viewer={viewer} /></CmsUiProvider>;
}

function CmsShell({ viewer }: { viewer: CmsViewer }) {
  const { signOut } = useCmsAuth();
  const { confirm } = useUi();
  const [location, setLocation] = useState<{ section: SectionId; itemId: string | null }>({ section: "overview", itemId: null });
  const [navOpen, setNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [excludeVisits, setExcludeVisits] = useState(true);
  const dirtyRef = useRef(false);
  const role = viewer.role ?? "Viewer";
  const isOwner = role === "Owner";
  const sections = viewer.sections ?? null;

  // Staff visits are not counted in the analytics. The account menu can switch this off.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const choice = readStaffChoice();
      if (choice === null) writeStaffChoice("exclude");
      setExcludeVisits(choice !== "count");
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setLocation(readLocation()));
    const onPop = () => setLocation(readLocation());
    window.addEventListener("popstate", onPop);
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  const go = useCallback(async (section: SectionId, itemId: string | null, replace?: boolean) => {
    if (dirtyRef.current) {
      const leave = await confirm({ title: "Leave without saving?", body: "You have changes that haven't been saved. They will be lost.", confirmLabel: "Discard changes", tone: "danger" });
      if (!leave) return;
      dirtyRef.current = false;
    }
    const url = new URL(window.location.href);
    url.searchParams.set("s", section);
    if (itemId) url.searchParams.set("id", itemId);
    else url.searchParams.delete("id");
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
    setLocation({ section, itemId });
    setNavOpen(false);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }, [confirm]);

  const context = useMemo<CmsContextValue>(() => ({
    viewer,
    role,
    section: location.section,
    itemId: location.itemId,
    navigate: (section, itemId = null, options) => void go(section, itemId, options?.replace),
    openItem: (itemId, options) => void go(location.section, itemId, options?.replace),
    canEdit: (area) => role === "Owner" || (role === "Editor" && (!area || !sections || sections.includes(area))),
    isOwner,
    setDirty: (dirty) => { dirtyRef.current = dirty; },
  }), [viewer, role, location, go, isOwner, sections]);

  // Keyboard: Ctrl/Cmd+K opens the jump-to menu.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const overview = useQuery(api.content.overview, {});
  const enquiries = useQuery(api.cms.listEnquiries, {});
  const applications = useQuery(api.cms.listApplications, {});
  const badges: Partial<Record<SectionId, number>> = {
    enquiries: enquiries?.filter((enquiry) => (enquiry.stage ?? (enquiry.status === "Closed" ? "Won" : enquiry.status === "In progress" ? "Contacted" : "New")) === "New").length ?? 0,
    applications: applications?.filter((row) => (row.reviewStage ?? "New") === "New").length ?? 0,
    overview: overview?.review.length ?? 0,
  };

  const visibleNav = NAV.map((group) => ({ ...group, items: group.items.filter((item) => !item.ownerOnly || isOwner) })).filter((group) => group.items.length);
  const current = ALL_ITEMS.find((item) => item.id === location.section);
  const userName = viewer.name || viewer.email || "CMS user";
  const initials = userName.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");

  return <CmsContext.Provider value={context}>
    <div className={`cms-app${navOpen ? " cms-nav-open" : ""}`}>
      <a className="cms-skip" href="#cms-main">Skip to content</a>
      <aside className="cms-sidebar" aria-label="CMS navigation">
        <div className="cms-sidebar-head">
          <Link href="/" className="cms-brand" aria-label="The Gathering & Co. website">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="cms-brand-logo" src="/brand/logo-horizontal-white-green.svg" alt="The Gathering & Co." width={132} height={52} />
            <small className="cms-brand-label">CMS</small>
          </Link>
          <button type="button" className="cms-icon-button cms-nav-close" aria-label="Close menu" onClick={() => setNavOpen(false)}>×</button>
        </div>
        <button type="button" className="cms-jump" onClick={() => setPaletteOpen(true)}>
          <span aria-hidden="true">⌕</span>Jump to…<kbd>Ctrl K</kbd>
        </button>
        <nav className="cms-nav">
          {visibleNav.map((group) => <div className="cms-nav-group" key={group.label ?? "top"}>
            {group.label && <p className="cms-nav-label">{group.label}</p>}
            <ul>
              {group.items.map((item) => {
                const active = item.id === location.section;
                const locked = role === "Viewer" || (role === "Editor" && item.area && sections && !sections.includes(item.area));
                return <li key={item.id}>
                  <NavEntry id={item.id} label={item.label} glyph={item.icon} active={active} locked={Boolean(locked)} badge={badges[item.id]} onGo={() => void go(item.id, null)} />
                </li>;
              })}
            </ul>
          </div>)}
        </nav>
        <div className="cms-sidebar-foot">
          <span className="cms-avatar" aria-hidden="true">{initials || "?"}</span>
          <span className="cms-user"><b>{userName}</b><small>{role}{viewer.isRoot ? " · workspace owner" : ""}</small></span>
        </div>
      </aside>
      <button type="button" className="cms-scrim" aria-label="Close menu" tabIndex={navOpen ? 0 : -1} onClick={() => setNavOpen(false)} />

      <div className="cms-main-column">
        <header className="cms-topbar">
          <button type="button" className="cms-icon-button cms-nav-toggle" aria-label="Open menu" aria-expanded={navOpen} onClick={() => setNavOpen(true)}>☰</button>
          <nav className="cms-breadcrumb" aria-label="Breadcrumb">
            <span>{NAV.find((group) => group.items.some((item) => item.id === location.section))?.label ?? "Workspace"}</span>
            <span aria-hidden="true">/</span>
            {location.itemId ? <><button type="button" onClick={() => void go(location.section, null)}>{current?.label}</button><span aria-hidden="true">/</span><b>{location.itemId === "new" ? "New" : isCollectionSection(location.section) ? "Edit" : "Details"}</b></> : <b>{current?.label}</b>}
          </nav>
          <div className="cms-topbar-actions">
            {role === "Viewer" && <span className="cms-pill cms-pill-grey">View only</span>}
            <a className="cms-button cms-button-ghost cms-button-sm cms-hide-mobile" href="/" target="_blank" rel="noopener noreferrer">View website</a>
            <div className="cms-menu">
              <button type="button" className="cms-avatar-button" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
                <span className="cms-avatar" aria-hidden="true">{initials || "?"}</span><span className="cms-visually-hidden">Account menu</span>
              </button>
              {menuOpen && <div className="cms-menu-panel" role="menu" onKeyDown={(event) => { if (event.key === "Escape") setMenuOpen(false); }}>
                <div className="cms-menu-who"><b>{userName}</b><small>{viewer.email}</small><small>{role} access</small></div>
                <a role="menuitem" href="/" target="_blank" rel="noopener noreferrer">View website</a>
                <button role="menuitem" type="button" onClick={() => void go("access", null)}>Team & access</button>
                <label className="cms-menu-check"><input type="checkbox" checked={excludeVisits} onChange={(event) => { const next = event.target.checked; setExcludeVisits(next); writeStaffChoice(next ? "exclude" : "count"); }} />Don&apos;t count my visits</label>
                <button role="menuitem" type="button" onClick={() => void signOut()}>Sign out</button>
              </div>}
            </div>
          </div>
        </header>
        <main id="cms-main" className="cms-main" tabIndex={-1} onClick={() => menuOpen && setMenuOpen(false)}>
          <SectionView section={location.section} />
          <footer className="cms-footer"><span>The Gathering & Co. · Content workspace</span><span>Changes are saved securely and logged in Activity.</span></footer>
        </main>
      </div>
      {paletteOpen && <JumpMenu onClose={() => setPaletteOpen(false)} onGo={(id, itemId) => { setPaletteOpen(false); void go(id, itemId ?? null); }} isOwner={isOwner} />}
    </div>
  </CmsContext.Provider>;
}

function SectionView({ section }: { section: SectionId }): ReactNode {
  const { viewer, role } = useCms();
  if (isCollectionSection(section)) return <CollectionPanel key={section} collection={COLLECTIONS[section]} />;
  switch (section) {
    case "overview": return <OverviewPanel />;
    case "pages":
    case "homepage":
    case "design":
      return <PagesWorkspace key={section} viewer={viewer} section={section === "pages" ? "Pages" : section === "homepage" ? "Homepage" : "Design & Identity"} />;
    case "heroes": return <HeroesPanel />;
    case "registrations": return <RegistrationsPanel />;
    case "partners": return <PartnersPanel />;
    case "media": return <MediaPanel />;
    case "enquiries": return <EnquiriesPanel />;
    case "people": return <PeoplePanel />;
    case "applications": return <ApplicationsPanel />;
    case "subscribers": return <SubscribersPanel />;
    case "newsletter": return <NewsletterPanel />;
    case "forms": return <FormsPanel />;
    case "analytics": return <AnalyticsPanel />;
    case "settings": return <SettingsArea />;
    case "redirects": return <RedirectsPanel />;
    case "sitemap": return <SitemapPanel />;
    case "seo": return <SeoPanel />;
    case "health": return <HealthPanel />;
    case "access": return <AccessPanel viewerEmail={viewer.email} viewerRole={role} />;
    case "privacy": return <PrivacyPanel />;
    case "connections": return <ConnectionsPanel />;
    case "bin": return <BinPanel />;
    case "activity": return <ActivityPanel />;
    case "calendar": return <CalendarPanel />;
    case "board": return <BoardPanel />;
    case "replace": return <ReplacePanel />;
    default: return null;
  }
}

type ContentHit = { kind: string; title: string; subtitle: string; section: string; itemId: string | null };

function JumpMenu({ onClose, onGo, isOwner }: { onClose: () => void; onGo: (id: SectionId, itemId?: string | null) => void; isOwner: boolean }) {
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trimmed = query.trim();
  const content = useQuery(api.content.adminSearch, trimmed.length >= 2 ? { query: trimmed } : "skip") as ContentHit[] | undefined;
  const items = ALL_ITEMS.filter((item) => (!item.ownerOnly || isOwner) && item.label.toLowerCase().includes(trimmed.toLowerCase()));
  const hits = (content ?? []).filter((hit) => isSectionId(hit.section) && (!ALL_ITEMS.find((item) => item.id === hit.section)?.ownerOnly || isOwner));
  const total = items.length + hits.length;
  const choose = (position: number) => {
    if (position < items.length) onGo(items[position].id);
    else {
      const hit = hits[position - items.length];
      if (hit && isSectionId(hit.section)) onGo(hit.section, hit.itemId);
    }
  };
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return <dialog ref={dialogRef} className="cms-dialog cms-jump-dialog" aria-label="Search the CMS" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}>
    <div className="cms-search"><span aria-hidden="true">⌕</span><input autoFocus value={query} placeholder="Search sections, events, pages, media and people…" aria-label="Search the CMS" onChange={(event) => { setQuery(event.target.value); setIndex(0); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown") { event.preventDefault(); setIndex((value) => Math.min(total - 1, value + 1)); }
      if (event.key === "ArrowUp") { event.preventDefault(); setIndex((value) => Math.max(0, value - 1)); }
      if (event.key === "Enter" && total > 0) { event.preventDefault(); choose(Math.min(index, total - 1)); }
    }} /></div>
    <ul className="cms-jump-list" role="listbox" aria-label="Results">
      {items.map((item, itemIndex) => <li key={item.id} role="option" aria-selected={itemIndex === index}>
        <button type="button" className={itemIndex === index ? "cms-jump-active" : ""} onMouseEnter={() => setIndex(itemIndex)} onClick={() => choose(itemIndex)}>
          <span aria-hidden="true">{NAV_ICONS[item.id] ? <AnimatedIcon name={NAV_ICONS[item.id]!} size={16} interaction="hover-replay" /> : item.icon}</span>{item.label}<small>{NAV.find((group) => group.items.includes(item))?.label ?? ""}</small>
        </button>
      </li>)}
      {hits.map((hit, hitIndex) => {
        const position = items.length + hitIndex;
        return <li key={`${hit.kind}-${hit.itemId ?? hit.title}-${hitIndex}`} role="option" aria-selected={position === index}>
          <button type="button" className={position === index ? "cms-jump-active" : ""} onMouseEnter={() => setIndex(position)} onClick={() => choose(position)}>
            <span aria-hidden="true">↗</span>{hit.title}<small>{hit.subtitle}</small>
          </button>
        </li>;
      })}
      {trimmed.length >= 2 && content === undefined && <li className="cms-quiet">Searching…</li>}
      {total === 0 && trimmed.length >= 2 && content !== undefined && <li className="cms-quiet">Nothing matches “{trimmed}”.</li>}
      {!items.length && hits.length === 0 && trimmed.length < 2 && <li className="cms-quiet">No matching section. Type two or more letters to search content.</li>}
    </ul>
  </dialog>;
}

export function BrandMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/logo-circle-white-green.svg" alt="" width={30} height={30} />;
}

/** One CMS navigation link; its animated icon plays when the link is hovered or focused. */
function NavEntry({ id, label, glyph, active, locked, badge, onGo }: { id: SectionId; label: string; glyph: string; active: boolean; locked: boolean; badge?: number; onGo: () => void }) {
  const iconName = NAV_ICONS[id];
  const onNav = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    onGo();
  };
  const body = (props: Record<string, unknown>, icon: React.ReactNode) => (
    <a
      {...props}
      href={`/admin?s=${id}`}
      className={active ? "cms-nav-item cms-nav-active" : "cms-nav-item"}
      aria-current={active ? "page" : undefined}
      onClick={(event) => { (props.onClick as ((e: React.MouseEvent) => void) | undefined)?.(event); onNav(event); }}
    >
      <span className="cms-nav-icon" aria-hidden="true">{icon}</span>
      <span className="cms-nav-text">{label}</span>
      {locked && <span className="cms-nav-lock" title="View only">◔</span>}
      {Boolean(badge) && <span className="cms-nav-badge" aria-label={`${badge} need attention`}>{badge}</span>}
    </a>
  );
  return iconName ? <IconTrigger name={iconName} size={18}>{(props, icon) => body(props, icon)}</IconTrigger> : body({}, glyph);
}
