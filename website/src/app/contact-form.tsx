"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { isConvexConfigured } from "./cms-runtime-provider";
import { DEFAULT_FORMS, type FormDef, type FormFieldDef } from "../../convex/formDefaults";
import { readAttribution, readLandingPath } from "./analytics-tracker";
import { Md } from "./cms-render";
import { useCmsSiteSettings } from "./use-cms-site-settings";
import { whatsappHref } from "./contact-hrefs";

const FILE_ACCEPT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png";
const FILE_MAX_BYTES = 10 * 1024 * 1024;

type ContactFormProps = {
  kind: "project" | "partnership" | "collaborator" | "application" | "complaint" | "privacy";
  form?: FormDef;
  /** Applications: the opportunity being applied for, and its own extra questions. */
  opportunity?: { slug: string; title: string; questions?: string[] };
};

function Field({ field }: { field: FormFieldDef }) {
  const name = field.builtin ?? `custom:${field.id}`;
  const common = {
    name,
    required: field.required,
    placeholder: field.placeholder,
    "aria-describedby": field.help ? `${field.id}-help` : undefined,
  };
  const autoComplete = field.builtin === "name" ? "name" : field.builtin === "email" ? "email" : field.builtin === "phone" ? "tel" : field.builtin === "organisation" ? "organization" : undefined;
  let control;
  if (field.type === "textarea") control = <textarea {...common} rows={5} maxLength={10000} />;
  else if (field.type === "select") control = <select {...common} defaultValue=""><option value="" disabled>Select an option</option>{(field.options ?? []).map((option) => <option key={option}>{option}</option>)}</select>;
  else if (field.type === "file") control = <input {...common} name={`file:${field.id}`} type="file" accept={FILE_ACCEPT} className="route-form-file" />;
  else control = <input {...common} type={field.type} autoComplete={autoComplete} maxLength={field.type === "url" ? 500 : 300} />;
  return <label className={field.width === "half" ? "route-form-half" : "route-form-full"}>
    <Md text={field.label} />
    {control}
    {field.help && <small id={`${field.id}-help`} className="route-form-help"><Md text={field.help} /></small>}
  </label>;
}

/** Which part of the form a field belongs to, for the step indicator. */
const ABOUT_YOU = new Set(["name", "organisation", "email", "phone"]);
const MESSAGE = new Set(["message", "summary"]);
function stepOf(field: FormFieldDef) {
  const key = field.builtin ?? field.id;
  if (ABOUT_YOU.has(key)) return 0;
  if (MESSAGE.has(key) || field.type === "file") return 2;
  return 1;
}
const STEP_NAMES = ["About you", "The details", "Your message"];

/** Ways to reach us without the form: email, call and WhatsApp, from Settings. */
function DirectContact({ heading }: { heading: string }) {
  const settings = useCmsSiteSettings();
  const wa = settings.whatsappNumber ? whatsappHref(settings.whatsappNumber, "Hello The Gathering & Co., I'd like to talk about an event.") : "";
  return <div className="form-direct" role="note">
    <p><b><Md text={heading} /></b></p>
    <div className="form-direct-links">
      {settings.email && <a className="reference-pill" href={`mailto:${settings.email}`}>Email <Md text={settings.email} /></a>}
      {settings.phone && <a className="reference-text-link" href={`tel:${settings.phone.replace(/\s+/g, "")}`}>Call <Md text={settings.phone} /></a>}
      {wa && <a className="reference-text-link" href={wa} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>}
    </div>
  </div>;
}

