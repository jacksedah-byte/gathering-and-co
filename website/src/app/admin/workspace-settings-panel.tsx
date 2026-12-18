"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import CmsMediaField from "../cms-media-field";
import SettingsPanel from "./settings-panel";
import { useCms } from "./cms-context";
import { Button, Card, Notice, PageHeader, SelectField, Skeleton, Tabs, TextArea, TextField, Toggle, dateTime, errorMessage, useUi } from "./cms-ui";

type Tab = "website" | "workspace" | "footer" | "history";

export function SettingsArea() {
  const [tab, setTab] = useState<Tab>("website");
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("tab");
    if (value === "workspace" || value === "footer" || value === "history") requestAnimationFrame(() => setTab(value));
  }, []);
  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Settings" description="Contact details, announcements, search defaults, publishing rules and the website footer." />
    <Tabs label="Settings sections" value={tab} onChange={setTab} tabs={[
      { value: "website", label: "Website details" },
      { value: "workspace", label: "Publishing & privacy" },
      { value: "footer", label: "Footer links" },
      { value: "history", label: "History" },
    ]} />
    <div className="cms-tab-body">
      {tab === "website" ? <SettingsPanel /> : tab === "history" ? <SettingsHistory /> : <WorkspaceSettings section={tab} />}
    </div>
  </div>;
}

type Settings = {
  requireApproval: boolean;
  enquiryRetentionMonths: number;
  registrationRetentionMonths: number;
  subscriberRetentionMonths: number;
  emailLogRetentionMonths: number;
  cookieConsentRetentionMonths: number;
  analyticsRetentionMonths: number;
  analyticsEnabled: boolean;
  cookieNoticeEnabled: boolean;
  cookieNoticeText: string;
  seoDefaultDescription: string;
  seoDefaultImage?: string;
  organizationLegalName: string;
  footerColumns: { title: string; links: { label: string; href: string }[] }[];
};

function pick(remote: Settings): Settings {
  return {
    requireApproval: remote.requireApproval,
    enquiryRetentionMonths: remote.enquiryRetentionMonths,
    registrationRetentionMonths: remote.registrationRetentionMonths,
    subscriberRetentionMonths: remote.subscriberRetentionMonths ?? 12,
    emailLogRetentionMonths: remote.emailLogRetentionMonths ?? 12,
    cookieConsentRetentionMonths: remote.cookieConsentRetentionMonths ?? 12,
    analyticsRetentionMonths: remote.analyticsRetentionMonths ?? 13,
    analyticsEnabled: remote.analyticsEnabled,
    cookieNoticeEnabled: remote.cookieNoticeEnabled,
    cookieNoticeText: remote.cookieNoticeText,
    seoDefaultDescription: remote.seoDefaultDescription,
    seoDefaultImage: remote.seoDefaultImage,
    organizationLegalName: remote.organizationLegalName,
    footerColumns: remote.footerColumns.map((column) => ({ title: column.title, links: column.links.map((link) => ({ label: link.label, href: link.href })) })),
  };
}

