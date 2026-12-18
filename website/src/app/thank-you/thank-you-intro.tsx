"use client";

import Link from "next/link";
import { Md } from "../cms-render";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const LABELS: Record<string, string> = {
  project: "project enquiry",
  partnership: "partnership enquiry",
  collaborator: "note about working with us",
  application: "application",
};

/** Shows the CMS success message for the form that was just sent, saved by the form before redirecting. */
export default function ThankYouIntro() {
  const kind = useSearchParams().get("type") ?? "";
  const [saved, setSaved] = useState<{ title?: string; message?: string; reference?: string } | null>(null);

  useEffect(() => {
    let value: { title?: string; message?: string; reference?: string } | null = null;
    try {
      const raw = sessionStorage.getItem("enquiry-success");
      if (raw) value = JSON.parse(raw);
    } catch { /* storage unavailable */ }
    if (!value) return;
    const frame = requestAnimationFrame(() => setSaved(value));
    return () => cancelAnimationFrame(frame);
  }, []);

  const label = LABELS[kind] ?? "message";
  return <div className="thank-you-intro" role="status">
    <p className="eyebrow">Received</p>
    <h2>{saved?.title || `Your ${label} is with us.`}</h2>
    <p className="route-large-copy"><Md text={saved?.message || "A member of the team will read it properly and reply personally, usually within two working days."} /></p>
    {saved?.reference && <p className="thank-you-reference">Your reference: <b>{saved.reference}</b>. <Link href="/application-status">Check your application status</Link> at any time with this reference.</p>}
  </div>;
}
