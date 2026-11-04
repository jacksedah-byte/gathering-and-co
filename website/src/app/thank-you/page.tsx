import Link from "next/link";
import PageFrame from "../page-frame";

export const metadata = { title: "Thank You | The Gathering & Co." };

export default function ThankYouPage() {
  return <PageFrame pageKey="thank-you" section="Conversation started" title={<>Thank you for<br /><em>reaching out.</em></>} description="A production confirmation page will be connected to the enquiry workflow before launch.">
    <div className="thank-you-content"><p className="route-large-copy">This is the confirmation page preview.</p><p>No enquiry is sent to The Gathering & Co. from this site preview. A live submission workflow needs a secure backend and verified notification address.</p><Link className="button button-dark" href="/">Return home <span aria-hidden="true">↗</span></Link></div>
  </PageFrame>;
}
