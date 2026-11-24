"use client";

import Link from "next/link";
import { useState } from "react";
import type { CmsPageBlock } from "./cms-content";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { Md } from "./cms-render";

function paragraphs(text?: string) {
  return (text ?? "").split(/\n\s*\n/).filter(Boolean);
}

function CmsTabsSection({ section, style }: { section: CmsPageBlock; style: React.CSSProperties }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const items = section.items ?? [];
  const activeItem = items[activeIndex];
  const image = useCmsMediaUrl(activeItem?.image);

  return <section className="cms-builder-section cms-builder-tabs" style={style}>
    <p className="reference-kicker"><Md text={section.eyebrow} /></p>
    {section.title && <h2><Md text={section.title} /></h2>}
    <div className="cms-builder-tab-list" role="tablist" aria-label={section.title || section.eyebrow || "Section choices"}>
      {items.map((item, index) => <button type="button" role="tab" aria-selected={index === activeIndex} aria-controls={`${section.id}-panel`} id={`${section.id}-tab-${index}`} key={`${section.id}-tab-${index}`} onClick={() => setActiveIndex(index)}><span>{item.label || String(index + 1).padStart(2, "0")}</span>{item.title || `Tab ${index + 1}`}</button>)}
    </div>
    {activeItem && <article className="cms-builder-tab-panel" id={`${section.id}-panel`} role="tabpanel" aria-labelledby={`${section.id}-tab-${activeIndex}`}>
      {image && <div className="cms-builder-tab-image" role="img" aria-label={activeItem.imageAlt || activeItem.title || "Section image"} style={{ backgroundImage: `url("${image}")` }} />}
      <div className="cms-builder-tab-copy">
        {activeItem.label && <span className="cms-builder-tab-label"><Md text={activeItem.label} /></span>}
        {activeItem.title && <h3><Md text={activeItem.title} /></h3>}
        {paragraphs(activeItem.body).map((paragraph, index) => <p key={`${section.id}-tab-copy-${index}`}><Md text={paragraph} /></p>)}
        {!!activeItem.features?.length && <ul>{activeItem.features.map((feature, index) => <li key={`${section.id}-feature-${index}`}><Md text={feature} /></li>)}</ul>}
        {activeItem.linkLabel && safeCmsHref(activeItem.href ?? "") && <Link className="reference-text-link" href={safeCmsHref(activeItem.href ?? "")}><Md text={activeItem.linkLabel} /></Link>}
      </div>
    </article>}
  </section>;
}

function CmsCard({ section, index, item }: { section: CmsPageBlock; index: number; item: NonNullable<CmsPageBlock["items"]>[number] }) {
  const image = useCmsMediaUrl(item.image);
  const content = <><div className="cms-builder-card-image" role={image ? "img" : undefined} aria-label={image ? item.imageAlt || item.title || "Section image" : undefined} style={image ? { backgroundImage: `url("${image}")` } : undefined} /><div>{item.label && <span><Md text={item.label} /></span>}{item.title && <h3><Md text={item.title} /></h3>}{paragraphs(item.body).map((paragraph, paragraphIndex) => <p key={`${section.id}-${index}-${paragraphIndex}`}><Md text={paragraph} /></p>)}{item.linkLabel && <span className="cms-builder-card-action row-button">{item.linkLabel}</span>}</div></>;
  const href = safeCmsHref(item.href ?? "");
  return <article>{href ? <Link className="cms-builder-card-link" href={href}><Md text={content} /></Link> : content}</article>;
}

function CmsImageSection({ section, style }: { section: CmsPageBlock; style: React.CSSProperties }) {
  const image = useCmsMediaUrl(section.image);
  return <section className="cms-builder-section cms-builder-image" style={style}>{image && <div role="img" aria-label={section.eyebrow || section.title || "Page image"} style={{ backgroundImage: `url("${image}")` }} />}{section.title && <h2><Md text={section.title} /></h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}><Md text={paragraph} /></p>)}</section>;
}

