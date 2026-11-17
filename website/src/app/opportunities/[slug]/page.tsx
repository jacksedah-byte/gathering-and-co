import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { cachedNow, entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { OpportunityView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await slugParams("opportunities")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const { item: entry, media } = await getEntry("opportunities", slug);
  return entry ? entryMetadata(entry, media, { path: `/opportunities/${entry.slug}`, titleSuffix: "Opportunities | The Gathering & Co.", description: str(entry.data.summary) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading opportunity</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { slug } = await params;
  const bundle = await getEntry("opportunities", slug);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`opportunities/${entry.slug}`} section={`Work With Us · ${str(entry.data.kind)}`} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.summary)} hideVisuals={true} {...heroFor(entry, bundle)}>
    <OpportunityView entry={entry} bundle={bundle} now={await cachedNow()} />
  </PageFrame>;
}
