import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { PlatformView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ platform: string }> };

export async function generateStaticParams() {
  return (await slugParams("platforms")).map((platform) => ({ platform }));
}

export async function generateMetadata({ params }: Params) {
  const { platform } = await params;
  const { item: entry, media } = await getEntry("platforms", platform);
  return entry ? entryMetadata(entry, media, { path: `/platforms/${entry.slug}`, titleSuffix: "Platforms | The Gathering & Co.", description: str(entry.data.lead) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading platform</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { platform } = await params;
  const bundle = await getEntry("platforms", platform);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`platforms/${entry.slug}`} section={"Our Platforms · Concept"} variant={"terracotta"} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.lead)} hideVisuals={false} {...heroFor(entry, bundle)}>
    <PlatformView entry={entry} bundle={bundle} />
  </PageFrame>;
}
