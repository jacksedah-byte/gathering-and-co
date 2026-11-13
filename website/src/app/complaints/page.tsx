import Link from "next/link";
import ContactForm from "../contact-form";
import PageFrame from "../page-frame";
import { getForm, pageMetadata } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("complaints", { title: "Complaints | The Gathering & Co.", description: "Tell us if something went wrong. How we handle complaints, and the form to make one." });
}

export default async function ComplaintsPage() {
  const form = await getForm("complaint");
  return <PageFrame pageKey="complaints" section="Complaints" variant="forest" title={<>If something<br /><em>went wrong.</em></>} description="We want every gathering to be a good experience. Tell us what happened and we'll look into it fairly, confidentially and promptly.">
    <div className="project-brief-intro">
      <p className="route-large-copy">How we handle complaints</p>
      <ol className="legal-content">
        <li>We acknowledge your complaint within <b>2 working days</b>.</li>
        <li>Someone not involved in the matter looks into it.</li>
        <li>We reply in writing, usually within <b>20 working days</b>, with what we found and what we&apos;ll do.</li>
        <li>If you&apos;re not satisfied, you can ask for a second review by someone senior who wasn&apos;t involved.</li>
      </ol>
      <p><b>If anyone is at risk</b>, call 999 or 112 first. Safeguarding concerns are passed straight to our designated safeguarding lead. For a request about your personal data, use the <Link href="/your-data">your data</Link> page.</p>
    </div>
    <ContactForm kind="complaint" form={form} />
  </PageFrame>;
}
