"use client";

import { useEffect } from "react";
import { reportClientError } from "./error-reporter";

/* Last-resort page if the site layout itself fails. Kept self-contained on purpose. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportClientError({ message: error?.message || "Layout error", stack: error?.stack, digest: error?.digest, source: "layout" });
  }, [error]);
  return <html lang="en">
    <body style={{ margin: 0, minHeight: "100svh", display: "grid", placeItems: "center", padding: "24px", background: "#1f3954", color: "#faf5f0", fontFamily: "system-ui, sans-serif" }}>
      <main style={{ maxWidth: 520, textAlign: "center" }}>
        <p style={{ color: "#33cc7a", fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", fontSize: 13 }}>The Gathering &amp; Co.</p>
        <h1 style={{ fontSize: 34, margin: "8px 0 12px" }}>We&apos;ll be right back.</h1>
        <p style={{ opacity: .85, lineHeight: 1.6 }}>The website ran into a problem. Please try again in a moment.</p>
        <button type="button" onClick={reset} style={{ marginTop: 20, minHeight: 48, padding: "0 24px", border: 0, borderRadius: 999, background: "#33cc7a", color: "#112236", fontWeight: 700, fontSize: 15, cursor: "pointer" }}>Try again</button>
      </main>
    </body>
  </html>;
}
