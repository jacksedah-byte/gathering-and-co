"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { EXPERIENCE_CATEGORIES } from "../../convex/collections";

export type ExperienceCard = {
  slug: string;
  title: string;
  category: string;
  place?: string;
  date?: string;
  role: string;
  attribution: string;
  description: string;
  imageUrl?: string;
  imageAlt?: string;
  focal?: string;
};

const ALL = "All experiences";
const filters = [ALL, ...EXPERIENCE_CATEGORIES];

export default function ExperienceList({ items }: { items: ExperienceCard[] }) {
  const [filter, setFilter] = useState(ALL);
  const records = useMemo(() => filter === ALL ? items : items.filter((item) => item.category === filter), [filter, items]);
  const used = new Set(items.map((item) => item.category));

  return <>
    <div className="experience-filters" role="group" aria-label="Filter experiences by category">{filters.filter((item) => item === ALL || used.has(item)).map((item) => <button className={filter === item ? "filter-active" : ""} key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div>
    <div className="project-stack experience-stack">{records.map((item, index) => <article className={`project-panel experience-panel project-panel-${(index % 4) + 1}`} key={item.slug} data-motion="settle">
      <Link className={`project-art experience-art${item.imageUrl ? " experience-art-photo" : ""}`} href={`/experiences/${item.slug}`} aria-label={`Read ${item.title} case study`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {item.imageUrl && <img className="experience-art-image" src={item.imageUrl} alt={item.imageAlt ?? ""} loading="lazy" style={{ objectPosition: item.focal }} />}
        <span className="project-art-index">{item.attribution.toUpperCase()}</span><span className="experience-orbit" aria-hidden="true"/><span className="project-art-symbol">{String(index + 1).padStart(2, "0")}</span><span className="project-art-footer">{item.category.toUpperCase()}</span>
      </Link>
      <div className="project-info experience-info"><p className="eyebrow">{item.attribution} <span className="tag-dot" /></p><h2>{item.title}</h2><p className="project-type">{item.category}{item.place && ` · ${item.place}`}{item.date && ` · ${item.date}`}</p><p>{item.description}</p><p className="experience-role">Role: {item.role}</p><Link className="text-link" href={`/experiences/${item.slug}`}>Read case study <span aria-hidden="true">↗</span></Link></div>
    </article>)}</div>
    {records.length === 0 && <p className="route-empty">No experiences match this filter.</p>}
    <p className="work-footnote dark-footnote">Entries are classified by attribution. They do not imply a contract or delivery by The Gathering & Co. unless stated.</p>
  </>;
}
