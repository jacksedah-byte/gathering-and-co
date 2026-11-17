import { Suspense } from "react";
import { notFound } from "next/navigation";
import PageFrame from "../../page-frame";
import { entryMetadata, getEntry, slugParams, str } from "../../cms-data";
import { GalleryView, heroFor } from "../../entry-views";
import { Md } from "../../cms-render";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await slugParams("galleries")).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const { item: entry, media } = await getEntry("galleries", slug);
  return entry ? entryMetadata(entry, media, { path: `/gallery/${entry.slug}`, titleSuffix: "Gallery | The Gathering & Co.", description: str(entry.data.description) || `Photos from ${entry.title}.` }) : {};
}

function Loading() {
  return <main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading gallery</span></main>;
}

export default function Page({ params }: Params) {
  return <Suspense fallback={<Loading />}><Content params={params} /></Suspense>;
}

async function Content({ params }: Params) {
  const { slug } = await params;
  const bundle = await getEntry("galleries", slug);
  const entry = bundle.item;
  if (!entry) notFound();
  return <PageFrame pageKey={`galleries/${entry.slug}`} section={"Gallery"} title={<><Md text={entry.title} /><em>.</em></>} description={str(entry.data.description) || `Photos from ${entry.title}.`} hideVisuals={true} {...heroFor(entry, bundle)}>
    <GalleryView entry={entry} bundle={bundle} />
  </PageFrame>;
}
