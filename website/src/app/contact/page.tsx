import Link from "next/link";
import ContactForm from "../contact-form";
import PageFrame from "../page-frame";
import { safeBookingUrl, whatsappHref } from "../contact-hrefs";
import { DEFAULT_BOOKING_URL } from "../../../convex/siteDefaults";
import { contactEmails, getForm, getSiteConfig, pageMetadata } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("contact", { title: "Contact | The Gathering & Co.", description: "Start a conversation about an event, gathering, platform or collaboration." });
}

export default async function ContactPage() {
  const [form, site] = await Promise.all([getForm("project"), getSiteConfig()]);
  const emails = contactEmails(site);
  return <PageFrame pageKey="contact" section="Contact" title={<>Let&apos;s start with<br /><em>a conversation.</em></>} description="Tell us what you are planning, what you want to bring to life or what kind of collaboration you have in mind.">
    <div className="contact-page-grid"><aside className="contact-routes"><p className="eyebrow">Ways to connect</p><h2>What would you like<br />to talk <em>about?</em></h2><Link href="/start-a-project"><span>01</span>Events & project enquiries <b>↗</b></Link><Link href="/partnerships"><span>02</span>Partnerships <b>↗</b></Link><Link href="/work-with-us"><span>03</span>Collaborator opportunities <b>↗</b></Link><Link href="/faqs"><span>04</span>Frequently asked questions <b>↗</b></Link><div className="contact-detail-placeholder contact-direct"><span className="eyebrow">Direct contact</span><dl><div><dt>General enquiries</dt><dd><a href={`mailto:${emails.general}`}>{emails.general}</a></dd></div><div><dt>Partnerships &amp; sponsorship</dt><dd><a href={`mailto:${emails.partnerships}`}>{emails.partnerships}</a></dd></div>{site?.phone && <div><dt>Phone</dt><dd><a href={`tel:${site.phone.replace(/\s+/g, "")}`}>{site.phone}</a></dd></div>}{site?.whatsappNumber && whatsappHref(site.whatsappNumber) && <div><dt>WhatsApp</dt><dd><a href={whatsappHref(site.whatsappNumber)} target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a></dd></div>}{safeBookingUrl(site ? site.bookingUrl : DEFAULT_BOOKING_URL) && <div><dt>Prefer to talk?</dt><dd><a href={safeBookingUrl(site ? site.bookingUrl : DEFAULT_BOOKING_URL)} target="_blank" rel="noopener noreferrer">Book a call</a></dd></div>}{site?.location && <div><dt>Based in</dt><dd>{site.streetAddress ? `${site.streetAddress}, ` : ""}{site.location}</dd></div>}</dl></div></aside><ContactForm kind="project" form={form} /></div>
  </PageFrame>;
}
