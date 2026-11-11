import Link from "next/link";
import PageFrame from "../page-frame";
import { contactEmails, getSiteConfig, pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("privacy-policy", {
    title: "Privacy Notice | The Gathering & Co.",
    description: "How The Gathering & Co. collects, uses, keeps and protects personal information, and the rights you have under Kenya's Data Protection Act, 2019.",
  });
}

const UPDATED = "11 November 2026";

export default async function PrivacyPolicyPage() {
  const site = await getSiteConfig();
  const { general } = contactEmails(site);
  const mail = <a href={`mailto:${general}`}>{general}</a>;

  return <PageFrame pageKey="privacy-policy" section="Privacy Notice" variant="forest" title={<>Privacy and<br /><em>your information.</em></>} description="What we collect through this website, why we collect it, who helps us process it, how long we keep it and the rights you have.">
    <article className="legal-content">
      <p className="legal-updated">Last updated {UPDATED}</p>

      <h2>Who we are</h2>
      <p>This website is run by The Gathering &amp; Co. (&ldquo;we&rdquo;, &ldquo;us&rdquo;), based in Nairobi, Kenya. We decide how the personal information collected through this website is used, which makes us the data controller under Kenya&apos;s Data Protection Act, 2019. For anything in this notice, write to {mail}.</p>

      <h2>What we collect and why</h2>
      <p>We only collect what you choose to give us, and only to do what you asked.</p>
      <ul>
        <li><b>Enquiries</b> (Start a project, Contact, Partnerships, Work with us). Your name, email address and message, and anything else you add, such as your phone number, organisation, timing, budget or portfolio link. We use this to reply, discuss the work and keep a record of the conversation. We rely on your consent, which you give by ticking the box on the form, and on taking steps you have asked for before any agreement.</li>
        <li><b>Event registrations.</b> Your name and email address, and your phone number and organisation if you add them. We use these to confirm your place, manage capacity and the waitlist, send event information and check you in on the day. We rely on your consent and on providing the event you registered for.</li>
        <li><b>Newsletter.</b> Your email address and a record of when you agreed to receive updates. We use it only to send our newsletter. Every newsletter has a one-click unsubscribe link.</li>
        <li><b>Website visits.</b> We count visits anonymously: the page, the day and the website or campaign link you arrived from. We do not use advertising or tracking cookies, and we do not record your IP address or build a profile of you.</li>
      </ul>
      <p>We do not sell personal information, and we do not use it for automated decisions about you.</p>

      <h2>Photographs at our events</h2>
      <p>We may photograph or film our events. We only publish photographs in our online galleries once we have confirmed the appropriate consent. If you would like a photograph of you removed, email {mail} and we will take it down.</p>

      <h2>Who helps us</h2>
      <p>We use a small number of service providers to run the website. They process information only on our instructions:</p>
      <ul>
        <li><b>Convex</b> stores enquiries, registrations, newsletter subscriptions and website content. Its servers are in the United States.</li>
        <li><b>Resend</b> delivers our emails, such as enquiry replies, event confirmations and newsletters. It sends from the European Union.</li>
        <li><b>WorkOS</b> handles secure sign-in for our team members who manage the website. It does not process visitors&apos; information.</li>
        <li><b>Our website hosting provider</b> serves the pages you see.</li>
      </ul>
      <p>Some of these providers process information outside Kenya. Where they do, we rely on their contractual and security commitments to protect it, as the Data Protection Act requires.</p>

      <h2>How long we keep it</h2>
      <ul>
        <li><b>Enquiries:</b> deleted automatically 24 months after the conversation closes.</li>
        <li><b>Event registrations:</b> deleted automatically 12 months after the event.</li>
        <li><b>Newsletter:</b> kept until you unsubscribe or ask us to delete it.</li>
        <li><b>Anonymous visit counts:</b> kept as totals; they contain no personal information.</li>
      </ul>

      <h2>How we protect it</h2>
      <p>Only team members who need it can see personal information, and each has their own secure sign-in with a defined role. Information travels over encrypted connections, and changes made in our content system are logged.</p>

      <h2>Your rights</h2>
      <p>Under the Data Protection Act, 2019 you have the right to:</p>
      <ul>
        <li>be told how your information is used, which is what this notice is for;</li>
        <li>see the information we hold about you;</li>
        <li>have inaccurate information corrected;</li>
        <li>have your information deleted;</li>
        <li>object to how we use it, and withdraw consent at any time;</li>
        <li>receive a copy of your information in a portable format.</li>
      </ul>
      <p>To use any of these rights, email {mail} from the address you used with us. We will reply promptly and within the time the law allows. Withdrawing consent does not affect anything we did before you withdrew it.</p>

      <h2>Complaints</h2>
      <p>If you are unhappy with how we have handled your information, please tell us first at {mail} so we can put it right. You can also complain to the Office of the Data Protection Commissioner at <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer">odpc.go.ke</a>.</p>

      <h2>Children</h2>
      <p>This website is meant for adults and organisations. We do not knowingly collect information from anyone under 18. If you believe a child has sent us their information, email {mail} and we will delete it.</p>

      <h2>Changes to this notice</h2>
      <p>We will update this notice when how we use information changes, and show the date of the latest version at the top. See also our <Link href="/terms-and-conditions">website terms</Link>.</p>
    </article>
  </PageFrame>;
}
