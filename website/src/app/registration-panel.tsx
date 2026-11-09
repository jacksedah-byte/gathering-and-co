"use client";

import { type FormEvent, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

const CONSENT = "I agree that The Gathering & Co. can use my details to manage my registration and contact me about this event.";

export default function RegistrationPanel({ eventId, preview }: { eventId: string; preview?: boolean }) {
  const live = isConvexConfigured && !eventId.startsWith("seed:") && !preview;
  const status = useQuery(api.events.registrationStatus, live ? { eventId } : "skip");
  const register = useMutation(api.events.register);
  const [result, setResult] = useState<{ status: string; code: string; duplicate?: boolean } | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!live) return;
    setError("");
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    try {
      const response = await register({
        eventId,
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        phone: String(form.get("phone") ?? "") || undefined,
        organisation: String(form.get("organisation") ?? "") || undefined,
        consent: true,
        consentText: CONSENT,
        website: String(form.get("website") ?? "") || undefined,
      });
      setResult(response);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Registration failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return <div className="cms-register-card" role="status">
      <p className="eyebrow">{result.status === "Waitlist" ? "You're on the waitlist" : "You're registered"}</p>
      <h2>{result.duplicate ? "You were already registered." : result.status === "Waitlist" ? "We'll let you know if a place opens up." : "See you there."}</h2>
      {result.code && <p>Your registration code is <b className="cms-code">{result.code}</b>. Keep it for check-in.</p>}
      <p className="cms-muted">A confirmation email is on its way if email is set up for this site.</p>
    </div>;
  }

  const closed = live && status && !status.open;
  return <form className="cms-register-card cms-register-form" onSubmit={submit} aria-describedby="registration-state">
    <p className="eyebrow">Register</p>
    <h2>{status?.waitlistOnly ? "Join the waitlist" : "Reserve your place"}</h2>
    <p id="registration-state" className="cms-muted" aria-live="polite">
      {preview ? "Registration opens once this event is published." : !live ? "Registration isn't available on this copy of the site." : status === undefined ? "Checking availability…" : status.reason || (status.remaining !== null ? `${status.remaining} ${status.remaining === 1 ? "place" : "places"} left.` : "Places are available.")}
    </p>
    <fieldset disabled={!live || Boolean(closed) || submitting || status === undefined}>
      <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={160} /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
      <label>Organisation (optional)<input name="organisation" autoComplete="organization" maxLength={160} /></label>
      <label className="form-consent"><input type="checkbox" name="consent" required /><span>{CONSENT}</span></label>
      <label className="contact-honey-field" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark" type="submit">{submitting ? "Registering…" : status?.waitlistOnly ? "Join the waitlist" : "Register"} <span aria-hidden="true">↗</span></button>
    </fieldset>
  </form>;
}
