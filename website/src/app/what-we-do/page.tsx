import Link from "next/link";
import { InfoGrid, StatsBand, TRACK_RECORD } from "../content-blocks";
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
  return <PageFrame pageKey="what-we-do" section="What We Do" variant="terracotta" title={<>From a clear purpose<br />to an <em>event people remember.</em></>} description="Strategy, conferences, production, brand experiences, partnerships and communications, delivered by one team in Nairobi.">
    <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy">We are not here to make an event happen for its own sake. We want to understand what needs to happen because people came together, and then make it happen well.</p><div><h2>Purpose before production.</h2><p>Every project begins with the objective, the people who need to be in the room and what they should leave with. From there we design the concept and programme, bring in the right partners and suppliers, and run the event so that every detail serves that purpose.</p><p>You can bring us in for strategy alone, for delivery alone, or for the whole journey from first idea to final report.</p><Link className="text-link" href="/start-a-project">Talk through a project <span aria-hidden="true">↗</span></Link></div></section>
    <section className="capability-list"><div className="route-section-heading"><p className="eyebrow">{count} services · one team</p><h2>How we can help</h2></div>{services.items.map((service, index) => <Link className="capability-row" key={service.slug} href={`/what-we-do/${service.slug}`} data-motion="rise"><span className="capability-index">{String(index + 1).padStart(2, "0")}</span><div><h3>{service.title}</h3><p className="capability-lead">{str(service.data.promise)}</p><p className="capability-tags">{str(service.data.work)}</p></div><span className="capability-arrow" aria-hidden="true">↗</span></Link>)}</section>
    <Testimonials items={testimonials.items.filter((item) => item.data.featured === true).slice(0, 3)} bundle={testimonials} heading="What people say" />
    <InfoGrid eyebrow="Who we work with" title={<>Built for organisations<br />that <em>bring people together.</em></>} intro="We work with clients who need their gatherings to achieve something specific, and who want a partner that cares about the outcome as much as the event." items={[
      { icon: "building", title: "Institutions and government", text: "Policy dialogues, stakeholder consultations, launches and forums, delivered with the protocol and care senior audiences expect." },
      { icon: "globe", title: "Development partners and NGOs", text: "Conferences, convenings and workshops that bring communities, experts and decision-makers into the same conversation." },
      { icon: "megaphone", title: "Companies and brands", text: "Product launches, activations, client events and staff experiences that reflect your brand and leave a lasting impression." },
      { icon: "bulb", title: "Universities and youth organisations", text: "Campus events, ideas festivals and youth conferences that give young people a real platform." },
      { icon: "users", title: "Associations and networks", text: "Annual conferences, member events and summits that keep a community connected and growing." },
      { icon: "spark", title: "Creative and cultural organisations", text: "Book launches, showcases and cultural gatherings that celebrate work and the people behind it." },
    ]} />
    <InfoGrid tone="navy" eyebrow="Why The Gathering & Co." title={<>Why clients<br /><em>choose us.</em></>} columns={2} items={[
      { icon: "target", title: "We start with your purpose", text: "Before we talk venues or suppliers, we make sure everyone agrees on what the gathering must achieve. It shapes every decision that follows." },
      { icon: "users", title: "One team, end to end", text: "Strategy, programme, production, partnerships and communications work together instead of being passed between agencies." },
      { icon: "clipboard", title: "Calm, reliable delivery", text: "Detailed production plans, clear run sheets and an experienced team on the day mean fewer surprises and faster solutions." },
      { icon: "handshake", title: "Partnerships that pay off", text: "A dedicated Head of Partnerships & Sponsorships helps bring the right sponsors and partners on board and keeps them happy." },
    ]} />
    <StatsBand eyebrow="Our track record" title="Gatherings that brought people together." stats={TRACK_RECORD} note={<>Including the Generation Mental Health Conference, TEDxRiaraUniversity, the Gor Mahia Book Launch and the Africa Childcare Forum 2026. <Link href="/experiences">See our work</Link>.</>} />
    <section className="route-banner"><p className="eyebrow">The way we work</p><h2>Discover. Conceptualise. Design.<br />Coordinate. Produce. <em>Extend.</em></h2><p>We understand the objective, shape the concept, design the experience, coordinate people and suppliers, deliver with care and carry the results forward.</p><Link className="button button-light" href="/start-a-project">Start a project <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
