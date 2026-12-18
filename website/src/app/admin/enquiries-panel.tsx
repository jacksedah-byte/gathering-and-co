"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  Notice,
  PageHeader,
  SearchInput,
  SelectField,
  Skeleton,
  StatusPill,
  Tabs,
  TextArea,
  TextField,
  dateTime,
  downloadFile,
  errorMessage,
  fromLocalInput,
  relativeTime,
  toCsv,
  toLocalInput,
  useUi,
} from "./cms-ui";

export const STAGES = ["New", "Contacted", "Meeting booked", "Proposal sent", "Won", "Lost", "Not a fit"] as const;
type Stage = (typeof STAGES)[number];
export type Enquiry = Omit<Doc<"enquiries">, "attachments"> & { attachments?: (NonNullable<Doc<"enquiries">["attachments"]>[number] & { url?: string | null })[] };
const CLOSED: Stage[] = ["Won", "Lost", "Not a fit"];
const KIND_LABEL: Record<Enquiry["kind"], string> = { project: "Project", partnership: "Partnership", collaborator: "Collaborator", application: "Application", complaint: "Complaint", privacy: "Data request" };

/** Review stages for applications to opportunities, in order. */
export const APPLICATION_STAGES = ["New", "Reviewing", "Shortlisted", "Interview", "Offer made", "Hired", "Not progressing", "Withdrawn"] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];

export function stageOf(row: Enquiry): Stage {
  return row.stage ?? (row.status === "Closed" ? "Won" : row.status === "In progress" ? "Contacted" : "New");
}

const kes = (value?: number) => (value ? `KES ${value.toLocaleString("en-KE")}` : "");