function CmsVideoSection({ section, style }: { section: CmsPageBlock; style: React.CSSProperties }) {
  const video = useCmsMediaUrl(section.videoUrl);
  const poster = useCmsMediaUrl(section.image);
  return <section className="cms-builder-section cms-builder-video" style={style}><p className="reference-kicker"><Md text={section.eyebrow} /></p>{section.title && <h2><Md text={section.title} /></h2>}{video && <video controls preload="metadata" poster={poster}><source src={video} />Your browser does not support embedded video.</video>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}><Md text={paragraph} /></p>)}</section>;
}

export default function CmsPageBuilder({ sections }: { sections: CmsPageBlock[] }) {
  return <div className="cms-builder-content">
    {sections.map((section) => {
      const style = {
        ...(section.background ? { backgroundColor: section.background } : {}),
        ...(section.textColor ? { color: section.textColor } : {}),
        ...(section.textAlign ? { textAlign: section.textAlign } : {}),
        ...(section.spacing === "compact" ? { paddingBlock: "32px" } : section.spacing === "generous" ? { paddingBlock: "clamp(72px, 10vw, 130px)" } : {}),
      };
      if (section.type === "divider") return <div className="cms-builder-divider" key={section.id} aria-hidden="true" />;
      if (section.type === "tabs") return <CmsTabsSection key={section.id} section={section} style={style} />;
      if (section.type === "stats") return <section className="cms-builder-section cms-builder-stats-section" key={section.id} style={style}><p className="reference-kicker"><Md text={section.eyebrow} /></p>{section.title && <h2><Md text={section.title} /></h2>}<div className="cms-builder-stats">{(section.items ?? []).map((item, index) => <article key={`${section.id}-${index}`}><b>{item.value}</b><span><Md text={item.label} /></span></article>)}</div></section>;
      if (section.type === "two-column") return <section className="cms-builder-section cms-builder-columns" key={section.id} style={style}><div><p className="reference-kicker"><Md text={section.eyebrow} /></p>{section.title && <h2><Md text={section.title} /></h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-left-${index}`}><Md text={paragraph} /></p>)}</div><div>{paragraphs(section.items?.[0]?.body).map((paragraph, index) => <p key={`${section.id}-right-${index}`}><Md text={paragraph} /></p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-text-link" href={safeCmsHref(section.linkUrl ?? "")}><Md text={section.linkLabel} /></Link>}</div></section>;
      if (section.type === "card-grid") return <section className="cms-builder-section cms-builder-card-section" key={section.id} style={style}><p className="reference-kicker"><Md text={section.eyebrow} /></p>{section.title && <h2><Md text={section.title} /></h2>}<div className="cms-builder-cards">{(section.items ?? []).map((item, index) => <CmsCard key={`${section.id}-${index}`} section={section} item={item} index={index} />)}</div></section>;
      if (section.type === "video") return <CmsVideoSection key={section.id} section={section} style={style} />;
      if (section.type === "quote") return <section className="cms-builder-section cms-builder-quote" key={section.id} style={style}><blockquote><Md text={section.body || section.title} /></blockquote>{section.eyebrow && <p><Md text={section.eyebrow} /></p>}</section>;
      if (section.type === "image") return <CmsImageSection key={section.id} section={section} style={style} />;
      if (section.type === "faq") return <section className="cms-builder-section cms-builder-faq" key={section.id} style={style}><p className="reference-kicker"><Md text={section.eyebrow || "Questions"} /></p>{section.title && <h2><Md text={section.title} /></h2>}<div>{(section.items ?? []).map((item, index) => <details key={`${section.id}-${index}`}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div></section>;
      if (section.type === "callout") return <section className="cms-builder-section cms-builder-callout" key={section.id} style={style}><p className="reference-kicker"><Md text={section.eyebrow} /></p><h2><Md text={section.title} /></h2>{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}><Md text={paragraph} /></p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-pill" href={safeCmsHref(section.linkUrl ?? "")}><Md text={section.linkLabel} /></Link>}</section>;
      return <section className="cms-builder-section cms-builder-copy" key={section.id} style={style}><p className="reference-kicker"><Md text={section.eyebrow} /></p>{section.title && <h2><Md text={section.title} /></h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}><Md text={paragraph} /></p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-text-link" href={safeCmsHref(section.linkUrl ?? "")}><Md text={section.linkLabel} /></Link>}</section>;
    })}
  </div>;
}