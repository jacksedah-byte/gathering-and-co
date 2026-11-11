import Link from "next/link";
import PageFrame from "../page-frame";
import { contactEmails, getSiteConfig, pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("terms-and-conditions", {
    title: "Website Terms | The Gathering & Co.",
    description: "The terms for using The Gathering & Co. website, registering for our events and using our content.",
  });
}

const UPDATED = "11 November 2026";

export default async function TermsPage() {
  const site = await getSiteConfig();
  const { general } = contactEmails(site);
  const mail = <a href={`mailto:${general}`}>{general}</a>;

  return <PageFrame pageKey="terms-and-conditions" section="Website Terms" variant="forest" title={<>Terms of<br /><em>this website.</em></>} description="The rules for using this website and registering for our events. Work we do for clients is covered by a separate written agreement.">
    <article className="legal-content">
      <p className="legal-updated">Last updated {UPDATED}</p>

      <h2>About these terms</h2>
      <p>This website is run by The Gathering &amp; Co., based in Nairobi, Kenya. By using it, you agree to these terms. If you do not agree, please do not use the website. Questions go to {mail}.</p>

      <h2>Using the website</h2>
      <ul>
        <li>Use the website lawfully, and do not try to disrupt it, access areas you are not authorised to use, or collect information from it automatically.</li>
        <li>Give accurate information when you contact us or register for an event.</li>
        <li>Do not send anything unlawful, offensive or harmful through our forms.</li>
      </ul>

      <h2>Enquiries and our services</h2>
      <p>Sending an enquiry does not create an agreement or commit either of us to anything. Any work we do for you, including its scope, fees, timelines and cancellation terms, will be set out in a separate written proposal or agreement, and that document will govern the work.</p>

      <h2>Event registrations</h2>
      <ul>
        <li>Registering through this website reserves a place, subject to capacity. When an event is full, you may be added to a waitlist and offered a place if one becomes available.</li>
        <li>You can cancel using the link in your confirmation email, which frees your place for someone else.</li>
        <li>We may change an event&apos;s programme, speakers, venue or timing, or cancel it if we must. We will tell registered guests as soon as we can.</li>
        <li>Events may be photographed or filmed. See the <Link href="/privacy-policy">privacy notice</Link> for how we handle photographs.</li>
        <li>Paid events, if we offer them, will have their own ticket terms, shown before you pay.</li>
      </ul>

      <h2>Our content and brand</h2>
      <p>The text, design, logos and other material on this website belong to The Gathering &amp; Co. or are used with permission. You may share links to our pages and quote short extracts with credit. Please do not copy, adapt or use our brand or content commercially without our written permission. Logos and materials in our media kit may be used to report on or promote our work accurately.</p>

      <h2>Links to other websites</h2>
      <p>We sometimes link to other websites. We are not responsible for their content or how they handle your information.</p>

      <h2>Accuracy and availability</h2>
      <p>We work to keep the website accurate and available, but we cannot promise it will always be complete, current or uninterrupted. Information on the website is general and is not professional advice.</p>

      <h2>Liability</h2>
      <p>To the extent the law allows, we are not liable for any indirect or consequential loss arising from your use of the website. Nothing in these terms limits any liability that cannot be limited under Kenyan law.</p>

      <h2>Privacy</h2>
      <p>Our <Link href="/privacy-policy">privacy notice</Link> explains how we handle personal information sent through this website.</p>

      <h2>Changes and governing law</h2>
      <p>We may update these terms and will show the date of the latest version at the top. These terms are governed by the laws of Kenya, and the courts of Kenya have jurisdiction over any dispute.</p>
    </article>
  </PageFrame>;
}
