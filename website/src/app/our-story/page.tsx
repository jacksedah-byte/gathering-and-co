import { SectionStats, SectionText } from "../content-blocks";
import { getSections, paragraphs, section, SectionButton, SectionHeading } from "../site-sections";
import PageFrame from "../page-frame";
import { pageMetadata } from "../cms-data";
import { Md } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("our-story", { title: "Our Story | The Gathering & Co.", description: "Every gathering begins with a reason. The story and principles behind The Gathering & Co." });
}

export default async function OurStoryPage() {
  const sections = await getSections();
  const opening = section(sections, "our-story-opening");
  const principles = section(sections, "principles");
  const process = section(sections, "process");
  const ambition = section(sections, "our-story-ambition");
  return <PageFrame pageKey="our-story" section="Our Story" variant="forest" title={<>Every gathering<br />begins with <em>a reason.</em></>} description="The right gathering can create something that did not exist before: a relationship, a new perspective, an opportunity or a conversation that moves something forward.">
    {!opening.hidden && <section className="story-opening" data-motion="rise"><p className="route-large-copy"><Md text={opening.intro} /></p><div className="story-opening-aside"><span><Md text={opening.eyebrow.toUpperCase()} /></span>{paragraphs(opening.body).map((text) => <p key={text}><Md text={text} /></p>)}</div></section>}
    <SectionText s={section(sections, "our-story-started")} />
    <SectionStats s={section(sections, "track-record")} />
    {!principles.hidden && <section className="principle-section"><div className="route-section-heading"><p className="eyebrow"><Md text={principles.eyebrow} /></p><h2><SectionHeading s={principles} /></h2></div><div className="principle-list">{principles.items.map((item, index) => <article className="principle-row" key={item.title} data-motion="rise"><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></article>)}</div></section>}
    {!process.hidden && <section className="process-section"><div className="route-section-heading"><p className="eyebrow"><Md text={process.eyebrow} /></p><h2><SectionHeading s={process} /></h2></div><div className="process-list">{process.items.map((item, index) => <article className="process-row" key={item.title}><span>{item.label ?? String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></article>)}</div></section>}
    {!ambition.hidden && <section className="story-ambition"><p className="eyebrow"><Md text={ambition.eyebrow} /></p><h2><SectionHeading s={ambition} /></h2>{ambition.intro && <p><Md text={ambition.intro} /></p>}<SectionButton s={ambition} className="text-link" /></section>}
  </PageFrame>;
}
