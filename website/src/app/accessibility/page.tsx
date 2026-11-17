import PageFrame from "../page-frame";
import { RichText, Md } from "../cms-render";
import { getSections, section } from "../site-sections";
import { pageMetadata } from "../cms-data";

export async function generateMetadata() {
  return pageMetadata("accessibility", {
    title: "Accessibility | The Gathering & Co.",
    description: "Our commitment to making this website usable for everyone, what we have done, what we know still needs work and how to tell us about a problem.",
  });
}


export default async function AccessibilityPage() {
  const legal = section(await getSections(), "accessibility");

  return <PageFrame pageKey="accessibility" section="Accessibility" variant="forest" title={<>A website<br /><em>for everyone.</em></>} description="Gatherings are for everyone, and so is this website. Here is what we do to make it usable, what still needs work and how to reach us if something gets in your way." hideVisuals>
    <article className="legal-content">
      {legal.eyebrow && <p className="legal-updated"><Md text={legal.eyebrow} /></p>}
      <RichText text={legal.body} />
    </article>
  </PageFrame>;
}
