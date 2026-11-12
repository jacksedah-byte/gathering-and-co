import Link from "next/link";
import PageFrame from "../page-frame";
import ContactForm from "../contact-form";
import BrandWatermark from "../brand-watermark";
import { cachedNow, fileHref, getCollection, getForm, pageMetadata, str } from "../cms-data";
import { formatDate } from "../cms-render";
import { applicationsOpen } from "../opportunity-status";

export function generateMetadata() {
  return pageMetadata("work-with-us", { title: "Work With Us | The Gathering & Co.", description: "Open collaborator roles at The Gathering & Co., with full role descriptions and our rules of engagement." });
}

export default async function WorkWithUsPage() {
  const [form, opportunities] = await Promise.all([getForm("collaborator"), getCollection("opportunities")]);
  const now = await cachedNow();
  const open = opportunities.items.filter((item) => applicationsOpen(item.data, now));

  return <PageFrame pageKey="work-with-us" section="Work With Us" variant="terracotta" title={<>Bring your craft<br />to the <em>gathering.</em></>} description="We work with a trusted network of collaborators, engaged project by project. These roles are open now.">
    <section className="roles-section" aria-labelledby="open-roles">
      <div className="roles-head">
        <p className="eyebrow">Open roles{open.length ? ` · ${open.length} opportunities` : ""}</p>
        <h2 id="open-roles">Find where you <em>fit.</em></h2>
        <p>{open.length ? "Each role is engaged on a project basis, with scope, dates and fees agreed in writing before work begins. Read the full description, then press Apply to send your application and CV." : "There are no open roles right now. You can still tell us about your work below."}</p>
      </div>
      {open.length > 0 && <ol className="roles-grid">
        {open.map((item, index) => {
          const document = typeof item.data.document === "string" && item.data.document.startsWith("convex-media:") ? fileHref(opportunities.media, item.data.document) : "";
          const deadline = str(item.data.deadline);
          return <li className={`role-card role-card-${(index % 3) + 1}`} key={item.id}>
            <div className="role-card-top"><span className="role-index">{String(index + 1).padStart(2, "0")}</span><span className="role-kind">{str(item.data.kind) === "Volunteer" ? "Volunteer" : str(item.data.commitment) || str(item.data.kind)}</span></div>
            <h3>{item.title}</h3>
            <p>{str(item.data.summary)}</p>
            {deadline && <p className="role-deadline">Apply by {formatDate(deadline)}</p>}
            <div className="role-card-actions">
              {document
                ? <a className="role-link" href={document} target="_blank" rel="noopener noreferrer">Read the role description <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
                : <Link className="role-link" href={`/opportunities/${item.slug}`}>Read the role description <span aria-hidden="true">↗</span></Link>}
              <Link className="role-apply" href={`/opportunities/${item.slug}/apply`}>Apply <span aria-hidden="true">↗</span></Link>
            </div>
          </li>;
        })}
      </ol>}
    </section>

    <section className="rules-banner" aria-labelledby="rules-title">
      <BrandWatermark tone="dark" position="right" />
      <div>
        <p className="eyebrow">Before you apply</p>
        <h2 id="rules-title">Our rules of <em>engagement.</em></h2>
        <p>How we work with collaborators and volunteers: agreements and payment, conduct, confidentiality, safeguarding, data protection, brand use and how to raise a concern.</p>
      </div>
      <a className="rules-button" href="/rules-of-engagement">Read the rules of engagement <span aria-hidden="true">↗</span></a>
    </section>

    <div className="contact-page-grid" id="apply">
      <div>
        <p className="route-large-copy">The right people for the right gathering.</p>
        <p>Not seeing the right role? Tell us which kind of work interests you, what you have done before and when you are available. Include a portfolio or LinkedIn link if you have one. Submitting interest does not create an engagement or employment; we will contact you when a project fits.</p>
        <p className="cms-muted">By applying you confirm you have read the <a href="/rules-of-engagement">rules of engagement</a>.</p>
      </div>
      <ContactForm kind="collaborator" form={form} />
    </div>
  </PageFrame>;
}
