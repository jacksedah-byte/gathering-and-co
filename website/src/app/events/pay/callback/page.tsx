import type { Metadata } from "next";
import { Suspense } from "react";
import PageFrame from "../../../page-frame";
import PayResult from "./pay-result";

export const metadata: Metadata = { title: "Payment confirmation | The Gathering & Co.", robots: { index: false } };

export default function PayCallbackPage() {
  return <PageFrame pageKey="events/pay/callback" section="Events" variant="paper" title={<>Payment <em>confirmation.</em></>} description="Checking your payment with the payment service." hideVisuals>
    <Suspense fallback={<main className="route-loading" aria-busy="true"><span className="reference-kicker">Checking payment</span></main>}><PayResult /></Suspense>
  </PageFrame>;
}
