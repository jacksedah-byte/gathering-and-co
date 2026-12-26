import Link from "next/link";
import { SectionGrid, SectionText } from "../content-blocks";
import { getSections, section } from "../site-sections";
import PageFrame from "../page-frame";
import ContactForm from "../contact-form";
import WhatHappensNext, { PARTNERSHIP_STEPS } from "../what-happens-next";
import { contactEmails, getCollection, getForm, getSiteConfig, pageMetadata, refList, str, strings } from "../cms-data";
import { Testimonials } from "../entry-views";
import { Md } from "../cms-render";
import PartnersCarousel from "../partners-carousel";

export function generateMetadata() {
  return pageMetadata("partnerships", { title: "Partnerships | The Gathering & Co.", description: "Explore strategic, sponsorship, institutional, media, community, venue and production partnerships." });
}

export default async function PartnershipsPage() {
  const [form, packages, testimonials, site, sections] = await Promise.all([getForm("partnership"), getCollection("packages"), getCollection("testimonials"), getSiteConfig(), getSections()]);
  const types = section(sections, "partnerships-types");
  const { partnerships } = contactEmails(site);
  return <PageFrame pageKey="partnerships" section="Partnerships" variant="forest" title={<>Better together,<br />by <em>design.</em></>} description="We welcome conversations with people and organisations who see value in bringing the right communities together.">
    {packages.items.length > 0 && <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Partnership packages</p><h2>Ways to be part of it</h2></div>
      <div className="cms-package-grid">{packages.items.map((item) => {
        const prospectus = refList(packages, item.data.prospectus)[0];
        return <article className={`cms-package${item.data.highlighted === true ? " cms-package-highlight" : ""}`} key={item.id}>
          {item.data.highlighted === true && <span className="cms-badge cms-badge-open">Most popular</span>}
          <h3><Md text={item.title} /></h3>
          <p className="cms-package-price">{str(item.data.price) || "On request"}</p>
          <p><Md text={str(item.data.summary)} /></p>
          <ul>{strings(item.data.benefits).map((benefit) => <li key={benefit}><Md text={benefit} /></li>)}</ul>
          <div className="cms-package-actions"><a className="button button-dark" href={`#partnership-form`}>{str(item.data.ctaLabel) || "Discuss this package"}</a>{prospectus && <a className="text-link" href={`/resources/download/${prospectus.id}`}>Download the prospectus</a>}</div>
        </article>;
      })}</div>
    </section>}
    <SectionText s={section(sections, "partnerships-why")} />
    <PartnersCarousel variant="page" ctaHref="#partnership-form" ctaLabel="Become a partner" />
    <SectionGrid s={section(sections, "partnerships-steps")} tone="navy" columns={4} />
    <div className="contact-page-grid" id="partnership-form"><div>{types.intro && <p className="route-large-copy"><Md text={types.intro} /></p>}{!types.hidden && types.items.length > 0 && <div className="partnership-types">{types.items.map((item, index) => <div key={item.title}><span>{String(index + 1).padStart(2, "0")}</span><Md text={item.title} /></div>)}</div>}<p className="cms-muted">Prefer email? Write to <a href={`mailto:${partnerships}`}><Md text={partnerships} /></a>. Looking for decks and media kits? <Link href="/resources">See downloads</Link>.</p></div><ContactForm kind="partnership" form={form} /></div>
    <WhatHappensNext steps={PARTNERSHIP_STEPS} />
    <Testimonials items={testimonials.items.slice(0, 6)} bundle={testimonials} heading="What partners say" />
  </PageFrame>;
}
