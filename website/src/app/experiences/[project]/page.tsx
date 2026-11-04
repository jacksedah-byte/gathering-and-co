import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { experiences } from "../../experience-data";

export function generateStaticParams() {
  return experiences.map(({ slug }) => ({ project: slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const item = experiences.find((record) => record.slug === project);
  return item ? { title: `${item.title} | Experiences | The Gathering & Co.`, description: item.description } : {};
}

function ProjectLoading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading experience</span></main>;
}

export default function ProjectPage({ params }: { params: Promise<{ project: string }> }) {
  return <Suspense fallback={<ProjectLoading />}><ProjectPageContent params={params} /></Suspense>;
}

async function ProjectPageContent({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  const item = experiences.find((record) => record.slug === project);
  if (!item) notFound();

  return <PageFrame pageKey={`experiences/${item.slug}`} section={`Experience · ${item.category}`} variant="forest" title={<>{item.title}<em>.</em></>} description={item.description}>
    <div className="case-study-layout"><article><p className="eyebrow">Overview</p><p className="route-large-copy">{item.description}</p><p>This case study records Jack&apos;s previous individual experience. The Gathering & Co. is not represented as the commissioning or delivery organisation.</p><div className="case-study-meta"><div><span>Project role</span><b>{item.role}</b></div><div><span>Attribution</span><b>{item.attribution}</b></div>{item.place && <div><span>Location</span><b>{item.place}</b></div>}{item.date && <div><span>Dates</span><b>{item.date}</b></div>}</div>{item.verifiedOutcomes && <div className="case-study-outcomes"><h2>Verified figures</h2>{item.verifiedOutcomes.map((outcome) => <span key={outcome}>{outcome}</span>)}</div>}</article><aside className="case-study-aside"><p className="eyebrow">Scope of experience</p>{item.responsibilities.length ? item.responsibilities.map((responsibility, index) => <div className="detail-capability" key={responsibility}><span>0{index + 1}</span><p>{responsibility}</p></div>) : <p>Additional responsibilities have not been supplied and are not inferred.</p>}<p className="case-study-disclaimer">Role and project details are presented only as provided. No unsupported outcomes or client relationships are claimed.</p></aside></div>
    <div className="case-study-next"><Link className="text-link" href="/experiences">← All experiences</Link><Link className="button button-dark" href="/start-a-project">Start a project <span aria-hidden="true">↗</span></Link></div>
  </PageFrame>;
}
