import Link from "next/link";
import PageFrame from "../page-frame";
import { contactEmails, getSiteConfig, pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("accessibility", {
    title: "Accessibility | The Gathering & Co.",
    description: "Our commitment to making this website usable for everyone, what we have done, what we know still needs work and how to tell us about a problem.",
  });
}

const UPDATED = "11 November 2026";

export default async function AccessibilityPage() {
  const site = await getSiteConfig();
  const { general } = contactEmails(site);
  const mail = <a href={`mailto:${general}?subject=Accessibility`}>{general}</a>;

  return <PageFrame pageKey="accessibility" section="Accessibility" variant="forest" title={<>A website<br /><em>for everyone.</em></>} description="Gatherings are for everyone, and so is this website. Here is what we do to make it usable, what still needs work and how to reach us if something gets in your way." hideVisuals>
    <article className="legal-content">
      <p className="legal-updated">Last updated {UPDATED}</p>

      <h2>Our commitment</h2>
      <p>We want everyone to be able to find out about our work, register for our events and get in touch, whatever device they use and however they use it. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA, the standard most widely used around the world.</p>

      <h2>What we have done</h2>
      <ul>
        <li>A &ldquo;Skip to content&rdquo; link at the top of every page, so keyboard and screen reader users can go straight to the main content.</li>
        <li>Every page can be used with a keyboard alone, with a visible focus outline.</li>
        <li>Headings, landmarks and labels are set up so screen readers can describe the page and its forms.</li>
        <li>Text and background colours are chosen for readable contrast, and text can be enlarged to 200% without losing content.</li>
        <li>Images that carry meaning have text descriptions, and illustrative photographs are labelled as such.</li>
        <li>Animations are reduced when your device is set to reduce motion.</li>
        <li>Forms explain what is required, show errors in words rather than colour alone and do not time out.</li>
        <li>Pages work on phones and tablets as well as computers.</li>
      </ul>

      <h2>What we know still needs work</h2>
      <ul>
        <li>Some downloadable documents, such as PDFs, may not be fully accessible to screen readers. If you need any document in another format, email {mail} and we will send it.</li>
        <li>Videos we publish may not yet have captions or transcripts. We are adding them as we go.</li>
        <li>Some content we link to, such as booking calendars and partner websites, is run by other organisations and may not meet the same standard.</li>
      </ul>

      <h2>At our events</h2>
      <p>If you are coming to one of our events and need an adjustment, such as step-free access, seating, a sign language interpreter or materials in advance, tell us when you register or email {mail}. We will do what we can and let you know in advance what is in place.</p>

      <h2>Tell us about a problem</h2>
      <p>If something on this website does not work for you, please email {mail} with the page address and a short description of the problem. Tell us what device, browser and any assistive technology you were using if you can. We aim to reply within five working days and, where we can, to provide the information you needed another way in the meantime.</p>

      <h2>How we check</h2>
      <p>We test pages with automated checks and by hand, using a keyboard and a screen reader, when we make significant changes. We will review this statement at least once a year. See also our <Link href="/privacy-policy">privacy notice</Link> and <Link href="/terms-and-conditions">website terms</Link>.</p>
    </article>
  </PageFrame>;
}
