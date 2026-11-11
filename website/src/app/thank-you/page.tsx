import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import PageFrame from "../page-frame";
import ThankYouIntro from "./thank-you-intro";
import { BUILTIN_DOWNLOADS } from "../builtin-downloads";
import { contactEmails, getSiteConfig } from "../cms-data";
import { safeBookingUrl, whatsappHref } from "../contact-hrefs";
import { DEFAULT_BOOKING_URL } from "../../../convex/siteDefaults";

export const metadata: Metadata = { title: "Thank You | The Gathering & Co.", robots: { index: false, follow: true } };

const STEPS = [
  ["We read it properly", "Your enquiry goes straight to the team, not to a queue. We look at what you are planning and who should pick it up."],
  ["We reply within two working days", "You will hear from a person, by email, with any first questions. If it is urgent, say so and we will move faster."],
  ["A first conversation", "Usually a short call to understand the purpose, audience, timing and what success looks like for you."],
  ["A clear proposal", "If we are the right fit, we send a written scope, approach, timeline and fees. Nothing is agreed until you have that in writing."],
] as const;

export default async function ThankYouPage() {
  const site = await getSiteConfig();
  const { general } = contactEmails(site);
  const [capability, prospectus] = BUILTIN_DOWNLOADS;
  const booking = safeBookingUrl(site ? site.bookingUrl : DEFAULT_BOOKING_URL);
  const whatsapp = site?.whatsappNumber ? whatsappHref(site.whatsappNumber) : "";

  return <PageFrame pageKey="thank-you" section="Conversation started" variant="forest" title={<>Thank you for<br /><em>reaching out.</em></>} description="Your enquiry has been sent. Here is what happens next, and something to read in the meantime." hideVisuals hideActions>
    <div className="thank-you-content">
      <Suspense fallback={<div className="thank-you-intro"><p className="eyebrow">Received</p><h2>Your enquiry is with us.</h2></div>}>
        <ThankYouIntro />
      </Suspense>

      <section aria-labelledby="next-steps">
        <h2 id="next-steps" className="thank-you-heading">What happens next</h2>
        <ol className="thank-you-steps">
          {STEPS.map(([title, body], index) => <li key={title}><span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><div><h3>{title}</h3><p>{body}</p></div></li>)}
        </ol>
      </section>

      <section className="thank-you-downloads" aria-labelledby="while-you-wait">
        <h2 id="while-you-wait" className="thank-you-heading">While you wait</h2>
        <div className="thank-you-cards">
          <a className="thank-you-card" href={capability.href} download><span className="eyebrow">{capability.format} · {capability.pages} pages</span><h3>{capability.title}</h3><p>Our services, how we work and the team, in one place you can share with colleagues.</p><b>Download <span aria-hidden="true">↓</span></b></a>
          <a className="thank-you-card" href={prospectus.href} download><span className="eyebrow">{prospectus.format} · {prospectus.pages} pages</span><h3>{prospectus.title}</h3><p>For organisations exploring sponsorship or a partnership on one of our platforms.</p><b>Download <span aria-hidden="true">↓</span></b></a>
          <a className="thank-you-card" href="#newsletter"><span className="eyebrow">Newsletter</span><h3>Notes from the room</h3><p>New gatherings, upcoming events and what we are learning, a few times a year.</p><b>Join the list <span aria-hidden="true">↗</span></b></a>
        </div>
      </section>

      <p className="thank-you-contact">Need to add something? Email <a href={`mailto:${general}`}>{general}</a>{whatsapp && <> or <a href={whatsapp} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a></>}{booking && <>, or <a href={booking} target="_blank" rel="noopener noreferrer">book a call</a></>}.</p>
      <div className="thank-you-actions"><Link className="button button-dark" href="/experiences">See our experience <span aria-hidden="true">↗</span></Link><Link className="reference-text-link" href="/">Return home <span aria-hidden="true">↗</span></Link></div>
    </div>
  </PageFrame>;
}
