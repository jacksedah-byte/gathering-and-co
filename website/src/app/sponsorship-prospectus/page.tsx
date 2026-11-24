import type { Metadata } from "next";
import DocShell, { DocSection } from "../doc-shell";
import { RichText, Md } from "../cms-render";
import { contactEmails, getCollection, getSiteConfig, str, strings } from "../cms-data";
import { getSections, section } from "../site-sections";

export const metadata: Metadata = {
  title: "Sponsorship Prospectus | The Gathering & Co.",
  description: "Partnership and sponsorship packages, our audiences, platforms and how partnerships work. Always up to date; save it as a PDF.",
};

export default async function SponsorshipProspectusPage() {
  const [packages, platforms, site, sections] = await Promise.all([getCollection("packages"), getCollection("platforms"), getSiteConfig(), getSections()]);
  const why = section(sections, "partnerships-why");
  const steps = section(sections, "partnerships-steps");
  const types = section(sections, "partnerships-types");
  const record = section(sections, "track-record");
  const { partnerships } = contactEmails(site);
  return <DocShell kicker="Sponsorship prospectus" title={<>Better together, <em>by design.</em></>} lead={types.intro} footer="The Gathering & Co. · Sponsorship prospectus">
    <DocSection kicker={why.eyebrow} title={<><Md text={why.heading} /> <Md text={why.headingAccent} /></>}><RichText text={why.body} /></DocSection>
    {!record.hidden && record.items.length > 0 && <DocSection kicker={record.eyebrow} title={record.heading}>
      <div className="doc-grid doc-grid-4">{record.items.map((item) => <div className="doc-card doc-stat" key={item.title}><b><Md text={item.label} /></b><span><Md text={item.title} /></span></div>)}</div>
    </DocSection>}
    {packages.items.length > 0 && <DocSection kicker="Packages" title="Ways to be part of it">
      <div className="doc-grid">{packages.items.map((item) => <div className={`doc-card${item.data.highlighted === true ? " doc-card-navy" : ""}`} key={item.id}><h3><Md text={item.title} /></h3><p className="doc-price">{str(item.data.price) || "On request"}</p><p><Md text={str(item.data.summary)} /></p><ul>{strings(item.data.benefits).map((benefit) => <li key={benefit}><Md text={benefit} /></li>)}</ul></div>)}</div>
    </DocSection>}
    {types.items.length > 0 && <DocSection kicker="Partnership types" title="How organisations work with us">
      <div className="doc-grid doc-grid-3">{types.items.map((item, index) => <div className="doc-card" key={item.title}><span className="doc-num">{String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3></div>)}</div>
    </DocSection>}
    {platforms.items.length > 0 && <DocSection kicker="Our platforms" title="Original gatherings to partner on">
      <div className="doc-grid doc-grid-3">{platforms.items.map((item) => <div className="doc-card" key={item.id}><span className="doc-num"><Md text={str(item.data.state)} /></span><h3><Md text={item.title} /></h3><p><Md text={str(item.data.description)} /></p></div>)}</div>
    </DocSection>}
    <DocSection kicker={steps.eyebrow} title={<><Md text={steps.heading} /> <Md text={steps.headingAccent} /></>}>
      <div className="doc-grid doc-grid-4">{steps.items.map((item, index) => <div className="doc-card" key={item.title}><span className="doc-num">{String(index + 1).padStart(2, "0")}</span><h3><Md text={item.title} /></h3><p><Md text={item.text} /></p></div>)}</div>
    </DocSection>
    <DocSection>
      <div className="doc-card doc-card-navy"><h3>Talk to us about partnering</h3><p>Loraine (LoLo) Sagini, Head of Partnerships &amp; Sponsorships · <Md text={partnerships} /> · thegatheringandco.online/partnerships</p></div>
    </DocSection>
  </DocShell>;
}
