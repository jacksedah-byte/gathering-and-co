"use client";

import { type FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { isConvexConfigured } from "./cms-runtime-provider";

type ContactFormProps = { kind: "project" | "partnership" | "collaborator" };

const formLabels: Record<ContactFormProps["kind"], { title: string; submit: string }> = {
  project: { title: "Project enquiry", submit: "Send project enquiry" },
  partnership: { title: "Partnership enquiry", submit: "Send partnership enquiry" },
  collaborator: { title: "Collaborator enquiry", submit: "Send collaborator enquiry" },
};

export default function ContactForm({ kind }: ContactFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const createEnquiry = useMutation(api.cms.createEnquiry);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!isConvexConfigured) {
      setError("Enquiry storage is not configured yet. Please contact the site administrator.");
      return;
    }
    const formData = new FormData(event.currentTarget);
    const optional = (key: string) => String(formData.get(key) ?? "").trim() || undefined;
    setSubmitting(true);
    try {
      await createEnquiry({
        kind,
        name: String(formData.get("name") ?? "").trim(),
        organisation: optional("organisation"),
        email: String(formData.get("email") ?? "").trim(),
        phone: optional("phone"),
        type: optional("type"),
        location: optional("location"),
        timeframe: optional("timeframe"),
        audience: optional("audience"),
        platform: optional("platform"),
        area: optional("area"),
        portfolio: optional("portfolio"),
        summary: optional("summary"),
        message: String(formData.get("message") ?? "").trim(),
        consent: true,
        website: optional("website"),
      });
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to send your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return <div className="form-response" role="status"><h2>Thank you. Your enquiry has been received.</h2><p>Your information was sent to The Gathering & Co. and is available to the team in the CMS inbox.</p></div>;

  return <form className="route-form" onSubmit={handleSubmit}>
    <p className="route-quote">{formLabels[kind].title}</p>
    {!isConvexConfigured && <div className="form-preview-warning">Enquiry storage is not configured. This form is disabled until Convex is connected.</div>}
    <div className="route-form-grid">
      <label>Full name<input name="name" autoComplete="name" required /></label>
      <label>Organisation<input name="organisation" autoComplete="organization" /></label>
      <label>Work email<input type="email" name="email" autoComplete="email" required /></label>
      <label>Phone number (optional)<input name="phone" autoComplete="tel" /></label>
      {kind === "project" && <>
        <label>Enquiry type<select name="type" required defaultValue=""><option value="" disabled>Select a type</option><option>Conference or summit</option><option>Corporate event</option><option>Policy dialogue or institutional convening</option><option>Brand experience or activation</option><option>Workshop or programme</option><option>Community gathering</option><option>Event strategy or concept development</option><option>Event production</option><option>Other</option></select></label>
        <label>Proposed location<input name="location" /></label>
        <label>Expected timeframe<input name="timeframe" placeholder="Date or timeframe" /></label>
        <label>Estimated audience<input name="audience" /></label>
      </>}
      {kind === "partnership" && <>
        <label>Partnership type<select name="type" required defaultValue=""><option value="" disabled>Select a type</option><option>Strategic partnership</option><option>Sponsorship</option><option>Institutional collaboration</option><option>Media partnership</option><option>Community partnership</option><option>Venue or production partnership</option><option>Other</option></select></label>
        <label>Platform or project of interest<input name="platform" /></label>
      </>}
      {kind === "collaborator" && <>
        <label>Professional area<select name="area" required defaultValue=""><option value="" disabled>Select an area</option><option>Event production</option><option>Programme development</option><option>Communications</option><option>Photography and videography</option><option>Design and creative direction</option><option>Partnerships</option><option>Guest experience</option><option>Facilitation and moderation</option><option>Operations</option><option>Other</option></select></label>
        <label>Portfolio or LinkedIn URL<input type="url" name="portfolio" /></label>
      </>}
    </div>
    <label>{kind === "collaborator" ? "Experience summary" : kind === "partnership" ? "Proposed contribution" : "Services required"}<input name="summary" /></label>
    <label>Tell us more<textarea name="message" required rows={5} /></label>
    <label className="form-consent"><input type="checkbox" name="consent" required /><span>I agree that my information can be used to respond to this enquiry. See the privacy notice for details.</span></label>
    <label className="contact-honey-field" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark" type="submit" disabled={submitting || !isConvexConfigured}>{submitting ? "Sending…" : formLabels[kind].submit} <span aria-hidden="true">↗</span></button>
  </form>;
}