"use client";

/** Opens the browser's print dialog, where "Save as PDF" produces the document. */
export default function PrintButton({ label = "Save as PDF" }: { label?: string }) {
  return <button type="button" className="doc-button doc-button-primary" onClick={() => window.print()}>{label} <span aria-hidden="true">↓</span></button>;
}
