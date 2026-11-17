import PageFrame from "../page-frame";
import { RichText, Md } from "../cms-render";
import { getSections, section } from "../site-sections";
import { pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("privacy-policy", {
    title: "Privacy Notice | The Gathering & Co.",
    description: "How The Gathering & Co. collects, uses, keeps and protects personal information, and the rights you have under Kenya's Data Protection Act, 2019.",
  });
}


export default async function PrivacyPolicyPage() {
  const legal = section(await getSections(), "privacy-policy");

  return <PageFrame pageKey="privacy-policy" section="Privacy Notice" variant="forest" title={<>Privacy and<br /><em>your information.</em></>} description="What we collect through this website, why we collect it, who helps us process it, how long we keep it and the rights you have.">
    <article className="legal-content">
      {legal.eyebrow && <p className="legal-updated"><Md text={legal.eyebrow} /></p>}
      <RichText text={legal.body} />
    </article>
  </PageFrame>;
}
