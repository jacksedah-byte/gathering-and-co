"use client";

import { Md } from "../cms-render";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { isConvexConfigured } from "../cms-runtime-provider";

export default function Unsubscribe() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const campaignId = params.get("c") ?? undefined;
  const unsubscribe = useMutation(api.newsletter.unsubscribe);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const confirm = async () => {
    setState("busy");
    try {
      const result = await unsubscribe({ token, campaignId });
      setMessage(`${result.email} won't receive any more newsletters.`);
      setState("done");
    } catch (error) {
      setMessage(error instanceof Error ? error.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Something went wrong.");
      setState("error");
    }
  };

  if (!token) return <div className="cms-register-card cms-narrow"><p>This page needs the unsubscribe link from one of our emails.</p></div>;
  if (state === "done") return <div className="cms-register-card cms-narrow" role="status"><h2>You&apos;ve been unsubscribed.</h2><p><Md text={message} /></p><Link className="text-link" href="/">Back to the homepage</Link></div>;
  return <div className="cms-register-card cms-narrow">
    <h2>Unsubscribe from the newsletter?</h2>
    {state === "error" && <p className="form-error" role="alert"><Md text={message} /></p>}
    <button className="button button-dark" type="button" onClick={confirm} disabled={state === "busy" || !isConvexConfigured}>{state === "busy" ? "Unsubscribing…" : "Yes, unsubscribe me"}</button>
  </div>;
}
