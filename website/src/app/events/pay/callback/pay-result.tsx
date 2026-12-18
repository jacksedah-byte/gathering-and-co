"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAction } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import { isConvexConfigured } from "../../../cms-runtime-provider";

type Result = { status: "paid" | "pending" | "failed" | "unknown"; code: string | null; eventSlug: string | null };

export default function PayResult() {
  const params = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const verify = useAction(api.payments.verifyTicketPayment);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const started = useRef(false);

  const check = useCallback(async () => {
    if (!reference || !isConvexConfigured) return;
    setChecking(true);
    setError("");
    try {
      const answer = await verify({ reference });
      setResult(answer);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "We couldn't check the payment right now.");
    } finally {
      setChecking(false);
    }
  }, [reference, verify]);

  useEffect(() => {
    if (started.current || !reference) return;
    started.current = true;
    const timer = window.setTimeout(() => void check(), 0);
    return () => window.clearTimeout(timer);
  }, [reference, check]);

  if (!reference) return <div className="cms-register-card cms-narrow"><p>This page needs the payment reference from Paystack. If you paid, check your confirmation email or contact us.</p><Link className="text-link" href="/contact">Contact us</Link></div>;
  if (!result) return <div className="cms-register-card cms-narrow" aria-busy={checking}>
    <p className="eyebrow">Please wait</p>
    <h2>{error ? "We couldn't check the payment just now." : "Checking your payment…"}</h2>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button type="button" className="button button-dark" onClick={() => void check()} disabled={checking}>{checking ? "Checking…" : "Check again"}</button>
  </div>;

  if (result.status === "paid") return <div className="cms-register-card cms-narrow" role="status">
    <p className="eyebrow">Paid</p>
    <h2>Payment received. See you there.</h2>
    <p>Your ticket{result.code ? <> (code <b>{result.code}</b>)</> : null} is paid. A receipt email is on its way if email is set up for this site.</p>
    {result.eventSlug && <Link className="button button-dark" href={`/events/${result.eventSlug}`}>View the event</Link>}
  </div>;

  if (result.status === "failed") return <div className="cms-register-card cms-narrow">
    <p className="eyebrow">Payment not completed</p>
    <h2>The payment didn&apos;t go through.</h2>
    <p>No money has been taken. You can try again, or use the payment instructions in your confirmation email.</p>
    {result.code && <Link className="button button-dark" href={`/events/pay?code=${result.code}`}>Try again</Link>}
    {result.eventSlug && <p><Link className="text-link" href={`/events/${result.eventSlug}`}>Back to the event</Link></p>}
  </div>;

  if (result.status === "pending") return <div className="cms-register-card cms-narrow">
    <p className="eyebrow">Still confirming</p>
    <h2>Your payment is being confirmed.</h2>
    <p>Some payment methods take a minute to confirm. Check again in a moment. You don&apos;t need to pay twice.</p>
    <button type="button" className="button button-dark" onClick={() => void check()} disabled={checking}>{checking ? "Checking…" : "Check again"}</button>
    {result.code && <p><Link className="text-link" href={`/events/pay?code=${result.code}`}>Back to your payment page</Link></p>}
  </div>;

  return <div className="cms-register-card cms-narrow">
    <h2>We couldn&apos;t find that payment.</h2>
    <p>The reference may be from an older payment. If your ticket was paid, your confirmation email is your receipt. Otherwise, contact us and we&apos;ll help.</p>
    <Link className="text-link" href="/contact">Contact us</Link>
  </div>;
}
