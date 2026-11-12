import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str, fileHref } from "../cms-data";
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
        <section className="cms-list-section press-about"><div className="cms-section-heading"><p className="eyebrow">About The Gathering &amp; Co.</p></div>
          <p className="route-large-copy">The Gathering &amp; Co. is an event strategy and experiences company based in Nairobi, Kenya. It creates and delivers conferences, convenings, brand experiences and community gatherings that bring people, ideas and opportunities into the same room.</p>
          <p>The company works with institutions, companies and communities from the first idea to the event day and what follows, across event strategy, conferences and convenings, event production, brand experiences, partnerships and event communications. Its gatherings have brought together more than 600 attendees from over 25 countries. It is led by founder and chief executive Jack Sedah Jr., director of operations and event production Marvin Dennis Omondi Oyoo, and head of partnerships and sponsorships Loraine (LoLo) Sagini.</p>
        </section>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Press releases</p></div>
          {releases.length ? <ul className="cms-press-list">{releases.map((item) => <li key={item.id}><span className="cms-muted">{formatDate(item.data.date)}</span><Link href={`/press/${item.slug}`}><h3>{item.title}</h3></Link><p>{str(item.data.excerpt)}</p></li>)}</ul> : <p className="cms-muted">Our announcements will be published here. To receive them directly, email info@thegatheringandco.online.</p>}
        </section>
        <section className="cms-list-section"><div className="cms-section-heading"><p className="eyebrow">Coverage</p></div>
          {coverage.length ? <ul className="cms-press-list">{coverage.map((item) => <li key={item.id}><span className="cms-muted">{[str(item.data.outlet), formatDate(item.data.date)].filter(Boolean).join(" · ")}</span>{str(item.data.url) ? <a href={str(item.data.url)} target="_blank" rel="noopener noreferrer"><h3>{item.title} <span aria-hidden="true">↗</span></h3></a> : <Link href={`/press/${item.slug}`}><h3>{item.title}</h3></Link>}<p>{str(item.data.excerpt)}</p></li>)}</ul> : <p className="cms-muted">Articles and interviews featuring our work will be listed here.</p>}
        </section>
      </div>
      <aside className="cms-event-aside"><div className="cms-register-card"><p className="eyebrow">For journalists</p><p>For interviews, comment, images or event accreditation, email <a href="mailto:info@thegatheringandco.online?subject=Press%20enquiry">info@thegatheringandco.online</a>. We aim to reply within one working day.</p><Link className="button button-dark" href="/media-kit">Open the media kit <span aria-hidden="true">↗</span></Link>{mediaKits.map((kit) => { const href = typeof kit.data.file === "string" && kit.data.file.startsWith("convex-media:") ? `/resources/download/${kit.id}` : fileHref(downloads.media, kit.data.file); return href ? <a key={kit.id} className="text-link" href={href}>{kit.title} <span aria-hidden="true">↓</span></a> : null; })}</div></aside>
    </div>
  </PageFrame>;
}
