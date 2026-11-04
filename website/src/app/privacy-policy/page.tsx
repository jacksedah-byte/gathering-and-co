import PageFrame from "../page-frame";

export const metadata = { title: "Privacy Notice | The Gathering & Co." };

export default function PrivacyPolicyPage() {
  return <PageFrame pageKey="privacy-policy" section="Privacy Notice" variant="forest" title={<>Privacy and<br /><em>your information.</em></>} description="This draft explains what still needs to be completed before the website is used to collect personal information.">
    <article className="legal-content"><div className="legal-draft-notice">Draft for review. The site preview does not submit form data to the company. Do not enter real personal or confidential information.</div><h2>Who is responsible</h2><p>The legal entity or data controller details for The Gathering & Co. must be confirmed before launch.</p><h2>Information collected</h2><p>The production website should collect only information needed to respond to project, partnership and collaborator enquiries. The current preview stores test submissions in the browser used to submit them.</p><h2>Why information is used</h2><p>The final notice must state the applicable lawful bases, purposes, retention periods, data processors and data subject rights under the Kenya Data Protection Act and other applicable requirements.</p><h2>Contact and complaints</h2><p>Verified company contact details and the appropriate privacy contact must be added before publication.</p><p className="legal-draft-notice">This is a placeholder for review, not legal advice. Production use requires review by an appropriate data protection professional.</p></article>
  </PageFrame>;
}