export function EnquiriesPanel() {
  const { itemId, openItem, canEdit } = useCms();
  const { toast } = useUi();
  const enquiries = useQuery(api.cms.listEnquiries, {}) as Enquiry[] | undefined;
  const update = useMutation(api.crm.updateEnquiry);
  const [view, setView] = useState<"board" | "list">("board");
  const [kind, setKind] = useState<"all" | Enquiry["kind"]>("all");
  const [query, setQuery] = useState("");
  const [showClosed, setShowClosed] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const editable = canEdit("enquiries");

  useEffect(() => {
    try { const saved = window.localStorage.getItem("cms-enquiries-view"); if (saved === "list" || saved === "board") requestAnimationFrame(() => setView(saved)); } catch { /* storage unavailable */ }
  }, []);
  const chooseView = (next: "board" | "list") => { setView(next); try { window.localStorage.setItem("cms-enquiries-view", next); } catch { /* ignore */ } };

  const filtered = useMemo(() => (enquiries ?? []).filter((row) => {
    if (kind !== "all" && row.kind !== kind) return false;
    if (!query.trim()) return true;
    const text = [row.name, row.email, row.organisation, row.message, row.summary, row.type, ...(row.tags ?? [])].join(" ").toLowerCase();
    return text.includes(query.trim().toLowerCase());
  }), [enquiries, kind, query]);

  const pipelineValue = filtered.filter((row) => !CLOSED.includes(stageOf(row))).reduce((sum, row) => sum + (row.estimatedValue ?? 0), 0);
  const selected = itemId ? enquiries?.find((row) => row._id === itemId) ?? null : null;

  const moveTo = async (id: string, stage: Stage) => {
    try { await update({ id: id as Id<"enquiries">, stage }); toast(`Moved to ${stage}`); } catch (error) { toast(errorMessage(error), "error"); }
  };

  const exportCsv = () => {
    const rows = [["Received", "Type", "Stage", "Name", "Organisation", "Email", "Phone", "Owner", "Follow up", "Estimated value (KES)", "Tags", "Summary", "Message", "Source page", "UTM source", "UTM medium", "UTM campaign"]];
    for (const row of filtered) rows.push([dateTime(row.createdAt), KIND_LABEL[row.kind], stageOf(row), row.name, row.organisation ?? "", row.email, row.phone ?? "", row.ownerEmail ?? "", row.followUpAt ? dateTime(row.followUpAt) : "", row.estimatedValue ? String(row.estimatedValue) : "", (row.tags ?? []).join("; "), row.summary ?? "", row.message, row.sourcePath ?? "", row.utmSource ?? "", row.utmMedium ?? "", row.utmCampaign ?? ""]);
    downloadFile(`enquiries-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
  };

  const columns = STAGES.filter((stage) => showClosed || !CLOSED.includes(stage) || stage === "Won");

  return <div className="cms-page cms-page-wide">
    <PageHeader kicker="Audience" title="Enquiries" description="Every project, partnership and collaborator enquiry, from first message to signed work."
      actions={<>
        <Button variant="ghost" onClick={exportCsv} disabled={!filtered.length}>Export CSV</Button>
        <div className="cms-segmented" role="group" aria-label="View">
          <button type="button" aria-pressed={view === "board"} onClick={() => chooseView("board")}>Board</button>
          <button type="button" aria-pressed={view === "list"} onClick={() => chooseView("list")}>List</button>
        </div>
      </>} />

    <div className="cms-toolbar">
      <Tabs label="Enquiry type" value={kind} onChange={setKind} tabs={[
        { value: "all", label: "All", badge: enquiries?.length },
        { value: "project", label: "Projects", badge: enquiries?.filter((row) => row.kind === "project").length },
        { value: "partnership", label: "Partnerships", badge: enquiries?.filter((row) => row.kind === "partnership").length },
        { value: "collaborator", label: "Collaborators", badge: enquiries?.filter((row) => row.kind === "collaborator").length },
        { value: "complaint", label: "Complaints", badge: enquiries?.filter((row) => row.kind === "complaint").length },
        { value: "privacy", label: "Data requests", badge: enquiries?.filter((row) => row.kind === "privacy").length },
      ]} />
      <SearchInput value={query} onChange={setQuery} placeholder="Search name, organisation, message or tag" label="Search enquiries" />
    </div>
    {pipelineValue > 0 && <p className="cms-hint">Open pipeline in this view: <b>{kes(pipelineValue)}</b></p>}

    {enquiries === undefined ? <Card><Skeleton rows={6} /></Card>
      : enquiries.length === 0 ? <Card><EmptyState icon="↘" title="No enquiries yet">Messages from Start a Project, Contact, Partnerships and Work With Us arrive here.</EmptyState></Card>
      : view === "board" ? <>
        <div className="cms-board" aria-label="Enquiry pipeline">
          {columns.map((stage) => {
            const cards = filtered.filter((row) => stageOf(row) === stage);
            return <section key={stage} className={`cms-board-col${dragging ? " cms-board-droppable" : ""}`} aria-label={stage}
              onDragOver={(event) => { if (dragging && editable) event.preventDefault(); }}
              onDrop={() => { if (dragging) void moveTo(dragging, stage); setDragging(null); }}>
              <header><StatusPill status={stage} /><span>{cards.length}</span></header>
              <div className="cms-board-cards">
                {cards.map((row) => <article key={row._id} className="cms-board-card" draggable={editable} onDragStart={() => setDragging(row._id)} onDragEnd={() => setDragging(null)}>
                  <button type="button" onClick={() => openItem(row._id)}>
                    <b>{row.name}</b>
                    <small>{row.organisation || row.email}</small>
                    <span className="cms-board-tags">
                      <span className="cms-chip">{KIND_LABEL[row.kind]}</span>
                      {row.estimatedValue ? <span className="cms-chip cms-chip-green">{kes(row.estimatedValue)}</span> : null}
                      {row.followUpAt && row.followUpAt < Date.now() + 86_400_000 && !CLOSED.includes(stage) ? <span className="cms-chip cms-chip-amber">Follow up {relativeTime(row.followUpAt)}</span> : null}
                    </span>
                    <small className="cms-board-when">{relativeTime(row.createdAt)}{row.ownerEmail ? ` · ${row.ownerEmail.split("@")[0]}` : ""}</small>
                  </button>
                </article>)}
                {!cards.length && <p className="cms-board-empty">{dragging ? "Drop here" : "Nothing here"}</p>}
              </div>
            </section>;
          })}
        </div>
        <label className="cms-inline-check"><input type="checkbox" checked={showClosed} onChange={(event) => setShowClosed(event.target.checked)} />Show Lost and Not a fit</label>
      </>
      : <Card padded={false}>
        <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>Received</th><th>Name</th><th>Type</th><th>Stage</th><th>Owner</th><th>Follow up</th><th className="cms-num">Value</th></tr></thead>
          <tbody>
            {filtered.map((row) => <tr key={row._id} onClick={() => openItem(row._id)} className="cms-clickable">
              <td>{relativeTime(row.createdAt)}</td>
              <td><button type="button" className="cms-link-button" onClick={(event) => { event.stopPropagation(); openItem(row._id); }}><b>{row.name}</b></button><small className="cms-cell-sub">{row.organisation || row.email}</small></td>
              <td>{KIND_LABEL[row.kind]}</td>
              <td><StatusPill status={stageOf(row)} /></td>
              <td>{row.ownerEmail?.split("@")[0] ?? "—"}</td>
              <td>{row.followUpAt ? relativeTime(row.followUpAt) : "—"}</td>
              <td className="cms-num">{kes(row.estimatedValue) || "—"}</td>
            </tr>)}
          </tbody>
        </table></div>
        {!filtered.length && <EmptyState icon="⌕" title="Nothing matches">Try another word or type.</EmptyState>}
      </Card>}

    <Drawer open={Boolean(selected)} title={selected ? selected.name : ""} onClose={() => openItem(null)} wide>
      {selected && <EnquiryDetail key={selected._id} enquiry={selected} />}
    </Drawer>
  </div>;
}

export function EnquiryDetail({ enquiry }: { enquiry: Enquiry }) {
  const { canEdit, isOwner, openItem, viewer } = useCms();
  const { toast, confirm } = useUi();
  const isApplication = enquiry.kind === "application";
  const role = enquiry.opportunityTitle ?? enquiry.opportunity?.replace(/-/g, " ") ?? "this opportunity";
  const noun = isApplication ? "application" : "enquiry";
  const editable = canEdit(isApplication ? "applications" : "enquiries");
  const timeline = useQuery(api.crm.timeline, { id: enquiry._id });
  const members = useQuery(api.cms.listMembers, {});
  const crmStatus = useQuery(api.crm.status, {});
  const templates = useQuery(api.crm.listTemplates, {});
  const update = useMutation(api.crm.updateEnquiry);
  const addNote = useMutation(api.crm.addNote);
  const deleteNote = useMutation(api.crm.deleteNote);
  const sendReply = useMutation(api.crm.sendReply);
  const saveTemplate = useMutation(api.crm.saveTemplate);
  const deleteEnquiry = useMutation(api.cms.deleteEnquiry);
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<"details" | "reply">("details");
  const [subject, setSubject] = useState(isApplication ? `Your application for ${role}` : `Re: your enquiry to The Gathering & Co.`);
  const [body, setBody] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState<string | null>(null);

  const people = useMemo(() => {
    const list = new Set<string>([...(members?.rootEmails ?? []), ...(members?.members ?? []).filter((member) => member.status === "Active" && member.role !== "Viewer").map((member) => member.email)]);
    if (viewer.email) list.add(viewer.email);
    if (enquiry.ownerEmail) list.add(enquiry.ownerEmail);
    return [...list].sort();
  }, [members, viewer.email, enquiry.ownerEmail]);

  const change = async (patch: Parameters<typeof update>[0], message = "Updated") => {
    try { await update(patch); toast(message); } catch (error) { toast(errorMessage(error), "error"); }
  };

  const fill = (text: string) => text
    .replaceAll("{name}", enquiry.name.split(" ")[0])
    .replaceAll("{fullName}", enquiry.name)
    .replaceAll("{organisation}", enquiry.organisation ?? "your organisation")
    .replaceAll("{role}", role)
    .replaceAll("{sender}", viewer.name?.split(" ")[0] ?? "The Gathering & Co.");

  const details: [string, string | undefined][] = isApplication ? [
    ["Email", enquiry.email], ["Phone", enquiry.phone], ["Based in", enquiry.location], ["Could start", enquiry.timeframe], ["Portfolio", enquiry.portfolio], ["Experience", enquiry.summary],
  ] : [
    ["Email", enquiry.email], ["Phone", enquiry.phone], ["Organisation", enquiry.organisation], ["Type of work", enquiry.type], ["Location", enquiry.location],
    ["Timeframe", enquiry.timeframe], ["Audience", enquiry.audience], ["Platform", enquiry.platform], ["Area", enquiry.area], ["Portfolio", enquiry.portfolio],
    ["Opportunity", enquiry.opportunity], ["Summary", enquiry.summary],
  ];

  return <div className="cms-enquiry">
    <div className="cms-enquiry-head">
      <div>
        <p className="cms-kicker">{isApplication ? `Application · ${role}` : `${KIND_LABEL[enquiry.kind]} enquiry`} · {dateTime(enquiry.createdAt)}</p>
        <p className="cms-enquiry-contact"><a href={`mailto:${enquiry.email}`}>{enquiry.email}</a>{enquiry.phone && <> · <a href={`tel:${enquiry.phone.replace(/\s/g, "")}`}>{enquiry.phone}</a></>}</p>
      </div>
      <StatusPill status={isApplication ? enquiry.reviewStage ?? "New" : stageOf(enquiry)} />
    </div>

    <div className="cms-form-grid cms-enquiry-controls">
      {isApplication
        ? <SelectField label="Review stage" half value={enquiry.reviewStage ?? "New"} options={[...APPLICATION_STAGES]} disabled={!editable} onChange={(event) => void change({ id: enquiry._id, reviewStage: event.target.value as ApplicationStage }, `Moved to ${event.target.value}`)} />
        : <SelectField label="Stage" half value={stageOf(enquiry)} options={[...STAGES]} disabled={!editable} onChange={(event) => void change({ id: enquiry._id, stage: event.target.value as Stage }, `Moved to ${event.target.value}`)} />}
      <SelectField label="Owner" half value={enquiry.ownerEmail ?? ""} placeholder="Unassigned" options={people} disabled={!editable} onChange={(event) => void change({ id: enquiry._id, ownerEmail: event.target.value || null }, "Owner updated")} />
      <TextField label="Follow up on" half type="date" disabled={!editable} value={enquiry.followUpAt ? new Date(enquiry.followUpAt + 3 * 3600_000).toISOString().slice(0, 10) : ""}
        onChange={(event) => void change({ id: enquiry._id, followUpAt: event.target.value ? Date.parse(`${event.target.value}T09:00:00+03:00`) : null }, event.target.value ? "Follow-up set" : "Follow-up cleared")} />
      {isApplication
        ? <Rating value={enquiry.rating} disabled={!editable} onChange={(value) => void change({ id: enquiry._id, rating: value }, value ? `Rated ${value} out of 5` : "Rating cleared")} />
        : <EstimatedValue enquiry={enquiry} disabled={!editable} onSave={(value) => void change({ id: enquiry._id, estimatedValue: value }, "Value saved")} />}
      <div className="cms-field">
        <span className="cms-label">Tags</span>
        <div className="cms-taglist">
          {(enquiry.tags ?? []).map((tag) => <span key={tag} className="cms-tag">{tag}{editable && <button type="button" aria-label={`Remove ${tag}`} onClick={() => void change({ id: enquiry._id, tags: (enquiry.tags ?? []).filter((item) => item !== tag) }, "Tag removed")}>×</button>}</span>)}
          {editable && <input value={tagDraft} placeholder="Add a tag" aria-label="Add a tag" onChange={(event) => setTagDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter" && tagDraft.trim()) { event.preventDefault(); void change({ id: enquiry._id, tags: [...(enquiry.tags ?? []), tagDraft.trim()] }, "Tag added"); setTagDraft(""); } }} />}
        </div>
      </div>
    </div>

    <Tabs label={isApplication ? "Application sections" : "Enquiry sections"} value={tab} onChange={setTab} tabs={[{ value: "details", label: isApplication ? "Application & history" : "Message & history" }, { value: "reply", label: "Reply" }]} />

    {tab === "details" ? <>
      {isApplication && <p className="cms-label">Why they are a good fit</p>}
      <blockquote className="cms-enquiry-message">{enquiry.message}</blockquote>
      <dl className="cms-dl">
        {details.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{label === "Portfolio" && /^https:\/\//.test(value!) ? <a href={value} target="_blank" rel="noopener noreferrer">{value}</a> : value}</dd></div>)}
        {(enquiry.answers ?? []).map((answer) => <div key={answer.label}><dt>{answer.label}</dt><dd>{answer.value}</dd></div>)}
        {(enquiry.attachments ?? []).map((file) => <div key={file.storageId}><dt>{file.label}</dt><dd>{file.url ? <a href={file.url} target="_blank" rel="noopener noreferrer" download={file.fileName}>{file.fileName} <span aria-hidden="true">↓</span></a> : file.fileName}{file.size ? <span className="cms-quiet"> · {Math.max(1, Math.round(file.size / 1024))} KB</span> : null}</dd></div>)}
        {(enquiry.sourcePath || enquiry.utmSource) && <div><dt>Came from</dt><dd>{enquiry.sourcePath ?? "—"}{enquiry.utmSource ? ` · ${enquiry.utmSource}${enquiry.utmMedium ? ` / ${enquiry.utmMedium}` : ""}${enquiry.utmCampaign ? ` · ${enquiry.utmCampaign}` : ""}` : ""}</dd></div>}
        {enquiry.consentText && <div><dt>Consent given</dt><dd>{enquiry.consentText}</dd></div>}
      </dl>

      {isApplication && <InterviewScheduler enquiry={enquiry} disabled={!editable} />}

      <h3 className="cms-subhead">Notes & history</h3>
      {editable && <form className="cms-note-form" onSubmit={async (event) => {
        event.preventDefault();
        if (!note.trim()) return;
        setBusy("note");
        try { await addNote({ id: enquiry._id, body: note }); setNote(""); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
      }}>
        <TextArea label="Add a note" rows={2} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Call summary, next steps, budget notes…" />
        <Button type="submit" size="sm" variant="secondary" busy={busy === "note"} disabled={!note.trim()}>Add note</Button>
      </form>}
      {timeline === undefined ? <Skeleton rows={3} /> : <ol className="cms-timeline">
        {timeline.map((item) => <li key={item._id} className={`cms-timeline-${item.kind}`}>
          <span className="cms-timeline-dot" aria-hidden="true">{item.kind === "email" ? "✉" : item.kind === "note" ? "✎" : "•"}</span>
          <div>
            <p>{item.body}</p>
            <small>{item.author.split("@")[0]} · {dateTime(item.createdAt)}
              {item.kind === "note" && (item.author === viewer.email || isOwner) && <button type="button" className="cms-link-button cms-danger-text" onClick={async () => { try { await deleteNote({ id: item._id }); } catch (error) { toast(errorMessage(error), "error"); } }}>Delete</button>}
            </small>
          </div>
        </li>)}
        <li className="cms-timeline-change"><span className="cms-timeline-dot" aria-hidden="true">↘</span><div><p>{isApplication ? "Application received" : "Enquiry received"}</p><small>{dateTime(enquiry.createdAt)}</small></div></li>
      </ol>}
    </> : <div className="cms-reply">
      {crmStatus && !crmStatus.emailConfigured && <Notice tone="info" title="Sending from the CMS isn't switched on yet.">Write your reply here, then use “Open in your email app”. To send directly, add a Resend key in the Convex settings (see the setup guide).</Notice>}
      {templates && templates.length > 0 && <SelectField label="Start from a template" value="" placeholder="Choose a template…" options={templates.map((template) => ({ value: template._id, label: template.name }))}
        onChange={(event) => { const template = templates.find((item) => item._id === event.target.value); if (template) { setSubject(fill(template.subject)); setBody(fill(template.body)); } }} />}
      <TextField label="Subject" value={subject} onChange={(event) => setSubject(event.target.value)} />
      <TextArea label="Message" rows={10} value={body} onChange={(event) => setBody(event.target.value)} placeholder={isApplication ? `Hi ${enquiry.name.split(" ")[0]},\n\nThank you for applying for ${role}…` : `Hi ${enquiry.name.split(" ")[0]},\n\nThank you for getting in touch…`} help="Templates can use {name}, {fullName}, {organisation}, {role} and {sender}." />
      <div className="cms-inline-actions">
        {crmStatus?.emailConfigured && editable && <Button variant="primary" busy={busy === "send"} disabled={!body.trim() || !subject.trim()} onClick={async () => {
          setBusy("send");
          try { await sendReply({ id: enquiry._id, subject, body }); toast("Reply sending. It will appear in the history."); setBody(""); setTab("details"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
        }}>Send reply</Button>}
        <a className={`cms-button cms-button-${crmStatus?.emailConfigured ? "ghost" : "primary"} cms-button-md`} href={`mailto:${enquiry.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}>Open in your email app</a>
        {editable && templateName === null && <Button variant="ghost" disabled={!body.trim() || !subject.trim()} onClick={() => setTemplateName(subject.slice(0, 60))}>Save as template</Button>}
      </div>
      {templateName !== null && <form className="cms-inline-form" onSubmit={async (event) => {
        event.preventDefault();
        if (!templateName.trim()) return;
        try { await saveTemplate({ name: templateName, subject, body }); toast("Template saved"); setTemplateName(null); } catch (error) { toast(errorMessage(error), "error"); }
      }}>
        <TextField label="Template name" value={templateName} autoFocus onChange={(event) => setTemplateName(event.target.value)} />
        <Button type="submit" variant="secondary" size="sm">Save template</Button>
        <Button variant="ghost" size="sm" onClick={() => setTemplateName(null)}>Cancel</Button>
      </form>}
      <TemplateManager />
    </div>}

    {isOwner && <div className="cms-danger-zone">
      <Button variant="ghost" size="sm" className="cms-danger-text" onClick={async () => {
        if (!(await confirm({ title: `Delete the ${noun} from ${enquiry.name}?`, body: `This permanently removes the ${noun}, its files and its notes. It can't be undone.`, confirmLabel: "Delete permanently", tone: "danger" }))) return;
        try { await deleteEnquiry({ id: enquiry._id }); toast(isApplication ? "Application deleted" : "Enquiry deleted"); openItem(null); } catch (error) { toast(errorMessage(error), "error"); }
      }}>Delete {noun}</Button>
    </div>}
  </div>;
}

/** Pick an interview date and time, with a joining link and notes. Saving emails the applicant. */
function InterviewScheduler({ enquiry, disabled }: { enquiry: Enquiry; disabled: boolean }) {
  const { toast, confirm } = useUi();
  const save = useMutation(api.crm.scheduleInterview);
  const [when, setWhen] = useState(toLocalInput(enquiry.interviewAt));
  const [link, setLink] = useState(enquiry.interviewLink ?? "");
  const [notes, setNotes] = useState(enquiry.interviewNotes ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const dirty = when !== toLocalInput(enquiry.interviewAt) || link !== (enquiry.interviewLink ?? "") || notes !== (enquiry.interviewNotes ?? "");

  const saveIt = async () => {
    const at = fromLocalInput(when);
    if (!at) { toast("Choose the interview date and time.", "error"); return; }
    if (at <= Date.now()) { toast("Choose a date and time in the future.", "error"); return; }
    setBusy("save");
    try { await save({ id: enquiry._id, at, link, notes }); toast("Interview saved. The applicant will get an invitation email."); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
  };

  const clearIt = async () => {
    if (!(await confirm({ title: "Clear the interview details?", body: "The applicant keeps the earlier email. No new email is sent.", confirmLabel: "Clear interview", tone: "danger" }))) return;
    setBusy("clear");
    try { await save({ id: enquiry._id, at: null, link: "", notes: "" }); setWhen(""); setLink(""); setNotes(""); toast("Interview cleared"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
  };

  return <details className="cms-details cms-interview" open={!enquiry.interviewAt}>
    <summary>{enquiry.interviewAt ? <>Interview · {dateTime(enquiry.interviewAt)}{enquiry.interviewLink ? " · joining link added" : ""}</> : "Schedule an interview"}</summary>
    <div className="cms-form-grid">
      <TextField label="Date and time (Nairobi time)" type="datetime-local" half value={when} disabled={disabled} onChange={(event) => setWhen(event.target.value)} />
      <TextField label="Joining link (starts with https://)" half value={link} disabled={disabled} placeholder="https://meet.google.com/…" onChange={(event) => setLink(event.target.value)} />
      <TextArea label="Notes for the applicant" rows={3} value={notes} disabled={disabled} help="Shown in the invitation email: who they will meet and what to prepare." onChange={(event) => setNotes(event.target.value)} />
    </div>
    {!disabled && <div className="cms-inline-actions">
      <Button size="sm" variant="primary" busy={busy === "save"} disabled={!dirty || !when} onClick={() => void saveIt()}>Save & send invitation</Button>
      {enquiry.interviewAt && <Button size="sm" variant="ghost" busy={busy === "clear"} onClick={() => void clearIt()}>Clear interview</Button>}
    </div>}
  </details>;
}

/** A 1–5 score the reviewers give an application. Click the same star again to clear it. */
export function Rating({ value, disabled, onChange }: { value?: number; disabled: boolean; onChange: (value: number | null) => void }) {
  return <div className="cms-field cms-field-half">
    <span className="cms-label">Rating</span>
    <div className="cms-rating" role="group" aria-label="Rating out of 5">
      {[1, 2, 3, 4, 5].map((star) => <button key={star} type="button" disabled={disabled} aria-pressed={Boolean(value && star <= value)} aria-label={`${star} out of 5`}
        className={value && star <= value ? "cms-star cms-star-on" : "cms-star"} onClick={() => onChange(value === star ? null : star)}>★</button>)}
      <small className="cms-quiet">{value ? `${value} out of 5` : "Not rated"}</small>
    </div>
  </div>;
}

/** Stars shown on cards and in tables. */
export function Stars({ value }: { value?: number }) {
  if (!value) return null;
  return <span className="cms-stars" aria-label={`Rated ${value} out of 5`}>{"★".repeat(value)}<span aria-hidden="true">{"★".repeat(5 - value)}</span></span>;
}

function EstimatedValue({ enquiry, disabled, onSave }: { enquiry: Enquiry; disabled: boolean; onSave: (value: number | null) => void }) {
  const [value, setValue] = useState(enquiry.estimatedValue ? String(enquiry.estimatedValue) : "");
  return <TextField label="Estimated value (KES)" half inputMode="numeric" disabled={disabled} value={value} placeholder="e.g. 1500000"
    onChange={(event) => setValue(event.target.value.replace(/[^\d]/g, ""))}
    onBlur={() => { const next = value ? Number(value) : null; if ((next ?? undefined) !== enquiry.estimatedValue) onSave(next); }} />;
}

function TemplateManager() {
  const templates = useQuery(api.crm.listTemplates, {});
  const remove = useMutation(api.crm.deleteTemplate);
  const { canEdit } = useCms();
  const { toast, confirm } = useUi();
  if (!templates?.length || !(canEdit("enquiries") || canEdit("applications"))) return null;
  return <details className="cms-details">
    <summary>Manage templates ({templates.length})</summary>
    <ul className="cms-simple-list">
      {templates.map((template) => <li key={template._id}><span><b>{template.name}</b><small>{template.subject}</small></span>
        <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => { if (await confirm({ title: `Delete the “${template.name}” template?`, confirmLabel: "Delete", tone: "danger" })) { try { await remove({ id: template._id }); toast("Template deleted"); } catch (error) { toast(errorMessage(error), "error"); } } }}>Delete</Button>
      </li>)}
    </ul>
  </details>;
}
