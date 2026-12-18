import type { Metadata } from "next";
import { Suspense } from "react";
import PageFrame from "../../page-frame";
import PayTicket from "./pay-ticket";

export const metadata: Metadata = { title: "Pay for your ticket | The Gathering & Co.", robots: { index: false } };

export default function PayPage() {
  return <PageFrame pageKey="events/pay" section="Events" variant="paper" title={<>Pay for your <em>ticket.</em></>} description="Complete payment for a confirmed event registration by card or M-Pesa." hideVisuals>
    <Suspense fallback={<main className="route-loading" aria-busy="true"><span className="reference-kicker">Loading</span></main>}><PayTicket /></Suspense>
  </PageFrame>;
}
