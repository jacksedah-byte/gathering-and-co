import Link from "next/link";
import PageFrame from "../page-frame";
import ContactForm from "../contact-form";
import BrandWatermark from "../brand-watermark";
import { cachedNow, getCollection, getForm, pageMetadata, str } from "../cms-data";
import { formatDate } from "../cms-render";
import { ROLES, RULES_OF_ENGAGEMENT_PDF, rolePdf } from "../roles";

export function generateMetadata() {
  return pageMetadata("work-with-us", { title: "Work With Us | The Gathering & Co.", description: "Open collaborator roles at The Gathering & Co., with full role descriptions and our rules of engagement." });
}

export default async function WorkWithUsPage() {
  const [form, opportunities] = await Promise.all([getForm("collaborator"), getCollection("opportunities")]);
  const today = new Date(await cachedNow()).toISOString().slice(0, 10);
  const open = opportunities.items.filter((item) => !str(item.data.deadline) || str(item.data.deadline) >= today);

  return <PageFrame pageKey="work-with-us" section="Work With Us" variant="terracotta" title={<>Bring your craft<br />to the <em>gathering.</em></>} description="We work with a trusted network of collaborators, engaged project by project. These roles are open now.">
    <section className="roles-section" aria-labelledby="open-roles">
      <div className="roles-head">
        <p className="eyebrow">Open roles · {ROLES.length} opportunities</p>
        <h2 id="open-roles">Find where you <em>fit.</em></h2>
        <p>Each role is engaged on a project basis, with scope, dates and fees agreed in writing before work begins. Open a role to read the full description.</p>
      </div>
      <ol className="roles-grid">
        {ROLES.map((role, index) => <li className={`role-card role-card-${(index % 3) + 1}`} key={role.slug}>
          <div className="role-card-top"><span className="role-index">{String(index + 1).padStart(2, "0")}</span><span className="role-kind">{role.kind}</span></div>
          <h3>{role.title}</h3>
          <p>{role.summary}</p>
          <div className="role-card-actions">
            <a className="role-link" href={rolePdf(role.slug)} target="_blank" rel="noopener noreferrer">Read the role description <span aria-hidden="true">↗</span><span className="sr-only"> (PDF, opens in a new tab)</span></a>
            <a className="role-apply" href="#apply">Express interest <span aria-hidden="true">↓</span></a>
          </div>
        </li>)}
      </ol>
    </section>

    <section className="rules-banner" aria-labelledby="rules-title">
      <BrandWatermark tone="dark" position="right" />
      <div>
        <p className="eyebrow">Before you apply</p>
        <h2 id="rules-title">Our rules of <em>engagement.</em></h2>
        <p>How we work with collaborators and volunteers: agreements and payment, conduct, confidentiality, safeguarding, data protection, brand use and how to raise a concern.</p>
      </div>
      <a className="rules-button" href={RULES_OF_ENGAGEMENT_PDF} target="_blank" rel="noopener noreferrer">Read the rules of engagement <span aria-hidden="true">↗</span><span className="sr-only"> (PDF, opens in a new tab)</span></a>
    </section>

    {open.length > 0 && <section className="cms-list-section">
      <div className="cms-section-heading"><p className="eyebrow">Also open</p><h2>Current calls</h2></div>
      <div className="cms-opportunity-list">{open.map((item) => <Link className="cms-opportunity" key={item.id} href={`/opportunities/${item.slug}`}><span className="cms-badge">{str(item.data.kind)}</span><h3>{item.title}</h3><p>{str(item.data.summary)}</p><p className="cms-muted">{[str(item.data.location), str(item.data.commitment), str(item.data.deadline) && `Apply by ${formatDate(item.data.deadline)}`].filter(Boolean).join(" · ")}</p><span className="text-link">Read more <span aria-hidden="true">↗</span></span></Link>)}</div>
    </section>}

    <div className="contact-page-grid" id="apply">
      <div>
        <p className="route-large-copy">The right people for the right gathering.</p>
        <p>Tell us which role interests you, what you have done before and when you are available. Include a portfolio or LinkedIn link if you have one. Submitting interest does not create an engagement or employment; we will contact you when a project fits.</p>
        <p className="cms-muted">By applying you confirm you have read the <a href={RULES_OF_ENGAGEMENT_PDF} target="_blank" rel="noopener noreferrer">rules of engagement</a>.</p>
      </div>
      <ContactForm kind="collaborator" form={form} />
    </div>
  </PageFrame>;
}
