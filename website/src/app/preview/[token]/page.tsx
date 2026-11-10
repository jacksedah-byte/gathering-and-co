import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { cachedNow, getPreview } from "../../cms-data";
import { EntryPage } from "../../entry-views";
import { COLLECTIONS, isCollectionKey } from "../../../../convex/collections";

export const metadata: Metadata = {
  title: "Preview | The Gathering & Co.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

function Missing() {
  return <main className="cms-preview-missing"><p className="eyebrow">Preview</p><h1>This preview link isn&apos;t available.</h1><p>It may have been turned off, or the item was deleted. Ask the person who shared it for a new link.</p></main>;
}

async function Preview({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const preview = await getPreview(token);
  if (!preview) return <Missing />;
  const type = isCollectionKey(preview.item.collection) ? COLLECTIONS[preview.item.collection].singular : "Item";
  const notice = <div className="cms-preview-banner" role="status"><b>Preview</b><span>{preview.hasPending ? `Changes to this ${type.toLowerCase()} are waiting for approval.` : preview.status === "Published" ? `This ${type.toLowerCase()} is live.` : `This ${type.toLowerCase()} is a ${preview.status.toLowerCase()} and isn't public yet.`} Shared privately; please don&apos;t forward this link.</span></div>;
  return <EntryPage entry={preview.item} bundle={preview} notice={notice} now={await cachedNow()} />;
}

export default function PreviewPage({ params }: { params: Promise<{ token: string }> }) {
  return <Suspense fallback={<main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading preview</span></main>}><Preview params={params} /></Suspense>;
}
