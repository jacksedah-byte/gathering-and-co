"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { isConvexConfigured } from "../cms-runtime-provider";

/** Confirms a newsletter sign-up from the link in the confirmation email. */
export default function ConfirmSubscription() {
  const confirm = useMutation(api.newsletter.confirmSubscription);
  const [state, setState] = useState<"working" | "done" | "error">("working");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token") ?? "";
    if (!token || !isConvexConfigured) {
      const frame = requestAnimationFrame(() => {
        setState("error");
        setMessage("This confirmation link is incomplete. Please open the link from the email again.");
      });
      return () => cancelAnimationFrame(frame);
    }
    let alive = true;
    void confirm({ token })
      .then(() => { if (alive) setState("done"); })
      .catch((error: unknown) => {
        if (!alive) return;
        setState("error");
        setMessage(error instanceof Error ? error.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "We couldn't confirm this link.");
      });
    return () => { alive = false; };
  }, [confirm]);

  return <section className="route-form">
    <p className="route-quote">Newsletter</p>
    {state === "working" && <p>Confirming your email address…</p>}
    {state === "done" && <>
      <h1>You&apos;re confirmed</h1>
      <p>Thank you. You will now get the newsletter from The Gathering &amp; Co.</p>
    </>}
    {state === "error" && <>
      <h1>We couldn&apos;t confirm this link</h1>
      <p role="alert">{message}</p>
    </>}
    <p><Link className="button button-dark" href="/">Go to the website</Link></p>
  </section>;
}
