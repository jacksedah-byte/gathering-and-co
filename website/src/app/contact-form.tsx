"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import { isConvexConfigured } from "./cms-runtime-provider";
import { DEFAULT_FORMS, type FormDef, type FormFieldDef } from "../../convex/formDefaults";
import { readAttribution } from "./analytics-tracker";
import { Md } from "./cms-render";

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
    {field.help && <small id={`${field.id}-help`} className="route-form-help">{field.help}</small>}
  </label>;
}

export default function ContactForm({ kind, form: provided, opportunity: target }: ContactFormProps) {
  const form = provided ?? DEFAULT_FORMS[kind];
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [opportunity, setOpportunity] = useState("");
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
      setError("Enquiry storage is not configured yet. Please contact the site administrator.");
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
      await createEnquiry({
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
        answers: answers.length ? answers : undefined,
        opportunity: opportunitySlug || undefined,
        sourcePath: window.location.pathname,
        utmSource: attribution.utmSource,
        utmMedium: attribution.utmMedium,
        utmCampaign: attribution.utmCampaign,
        website: optional("website"),
        attachments: attachments.length ? attachments : undefined,
      });
      try {
        sessionStorage.setItem("enquiry-success", JSON.stringify({ title: form.successTitle, message: form.successMessage }));
      } catch { /* storage unavailable; the thank-you page has its own wording */ }
      setSubmitted(true);
      router.push(`/thank-you?type=${kind}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Unable to send your enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) return <div className="form-response" role="status"><h2>{form.successTitle}</h2><p>{form.successMessage}</p></div>;

  return <form className="route-form" onSubmit={handleSubmit} id="apply">
    <p className="route-quote"><Md text={form.title} /></p>
    {form.intro && <p className="route-form-intro"><Md text={form.intro} /></p>}
    {target ? <p className="route-form-intro">Applying for: <b><Md text={target.title} /></b></p> : opportunity && <p className="route-form-intro">Applying for: <b>{opportunity.replace(/-/g, " ")}</b></p>}
    {!isConvexConfigured && <div className="form-preview-warning">Enquiry storage is not configured. This form is disabled until Convex is connected.</div>}
    <div className="route-form-grid">{fields.map((field) => <Field key={field.id} field={field} />)}</div>
    <label className="form-consent"><input type="checkbox" name="consent" required /><span>{form.consentText}</span></label>
    <label className="contact-honey-field" aria-hidden="true">Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-dark" type="submit" disabled={submitting || !isConvexConfigured}>{submitting ? "Sending…" : form.submitLabel}</button>
    <p className="form-reassurance">{kind === "application" ? "We read every application and reply to everyone. " : "We aim to reply within two working days. "}See how we handle your information in our <Link href="/privacy-policy">privacy notice</Link>.</p>
  </form>;
}
