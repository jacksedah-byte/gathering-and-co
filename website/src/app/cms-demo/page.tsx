"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ConvexProvider } from "convex/react";
import { CmsApp } from "../admin/cms-app";
import type { CmsRole } from "../admin/cms-context";
import { createDemoStore } from "./demo-client";

const EMAIL = "jack@thegatheringandco.online";
const subscribe = () => () => undefined;

export default function CmsDemoPage() {
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const [role, setRole] = useState<CmsRole>("Owner");
  const client = useMemo(() => (mounted ? createDemoStore(EMAIL) : null), [mounted]);
  if (!client) return <div className="cms-demo-loading">Loading the CMS preview…</div>;
  return <>
    <div className="cms-demo-bar" role="note">
      <span><b>CMS preview</b> with sample data. Changes work while you&apos;re here but aren&apos;t saved, and emails and uploads are switched off.</span>
      <label>View as
        <select value={role} onChange={(event) => setRole(event.target.value as CmsRole)}>
          <option>Owner</option><option>Editor</option><option>Viewer</option>
        </select>
      </label>
      <Link href="/preview">All preview links</Link>
    </div>
    <ConvexProvider client={client as never}>
      <CmsApp key={role} viewer={{ email: EMAIL, name: "Jack Sedah", role, isAdmin: role !== "Viewer", isOwner: role === "Owner", isRoot: role === "Owner", emailMissing: false, sections: role === "Editor" ? ["events", "registrations", "insights", "media", "enquiries"] : null }} />
    </ConvexProvider>
  </>;
}
