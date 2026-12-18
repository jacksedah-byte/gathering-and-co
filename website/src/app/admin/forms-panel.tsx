"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { FORM_LABELS, LOCKED_BUILTINS, type FormDef, type FormFieldDef, type FormFieldType, type FormKey } from "../../../convex/formDefaults";
import { useCms } from "./cms-context";
import { Button, Card, Notice, PageHeader, SelectField, Skeleton, TextArea, TextField, Toggle, errorMessage, relativeTime, useUi } from "./cms-ui";

const TYPES: { value: FormFieldType; label: string }[] = [
  { value: "text", label: "Short answer" },
  { value: "textarea", label: "Paragraph" },
  { value: "select", label: "Dropdown" },
  { value: "email", label: "Email" },
  { value: "tel", label: "Phone" },
  { value: "url", label: "Link" },
  { value: "date", label: "Date" },
  { value: "number", label: "Number" },
  { value: "file", label: "File upload (PDF, Word, PowerPoint, Excel or image, up to 10 MB)" },
];

const PAGES: Record<FormKey, string> = { project: "/start-a-project", partnership: "/partnerships", collaborator: "/work-with-us", application: "/work-with-us", complaint: "/complaints", privacy: "/your-data" };

export function FormsPanel() {
  const forms = useQuery(api.forms.adminForms, {});
  const [active, setActive] = useState<FormKey>("project");
  const current = forms?.find((row) => row.key === active);
  return <div className="cms-page cms-page-wide">
    <PageHeader kicker="Audience" title="Forms" description="Change the questions on the enquiry forms. Name, email and message are always asked, so every enquiry can be answered." />
    <div className="cms-segmented cms-segmented-wide" role="group" aria-label="Choose a form">
      {(forms ?? []).map((row) => <button key={row.key} type="button" aria-pressed={active === row.key} onClick={() => setActive(row.key as FormKey)}>
        {FORM_LABELS[row.key as FormKey].split(" (")[0]}{row.customised && <span className="cms-dot" aria-label="customised" />}
      </button>)}
    </div>
    {!current ? <Card><Skeleton rows={8} /></Card> : <FormEditor key={`${current.key}-${current.updatedAt ?? 0}`} formKey={current.key as FormKey} form={current.form as FormDef} customised={current.customised} updatedAt={current.updatedAt} updatedBy={current.updatedBy} />}
  </div>;
}