function WorkspaceSettings({ section }: { section: "workspace" | "footer" }) {
  const { canEdit, isOwner, setDirty } = useCms();
  const { toast } = useUi();
  const remote = useQuery(api.site.getAdminCmsSettings, {});
  const save = useMutation(api.site.saveCmsSettings);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const editable = canEdit("settings");

  useEffect(() => {
    if (remote && !draft) requestAnimationFrame(() => setDraft(pick(remote as Settings)));
  }, [remote, draft]);
  const dirty = Boolean(remote && draft) && JSON.stringify(pick(remote as Settings)) !== JSON.stringify(draft);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  if (!draft) return <Card><Skeleton rows={6} /></Card>;
  const set = (patch: Partial<Settings>) => setDraft({ ...draft, ...patch });
  const setColumn = (index: number, patch: Partial<Settings["footerColumns"][number]>) => set({ footerColumns: draft.footerColumns.map((column, i) => (i === index ? { ...column, ...patch } : column)) });

  const saveBar = editable && <div className="cms-save-bar">
    <span>{dirty ? "● Unsaved changes" : "All changes saved"}</span>
    {dirty && <Button variant="ghost" onClick={() => setDraft(pick(remote as Settings))}>Discard</Button>}
    <Button variant="primary" busy={busy} disabled={!dirty} onClick={async () => {
      setBusy(true);
      try { await save({ settings: draft }); setDirty(false); toast("Settings saved"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(false); }
    }}>Save settings</Button>
  </div>;

  if (section === "footer") return <>
    <Card title="Footer columns" description="The link columns at the bottom of every page. Up to four columns.">
      <div className="cms-footer-editor">
        {draft.footerColumns.map((column, index) => <fieldset key={index} className="cms-footer-col">
          <legend className="cms-visually-hidden">Column {index + 1}</legend>
          <div className="cms-footer-col-head">
            <TextField label="Column heading" value={column.title} disabled={!editable} onChange={(event) => setColumn(index, { title: event.target.value })} />
            <div className="cms-row-tools">
              <button type="button" aria-label="Move column left" disabled={!editable || index === 0} onClick={() => { const cols = [...draft.footerColumns]; [cols[index - 1], cols[index]] = [cols[index], cols[index - 1]]; set({ footerColumns: cols }); }}>←</button>
              <button type="button" aria-label="Move column right" disabled={!editable || index === draft.footerColumns.length - 1} onClick={() => { const cols = [...draft.footerColumns]; [cols[index + 1], cols[index]] = [cols[index], cols[index + 1]]; set({ footerColumns: cols }); }}>→</button>
              <button type="button" aria-label={`Remove ${column.title || "column"}`} disabled={!editable} onClick={() => set({ footerColumns: draft.footerColumns.filter((_, i) => i !== index) })}>×</button>
            </div>
          </div>
          <ol className="cms-footer-links">
            {column.links.map((link, linkIndex) => <li key={linkIndex}>
              <input aria-label="Link text" placeholder="Link text" value={link.label} disabled={!editable} onChange={(event) => setColumn(index, { links: column.links.map((item, i) => (i === linkIndex ? { ...item, label: event.target.value } : item)) })} />
              <input aria-label="Link address" placeholder="/page or https://" value={link.href} disabled={!editable} onChange={(event) => setColumn(index, { links: column.links.map((item, i) => (i === linkIndex ? { ...item, href: event.target.value } : item)) })} />
              <div className="cms-row-tools">
                <button type="button" aria-label="Move up" disabled={!editable || linkIndex === 0} onClick={() => { const links = [...column.links]; [links[linkIndex - 1], links[linkIndex]] = [links[linkIndex], links[linkIndex - 1]]; setColumn(index, { links }); }}>↑</button>
                <button type="button" aria-label="Remove link" disabled={!editable} onClick={() => setColumn(index, { links: column.links.filter((_, i) => i !== linkIndex) })}>×</button>
              </div>
            </li>)}
          </ol>
          {editable && <button type="button" className="cms-add-row" onClick={() => setColumn(index, { links: [...column.links, { label: "", href: "/" }] })}>+ Add link</button>}
        </fieldset>)}
      </div>
      {editable && draft.footerColumns.length < 4 && <Button size="sm" icon="+" onClick={() => set({ footerColumns: [...draft.footerColumns, { title: "New column", links: [] }] })}>Add column</Button>}
    </Card>
    {saveBar}
  </>;

  return <>
    <Card title="Publishing" description="Who can put things live.">
      <Toggle label="Owners approve before anything goes live" help="Editors can draft and submit for review. Only Owners publish, schedule, unpublish and send newsletters." checked={draft.requireApproval} disabled={!isOwner} onChange={(value) => set({ requireApproval: value })} />
      {!isOwner && <p className="cms-hint">Only Owners can change this.</p>}
    </Card>
    <Card title="Search & sharing defaults" description="Used when a page doesn't have its own.">
      <div className="cms-form-grid">
        <TextField label="Legal organisation name" value={draft.organizationLegalName} disabled={!editable} onChange={(event) => set({ organizationLegalName: event.target.value })} help="Used in search-engine details about the organisation." />
        <TextArea label="Default search description" rows={2} maxLength={170} showCount value={draft.seoDefaultDescription} disabled={!editable} onChange={(event) => set({ seoDefaultDescription: event.target.value })} />
        <CmsMediaField label="Default link preview image" kind="image" value={draft.seoDefaultImage ?? ""} disabled={!editable} onChange={(value) => set({ seoDefaultImage: value || undefined })} helpText="1200 × 630 works best on WhatsApp, LinkedIn and X." />
      </div>
    </Card>
    <Card title="Privacy" description="What the website collects, and for how long.">
      <div className="cms-stack">
        <Toggle label="Count visits" help="Anonymous, cookie-free daily page counts. No personal data is stored." checked={draft.analyticsEnabled} disabled={!isOwner} onChange={(value) => set({ analyticsEnabled: value })} />
        <Toggle label="Show a privacy notice banner" help="A small dismissible notice at the bottom of the website." checked={draft.cookieNoticeEnabled} disabled={!editable} onChange={(value) => set({ cookieNoticeEnabled: value })} />
        {draft.cookieNoticeEnabled && <TextArea label="Notice text" rows={2} maxLength={300} showCount value={draft.cookieNoticeText} disabled={!editable} onChange={(event) => set({ cookieNoticeText: event.target.value })} />}
        <div className="cms-form-grid">
          <SelectField label="Keep enquiries for" half value={String(draft.enquiryRetentionMonths)} disabled={!isOwner} options={[6, 12, 24, 36, 60].map((n) => ({ value: String(n), label: `${n} months after the last activity` }))} onChange={(event) => set({ enquiryRetentionMonths: Number(event.target.value) })} help="Includes their notes and uploaded files." />
          <SelectField label="Keep event registrations for" half value={String(draft.registrationRetentionMonths)} disabled={!isOwner} options={[3, 6, 12, 24].map((n) => ({ value: String(n), label: `${n} months after the event` }))} onChange={(event) => set({ registrationRetentionMonths: Number(event.target.value) })} />
          <SelectField label="Keep unsubscribed or unconfirmed subscribers for" half value={String(draft.subscriberRetentionMonths)} disabled={!isOwner} options={[0, 3, 6, 12, 24].map((n) => ({ value: String(n), label: n === 0 ? "Never remove" : `${n} months after they leave or last change` }))} onChange={(event) => set({ subscriberRetentionMonths: Number(event.target.value) })} help="Active subscribers are never removed by this rule." />
          <SelectField label="Keep email and message logs for" half value={String(draft.emailLogRetentionMonths)} disabled={!isOwner} options={[0, 3, 6, 12, 24, 36].map((n) => ({ value: String(n), label: n === 0 ? "Never remove" : `${n} months` }))} onChange={(event) => set({ emailLogRetentionMonths: Number(event.target.value) })} />
          <SelectField label="Keep cookie choices for" half value={String(draft.cookieConsentRetentionMonths)} disabled={!isOwner} options={[0, 3, 6, 12, 24].map((n) => ({ value: String(n), label: n === 0 ? "Never remove" : `${n} months` }))} onChange={(event) => set({ cookieConsentRetentionMonths: Number(event.target.value) })} help="Anonymous choices from the cookie banner, with no names." />
          <SelectField label="Keep daily visit counts for" half value={String(draft.analyticsRetentionMonths)} disabled={!isOwner} options={[12, 13, 24, 36, 60].map((n) => ({ value: String(n), label: `${n} months` }))} onChange={(event) => set({ analyticsRetentionMonths: Number(event.target.value) })} help="Anonymous page, goal and source counts." />
        </div>
        <p className="cms-hint">Rules run every night at 02:30 Nairobi time. The Data &amp; privacy screen shows how many records the next run would remove.</p>
      </div>
    </Card>
    {saveBar}
  </>;
}

const HISTORY_KINDS: { kind: string; label: string }[] = [
  { kind: "siteSettings", label: "Website details" },
  { kind: "cmsSettings", label: "Publishing, privacy & footer" },
  { kind: "design", label: "Design & identity" },
  { kind: "partnerSettings", label: "Partner carousel" },
  { kind: "form:project", label: "Project form" },
  { kind: "form:partnership", label: "Partnership form" },
  { kind: "form:collaborator", label: "Collaborator form" },
];

function SettingsHistory() {
  const [kind, setKind] = useState(HISTORY_KINDS[0].kind);
  const rows = useQuery(api.site.listSettingsRevisions, { kind });
  const restore = useMutation(api.site.restoreSettingsRevision);
  const { role } = useCms();
  const { toast, confirm } = useUi();
  return <Card title="Earlier versions" description="The last 12 saved versions of each settings area. Restoring keeps the current version too.">
    <SelectField label="Settings area" value={kind} options={HISTORY_KINDS.map((item) => ({ value: item.kind, label: item.label }))} onChange={(event) => setKind(event.target.value)} />
    {rows === undefined ? <Skeleton rows={3} /> : rows.length === 0 ? <Notice tone="info">No earlier versions yet. One is kept every time this area is saved.</Notice> : <ol className="cms-history">
      {rows.map((row) => <li key={row.id}>
        <span><b>Before the change on {dateTime(row.savedAt)}</b><small>Saved by {row.savedBy}</small></span>
        {role !== "Viewer" && <Button size="sm" variant="ghost" onClick={async () => {
          if (!(await confirm({ title: "Restore this version?", body: "The current version is kept, so you can switch back.", confirmLabel: "Restore" }))) return;
          try { await restore({ id: row.id as Id<"settingsRevisions"> }); toast("Version restored"); } catch (error) { toast(errorMessage(error), "error"); }
        }}>Restore</Button>}
      </li>)}
    </ol>}
  </Card>;
}
