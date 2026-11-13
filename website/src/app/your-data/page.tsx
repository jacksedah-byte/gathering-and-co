import Link from "next/link";
import ContactForm from "../contact-form";
import PageFrame from "../page-frame";
import { getForm, pageMetadata } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("your-data", { title: "Your Personal Data | The Gathering & Co.", description: "Ask to see, correct, delete or move the personal data The Gathering & Co. holds about you, under Kenya's Data Protection Act, 2019." });
}

export default async function YourDataPage() {
  const form = await getForm("privacy");
  return <PageFrame pageKey="your-data" section="Your data" variant="forest" title={<>Your data,<br /><em>your rights.</em></>} description="Ask us what personal data we hold about you, and ask us to correct, delete or stop using it.">
    <div className="project-brief-intro">
      <p className="route-large-copy">Your rights under Kenya&apos;s Data Protection Act, 2019</p>
      <ul className="legal-content">
        <li><b>See</b> the personal data we hold about you and how we use it.</li>
        <li><b>Correct</b> information that is wrong or incomplete.</li>
        <li><b>Delete</b> data we no longer need or shouldn&apos;t have.</li>
        <li><b>Object</b> to how we use it, including marketing. You can also unsubscribe from any email.</li>
        <li><b>Move</b> your data: receive a copy in a common format.</li>
        <li><b>Withdraw consent</b> you gave us at any time.</li>
      </ul>
      <p>We reply within the time the law requires, and we may ask you to confirm your identity first. There&apos;s no fee for most requests. If you&apos;re unhappy with our answer, you can complain to the Office of the Data Protection Commissioner (odpc.go.ke). Read our <Link href="/privacy-policy">privacy notice</Link>.</p>
    </div>
    <ContactForm kind="privacy" form={form} />
  </PageFrame>;
}
