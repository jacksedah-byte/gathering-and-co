"use client";

import Link from "next/link";
import { useEffect } from "react";
import PageFrame from "./page-frame";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <PageFrame pageKey="error" section="Something went wrong" variant="paper" hideVisuals title={<>Something went<br /><em>wrong on our side.</em></>} description="This page didn't load properly. Please try again in a moment. If it keeps happening, let us know.">
    <div className="not-found-home not-found-actions">
      <button type="button" className="reference-pill" onClick={reset}>Try again</button>
      <Link className="reference-text-link" href="/">Go to the homepage <span aria-hidden="true">↗</span></Link>
      <Link className="reference-text-link" href="/contact">Contact us <span aria-hidden="true">↗</span></Link>
    </div>
    {error.digest && <p className="not-found-ref">Reference: {error.digest}</p>}
  </PageFrame>;
}
