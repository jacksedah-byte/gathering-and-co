"use client";

import Link from "next/link";
import { useState } from "react";
import type { CmsPageBlock } from "./cms-content";
import { safeCmsHref } from "./cms-content";
import { useCmsMediaUrl } from "./cms-media";
import { Md } from "./cms-render";
import ContactForm from "./contact-form";
import { embedSrc } from "./cms-embeds";
import { EXTRA_BLOCK_TYPES, ExtraBlock } from "./cms-blocks-extra";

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

function CmsGalleryImage({ item, sectionId, index }: { item: NonNullable<CmsPageBlock["items"]>[number]; sectionId: string; index: number }) {
  const image = useCmsMediaUrl(item.image);
  if (!image) return null;
  return <figure key={`${sectionId}-g-${index}`}><div role="img" aria-label={item.imageAlt || item.title || "Gallery image"} style={{ backgroundImage: `url("${image}")` }} />{item.title && <figcaption><Md text={item.title} /></figcaption>}</figure>;
}

function CmsLogo({ item }: { item: NonNullable<CmsPageBlock["items"]>[number] }) {
  const image = useCmsMediaUrl(item.image);
  // eslint-disable-next-line @next/next/no-img-element
  const inner = image ? <img src={image} alt={item.title || "Logo"} loading="lazy" /> : <span>{item.title}</span>;
  const href = safeCmsHref(item.href ?? "");
  return href ? <a href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noopener noreferrer">{inner}</a> : <div>{inner}</div>;
}

function SectionHead({ section }: { section: CmsPageBlock }) {
  return <>{section.eyebrow && <p className="reference-kicker"><Md text={section.eyebrow} /></p>}{section.title && <h2><Md text={section.title} /></h2>}{paragraphs(section.body).map((paragraph, index) => <p className="cms-builder-intro" key={`${section.id}-intro-${index}`}><Md text={paragraph} /></p>)}</>;
}

const CONTACT_KINDS = ["project", "partnership", "collaborator"] as const;

export default function CmsPageBuilder({ sections }: { sections: CmsPageBlock[] }) {
  return <div className="cms-builder-content">
    {sections.map((section) => {
      const style = {
        ...(section.background ? { backgroundColor: section.background } : {}),
        ...(section.textColor ? { color: section.textColor } : {}),
        ...(section.textAlign ? { textAlign: section.textAlign } : {}),
        ...(section.spacing === "compact" ? { paddingBlock: "32px" } : section.spacing === "generous" ? { paddingBlock: "clamp(72px, 10vw, 130px)" } : {}),
      };
      if (EXTRA_BLOCK_TYPES.includes(section.type)) return <ExtraBlock key={section.id} section={section} style={style} />;
      if (section.type === "gallery") return <section className="cms-builder-section cms-builder-gallery" key={section.id} style={style}><SectionHead section={section} /><div className="cms-builder-gallery-grid">{(section.items ?? []).map((item, index) => <CmsGalleryImage key={`${section.id}-g-${index}`} item={item} sectionId={section.id} index={index} />)}</div></section>;
      if (section.type === "logos") return <section className="cms-builder-section cms-builder-logos" key={section.id} style={style}><SectionHead section={section} /><div className="cms-builder-logo-row">{(section.items ?? []).map((item, index) => <CmsLogo key={`${section.id}-l-${index}`} item={item} />)}</div></section>;
      if (section.type === "steps") return <section className="cms-builder-section cms-builder-steps" key={section.id} style={style}><SectionHead section={section} /><ol className="cms-builder-step-list">{(section.items ?? []).map((item, index) => <li key={`${section.id}-s-${index}`}><b>{item.label || String(index + 1).padStart(2, "0")}</b><div>{item.title && <h3><Md text={item.title} /></h3>}{paragraphs(item.body).map((paragraph, i) => <p key={i}><Md text={paragraph} /></p>)}</div></li>)}</ol>{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-pill" href={safeCmsHref(section.linkUrl ?? "")}><Md text={section.linkLabel} /></Link>}</section>;
      if (section.type === "embed") { const src = embedSrc(section.linkUrl ?? ""); return <section className="cms-builder-section cms-builder-embed" key={section.id} style={style}><SectionHead section={section} />{src ? <div className={`cms-builder-embed-frame cms-embed-${src.kind}`}><iframe src={src.url} title={section.title || "Embedded content"} loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" /></div> : null}</section>; }
      if (section.type === "contact") { const kind = (CONTACT_KINDS as readonly string[]).includes(section.linkLabel ?? "") ? section.linkLabel as (typeof CONTACT_KINDS)[number] : "project"; return <section className="cms-builder-section cms-builder-contact" key={section.id} style={style}><SectionHead section={section} /><ContactForm kind={kind} /></section>; }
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