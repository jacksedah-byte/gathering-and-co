import ContactForm from "../contact-form";
import PageFrame from "../page-frame";

export const metadata = { title: "Start a Project | The Gathering & Co.", description: "Share what you are planning and what you want the gathering to make possible." };

export default function StartAProjectPage() {
  return <PageFrame pageKey="start-a-project" section="Start a Project" variant="terracotta" title={<>What are you bringing<br />people together <em>for?</em></>} description="Start with the objective, the people and what you want to make possible. We can work from there.">
    <div className="project-brief-intro"><p className="route-large-copy">Every gathering begins with a reason.</p><p>Share the format, location, timing and what you hope to achieve. A verified member of the team can follow up once the live enquiry system is connected.</p></div>
    <ContactForm kind="project" />
  </PageFrame>;
}
