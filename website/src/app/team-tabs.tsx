"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

export type TeamTab = { key: string; id: string; label: string; count: number; blurb: string };

/**
 * The row of group buttons at the top of Our Team (Leadership, Core team, Advisory board, ...).
 * Only one group shows at a time so the page never crowds. Every group stays in the page's HTML
 * for search engines, and a link such as /our-team#volunteers opens that group.
 */
export default function TeamTabs({ tabs, panels }: { tabs: TeamTab[]; panels: Record<string, ReactNode> }) {
  const [active, setActive] = useState(tabs[0]?.id ?? "");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.replace("#", "");
      if (tabs.some((tab) => tab.id === id)) setActive(id);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs]);

  const choose = useCallback((id: string, focus = false) => {
    setActive(id);
    window.history.replaceState(null, "", `#${id}`);
    if (focus) refs.current[id]?.focus();
  }, []);

  const onKey = (event: KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next = event.key === "ArrowRight" ? (index === last ? 0 : index + 1) : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1) : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
    if (next < 0) return;
    event.preventDefault();
    choose(tabs[next].id, true);
  };

  const current = tabs.find((tab) => tab.id === active) ?? tabs[0];
  return <div className="team-tabs">
    <div className="team-tabbar">
      <div className="team-tablist" role="tablist" aria-label="Who is on our team">
        {tabs.map((tab, index) => <button key={tab.id} ref={(node) => { refs.current[tab.id] = node; }} type="button" role="tab" id={`tab-${tab.id}`} aria-selected={tab.id === active} aria-controls={`panel-${tab.id}`} tabIndex={tab.id === active ? 0 : -1} className="team-tab" onClick={() => choose(tab.id)} onKeyDown={(event) => onKey(event, index)}>
          {tab.label}<span className="team-tab-count" aria-label={`${tab.count} people`}>{tab.count}</span>
        </button>)}
      </div>
    </div>
    {current && <p className="team-tab-blurb">{current.blurb}</p>}
    {tabs.map((tab) => <div key={tab.id} role="tabpanel" id={`panel-${tab.id}`} aria-labelledby={`tab-${tab.id}`} hidden={tab.id !== active} className="team-panel">{panels[tab.key]}</div>)}
  </div>;
}
