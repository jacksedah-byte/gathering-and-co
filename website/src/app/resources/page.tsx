import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import Link from "next/link";
import { CmsImage, formatBytes } from "../cms-render";
import { BUILTIN_DOWNLOADS } from "../builtin-downloads";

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
    <section className="cms-list-section" aria-labelledby="company-documents">
      <div className="cms-section-heading"><p className="eyebrow" id="company-documents">Company documents</p></div>
      <div className="cms-download-list">
        {BUILTIN_DOWNLOADS.map((item) => <article className="cms-download" key={item.id} id={item.id}>
          <span className="cms-download-icon" aria-hidden="true">⇩</span>
          <div><h3>{item.title}</h3><p>{item.description}</p><p className="cms-muted">{item.format} · {item.pages} pages · {formatBytes(item.size)}</p></div>
          <a className="button button-dark" href={item.href} download>Download <span aria-hidden="true">↓</span></a>
        </article>)}
        <article className="cms-download">
          <span className="cms-download-icon" aria-hidden="true">✦</span>
          <div><h3>Media kit</h3><p>Logos, a short company description, founder details and press contacts, for journalists and event partners.</p><p className="cms-muted">Web page · logo files in SVG and PNG</p></div>
          <Link className="button button-dark" href="/media-kit">Open <span aria-hidden="true">↗</span></Link>
        </article>
      </div>
    </section>
    {downloads.items.length ? categories.map((category) => <section className="cms-list-section" key={category}>
      <div className="cms-section-heading"><p className="eyebrow">{category}</p></div>
      <div className="cms-download-list">{downloads.items.filter((item) => str(item.data.category) === category).map((item) => {
        const file = typeof item.data.file === "string" ? downloads.media[item.data.file] : undefined;
        return <article className="cms-download" key={item.id}>
          {item.data.coverImage ? <CmsImage className="cms-download-image" media={downloads.media} reference={item.data.coverImage} alt="" /> : <span className="cms-download-icon" aria-hidden="true">⇩</span>}
          <div><h3>{item.title}</h3>{str(item.data.description) && <p>{str(item.data.description)}</p>}<p className="cms-muted">{[fileLabel(file?.mimeType), formatBytes(file?.size)].filter(Boolean).join(" · ")}</p></div>
          {file ? <a className="button button-dark" href={`/resources/download/${item.id}`} download>Download <span aria-hidden="true">↓</span></a> : <span className="cms-muted">File coming soon</span>}
        </article>;
      })}</div>
    </section>) : null}
  </PageFrame>;
}
