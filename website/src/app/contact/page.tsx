import Link from "next/link";
import ContactForm from "../contact-form";
import PageFrame from "../page-frame";

export const metadata = { title: "Contact | The Gathering & Co.", description: "Start a conversation about an event, gathering, platform or collaboration." };

export default function ContactPage() {
  return <PageFrame pageKey="contact" section="Contact" title={<>Let&apos;s start with<br /><em>a conversation.</em></>} description="Tell us what you are planning, what you want to bring to life or what kind of collaboration you have in mind.">
    <div className="contact-page-grid"><aside className="contact-routes"><p className="eyebrow">Ways to connect</p><h2>What would you like<br />to talk <em>about?</em></h2><Link href="/start-a-project"><span>01</span>Events & project enquiries <b>↗</b></Link><Link href="/partnerships"><span>02</span>Partnerships <b>↗</b></Link><Link href="/work-with-us"><span>03</span>Collaborator opportunities <b>↗</b></Link><div className="contact-detail-placeholder"><span className="eyebrow">Direct contact</span><p>Email and phone details will appear here once confirmed.</p></div></aside><ContactForm kind="project" /></div>
  </PageFrame>;
}
