"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { experiences } from "./experience-data";

const filters = ["All experiences", "Conferences & Summits", "Policy & Institutional Convenings", "Youth & Community Events", "Cultural & Creative Experiences"];

export default function ExperienceList() {
  const [filter, setFilter] = useState(filters[0]);
  const records = useMemo(() => filter === filters[0] ? experiences : experiences.filter((item) => item.category === filter), [filter]);

  return <>
    <div className="experience-filters" role="group" aria-label="Filter experiences by category">{filters.map((item) => <button className={filter === item ? "filter-active" : ""} key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div className="project-stack experience-stack">{records.map((item, index) => <article className={`project-panel experience-panel project-panel-${index + 1}`} key={item.slug} data-motion="settle">
      <Link className="project-art experience-art" href={`/experiences/${item.slug}`} aria-label={`Read ${item.title} case study`}><span className="project-art-index">{item.attribution.toUpperCase()}</span><span className="experience-orbit" aria-hidden="true"/><span className="project-art-symbol">0{index + 1}</span><span className="project-art-footer">{item.category.toUpperCase()}</span></Link>
      <div className="project-info experience-info"><p className="eyebrow">{item.attribution} <span className="tag-dot" /></p><h2>{item.title}</h2><p className="project-type">{item.category}{item.place && ` · ${item.place}`}{item.date && ` · ${item.date}`}</p><p>{item.description}</p><p className="experience-role">Role: {item.role}</p><Link className="text-link" href={`/experiences/${item.slug}`}>Read case study <span aria-hidden="true">↗</span></Link></div>
    </article>)}</div>
    {records.length === 0 && <p className="route-empty">No experiences match this filter.</p>}
    <p className="work-footnote dark-footnote">All entries are classified as founder experience. They do not imply a contract or delivery by The Gathering & Co.</p>
  </>;
}
