import type { Metadata } from "next";
import DocShell from "../doc-shell";
import StatusChecker from "./status-checker";

export const metadata: Metadata = {
  title: "Application status | The Gathering & Co.",
  description: "Check where your application is in the review.",
  robots: { index: false },
};

export default function ApplicationStatusPage() {
  return <DocShell kicker="Work with us" title={<>Check your<br /><em>application status.</em></>} lead="Enter the reference from your application confirmation (it starts with TGC-). Your email confirmation also carries it." footer="Questions about your application? Reply to your confirmation email.">
    <StatusChecker />
  </DocShell>;
}