function FormEditor({ formKey, form, customised, updatedAt, updatedBy }: { formKey: FormKey; form: FormDef; customised: boolean; updatedAt: number | null; updatedBy: string | null }) {
  const { canEdit, setDirty } = useCms();
  const { toast, confirm } = useUi();
  const save = useMutation(api.forms.saveForm);
  const reset = useMutation(api.forms.resetForm);
  const [draft, setDraft] = useState<FormDef>(form);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const editable = canEdit("forms");
  const dirty = JSON.stringify(draft) !== JSON.stringify(form);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const setField = (id: string, patch: Partial<FormFieldDef>) => setDraft((current) => ({ ...current, fields: current.fields.map((field) => (field.id === id ? { ...field, ...patch } : field)) }));
  const move = (index: number, direction: -1 | 1) => setDraft((current) => {
    const fields = [...current.fields];
    const target = index + direction;
    if (target < 0 || target >= fields.length) return current;
    [fields[index], fields[target]] = [fields[target], fields[index]];
    return { ...current, fields };
  });

  return <div className="cms-editor-layout">
    <div className="cms-editor-main">
      <Card title="Questions" description={`Shown on ${formKey === "application" ? "every opportunity's Apply page, with that opportunity's own extra questions added before the file uploads" : PAGES[formKey]}${formKey === "project" ? " and /contact" : ""}. Reorder with the arrows; hidden questions keep their past answers.`}
        actions={editable && <Button size="sm" icon="+" onClick={() => {
          const id = `q-${Date.now().toString(36)}`;
          setDraft((current) => ({ ...current, fields: [...current.fields.slice(0, -1), { id, label: "New question", type: "text", required: false, width: "full" }, ...current.fields.slice(-1)] }));
          setOpen(id);
        }}>Add question</Button>}>
        <ol className="cms-form-builder">
          {draft.fields.map((field, index) => {
            const locked = Boolean(field.builtin && (LOCKED_BUILTINS as readonly string[]).includes(field.builtin));
            const expanded = open === field.id;
            return <li key={field.id} className={`cms-builder-row${field.hidden ? " cms-builder-hidden" : ""}${expanded ? " cms-builder-open" : ""}`}>
              <div className="cms-builder-head">
                <button type="button" className="cms-builder-toggle" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : field.id)}>
                  <b>{field.label || "Untitled question"}{field.required && <span className="cms-required"> *</span>}</b>
                  <small>{TYPES.find((type) => type.value === field.type)?.label}{field.builtin ? " · standard" : " · custom"}{field.hidden ? " · hidden" : ""}{locked ? " · always asked" : ""}</small>
                </button>
                <div className="cms-row-tools">
                  <button type="button" aria-label="Move up" disabled={!editable || index === 0} onClick={() => move(index, -1)}>↑</button>
                  <button type="button" aria-label="Move down" disabled={!editable || index === draft.fields.length - 1} onClick={() => move(index, 1)}>↓</button>
                  {!field.builtin && <button type="button" aria-label={`Delete ${field.label}`} disabled={!editable} onClick={() => setDraft((current) => ({ ...current, fields: current.fields.filter((item) => item.id !== field.id) }))}>×</button>}
                </div>
              </div>
              {expanded && <div className="cms-form-grid cms-builder-body">
                <TextField label="Question" value={field.label} disabled={!editable} onChange={(event) => setField(field.id, { label: event.target.value })} />
                <SelectField label="Answer type" half value={field.type} disabled={!editable || field.builtin === "email" || field.builtin === "message"} options={TYPES} onChange={(event) => setField(field.id, { type: event.target.value as FormFieldType })} />
                <SelectField label="Width" half value={field.width ?? "full"} disabled={!editable} options={[{ value: "full", label: "Full width" }, { value: "half", label: "Half width" }]} onChange={(event) => setField(field.id, { width: event.target.value as "full" | "half" })} />
                <TextField label="Help text" value={field.help ?? ""} disabled={!editable} onChange={(event) => setField(field.id, { help: event.target.value })} />
                <TextField label="Placeholder" value={field.placeholder ?? ""} disabled={!editable} onChange={(event) => setField(field.id, { placeholder: event.target.value })} />
                {field.type === "select" && <TextArea label="Options" rows={4} help="One option per line." disabled={!editable} value={(field.options ?? []).join("\n")} onChange={(event) => setField(field.id, { options: event.target.value.split("\n") })} />}
                <div className="cms-inline-actions">
                  <Toggle label="Required" checked={field.required} disabled={!editable || locked} onChange={(value) => setField(field.id, { required: value })} />
                  <Toggle label="Hidden" checked={Boolean(field.hidden)} disabled={!editable || locked} onChange={(value) => setField(field.id, { hidden: value })} />
                </div>
              </div>}
            </li>;
          })}
        </ol>
      </Card>
      <Card title="Wording">
        <div className="cms-form-grid">
          <TextField label="Form heading" value={draft.title} disabled={!editable} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          <TextArea label="Introduction" rows={2} value={draft.intro ?? ""} disabled={!editable} onChange={(event) => setDraft({ ...draft, intro: event.target.value })} />
          <TextField label="Button label" half value={draft.submitLabel} disabled={!editable} onChange={(event) => setDraft({ ...draft, submitLabel: event.target.value })} />
          <TextField label="Thank-you heading" half value={draft.successTitle} disabled={!editable} onChange={(event) => setDraft({ ...draft, successTitle: event.target.value })} />
          <TextArea label="Thank-you message" rows={2} value={draft.successMessage} disabled={!editable} onChange={(event) => setDraft({ ...draft, successMessage: event.target.value })} />
          <TextArea label="Consent statement" rows={2} value={draft.consentText} disabled={!editable} onChange={(event) => setDraft({ ...draft, consentText: event.target.value })} help="People tick this before sending. It's stored with each enquiry as a record of consent." />
        </div>
      </Card>
      <Card title="Automatic reply" description="Sent to the person who filled in this form, right after they send it.">
        <Toggle label="Send an automatic reply" help="When on, this reply replaces the general thank-you email for this form." checked={Boolean(draft.autoReplyEnabled)} disabled={!editable} onChange={(value) => setDraft({ ...draft, autoReplyEnabled: value })} />
        {draft.autoReplyEnabled && <div className="cms-form-grid">
          <TextField label="Reply subject" value={draft.autoReplySubject ?? ""} disabled={!editable} placeholder="Thank you for getting in touch" onChange={(event) => setDraft({ ...draft, autoReplySubject: event.target.value })} />
          <TextArea label="Reply message" rows={5} value={draft.autoReplyBody ?? ""} disabled={!editable} help="Use {name} for the person's first name. Blank lines make new paragraphs." placeholder="Hello {name},\n\nThank you for your message. We aim to reply within two working days." onChange={(event) => setDraft({ ...draft, autoReplyBody: event.target.value })} />
        </div>}
      </Card>
    </div>
    <aside className="cms-editor-side">
      <Card title="Publish">
        <div className="cms-publish">
          <p className="cms-quiet">{customised ? `Customised ${relativeTime(updatedAt)}${updatedBy ? ` by ${updatedBy.split("@")[0]}` : ""}.` : "Using the original questions."}</p>
          {dirty && <p className="cms-unsaved">● Unsaved changes</p>}
          {editable && <Button variant="primary" className="cms-block" busy={busy} disabled={!dirty} onClick={async () => {
            setBusy(true);
            try {
              await save({ key: formKey, title: draft.title, intro: draft.intro, submitLabel: draft.submitLabel, successTitle: draft.successTitle, successMessage: draft.successMessage, consentText: draft.consentText, autoReplyEnabled: draft.autoReplyEnabled, autoReplySubject: draft.autoReplySubject, autoReplyBody: draft.autoReplyBody,
                fields: draft.fields.map((field) => ({ ...field, options: field.type === "select" ? (field.options ?? []).map((option) => option.trim()).filter(Boolean) : undefined })) });
              setDirty(false);
              toast("Form saved. The website updates within a minute.");
            } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(false); }
          }}>Save form</Button>}
          {editable && dirty && <Button variant="ghost" className="cms-block" onClick={() => setDraft(form)}>Discard changes</Button>}
          {editable && customised && <Button variant="ghost" className="cms-block cms-danger-text" onClick={async () => {
            if (!(await confirm({ title: "Go back to the original questions?", body: "Your customised version is kept in history, so you can restore it from Settings.", confirmLabel: "Reset form", tone: "danger" }))) return;
            try { await reset({ key: formKey }); setDirty(false); toast("Form reset"); } catch (error) { toast(errorMessage(error), "error"); }
          }}>Reset to original</Button>}
          <a className="cms-button cms-button-ghost cms-button-md cms-block" href={PAGES[formKey]} target="_blank" rel="noopener noreferrer">View live form</a>
        </div>
      </Card>
      <Notice tone="info">Answers to custom questions appear on each enquiry under “Message & history” and in the CSV export.</Notice>
    </aside>
  </div>;
}
