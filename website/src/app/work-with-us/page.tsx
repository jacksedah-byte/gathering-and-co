import PageFrame from "../page-frame";
import ContactForm from "../contact-form";

export const metadata = { title: "Work With Us | The Gathering & Co.", description: "Express interest in collaborating with The Gathering & Co. on events and experiences." };

export default function WorkWithUsPage() {
  return <PageFrame pageKey="work-with-us" section="Work With Us" variant="terracotta" title={<>Bring your craft<br />to the <em>gathering.</em></>} description="We are interested in connecting with thoughtful people who bring useful expertise, creativity and care to meaningful experiences.">
    <div className="contact-page-grid"><div><p className="route-large-copy">The right people for the right gathering.</p><p>Share your professional area, experience and the kind of project work you are interested in. Collaborators may be engaged on a project basis; submitting interest does not imply employment.</p><div className="partnership-types">{["Event production", "Programme development", "Communications", "Photography and videography", "Design and creative direction", "Partnerships", "Guest experience", "Facilitation and moderation", "Operations"].map((item, index) => <div key={item}><span>0{index + 1}</span>{item}</div>)}</div></div><ContactForm kind="collaborator" /></div>
  </PageFrame>;
}
