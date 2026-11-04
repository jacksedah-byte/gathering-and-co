"use client";

import { type FormEvent, useState } from "react";

type ContactFormProps = { kind: "project" | "partnership" | "collaborator" };

const formLabels: Record<ContactFormProps["kind"], { title: string; submit: string }> = {
  project: { title: "Project enquiry", submit: "Save enquiry preview" },
  partnership: { title: "Partnership enquiry", submit: "Save partnership preview" },
  collaborator: { title: "Collaborator enquiry", submit: "Save application preview" },
};

export default function ContactForm({ kind }: ContactFormProps) {
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  if (submitted) return <div className="form-response" role="status"><h2>Form preview complete</h2><p>No personal information was stored or sent. The company will receive submissions only after a secure enquiry service is connected.</p></div>;

  return <form className="route-form" onSubmit={handleSubmit}>
    <p className="route-quote">{formLabels[kind].title}</p>
    <div className="form-preview-warning">Preview only. This form does not store or send personal information. A secure submission service must be connected before launch.</div>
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
    <button className="button button-dark" type="submit">{formLabels[kind].submit} <span aria-hidden="true">↗</span></button>
  </form>;
}