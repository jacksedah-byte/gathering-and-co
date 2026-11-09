import Link from "next/link";
import PageFrame from "../page-frame";

export const metadata = { title: "What We Do | The Gathering & Co.", description: "Event strategy, production, communications and partnerships: we coordinate the people and details that bring meaningful gatherings to life." };

const services = [
  { slug: "event-strategy", name: "Event Strategy & Concept Development", lead: "Find the reason before choosing the room.", work: "Concept development · positioning · audience · format · programme architecture · creative direction" },
  { slug: "conferences-and-convenings", name: "Conferences & Convenings", lead: "Create space for ideas, institutions and people to meet.", work: "Conferences · summits · policy dialogues · roundtables · consultations · workshops" },
  { slug: "event-management-and-production", name: "Event Management & Production", lead: "Coordinate the many details behind a thoughtful experience.", work: "Planning · venue and suppliers · speakers · production coordination · event-day operations" },
  { slug: "brand-experiences", name: "Brand Experiences & Activations", lead: "Make a meaningful connection between organisations and people.", work: "Launches · activations · corporate experiences · creative showcases · public engagement" },
  { slug: "partnerships-and-community", name: "Partnerships & Community Engagement", lead: "Bring the right partners and communities into the conversation.", work: "Sponsorship · institutional engagement · community relationships · collaboration" },
  { slug: "event-communications", name: "Event Communications & Content", lead: "Carry the story before, during and after the gathering.", work: "Communications planning · campaigns · content coordination · documentation · reporting" },
];

export default function WhatWeDoPage() {
  return <PageFrame pageKey="what-we-do" section="What We Do" variant="terracotta" title={<>From a clear purpose<br />to a <em>considered experience.</em></>} description="We develop event concepts and coordinate the people, partnerships and production that bring meaningful gatherings to life.">
    <section className="route-intro-grid" data-motion="rise"><p className="route-large-copy">We are not here to make an event happen for its own sake. We want to understand what needs to happen because people came together.</p><div><h2>Purpose before production.</h2><p>Every engagement begins with the objective, the people who need to be in the room and the change or experience the gathering should support.</p><Link className="text-link" href="/start-a-project">Talk through a project <span aria-hidden="true">↗</span></Link></div></section>
    <section className="capability-list"><div className="route-section-heading"><p className="eyebrow">Six capabilities · one intentional approach</p><h2>How we can help</h2></div>{services.map((service, index) => <Link className="capability-row" key={service.slug} href={`/what-we-do/${service.slug}`} data-motion="rise"><span className="capability-index">0{index + 1}</span><div><h3>{service.name}</h3><p className="capability-lead">{service.lead}</p><p className="capability-tags">{service.work}</p></div><span className="capability-arrow" aria-hidden="true">↗</span></Link>)}</section>
    <section className="route-banner"><p className="eyebrow">The way we work</p><h2>Discover. Conceptualise. Design.<br />Coordinate. Produce. <em>Extend.</em></h2><p>Details vary with the project. Purpose and care carry through all six stages.</p></section>
  </PageFrame>;
}
