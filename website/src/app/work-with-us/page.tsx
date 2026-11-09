import Link from "next/link";
import PageFrame from "../page-frame";
import ContactForm from "../contact-form";
import { cachedNow, getCollection, getForm, pageMetadata, str } from "../cms-data";
import { formatDate } from "../cms-render";

export function generateMetadata() {
  return pageMetadata("work-with-us", { title: "Work With Us | The Gathering & Co.", description: "Open roles and opportunities to collaborate with The Gathering & Co. on events and experiences." });
}

export default async function WorkWithUsPage() {
  const [form, opportunities] = await Promise.all([getForm("collaborator"), getCollection("opportunities")]);
  const today = new Date(await cachedNow()).toISOString().slice(0, 10);
  const open = opportunities.items.filter((item) => !str(item.data.deadline) || str(item.data.deadline) >= today);
  return <PageFrame pageKey="work-with-us" section="Work With Us" variant="terracotta" title={<>Bring your craft<br />to the <em>gathering.</em></>} description="We are interested in connecting with thoughtful people who bring useful expertise, creativity and care to meaningful experiences.">
    <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Open opportunities</p><h2>{open.length ? "Current calls" : "No open calls right now"}</h2></div>
      {open.length ? <div className="cms-opportunity-list">{open.map((item) => <Link className="cms-opportunity" key={item.id} href={`/opportunities/${item.slug}`}><span className="cms-badge">{str(item.data.kind)}</span><h3>{item.title}</h3><p>{str(item.data.summary)}</p><p className="cms-muted">{[str(item.data.location), str(item.data.commitment), str(item.data.deadline) && `Apply by ${formatDate(item.data.deadline)}`].filter(Boolean).join(" · ")}</p><span className="text-link">Read more <span aria-hidden="true">↗</span></span></Link>)}</div> : <p className="cms-muted">You can still share your expertise below and we&apos;ll be in touch when there&apos;s a fit.</p>}
    </section>
    <div className="contact-page-grid"><div><p className="route-large-copy">The right people for the right gathering.</p><p>Share your professional area, experience and the kind of project work you are interested in. Collaborators may be engaged on a project basis; submitting interest does not imply employment.</p><div className="partnership-types">{["Event production", "Programme development", "Communications", "Photography and videography", "Design and creative direction", "Partnerships", "Guest experience", "Facilitation and moderation", "Operations"].map((item, index) => <div key={item}><span>{String(index + 1).padStart(2, "0")}</span>{item}</div>)}</div></div><ContactForm kind="collaborator" form={form} /></div>
  </PageFrame>;
}
