import Link from "next/link";
import { InfoGrid, TextBlock } from "../content-blocks";
import PageFrame from "../page-frame";
import ContactForm from "../contact-form";
import { contactEmails, getCollection, getForm, getSiteConfig, pageMetadata, refList, str, strings } from "../cms-data";
import { Testimonials } from "../entry-views";

export function generateMetadata() {
  return pageMetadata("partnerships", { title: "Partnerships | The Gathering & Co.", description: "Explore strategic, sponsorship, institutional, media, community, venue and production partnerships." });
}

export default async function PartnershipsPage() {
  const [form, packages, testimonials, site] = await Promise.all([getForm("partnership"), getCollection("packages"), getCollection("testimonials"), getSiteConfig()]);
  const { partnerships } = contactEmails(site);
  return <PageFrame pageKey="partnerships" section="Partnerships" variant="forest" title={<>Better together,<br />by <em>design.</em></>} description="We welcome conversations with people and organisations who see value in bringing the right communities together.">
    {packages.items.length > 0 && <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Partnership packages</p><h2>Ways to be part of it</h2></div>
      <div className="cms-package-grid">{packages.items.map((item) => {
        const prospectus = refList(packages, item.data.prospectus)[0];
        return <article className={`cms-package${item.data.highlighted === true ? " cms-package-highlight" : ""}`} key={item.id}>
          {item.data.highlighted === true && <span className="cms-badge cms-badge-open">Most popular</span>}
          <h3>{item.title}</h3>
          <p className="cms-package-price">{str(item.data.price) || "On request"}</p>
          <p>{str(item.data.summary)}</p>
          <ul>{strings(item.data.benefits).map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
          <div className="cms-package-actions"><a className="button button-dark" href={`#partnership-form`}>{str(item.data.ctaLabel) || "Discuss this package"} <span aria-hidden="true">↗</span></a>{prospectus && <a className="text-link" href={`/resources/download/${prospectus.id}`}>Download the prospectus <span aria-hidden="true">↓</span></a>}</div>
        </article>;
      })}</div>
    </section>}
    <TextBlock eyebrow="Why partner with us" title={<>Partnerships built<br />around <em>your goals.</em></>}>
      <p>Our gatherings bring together leaders, institutions, innovators and communities in Nairobi and across the region. Partnering with us puts your organisation in the room with the people who matter to you, in a way that adds to their experience rather than interrupting it.</p>
      <p>We shape every partnership individually. Before anything is announced, we agree in writing what you will receive, from visibility and a role in the programme to hosted moments, content and a report on what your support made possible.</p>
      <p>Partnerships are led by Loraine (LoLo) Sagini, our Head of Partnerships &amp; Sponsorships, so you have one point of contact from the first conversation to the final report.</p>
    </TextBlock>
    <InfoGrid tone="navy" eyebrow="How it works" title={<>From first conversation<br />to <em>final report.</em></>} columns={4} items={[
      { icon: "chat", title: "Conversation", text: "We learn what you want to achieve and who you want to reach." },
      { icon: "clipboard", title: "Proposal", text: "We suggest the gathering, role and recognition that fit, with clear costs." },
      { icon: "handshake", title: "Agreement", text: "Everything included is set out in writing before it is announced." },
      { icon: "spark", title: "Delivery and report", text: "We deliver together, then share content and an account of the results." },
    ]} />
    <div className="contact-page-grid" id="partnership-form"><div><p className="route-large-copy">Partnerships can strengthen an experience, extend its reach and make more possible for the people in the room.</p><div className="partnership-types">{["Strategic partnership", "Sponsorship", "Institutional collaboration", "Media partnership", "Community partnership", "Venue or production partnership"].map((item, index) => <div key={item}><span>0{index + 1}</span>{item}</div>)}</div><p className="cms-muted">Prefer email? Write to <a href={`mailto:${partnerships}`}>{partnerships}</a>. Looking for decks and media kits? <Link href="/resources">See downloads</Link>.</p></div><ContactForm kind="partnership" form={form} /></div>
    <Testimonials items={testimonials.items.slice(0, 6)} bundle={testimonials} heading="What partners say" />
  </PageFrame>;
}
