import Link from "next/link";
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
    <div className="contact-page-grid" id="partnership-form"><div><p className="route-large-copy">Partnerships can strengthen an experience, extend its reach and make more possible for the people in the room.</p><div className="partnership-types">{["Strategic partnership", "Sponsorship", "Institutional collaboration", "Media partnership", "Community partnership", "Venue or production partnership"].map((item, index) => <div key={item}><span>0{index + 1}</span>{item}</div>)}</div><p className="cms-muted">Prefer email? Write to <a href={`mailto:${partnerships}`}>{partnerships}</a>. Looking for decks and media kits? <Link href="/resources">See downloads</Link>.</p></div><ContactForm kind="partnership" form={form} /></div>
    <Testimonials items={testimonials.items.slice(0, 6)} bundle={testimonials} heading="What partners say" />
  </PageFrame>;
}
