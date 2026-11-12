import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../../page-frame";
import ContactForm from "../../../contact-form";
import { formatDate } from "../../../cms-render";
import { cachedNow, getEntry, getForm, slugParams, str } from "../../../cms-data";
import { applicationQuestions, applicationsOpen } from "../../../opportunity-status";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await slugParams("opportunities")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getEntry("opportunities", slug);
  return {
    title: item ? `Apply: ${item.title} | The Gathering & Co.` : "Apply | The Gathering & Co.",
    description: item ? `Apply for ${item.title} with The Gathering & Co.` : undefined,
    robots: { index: false, follow: true },
  };
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading application form</span></main>;
}

export default function ApplyPage({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { slug } = await params;
  const [{ item: entry }, form, now] = await Promise.all([getEntry("opportunities", slug), getForm("application"), cachedNow()]);
  if (!entry) notFound();
  const d = entry.data;
  const open = applicationsOpen(d, now);
  const deadline = str(d.deadline);

  return <PageFrame pageKey={`opportunities/${entry.slug}/apply`} section={`Work With Us · Apply`} title={<>Apply for {entry.title}<em>.</em></>} description={str(d.summary)} hideVisuals={true} hideActions={true}>
    <div className="contact-page-grid" id="apply">
      <div>
        <p className="eyebrow">{open ? "Your application" : "Applications closed"}</p>
        <h2 className="apply-lead">{open ? <>Tell us what you would <em>bring.</em></> : <>This opportunity has <em>closed.</em></>}</h2>
        <dl className="cms-plain-facts apply-facts">
          <div><dt>Opportunity</dt><dd>{entry.title}</dd></div>
          {str(d.kind) && <div><dt>Type</dt><dd>{str(d.kind)}</dd></div>}
          {str(d.location) && <div><dt>Location</dt><dd>{str(d.location)}</dd></div>}
          {str(d.commitment) && <div><dt>Commitment</dt><dd>{str(d.commitment)}</dd></div>}
          {deadline && <div><dt>Apply by</dt><dd>{formatDate(deadline)}</dd></div>}
        </dl>
        <p><Link className="text-link" href={`/opportunities/${entry.slug}`}>Read the full description <span aria-hidden="true">↗</span></Link></p>
        <p><Link className="text-link" href={`/opportunities/${entry.slug}/document`}>Save the role description as a PDF <span aria-hidden="true">↓</span></Link></p>
        <p className="cms-muted apply-note">Everyone who works with us agrees to our <Link href="/rules-of-engagement">rules of engagement</Link>. Applying does not create an engagement or employment. We engage people project by project, with scope, dates and fees agreed in writing.</p>
      </div>
      {open
        ? <ContactForm kind="application" form={form} opportunity={{ slug: entry.slug, title: entry.title, questions: applicationQuestions(d) }} />
        : <div className="form-response" role="status">
          <h2>Applications have closed.</h2>
          <p>Thank you for your interest. See what else is open, or tell us about your work for future projects.</p>
          <p><Link className="button button-dark" href="/work-with-us">See open opportunities <span aria-hidden="true">↗</span></Link></p>
        </div>}
    </div>
  </PageFrame>;
}
