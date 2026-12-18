import type { Metadata } from "next";
import PageFrame from "../page-frame";
import ConfirmSubscription from "./confirm";

export const metadata: Metadata = {
  title: "Confirm your subscription | The Gathering & Co.",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PageFrame pageKey="confirm-subscription" section="Newsletter" title={<>Confirm your <em>subscription</em></>} description="Confirm your email address for the newsletter." hideVisuals>
    <ConfirmSubscription />
  </PageFrame>;
}
