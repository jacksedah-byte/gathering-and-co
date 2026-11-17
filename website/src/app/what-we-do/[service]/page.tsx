import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { ServiceView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ service: string }> };

export async function generateStaticParams() {
  return (await slugParams("services")).map((service) => ({ service }));
}

export async function generateMetadata({ params }: Params) {
  const { service } = await params;
  const { item: entry, media } = await getEntry("services", service);
  return entry ? entryMetadata(entry, media, { path: `/what-we-do/${entry.slug}`, titleSuffix: "The Gathering & Co.", description: str(entry.data.lead) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading service</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { service } = await params;
  const bundle = await getEntry("services", service);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`what-we-do/${entry.slug}`} section={"What We Do · Service"} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.lead)} hideVisuals={false} {...heroFor(entry, bundle)}>
    <ServiceView entry={entry} bundle={bundle} />
  </PageFrame>;
}
