import Link from "next/link";
import { SectionBanner, SectionGrid, SectionStats } from "../content-blocks";
import { getSections, paragraphs, section, SectionButton } from "../site-sections";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { Testimonials } from "../entry-views";
import { Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("what-we-do", { title: "What We Do | The Gathering & Co.", description: "Event strategy, production, communications and partnerships: we coordinate the people and details that bring meaningful gatherings to life." });
}


export default async function WhatWeDoPage() {
  const [services, testimonials, sections] = await Promise.all([getCollection("services"), getCollection("testimonials"), getSections()]);
  const intro = section(sections, "what-we-do-intro");
  const count = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][services.items.length] ?? String(services.items.length);
  return <PageFrame pageKey="what-we-do" section="What We Do" variant="terracotta" title={<>From a clear purpose<br />to an <em>event people remember.</em></>} description="Strategy, conferences, production, brand experiences, partnerships and communications, delivered by one team in Nairobi.">
    {!intro.hidden && <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy"><Md text={intro.intro} /></p><div>{intro.heading && <h2><Md text={intro.heading} /></h2>}{paragraphs(intro.body).map((text) => <p key={text}><Md text={text} /></p>)}<SectionButton s={intro} className="text-link" /></div></section>}
    <section className="capability-list"><div className="route-section-heading"><p className="eyebrow">{count} services · one team</p><h2>How we can help</h2></div>{services.items.map((service, index) => <Link className="capability-row" key={service.slug} href={`/what-we-do/${service.slug}`} data-motion="rise"><span className="capability-index">{String(index + 1).padStart(2, "0")}</span><div><h3><Md text={service.title} /></h3><p className="capability-lead"><Md text={str(service.data.promise)} /></p><p className="capability-tags"><Md text={str(service.data.work)} /></p></div><span className="capability-arrow row-button" aria-hidden="true">Explore</span></Link>)}</section>
    <Testimonials items={testimonials.items.filter((item) => item.data.featured === true).slice(0, 3)} bundle={testimonials} heading="What people say" />
    <SectionGrid s={section(sections, "what-we-do-clients")} />
    <SectionGrid s={section(sections, "what-we-do-why")} tone="navy" columns={2} />
    <SectionStats s={section(sections, "track-record")} note={<>{section(sections, "track-record").intro} <Link href="/experiences">See our work</Link>.</>} />
    <SectionBanner s={section(sections, "what-we-do-approach")} />
  </PageFrame>;
}
