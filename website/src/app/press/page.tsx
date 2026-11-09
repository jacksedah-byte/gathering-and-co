import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { formatDate } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("press", { title: "Press | The Gathering & Co.", description: "Press releases, coverage and media resources for The Gathering & Co." });
}

export default async function PressPage() {
  const press = await getCollection("press");
  const downloads = await getCollection("downloads");
  const mediaKits = downloads.items.filter((item) => str(item.data.category) === "Media kit");
  const releases = press.items.filter((item) => str(item.data.kind) === "Press release");
  const coverage = press.items.filter((item) => str(item.data.kind) === "Coverage");
  return <PageFrame pageKey="press" section="Press" title={<>News from<br />the <em>gathering.</em></>} description="Press releases, coverage and resources for journalists." hideVisuals>
    <div className="cms-press-layout">
      <div>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Press releases</p></div>
          {releases.length ? <ul className="cms-press-list">{releases.map((item) => <li key={item.id}><span className="cms-muted">{formatDate(item.data.date)}</span><Link href={`/press/${item.slug}`}><h3>{item.title}</h3></Link><p>{str(item.data.excerpt)}</p></li>)}</ul> : <p className="cms-muted">No press releases yet.</p>}
        </section>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Coverage</p></div>
          {coverage.length ? <ul className="cms-press-list">{coverage.map((item) => <li key={item.id}><span className="cms-muted">{[str(item.data.outlet), formatDate(item.data.date)].filter(Boolean).join(" · ")}</span>{str(item.data.url) ? <a href={str(item.data.url)} target="_blank" rel="noopener noreferrer"><h3>{item.title} <span aria-hidden="true">↗</span></h3></a> : <Link href={`/press/${item.slug}`}><h3>{item.title}</h3></Link>}<p>{str(item.data.excerpt)}</p></li>)}</ul> : <p className="cms-muted">Coverage will be listed here.</p>}
        </section>
      </div>
      <aside className="cms-event-aside"><div className="cms-register-card"><p className="eyebrow">For journalists</p><p>For interviews, comment or images, get in touch and we&apos;ll respond as soon as we can.</p><Link className="button button-dark" href="/contact">Media enquiries <span aria-hidden="true">↗</span></Link>{mediaKits.map((kit) => <a key={kit.id} className="text-link" href={`/resources/download/${kit.id}`}>{kit.title} <span aria-hidden="true">↓</span></a>)}</div></aside>
    </div>
  </PageFrame>;
}
