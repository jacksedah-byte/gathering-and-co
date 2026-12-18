"use client";

import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAction, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { isConvexConfigured } from "../../cms-runtime-provider";
import { Md } from "../../cms-render";

function money(subunits: number, currency: string) {
  if (!subunits) return "";
  try {
    return new Intl.NumberFormat("en-KE", { style: "currency", currency, maximumFractionDigits: 2 }).format(subunits / 100);
  } catch {
    return `${currency} ${(subunits / 100).toFixed(2)}`;
  }
}

export default function PayTicket() {
  const code = (useSearchParams().get("code") ?? "").trim().toUpperCase();
  const info = useQuery(api.payments.paymentInfo, isConvexConfigured && code ? { code } : "skip");
  const start = useAction(api.payments.startTicketPayment);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!code) return <div className="cms-register-card cms-narrow"><p>This page needs the registration code from your confirmation email.</p></div>;
  if (info === undefined) return <div className="cms-register-card cms-narrow" aria-busy="true"><p>Checking your registration…</p></div>;
  if (info === null) return <div className="cms-register-card cms-narrow"><h2>We couldn&apos;t find that registration.</h2><p>Check the code in your confirmation email, or contact us and we&apos;ll help.</p><Link className="text-link" href="/contact">Contact us</Link></div>;

  if (info.paymentStatus === "Paid") {
    return <div className="cms-register-card cms-narrow" role="status">
      <p className="eyebrow">Paid</p>
      <h2>Thank you — your ticket is paid.</h2>
      <p>Your place at <b><Md text={info.eventTitle} /></b> is confirmed{info.ticket ? <> · {info.ticket}</> : null}.</p>
      <Link className="button button-dark" href={`/events/${info.eventSlug}`}>View the event</Link>
    </div>;
  }

  const pay = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await start({ code });
      window.location.href = result.authorizationUrl;
    } catch (problem) {
      setError(problem instanceof Error ? problem.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "We couldn't start the payment. Please try again.");
      setBusy(false);
    }
  };

  return <div className="cms-register-card cms-narrow">
    <p className="eyebrow">Secure payment</p>
    <h2>Pay for <Md text={info.eventTitle} /></h2>
    <p>Hello <b><Md text={info.name} /></b> — your registration code is <b><Md text={code} /></b>.</p>
    <dl className="cms-plain-facts">
      {info.ticket && <div><dt>Ticket</dt><dd><Md text={info.ticket} /></dd></div>}
      <div><dt>Amount</dt><dd><b>{money(info.amountSubunits, info.currency) || info.price}</b></dd></div>
      <div><dt>Status</dt><dd>{info.registrationStatus === "Waitlist" ? "On the waitlist — pay only if we confirm your place." : "Confirmed, waiting for payment"}</dd></div>
    </dl>
    {error && <p className="form-error" role="alert"><Md text={error} /></p>}
    {info.onlineEnabled ? <>
      <button type="button" className="button button-dark" onClick={() => void pay()} disabled={busy || info.registrationStatus !== "Confirmed"}>{busy ? "Opening secure payment…" : `Pay ${money(info.amountSubunits, info.currency) || info.price} now`}</button>
      <p className="cms-muted">You&apos;ll go to Paystack&apos;s secure page to pay by card, M-Pesa or another method they support. After paying, you&apos;ll come back here for your receipt.</p>
    </> : <>
      <p>Online payment isn&apos;t switched on for this ticket right now.</p>
      <p className="cms-muted">Use the payment instructions in your confirmation email and quote your code <b><Md text={code} /></b> as the reference. If you need help, contact us.</p>
    </>}
    <p><Link className="text-link" href={`/events/${info.eventSlug}`}>Back to the event</Link></p>
  </div>;
}
