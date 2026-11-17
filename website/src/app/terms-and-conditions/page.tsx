import PageFrame from "../page-frame";
import { RichText, Md } from "../cms-render";
import { getSections, section } from "../site-sections";
import { pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("terms-and-conditions", {
    title: "Website Terms | The Gathering & Co.",
    description: "The terms for using The Gathering & Co. website, registering for our events and using our content.",
  });
}


export default async function TermsPage() {
  const legal = section(await getSections(), "terms-and-conditions");

  return <PageFrame pageKey="terms-and-conditions" section="Website Terms" variant="forest" title={<>Terms of<br /><em>this website.</em></>} description="The rules for using this website and registering for our events. Work we do for clients is covered by a separate written agreement.">
    <article className="legal-content">
      {legal.eyebrow && <p className="legal-updated"><Md text={legal.eyebrow} /></p>}
      <RichText text={legal.body} />
    </article>
  </PageFrame>;
}
