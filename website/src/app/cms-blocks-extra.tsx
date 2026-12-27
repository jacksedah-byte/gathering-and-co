"use client";

/**
 * Page-builder sections added in 2027: countdown, timeline, pricing, testimonials, upcoming events,
 * team, map, image-and-text split, buttons and a moving ticker. The collection sections read the
 * live CMS collections and fall back to the built-in content when the CMS is not set up.
 */
import Link from "next/link";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { COLLECTIONS, type CollectionKey } from "../../convex/collections";
import type { CmsPageBlock, CmsPageBlockType } from "./cms-content";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { Md } from "./cms-render";
import { embedSrc } from "./cms-embeds";
import { isConvexConfigured } from "./cms-runtime-provider";

export const EXTRA_BLOCK_TYPES: CmsPageBlockType[] = ["countdown", "timeline", "pricing", "testimonials", "events-list", "team-grid", "map", "split", "buttons", "ticker"];

type Entry = { id: string; slug: string; title: string; data: Record<string, unknown> };
type Media = Record<string, { url?: string } | undefined>;

const paragraphs = (text?: string) => (text ?? "").split(/\n\s*\n/).filter(Boolean);
const str = (v: unknown) => (typeof v === "string" ? v : "");

function Head({ section }: { section: CmsPageBlock }) {
  return <>
    {section.eyebrow && <p className="reference-kicker"><Md text={section.eyebrow} /></p>}
    {section.title && <h2><Md text={section.title} /></h2>}
    {paragraphs(section.body).map((p, i) => <p className="cms-builder-intro" key={i}><Md text={p} /></p>)}
  </>;
}

function Action({ section, className = "reference-pill" }: { section: CmsPageBlock; className?: string }) {
  const href = safeCmsHref(section.linkUrl ?? "");
  return section.linkLabel && href ? <Link className={className} href={href}><Md text={section.linkLabel} /></Link> : null;
}

/* ---------------- live collections ---------------- */

function seeds(key: CollectionKey): Entry[] {
  return COLLECTIONS[key].seeds.map((s, i) => ({ id: `seed:${key}:${i}`, slug: s.slug, title: s.title, data: s.data as Record<string, unknown> }));
}

function useCollection(key: CollectionKey): { items: Entry[]; media: Media } {
  const remote = useQuery(api.content.publicList, isConvexConfigured ? { collection: key } : "skip") as { seeded: boolean; items: Entry[]; media: Media } | undefined;
  return useMemo(() => (remote?.seeded ? { items: remote.items, media: remote.media } : { items: seeds(key), media: {} }), [remote, key]);
}

function mediaFor(media: Media, ref: unknown) {
  if (typeof ref !== "string" || !ref) return "";
  if (ref.startsWith("convex-media:")) return media[ref]?.url ?? "";
  return /^(https:\/\/|\/)/.test(ref) ? ref : "";
}

/* ---------------- countdown ---------------- */

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

