import Link from "next/link";
import { StatsBand, TextBlock, TRACK_RECORD } from "../content-blocks";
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
const process = [["01", "Discover", "We learn the objective, the audience, the context and what success looks like."], ["02", "Conceptualise", "We shape the idea, format, programme and experience around that purpose."], ["03", "Design", "We plan the environment, the guest journey and the creative direction."], ["04", "Coordinate", "We bring together people, partners, suppliers and operations into one plan."], ["05", "Produce", "We deliver on the day with a calm, experienced team and clear run of show."], ["06", "Extend", "We capture what happened, report back and help you build on it."]];

export default function OurStoryPage() {
  return <PageFrame pageKey="our-story" section="Our Story" variant="forest" title={<>Every gathering<br />begins with <em>a reason.</em></>} description="The right gathering can create something that did not exist before: a relationship, a new perspective, an opportunity or a conversation that moves something forward.">
    <section className="story-opening" data-motion="rise"><p className="route-large-copy">We believe there is a difference between organising an event and creating a meaningful gathering.</p><div className="story-opening-aside"><span>WHY WE EXIST</span><p>A meaningful gathering gives people a reason to be there, a reason to engage and something valuable to carry with them.</p></div></section>
    <TextBlock eyebrow="How we started" title={<>Built on years of<br /><em>bringing people together.</em></>}>
      <p>The Gathering &amp; Co. grew out of years of organising gatherings in Nairobi and beyond: international youth conferences, campus ideas events, cultural launches and institutional forums.</p>
      <p>Across all of them, one lesson kept repeating. The events people remember are not the biggest or the most expensive. They are the ones designed around a clear reason, with the right people in the room and attention paid to every detail of their experience.</p>
      <p>We founded the company to work that way on every project, for every client. Today we are a Nairobi-based team that plans, designs and delivers gatherings for institutions, companies and communities, and builds original platforms of our own.</p>
    </TextBlock>
    <StatsBand eyebrow="So far" title="What our gatherings have brought together." stats={TRACK_RECORD} />
    <section className="principle-section"><div className="route-section-heading"><p className="eyebrow">What we believe</p><h2>Five principles guide<br />the way we <em>gather.</em></h2></div><div className="principle-list">{principles.map(([number, title, copy]) => <article className="principle-row" key={number} data-motion="rise"><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="process-section"><div className="route-section-heading"><p className="eyebrow">From an idea to an experience</p><h2>How we work</h2></div><div className="process-list">{process.map(([number, title, copy]) => <article className="process-row" key={number}><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="story-ambition"><p className="eyebrow">Our ambition</p><h2>Building more than<br />a collection of <em>events.</em></h2><p>We want to be the partner organisations in Kenya and across Africa call first when a gathering really matters, and to build platforms people return to year after year: The Gathering Summit, FuckUp Nights Nairobi and TEDx Countdown among them. Good design, reliable delivery, strong relationships and original ideas, working together.</p><Link className="text-link" href="/our-team">Meet the people behind it <span aria-hidden="true">↗</span></Link></section>
  </PageFrame>;
}
