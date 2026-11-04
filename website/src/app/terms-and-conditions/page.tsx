import PageFrame from "../page-frame";

export const metadata = { title: "Terms & Conditions | The Gathering & Co." };

export default function TermsPage() {
  return <PageFrame pageKey="terms-and-conditions" section="Terms & Conditions" variant="forest" title={<>Terms of<br /><em>this website.</em></>} description="Website and service terms will be published after review and approval.">
    <article className="legal-content"><div className="legal-draft-notice">Draft for review. This preview does not create an event booking, service agreement or commercial commitment.</div><h2>Website use</h2><p>Terms governing access to this website and permitted use of its content have not yet been approved.</p><h2>Services and bookings</h2><p>No service scope, availability, pricing, booking or commercial terms are established through this website preview.</p><h2>Intellectual property and third-party material</h2><p>Company brand assets and third-party imagery require confirmation of their ownership and permitted use before launch.</p><p className="legal-draft-notice">This is a placeholder for review, not legal advice. Production use requires legal review.</p></article>
  </PageFrame>;
}
