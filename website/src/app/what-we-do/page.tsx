import Link from "next/link";
import PageFrame from "../page-frame";
import { getCollection, pageMetadata, str } from "../cms-data";
import { Testimonials } from "../entry-views";

export function generateMetadata() {
  return pageMetadata("what-we-do", { title: "What We Do | The Gathering & Co.", description: "Event strategy, production, communications and partnerships: we coordinate the people and details that bring meaningful gatherings to life." });
}


export default async function WhatWeDoPage() {
  const services = await getCollection("services");
  const testimonials = await getCollection("testimonials");
  const count = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][services.items.length] ?? String(services.items.length);
  return <PageFrame pageKey="what-we-do" section="What We Do" variant="terracotta" title={<>From a clear purpose<br />to a <em>considered experience.</em></>} description="We develop event concepts and coordinate the people, partnerships and production that bring meaningful gatherings to life.">
    <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy">We are not here to make an event happen for its own sake. We want to understand what needs to happen because people came together.</p><div><h2>Purpose before production.</h2><p>Every engagement begins with the objective, the people who need to be in the room and the change or experience the gathering should support.</p><Link className="text-link" href="/start-a-project">Talk through a project <span aria-hidden="true">↗</span></Link></div></section>
    <section className="capability-list"><div className="route-section-heading"><p className="eyebrow">{count} capabilities · one intentional approach</p><h2>How we can help</h2></div>{services.items.map((service, index) => <Link className="capability-row" key={service.slug} href={`/what-we-do/${service.slug}`} data-motion="rise"><span className="capability-index">{String(index + 1).padStart(2, "0")}</span><div><h3>{service.title}</h3><p className="capability-lead">{str(service.data.promise)}</p><p className="capability-tags">{str(service.data.work)}</p></div><span className="capability-arrow" aria-hidden="true">↗</span></Link>)}</section>
    <Testimonials items={testimonials.items.filter((item) => item.data.featured === true).slice(0, 3)} bundle={testimonials} heading="What people say" />
    <section className="route-banner"><p className="eyebrow">The way we work</p><h2>Discover. Conceptualise. Design.<br />Coordinate. Produce. <em>Extend.</em></h2><p>Details vary with the project. Purpose and care carry through all six stages.</p></section>
  </PageFrame>;
}
