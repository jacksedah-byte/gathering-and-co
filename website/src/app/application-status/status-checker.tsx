"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { isConvexConfigured } from "../cms-runtime-provider";

export default function StatusChecker() {
  const [input, setInput] = useState("");
  const [reference, setReference] = useState("");
  const result = useQuery(api.crm.applicationStatus, isConvexConfigured && reference ? { reference } : "skip");
  const checked = Boolean(reference);
  return <div className="cms-register-card">
    <form onSubmit={(event) => { event.preventDefault(); setReference(input.trim()); }} style={{ display: "grid", gap: 12 }}>
      <label htmlFor="application-reference"><b>Your reference</b></label>
      <input id="application-reference" value={input} onChange={(event) => setInput(event.target.value)} placeholder="TGC-ABC123" maxLength={40} required />
      <button type="submit" className="button button-dark" disabled={input.trim().length < 4}>Check status</button>
    </form>
    {checked && result === undefined && <p>Checking…</p>}
    {checked && result === null && <p role="status">No application matches that reference. Check the spelling, or look in your confirmation email.</p>}
    {checked && result && <div role="status" style={{ marginTop: 16 }}>
      <p className="eyebrow">Application {result.reference}</p>
      <p><b>{result.opportunityTitle}</b></p>
      <p>Stage: <b>{result.stage}</b></p>
      {result.interviewAt && <p>Interview: <b>{new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(result.interviewAt)}</b> (Nairobi time). The invitation email has the joining link.</p>}
      <p>Last update: {new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Nairobi" }).format(result.updatedAt)}</p>
    </div>}
  </div>;
}
