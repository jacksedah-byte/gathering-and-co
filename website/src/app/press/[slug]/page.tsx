import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { PressView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await slugParams("press")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const { item: entry, media } = await getEntry("press", slug);
  return entry ? entryMetadata(entry, media, { path: `/press/${entry.slug}`, titleSuffix: "Press | The Gathering & Co.", description: str(entry.data.excerpt) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading press item</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { slug } = await params;
  const bundle = await getEntry("press", slug);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`press/${entry.slug}`} section={`Press · ${str(entry.data.kind)}`} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.excerpt)} hideVisuals={true} {...heroFor(entry, bundle)}>
    <PressView entry={entry} bundle={bundle} />
  </PageFrame>;
}
