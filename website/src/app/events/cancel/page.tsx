import type { Metadata } from "next";
import { Suspense } from "react";
import PageFrame from "../../page-frame";
import CancelRegistration from "./cancel-registration";

export const metadata: Metadata = { title: "Cancel a registration | The Gathering & Co.", robots: { index: false } };

export default function CancelPage() {
  return <PageFrame pageKey="events/cancel" section="Events" title={<>Can&apos;t make <em>it?</em></>} description="Cancel your registration so someone on the waitlist can have your place." hideVisuals>
    <Suspense fallback={null}><CancelRegistration /></Suspense>
  </PageFrame>;
}