function Countdown({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  // Dates are typed in Nairobi time (UTC+3).
  const target = useMemo(() => {
    const raw = (section.targetDate ?? "").trim();
    if (!raw) return NaN;
    const iso = /T\d{2}:\d{2}$/.test(raw) ? `${raw}:00+03:00` : /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00+03:00` : raw;
    return Date.parse(iso);
  }, [section.targetDate]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const t = window.setInterval(tick, 1000);
    return () => { window.clearTimeout(first); window.clearInterval(t); };
  }, []);
  const left = now === null || Number.isNaN(target) ? null : parts(target - now);
  const done = left && target - (now ?? 0) <= 0;
  const cells: [string, number][] = left ? [["Days", left.days], ["Hours", left.hours], ["Minutes", left.minutes], ["Seconds", left.seconds]] : [];
  return <section className="cms-builder-section cms-x-countdown" style={style}>
    <Head section={section} />
    {Number.isNaN(target) ? <p className="cms-x-muted">Add the date and time this counts down to.</p> : done ? <p className="cms-x-countdown-done">{section.items?.[0]?.title || "It's happening now."}</p> : (
      <div className="cms-x-countdown-grid" role="timer" aria-live="off">
        {(cells.length ? cells : [["Days", 0], ["Hours", 0], ["Minutes", 0], ["Seconds", 0]] as [string, number][]).map(([label, value]) => (
          <div key={label}><b>{String(value).padStart(2, "0")}</b><span>{label}</span></div>
        ))}
      </div>
    )}
    <Action section={section} />
  </section>;
}

/* ---------------- timeline ---------------- */

function Timeline({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  return <section className="cms-builder-section cms-x-timeline" style={style}>
    <Head section={section} />
    <ol>
      {(section.items ?? []).map((item, i) => (
        <li key={i}>
          <span className="cms-x-timeline-dot" aria-hidden="true" />
          {item.label && <b className="cms-x-timeline-when"><Md text={item.label} /></b>}
          {item.title && <h3><Md text={item.title} /></h3>}
          {paragraphs(item.body).map((p, j) => <p key={j}><Md text={p} /></p>)}
        </li>
      ))}
    </ol>
    <Action section={section} />
  </section>;
}

/* ---------------- pricing ---------------- */

function Pricing({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  return <section className="cms-builder-section cms-x-pricing" style={style}>
    <Head section={section} />
    <div className="cms-x-pricing-grid">
      {(section.items ?? []).map((item, i) => {
        const href = safeCmsHref(item.href ?? "");
        const featured = !!item.question;
        return <article key={i} className={featured ? "is-featured" : undefined}>
          {featured && <span className="cms-x-badge"><Md text={item.question ?? ""} /></span>}
          {item.label && <p className="cms-x-pricing-label"><Md text={item.label} /></p>}
          {item.title && <h3><Md text={item.title} /></h3>}
          {item.value && <p className="cms-x-price"><Md text={item.value} /></p>}
          {paragraphs(item.body).map((p, j) => <p key={j}><Md text={p} /></p>)}
          {!!item.features?.filter(Boolean).length && <ul>{item.features.filter(Boolean).map((f, j) => <li key={j}><Md text={f} /></li>)}</ul>}
          {item.linkLabel && href && <Link className={featured ? "reference-pill" : "reference-text-link"} href={href}><Md text={item.linkLabel} /></Link>}
        </article>;
      })}
    </div>
  </section>;
}

/* ---------------- testimonials (from the collection) ---------------- */

function Testimonials({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const { items, media } = useCollection("testimonials");
  const list = items.filter((t) => t.data.permission !== false && str(t.data.quote)).sort((a, b) => Number(!!b.data.featured) - Number(!!a.data.featured)).slice(0, section.limit || 6);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (list.length < 2) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % list.length), 7000);
    return () => window.clearInterval(t);
  }, [list.length]);
  if (!list.length) return null;
  const current = list[index % list.length];
  const photo = mediaFor(media, current.data.photo);
  return <section className="cms-builder-section cms-x-testimonials" style={style}>
    <Head section={section} />
    <figure key={current.id}>
      <span className="cms-x-quote-mark" aria-hidden="true">&ldquo;</span>
      <blockquote><Md text={str(current.data.quote)} /></blockquote>
      <figcaption>
        {photo && <span className="cms-x-avatar" style={{ backgroundImage: `url("${photo}")` }} role="img" aria-label={str(current.data.person) || current.title} />}
        <span><b>{str(current.data.person) || current.title}</b><em>{[str(current.data.role), str(current.data.organisation)].filter(Boolean).join(", ")}</em></span>
      </figcaption>
    </figure>
    {list.length > 1 && <div className="cms-x-dots" role="tablist" aria-label="Testimonials">{list.map((t, i) => <button key={t.id} type="button" role="tab" aria-selected={i === index % list.length} aria-label={`Testimonial ${i + 1}`} onClick={() => setIndex(i)} />)}</div>}
  </section>;
}

/* ---------------- upcoming events (from the collection) ---------------- */

function eventTime(v: unknown) {
  const raw = str(v);
  if (!raw) return NaN;
  return Date.parse(/[zZ]|[+-]\d{2}:\d{2}$/.test(raw) ? raw : `${raw}${raw.length <= 10 ? "T00:00" : ""}:00+03:00`);
}

function EventsList({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const { items, media } = useCollection("events");
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const t = window.setTimeout(() => setNow(Date.now()), 0); return () => window.clearTimeout(t); }, []);
  const type = (section.filter ?? "").trim().toLowerCase();
  const list = items
    .filter((e) => str(e.data.eventStatus) !== "Cancelled")
    .filter((e) => !type || str(e.data.eventType).toLowerCase() === type)
    .filter((e) => now === null || (eventTime(e.data.endsAt) || eventTime(e.data.startsAt)) >= now)
    .sort((a, b) => eventTime(a.data.startsAt) - eventTime(b.data.startsAt))
    .slice(0, section.limit || 3);
  return <section className="cms-builder-section cms-x-events" style={style}>
    <Head section={section} />
    {list.length ? <div className="cms-x-events-grid">{list.map((e) => {
      const t = eventTime(e.data.startsAt);
      const d = Number.isNaN(t) ? null : new Date(t);
      const image = mediaFor(media, e.data.coverImage ?? e.data.image ?? e.data.heroImage);
      return <Link key={e.id} className="cms-x-event" href={`/events/${e.slug}`}>
        <span className="cms-x-event-date">{d ? <><b>{d.toLocaleDateString("en-GB", { day: "2-digit", timeZone: "Africa/Nairobi" })}</b><span>{d.toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Nairobi" })}</span></> : <b>TBC</b>}</span>
        {image && <span className="cms-x-event-image" style={{ backgroundImage: `url("${image}")` }} aria-hidden="true" />}
        <span className="cms-x-event-copy"><b>{e.title}</b><em>{[str(e.data.venue), str(e.data.city)].filter(Boolean).join(", ") || str(e.data.format)}</em></span>
        <span className="cms-x-event-arrow" aria-hidden="true">→</span>
      </Link>;
    })}</div> : <p className="cms-x-muted">{section.items?.[0]?.title || "New dates are on the way. Join the newsletter to hear first."}</p>}
    <Action section={section} className="reference-text-link" />
  </section>;
}

/* ---------------- team (from the collection) ---------------- */

function TeamGrid({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const { items, media } = useCollection("team");
  const group = (section.filter ?? "").trim().toLowerCase();
  const list = items.filter((p) => !group || str(p.data.group).toLowerCase() === group).slice(0, section.limit || 8);
  return <section className="cms-builder-section cms-x-team" style={style}>
    <Head section={section} />
    <div className="cms-x-team-grid">{list.map((p) => {
      const photo = mediaFor(media, p.data.photo);
      return <article key={p.id}>
        <span className="cms-x-team-photo" style={photo ? { backgroundImage: `url("${photo}")` } : undefined} role={photo ? "img" : undefined} aria-label={photo ? p.title : undefined}>{!photo && p.title.replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("")}</span>
        <b>{p.title}</b>
        <em>{str(p.data.role)}</em>
      </article>;
    })}</div>
    <Action section={section} className="reference-text-link" />
  </section>;
}

/* ---------------- map ---------------- */

function MapSection({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const raw = (section.linkUrl ?? "").trim();
  const src = embedSrc(/^https:\/\//.test(raw) ? raw : `https://maps.google.com/maps?q=${encodeURIComponent(raw || "Nairobi, Kenya")}`);
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(raw.replace(/^https?:\/\/\S+$/, "") || section.title || "Nairobi")}`;
  return <section className="cms-builder-section cms-x-map" style={style}>
    <div className="cms-x-map-copy">
      <Head section={section} />
      {(section.items ?? []).map((item, i) => <p key={i} className="cms-x-map-line"><b><Md text={item.label ?? ""} /></b> <Md text={item.title ?? ""} /></p>)}
      <a className="reference-text-link" href={directions} target="_blank" rel="noreferrer">Get directions</a>
    </div>
    {src && <div className="cms-x-map-frame"><iframe src={src.url} title={section.title || "Map"} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" /></div>}
  </section>;
}

/* ---------------- split ---------------- */

function Split({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const image = useCmsMediaUrl(section.image);
  const right = section.filter === "right";
  return <section className={`cms-builder-section cms-x-split ${right ? "is-right" : ""}`} style={style}>
    <div className="cms-x-split-media" role={image ? "img" : undefined} aria-label={image ? section.items?.[0]?.imageAlt || section.title || "Section image" : undefined} style={image ? { backgroundImage: `url("${image}")` } : undefined} />
    <div className="cms-x-split-copy">
      <Head section={section} />
      {!!section.items?.length && <ul>{section.items.filter((i) => i.title).map((i, k) => <li key={k}><Md text={i.title ?? ""} /></li>)}</ul>}
      <Action section={section} />
    </div>
  </section>;
}

/* ---------------- buttons ---------------- */

function Buttons({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  return <section className="cms-builder-section cms-x-buttons" style={style}>
    <Head section={section} />
    <div className="cms-x-button-row">{(section.items ?? []).map((item, i) => {
      const href = safeCmsHref(item.href ?? "");
      if (!href || !item.label) return null;
      const external = /^https?:\/\//.test(href);
      return <Link key={i} className={i === 0 ? "reference-pill" : "cms-x-ghost"} href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}><Md text={item.label} /></Link>;
    })}</div>
  </section>;
}

/* ---------------- ticker ---------------- */

function Ticker({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  const words = (section.items ?? []).map((i) => i.title).filter(Boolean) as string[];
  if (!words.length) return null;
  const run = [...words, ...words];
  return <section className="cms-x-ticker" style={style} aria-label={section.title || words.join(", ")}>
    <div className="cms-x-ticker-track" aria-hidden="true">{run.map((w, i) => <span key={i}>{w}<i>✦</i></span>)}</div>
  </section>;
}

export function ExtraBlock({ section, style }: { section: CmsPageBlock; style: CSSProperties }) {
  switch (section.type) {
    case "countdown": return <Countdown section={section} style={style} />;
    case "timeline": return <Timeline section={section} style={style} />;
    case "pricing": return <Pricing section={section} style={style} />;
    case "testimonials": return <Testimonials section={section} style={style} />;
    case "events-list": return <EventsList section={section} style={style} />;
    case "team-grid": return <TeamGrid section={section} style={style} />;
    case "map": return <MapSection section={section} style={style} />;
    case "split": return <Split section={section} style={style} />;
    case "buttons": return <Buttons section={section} style={style} />;
    case "ticker": return <Ticker section={section} style={style} />;
    default: return null;
  }
}
