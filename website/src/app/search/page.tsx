import type { Metadata } from "next";
import { Suspense } from "react";
import PageFrame from "../page-frame";
import SearchExperience from "./search-experience";

export const metadata: Metadata = {
  title: "Search | The Gathering & Co.",
  description: "Search services, experiences, events, insights, people, downloads and answers across The Gathering & Co.",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return <PageFrame
    pageKey="search"
    section="Search"
    title={<>Find your way<br /><em>in.</em></>}
    description="Search services, experiences, events, insights, people and answers across The Gathering & Co."
    hideVisuals
  >
    <Suspense fallback={<p className="cms-muted">Loading search…</p>}>
      <SearchExperience />
    </Suspense>
  </PageFrame>;
}
