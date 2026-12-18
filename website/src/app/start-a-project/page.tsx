import ContactForm from "../contact-form";
import PageFrame from "../page-frame";
import WhatHappensNext, { ENQUIRY_STEPS } from "../what-happens-next";
import { getForm, pageMetadata } from "../cms-data";

export function generateMetadata() {
  return pageMetadata("start-a-project", { title: "Start a Project | The Gathering & Co.", description: "Share what you are planning and what you want the gathering to make possible." });
}

export default async function StartAProjectPage() {
  const form = await getForm("project");
  return <PageFrame pageKey="start-a-project" section="Start a Project" variant="terracotta" title={<>What are you bringing<br />people together <em>for?</em></>} description="Start with the objective, the people and what you want to make possible. We can work from there.">
    <div className="project-brief-intro"><p className="route-large-copy">Every gathering begins with a reason.</p><p>Share the format, location, timing and what you hope to achieve. A member of the team will follow up.</p></div>
    <ContactForm kind="project" form={form} />
    <WhatHappensNext steps={ENQUIRY_STEPS} />
  </PageFrame>;
}
