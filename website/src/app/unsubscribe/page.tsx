import type { Metadata } from "next";
import { Suspense } from "react";
import PageFrame from "../page-frame";
import Unsubscribe from "./unsubscribe";

export const metadata: Metadata = { title: "Unsubscribe | The Gathering & Co.", robots: { index: false } };

export default function UnsubscribePage() {
  return <PageFrame pageKey="unsubscribe" section="Newsletter" title={<>Sorry to see <em>you go.</em></>} description="Stop receiving The Gathering & Co. newsletter." hideVisuals>
    <Suspense fallback={null}><Unsubscribe /></Suspense>
  </PageFrame>;
}
