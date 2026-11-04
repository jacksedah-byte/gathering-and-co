import Link from "next/link";
import type { CmsPageBlock } from "./cms-content";
import { safeCmsHref } from "./cms-content";

function paragraphs(text?: string) {
  return (text ?? "").split(/\n\s*\n/).filter(Boolean);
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
      if (section.type === "stats") return <section className="cms-builder-section cms-builder-stats-section" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow}</p>{section.title && <h2>{section.title}</h2>}<div className="cms-builder-stats">{(section.items ?? []).map((item, index) => <article key={`${section.id}-${index}`}><b>{item.value}</b><span>{item.label}</span></article>)}</div></section>;
      if (section.type === "two-column") return <section className="cms-builder-section cms-builder-columns" key={section.id} style={style}><div><p className="reference-kicker">{section.eyebrow}</p>{section.title && <h2>{section.title}</h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-left-${index}`}>{paragraph}</p>)}</div><div>{paragraphs(section.items?.[0]?.body).map((paragraph, index) => <p key={`${section.id}-right-${index}`}>{paragraph}</p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-text-link" href={safeCmsHref(section.linkUrl ?? "")}>{section.linkLabel}<span aria-hidden="true">↗</span></Link>}</div></section>;
      if (section.type === "card-grid") return <section className="cms-builder-section cms-builder-card-section" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow}</p>{section.title && <h2>{section.title}</h2>}<div className="cms-builder-cards">{(section.items ?? []).map((item, index) => <article key={`${section.id}-${index}`}><div className="cms-builder-card-image" role={item.image ? "img" : undefined} aria-label={item.image ? item.title || "Section image" : undefined} style={item.image ? { backgroundImage: `url("${item.image}")` } : undefined} /><div>{item.label && <span>{item.label}</span>}{item.title && <h3>{item.title}</h3>}{paragraphs(item.body).map((paragraph, paragraphIndex) => <p key={`${section.id}-${index}-${paragraphIndex}`}>{paragraph}</p>)}</div></article>)}</div></section>;
      if (section.type === "video") return <section className="cms-builder-section cms-builder-video" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow}</p>{section.title && <h2>{section.title}</h2>}{section.videoUrl && <video controls preload="metadata" poster={section.image}><source src={section.videoUrl} />Your browser does not support embedded video.</video>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}>{paragraph}</p>)}</section>;
      if (section.type === "quote") return <section className="cms-builder-section cms-builder-quote" key={section.id} style={style}><blockquote>{section.body || section.title}</blockquote>{section.eyebrow && <p>{section.eyebrow}</p>}</section>;
      if (section.type === "image") return <section className="cms-builder-section cms-builder-image" key={section.id} style={style}>{section.image && <div role="img" aria-label={section.eyebrow || section.title || "Page image"} style={{ backgroundImage: `url("${section.image}")` }} />}{section.title && <h2>{section.title}</h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}>{paragraph}</p>)}</section>;
      if (section.type === "faq") return <section className="cms-builder-section cms-builder-faq" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow || "Questions"}</p>{section.title && <h2>{section.title}</h2>}<div>{(section.items ?? []).map((item, index) => <details key={`${section.id}-${index}`}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</div></section>;
      if (section.type === "callout") return <section className="cms-builder-section cms-builder-callout" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow}</p><h2>{section.title}</h2>{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}>{paragraph}</p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-pill" href={safeCmsHref(section.linkUrl ?? "")}>{section.linkLabel}<span aria-hidden="true">↗</span></Link>}</section>;
      return <section className="cms-builder-section cms-builder-copy" key={section.id} style={style}><p className="reference-kicker">{section.eyebrow}</p>{section.title && <h2>{section.title}</h2>}{paragraphs(section.body).map((paragraph, index) => <p key={`${section.id}-${index}`}>{paragraph}</p>)}{section.linkLabel && safeCmsHref(section.linkUrl ?? "") && <Link className="reference-text-link" href={safeCmsHref(section.linkUrl ?? "")}>{section.linkLabel}<span aria-hidden="true">↗</span></Link>}</section>;
    })}
  </div>;
}