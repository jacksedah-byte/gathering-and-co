import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { ExperienceView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ project: string }> };

export async function generateStaticParams() {
  return (await slugParams("experiences")).map((project) => ({ project }));
}

export async function generateMetadata({ params }: Params) {
  const { project } = await params;
  const { item: entry, media } = await getEntry("experiences", project);
  return entry ? entryMetadata(entry, media, { path: `/experiences/${entry.slug}`, titleSuffix: "Experiences | The Gathering & Co.", description: str(entry.data.description) }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading experience</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { project } = await params;
  const bundle = await getEntry("experiences", project);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`experiences/${entry.slug}`} section={`Experience · ${str(entry.data.category)}`} variant={"forest"} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.description)} hideVisuals={false} {...heroFor(entry, bundle)}>
    <ExperienceView entry={entry} bundle={bundle} />
  </PageFrame>;
}