export default function ContactForm({ kind, form: provided, opportunity: target }: ContactFormProps) {
  const form = provided ?? DEFAULT_FORMS[kind];
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [opportunity, setOpportunity] = useState("");
  const [filled, setFilled] = useState<Set<string>>(new Set());
  const createEnquiry = useMutation(api.cms.createEnquiry);
  const uploadUrl = useMutation(api.cms.generateEnquiryUploadUrl);
  const registerUpload = useMutation(api.cms.registerEnquiryUpload);
  const router = useRouter();

  useEffect(() => {
    if (target) return;
    const value = new URLSearchParams(window.location.search).get("opportunity");
    if (!value) return;
    const frame = requestAnimationFrame(() => setOpportunity(value.slice(0, 120)));
    return () => cancelAnimationFrame(frame);
  }, [target]);

  // An opportunity's own questions go just before the file uploads.
  const extra: FormFieldDef[] = (target?.questions ?? []).slice(0, 8).map((question, index) => ({ id: `opportunity-q${index + 1}`, label: question.slice(0, 200), type: "textarea", required: true, width: "full" }));
  const base = form.fields.filter((field) => !field.hidden);
  const firstFile = base.findIndex((field) => field.type === "file");
  const fields = extra.length ? (firstFile < 0 ? [...base, ...extra] : [...base.slice(0, firstFile), ...extra, ...base.slice(firstFile)]) : base;
  const opportunitySlug = target?.slug ?? opportunity;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!isConvexConfigured) {
      setError("Our online form is taking a short break. Please email or call us instead.");
      return;
    }
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const optional = (key: string) => value(key) || undefined;
    const fileFields = fields.filter((field) => field.type === "file");
    const files = fileFields
      .map((field) => ({ field, file: data.get(`file:${field.id}`) }))
      .filter((entry): entry is { field: FormFieldDef; file: File } => entry.file instanceof File && entry.file.size > 0);
    const tooBig = files.find(({ file }) => file.size > FILE_MAX_BYTES);
    if (tooBig) {
      setError(`${tooBig.file.name} is larger than 10 MB. Please attach a smaller file or send a link instead.`);
      return;
    }
    const answers = fields
      .filter((field) => !field.builtin && field.type !== "file")
      .map((field) => ({ label: field.label, value: value(`custom:${field.id}`) }))
      .filter((answer) => answer.value);
    const attribution = readAttribution();
    setSubmitting(true);
    try {
      const attachments = [];
      for (const { field, file } of files) {
        const response = await fetch(await uploadUrl({}), { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
        if (!response.ok) throw new Error(`We couldn't upload ${file.name}. Please try again.`);
        const { storageId } = await response.json() as { storageId: Id<"_storage"> };
        await registerUpload({ storageId });
        attachments.push({ label: field.label.replace(/\s*\(optional\)$/i, ""), fileName: file.name.slice(0, 160), storageId });
      }
      const enquiryId = await createEnquiry({
        kind,
        name: value("name"),
        organisation: optional("organisation"),
        email: value("email"),
        phone: optional("phone"),
        type: optional("type"),
        location: optional("location"),
        timeframe: optional("timeframe"),
        audience: optional("audience"),
        platform: optional("platform"),
        area: optional("area"),
        portfolio: optional("portfolio"),
        summary: optional("summary"),
        message: value("message"),
        consent: true,
        consentText: form.consentText,
        formKey: form.key,
        answers: answers.length ? answers : undefined,
        opportunity: opportunitySlug || undefined,
        sourcePath: window.location.pathname,
        landingPath: readLandingPath(),
        utmSource: attribution.utmSource,
        utmMedium: attribution.utmMedium,
        utmCampaign: attribution.utmCampaign,
        website: optional("website"),
        attachments: attachments.length ? attachments : undefined,
      });
      const reference = `TGC-${String(enquiryId).slice(-6).toUpperCase()}`;
      try {
        sessionStorage.setItem("enquiry-success", JSON.stringify({ title: form.successTitle, message: form.successMessage, reference: kind === "application" ? reference : undefined }));
      } catch { /* storage unavailable; the thank-you page has its own wording */ }
      setSubmitted(true);
      router.push(`/thank-you?type=${kind}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Unable to send your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return <div className="form-response" role="status"><h2><Md text={form.successTitle} /></h2><p><Md text={form.successMessage} /></p></div>;

  const steps = STEP_NAMES.map((name, index) => {
    const own = fields.filter((field) => stepOf(field) === index && field.type !== "file");
    const required = own.filter((field) => field.required);
    const done = required.filter((field) => filled.has(field.builtin ?? `custom:${field.id}`)).length;
    return { name, count: own.length, required: required.length, done, complete: required.length > 0 ? done === required.length : own.some((field) => filled.has(field.builtin ?? `custom:${field.id}`)) };
  }).filter((step) => step.count > 0);
  const requiredTotal = steps.reduce((sum, step) => sum + step.required, 0);
  const requiredDone = steps.reduce((sum, step) => sum + step.done, 0) + (filled.has("consent") ? 1 : 0);
  const percent = Math.round((requiredDone / Math.max(1, requiredTotal + 1)) * 100);
  const onProgress = (event: FormEvent<HTMLFormElement>) => {
    const form = event.currentTarget;
    const next = new Set<string>();
    for (const element of Array.from(form.elements) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[]) {
      if (!element.name || element.type === "file") continue;
      if (element instanceof HTMLInputElement && element.type === "checkbox" ? element.checked : element.value.trim()) next.add(element.name);
    }
    setFilled(next);
  };

  if (!isConvexConfigured) return <div className="route-form" id="apply">
    <p className="route-quote"><Md text={form.title} /></p>
    <DirectContact heading="Our online form is taking a short break. We'd still love to hear from you, so please get in touch directly:" />
  </div>;

  return <form className="route-form" onSubmit={handleSubmit} onInput={onProgress} onChange={onProgress} id="apply">
    <p className="route-quote"><Md text={form.title} /></p>
    {form.intro && <p className="route-form-intro"><Md text={form.intro} /></p>}
    {target ? <p className="route-form-intro">Applying for: <b><Md text={target.title} /></b></p> : opportunity && <p className="route-form-intro">Applying for: <b>{opportunity.replace(/-/g, " ")}</b></p>}
    {steps.length > 1 && <div className="form-steps" aria-label="Your progress">
      <ol>{steps.map((step, index) => <li key={step.name} className={step.complete ? "is-done" : ""}><span aria-hidden="true">{step.complete ? "✓" : index + 1}</span>{step.name}{step.complete && <span className="sr-only"> (done)</span>}</li>)}</ol>
      <div className="form-steps-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Required details completed"><i style={{ width: `${percent}%` }} /></div>
    </div>}
    <div className="route-form-grid">{fields.map((field) => <Field key={field.id} field={field} />)}</div>
    <label className="form-consent"><input type="checkbox" name="consent" required /><span><Md text={form.consentText} /></span></label>
    <label className="contact-honey-field" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
    {error && <><p className="form-error" role="alert"><Md text={error} /></p>{/break|couldn|unable|try again/i.test(error) && <DirectContact heading="If it keeps happening, reach us directly:" />}</>}
    <button className="button button-dark" type="submit" disabled={submitting}>{submitting ? "Sending…" : form.submitLabel}</button>
    <p className="form-reassurance">{kind === "application" ? "We read every application and reply to everyone. " : "We aim to reply within two working days. "}See how we handle your information in our <Link href="/privacy-policy">privacy notice</Link>.</p>
  </form>;
}
