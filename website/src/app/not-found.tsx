import type { Metadata } from "next";
import Link from "next/link";
import PageFrame from "./page-frame";
import { Md } from "./cms-render";
import NotFoundLogger from "./not-found-logger";

export const metadata: Metadata = {
  title: "Page not found | The Gathering & Co.",
  robots: { index: false },
};

const PLACES = [
  { href: "/what-we-do", label: "What we do", copy: "Events, experiences and partnerships we design and deliver." },
  { href: "/events", label: "Events", copy: "Upcoming gatherings and how to register." },
  { href: "/experiences", label: "Experiences & work", copy: "Gatherings we have helped bring to life." },
  { href: "/contact", label: "Contact", copy: "Tell us what you were looking for." },
];

export default function NotFound() {
  return <PageFrame pageKey="not-found" section="Page not found" variant="paper" hideVisuals title={<>This page has<br /><em>wandered off.</em></>} description="The link may be old, or the page may have moved. These are good places to pick up from.">
    <NotFoundLogger />
    <section className="not-found-links" aria-label="Places to go next">
      {PLACES.map((place) => <Link className="not-found-card" href={place.href} key={place.href}>
        <b><Md text={place.label} /></b>
        <span><Md text={place.copy} /></span>
        <span className="row-button" aria-hidden="true">Open</span>
      </Link>)}
    </section>
    <p className="not-found-home"><Link className="reference-pill" href="/">Back to the homepage</Link></p>
  </PageFrame>;
}
