import type { Metadata } from "next";
import DocShell, { DocSection } from "../doc-shell";
import { RichText, Md } from "../cms-render";
import { getSections, section } from "../site-sections";

export const metadata: Metadata = {
  title: "Rules of Engagement | The Gathering & Co.",
  description: "How The Gathering & Co. works with collaborators and volunteers. Everyone who works with us agrees to these rules.",
};

export default async function RulesOfEngagementPage() {
  const rules = section(await getSections(), "rules-of-engagement");
  return <DocShell kicker="Collaborators and volunteers" title={<><Md text={rules.heading} /> <em><Md text={rules.headingAccent} /></em></>} lead={rules.intro} back={{ href: "/work-with-us", label: "Work with us" }} footer={`The Gathering & Co. · Rules of engagement${rules.eyebrow ? ` · ${rules.eyebrow}` : ""}`}>
    <DocSection><RichText text={rules.body} /></DocSection>
  </DocShell>;
}
