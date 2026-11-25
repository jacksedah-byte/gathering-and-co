import Link from "next/link";
import PageFrame from "../page-frame";
import { getSections, paragraphs, section } from "../site-sections";
import { getCollection, pageMetadata, str, fileHref } from "../cms-data";
import { formatDate, Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("press", { title: "Press | The Gathering & Co.", description: "Press releases, coverage and media resources for The Gathering & Co." });
}

export default async function PressPage() {
  const press = await getCollection("press");
  const downloads = await getCollection("downloads");
  const about = section(await getSections(), "company-description");
  const mediaKits = downloads.items.filter((item) => str(item.data.category) === "Media kit");
  const releases = press.items.filter((item) => str(item.data.kind) === "Press release");
  const coverage = press.items.filter((item) => str(item.data.kind) === "Coverage");
  return <PageFrame pageKey="press" section="Press" title={<>News from<br />the <em>gathering.</em></>} description="Press releases, coverage and resources for journalists." hideVisuals>
    <div className="cms-press-layout">
      <div>
        <section className="cms-list-section press-about"><div className="cms-section-heading"><p className="eyebrow"><Md text={about.eyebrow} /></p></div>
          <p className="route-large-copy"><Md text={about.intro} /></p>{paragraphs(about.body).map((text) => <p key={text}><Md text={text} /></p>)}
        </section>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Press releases</p></div>
          {releases.length ? <ul className="cms-press-list">{releases.map((item) => <li key={item.id}><span className="cms-muted">{formatDate(item.data.date)}</span><Link href={`/press/${item.slug}`}><h3><Md text={item.title} /></h3></Link><p><Md text={str(item.data.excerpt)} /></p></li>)}</ul> : <p className="cms-muted">Our announcements will be published here. To receive them directly, email hello@thegatheringandco.online.</p>}
        </section>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Coverage</p></div>
          {coverage.length ? <ul className="cms-press-list">{coverage.map((item) => <li key={item.id}><span className="cms-muted">{[str(item.data.outlet), formatDate(item.data.date)].filter(Boolean).join(" · ")}</span>{str(item.data.url) ? <a href={str(item.data.url)} target="_blank" rel="noopener noreferrer"><h3><Md text={item.title} /></h3></a> : <Link href={`/press/${item.slug}`}><h3><Md text={item.title} /></h3></Link>}<p><Md text={str(item.data.excerpt)} /></p></li>)}</ul> : <p className="cms-muted">Articles and interviews featuring our work will be listed here.</p>}
        </section>
      </div>
      <aside className="cms-event-aside"><div className="cms-register-card"><p className="eyebrow">For journalists</p><p>For interviews, comment, images or event accreditation, email <a href="mailto:hello@thegatheringandco.online?subject=Press%20enquiry">hello@thegatheringandco.online</a>. We aim to reply within one working day.</p><Link className="button button-dark" href="/media-kit">Open the media kit</Link>{mediaKits.map((kit) => { const href = typeof kit.data.file === "string" && kit.data.file.startsWith("convex-media:") ? `/resources/download/${kit.id}` : fileHref(downloads.media, kit.data.file); return href ? <a key={kit.id} className="text-link" href={href}><Md text={kit.title} /></a> : null; })}</div></aside>
    </div>
  </PageFrame>;
}
