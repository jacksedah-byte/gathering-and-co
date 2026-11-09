import Link from "next/link";
import PageFrame from "../page-frame";
import { pageMetadata } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("our-story", { title: "Our Story | The Gathering & Co.", description: "Every gathering begins with a reason. The story and principles behind The Gathering & Co." });
}

const principles = [
  ["01", "Purpose before production", "Every successful gathering begins with understanding what it needs to achieve."],
  ["02", "People make the experience", "The venue and programme matter, but the people in the room give a gathering its meaning."],
  ["03", "The details matter", "Good experiences are built through planning and attention to the things people notice and the things they do not."],
  ["04", "Different perspectives make better conversations", "The most valuable gatherings make room for different experiences, ideas and viewpoints."],
  ["05", "A gathering should leave something behind", "Its value should extend beyond the day through relationships, learning and continued engagement."],
];
const process = [["01", "Discover", "Objective, audience, context, outcomes."], ["02", "Conceptualise", "Idea, format, experience, programme."], ["03", "Design", "Environment, journey, creative direction."], ["04", "Coordinate", "People, partners, suppliers, operations."], ["05", "Produce", "Careful, considered delivery."], ["06", "Extend", "Learning, relationships, what comes next."]];

export default function OurStoryPage() {
  return <PageFrame pageKey="our-story" section="Our Story" variant="forest" title={<>Every gathering<br />begins with <em>a reason.</em></>} description="The right gathering can create something that did not exist before: a relationship, a new perspective, an opportunity or a conversation that moves something forward.">
    <section className="story-opening" data-motion="rise"><p className="route-large-copy">We believe there is a difference between organising an event and creating a meaningful gathering.</p><div className="story-opening-aside"><span>WHY WE EXIST</span><p>A meaningful gathering gives people a reason to be there, a reason to engage and something valuable to carry with them.</p></div></section>
    <section className="principle-section"><div className="route-section-heading"><p className="eyebrow">What we believe</p><h2>Five principles guide<br />the way we <em>gather.</em></h2></div><div className="principle-list">{principles.map(([number, title, copy]) => <article className="principle-row" key={number} data-motion="rise"><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="process-section"><div className="route-section-heading"><p className="eyebrow">From an idea to an experience</p><h2>How we work</h2></div><div className="process-list">{process.map(([number, title, copy]) => <article className="process-row" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="story-ambition"><p className="eyebrow">Our ambition</p><h2>Building more than<br />a collection of <em>events.</em></h2><p>We want to create experiences people value and platforms people return to: thoughtful event design, reliable delivery, strong relationships and original ideas working together.</p><Link className="text-link" href="/our-team">Meet the people behind it <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
