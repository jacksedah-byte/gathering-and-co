import type { Metadata } from "next";
import DocShell, { DocSection } from "../doc-shell";
import { contactEmails, getCollection, getSiteConfig, str, strings } from "../cms-data";
import { getSections, paragraphs, section } from "../site-sections";
import { Md } from "../cms-render";

export const metadata: Metadata = {
  title: "Capability Statement | The Gathering & Co.",
  description: "Who we are, our services, track record, how we work and our leadership team. Always up to date; save it as a PDF.",
};

export default async function CapabilityStatementPage() {
  const [services, experiences, team, site, sections] = await Promise.all([getCollection("services"), getCollection("experiences"), getCollection("team"), getSiteConfig(), getSections()]);
  const about = section(sections, "company-description");
  const record = section(sections, "track-record");
  const process = section(sections, "process");
  const principles = section(sections, "principles");
  const leaders = team.items.filter((person) => (str(person.data.group) || "Leadership") === "Leadership");
  const { general, partnerships } = contactEmails(site);
  return <DocShell kicker="Capability statement" title={<>Good things happen when <em>people come together.</em></>} lead={about.intro} footer="The Gathering & Co. · Capability statement">
    <DocSection kicker="Who we are" title="An event strategy and experiences company">
      {paragraphs(about.body).map((text) => <p key={text}><Md text={text} /></p>)}
      <dl className="doc-facts">
        <dt>Based in</dt><dd><Md text={site?.location || "Nairobi, Kenya"} /></dd>
        <dt>Works with</dt><dd>Institutions, companies, organisations and communities</dd>
        <dt>Contact</dt><dd>{general}{site?.phone ? ` · ${site.phone}` : ""}</dd>
      </dl>
    </DocSection>
    <DocSection kicker="Core services" title="What we do">
      <div className="doc-grid">{services.items.map((item, index) => <div className="doc-card" key={item.id}><span className="doc-num">{String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={str(item.data.lead)} /></p></div>)}{services.items.length % 2 === 1 && <div className="doc-card doc-card-navy"><span className="doc-num">One team</span><h3>From first idea to final report</h3><p>Book one service or the whole journey, delivered by one team.</p></div>}</div>
    </DocSection>
    {!record.hidden && record.items.length > 0 && <DocSection kicker={record.eyebrow} title={record.heading}>
      <div className="doc-grid doc-grid-4">{record.items.map((item) => <div className="doc-card doc-stat" key={item.title}><b><Md text={item.label} /></b><span><Md text={item.title} /></span></div>)}</div>
    </DocSection>}
    <DocSection kicker="Selected work" title="Gatherings we have delivered">
      <div className="doc-grid">{experiences.items.map((item) => <div className="doc-card" key={item.id}><h3><Md text={item.title} /></h3><p><Md text={str(item.data.role)} /></p>{strings(item.data.verifiedOutcomes).length > 0 && <p><b>{strings(item.data.verifiedOutcomes).join(" · ")}</b></p>}</div>)}</div>
    </DocSection>
    <DocSection kicker={process.eyebrow} title={process.heading}>
      <div className="doc-grid doc-grid-3">{process.items.map((item, index) => <div className="doc-card" key={item.title}><span className="doc-num">{String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></div>)}</div>
    </DocSection>
    <DocSection kicker={principles.eyebrow} title="Our principles">
      <ul>{principles.items.map((item) => <li key={item.title}><b><Md text={item.title} />.</b> <Md text={item.text} /></li>)}</ul>
    </DocSection>
    <DocSection kicker="Leadership" title="The people behind it">
      <div className="doc-grid doc-grid-3">{leaders.map((person) => <div className="doc-card" key={person.id}><h3><Md text={person.title} /></h3><p className="doc-price"><Md text={str(person.data.role)} /></p><p><Md text={str(person.data.shortBio)} /></p></div>)}</div>
    </DocSection>
    <DocSection>
      <div className="doc-card doc-card-navy"><h3>Start a conversation</h3><p>Projects: <Md text={general} /> · Partnerships: <Md text={partnerships} /> · thegatheringandco.online/start-a-project</p></div>
    </DocSection>
  </DocShell>;
}
