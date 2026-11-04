import PageFrame from "../page-frame";
import ExperienceList from "../experience-list";

export const metadata = { title: "Experiences & Work | The Gathering & Co.", description: "Selected, attributed experience across conferences, institutional convenings, youth events and cultural gatherings." };

export default function ExperiencesPage() {
  return <PageFrame pageKey="experiences" section="Experiences & Work" title={<>Good ideas deserve<br />to be <em>brought to life.</em></>} description="Selected experience, carefully attributed. Each record describes the founder&apos;s previous individual role, not a company contract.">
    <section className="experience-intro"><p className="route-large-copy">Experience is useful when it is specific, honest and clear about who did the work.</p><div><span className="eyebrow">Portfolio note</span><p>The experiences below are selected from Jack&apos;s individual event work. The Gathering & Co. has not been represented as the commissioning or delivery organisation.</p></div></section>
    <ExperienceList />
  </PageFrame>;
}
