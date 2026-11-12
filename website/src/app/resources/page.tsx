import PageFrame from "../page-frame";
import { fileHref, getCollection, pageMetadata, str } from "../cms-data";
import Link from "next/link";
import { CmsImage, formatBytes } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("resources", { title: "Downloads | The Gathering & Co.", description: "Capability statements, partnership prospectuses, media kits and reports from The Gathering & Co." });
}

function fileLabel(mimeType?: string) {
  if (!mimeType) return "File";
  if (mimeType.includes("pdf")) return "PDF";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "Slides";
  if (mimeType.includes("sheet") || mimeType.includes("excel")) return "Spreadsheet";
  if (mimeType.includes("word")) return "Document";
  if (mimeType.includes("zip")) return "ZIP";
  return "File";
}

export default async function ResourcesPage() {
  const downloads = await getCollection("downloads");
  const categories = [...new Set(downloads.items.map((item) => str(item.data.category)))];
  return <PageFrame pageKey="resources" section="Downloads" title={<>Take the<br /><em>detail with you.</em></>} description="Capability statements, partnership prospectuses, media kits and reports." hideVisuals>
    {categories.map((category) => <section className="cms-list-section" key={category}>
      <div className="cms-section-heading"><p className="eyebrow">{category}</p></div>
      <div className="cms-download-list">{downloads.items.filter((item) => str(item.data.category) === category).map((item) => {
        const media = typeof item.data.file === "string" ? downloads.media[item.data.file] : undefined;
        const external = media ? undefined : fileHref(downloads.media, item.data.file);
        const href = media ? `/resources/download/${item.id}` : external;
        const live = Boolean(external && external.startsWith("/") && !/\.(pdf|zip)$/i.test(external));
        const label = media ? fileLabel(media.mimeType) : live ? "Always up to date · save as PDF" : external?.toLowerCase().endsWith(".zip") ? "ZIP" : "PDF";
        return <article className="cms-download" key={item.id}>
          {item.data.coverImage ? <CmsImage className="cms-download-image" media={downloads.media} reference={item.data.coverImage} alt="" /> : <span className="cms-download-icon" aria-hidden="true">⇩</span>}
          <div><h3>{item.title}</h3>{str(item.data.description) && <p>{str(item.data.description)}</p>}<p className="cms-muted">{[label, formatBytes(media?.size)].filter(Boolean).join(" · ")}</p></div>
          {href && live ? <Link className="button button-dark" href={href}>Open <span aria-hidden="true">↗</span></Link> : null}{href && !live ? <a className="button button-dark" href={href} download={!href.endsWith(".pdf") || undefined} target={href.endsWith(".pdf") ? "_blank" : undefined} rel="noopener noreferrer">{href.endsWith(".pdf") ? "Open" : "Download"} <span aria-hidden="true">{href.endsWith(".pdf") ? "↗" : "↓"}</span></a> : null}{!href && <span className="cms-muted">File coming soon</span>}
        </article>;
      })}</div>
    </section>)}
    <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">For press</p></div>
      <div className="cms-download-list">
        <article className="cms-download">
          <span className="cms-download-icon" aria-hidden="true">✦</span>
          <div><h3>Media kit</h3><p>Logos, a short company description, our leadership team and press contacts.</p><p className="cms-muted">Web page</p></div>
          <Link className="button button-dark" href="/media-kit">Open <span aria-hidden="true">↗</span></Link>
        </article>
      </div>
    </section>
  </PageFrame>;
}
