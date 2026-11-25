import { Md } from "../../../cms-render";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DocShell, { DocSection } from "../../../doc-shell";
import { RichText, formatDate } from "../../../cms-render";
import { getEntry, slugParams, str } from "../../../cms-data";

export async function generateStaticParams() {
  return (await slugParams("opportunities")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { item } = await getEntry("opportunities", slug);
  return { title: item ? `${item.title} · Role description | The Gathering & Co.` : "Role description | The Gathering & Co.", robots: { index: false } };
}

export default function RoleDocumentPage({ params }: { params: Promise<{ slug: string }> }) {
  return <Suspense fallback={<main className="route-loading" aria-busy="true">Loading role description</main>}><RoleDocument params={params} /></Suspense>;
}

async function RoleDocument({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { item } = await getEntry("opportunities", slug);
  if (!item) notFound();
  const d = item.data;
  return <DocShell kicker={`Role description · ${str(d.kind) || "Collaborator"}`} title={item.title} lead={str(d.summary)} back={{ href: `/opportunities/${item.slug}`, label: "Back to the role" }} footer={`The Gathering & Co. · ${item.title}`}>
    <DocSection>
      <dl className="doc-facts">
        {str(d.kind) && <><dt>Type</dt><dd><Md text={str(d.kind)} /></dd></>}
        {str(d.location) && <><dt>Location</dt><dd><Md text={str(d.location)} /></dd></>}
        {str(d.commitment) && <><dt>Commitment</dt><dd><Md text={str(d.commitment)} /></dd></>}
        {str(d.deadline) && <><dt>Apply by</dt><dd>{formatDate(d.deadline)}</dd></>}
      </dl>
    </DocSection>
    <DocSection><RichText text={d.description} /></DocSection>
    <DocSection>
      <div className="doc-card doc-card-navy"><h3>How to apply</h3><p>Apply online at thegatheringandco.online/opportunities/{item.slug}/apply with your CV, or email hello@thegatheringandco.online with the role title as the subject. Everyone who works with us agrees to our rules of engagement: thegatheringandco.online/rules-of-engagement.</p></div>
    </DocSection>
  </DocShell>;
}
