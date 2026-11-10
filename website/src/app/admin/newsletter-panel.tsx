"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { Button, Card, EmptyState, Notice, PageHeader, Skeleton, StatusPill, TextArea, TextField, dateTime, errorMessage, relativeTime, useUi } from "./cms-ui";

type Campaign = Doc<"campaigns">;

export function NewsletterPanel() {
  const { itemId, openItem, canEdit, role } = useCms();
  const { toast } = useUi();
  const campaigns = useQuery(api.newsletter.listCampaigns, {}) as Campaign[] | undefined;
  const status = useQuery(api.newsletter.status, {});
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  const save = useMutation(api.newsletter.saveCampaign);
  const editable = canEdit("newsletter");

  if (itemId) {
    const campaign = itemId === "new" ? null : campaigns?.find((row) => row._id === itemId);
    if (itemId !== "new" && campaigns === undefined) return <div className="cms-page"><Skeleton rows={8} /></div>;
    if (itemId !== "new" && !campaign) return <div className="cms-page"><EmptyState icon="?" title="Newsletter not found" action={<Button onClick={() => openItem(null)}>All newsletters</Button>} /></div>;
    return <CampaignEditor key={itemId} campaign={campaign ?? null} subscribed={status?.subscribed ?? 0} emailConfigured={Boolean(status?.emailConfigured)} siteUrlConfigured={Boolean(status?.siteUrlConfigured)} ownerSends={Boolean(settings?.requireApproval) && role !== "Owner"} />;
  }

  return <div className="cms-page">
    <PageHeader kicker="Audience" title="Newsletter" description="Write and send updates to your subscribers. Every email carries a one-click unsubscribe link."
      actions={editable && <Button variant="primary" icon="+" onClick={async () => {
        try { const id = await save({ subject: "Untitled newsletter", body: "" }); openItem(id); } catch (error) { toast(errorMessage(error), "error"); }
      }}>New newsletter</Button>} />
    {status && !status.emailConfigured && <Notice tone="info" title="Sending isn't switched on yet.">You can write and save newsletters now. To send them, add a Resend key and SITE_URL in the Convex settings (see the setup guide).</Notice>}
    <div className="cms-stat-grid cms-stat-grid-compact">
      <div className="cms-stat cms-stat-green"><span>Subscribers</span><b>{status?.subscribed ?? "–"}</b><small>Will receive the next send</small></div>
      <div className="cms-stat"><span>Sent</span><b>{campaigns?.filter((row) => row.status === "Sent").length ?? "–"}</b><small>Newsletters so far</small></div>
    </div>
    <Card padded={false}>
      {campaigns === undefined ? <div className="cms-pad"><Skeleton rows={4} /></div> : campaigns.length === 0
        ? <EmptyState icon="✈" title="No newsletters yet">Start with a short update: a recent gathering, an upcoming event, an article worth reading.</EmptyState>
        : <ul className="cms-entry-list">
          {campaigns.map((row) => <li key={row._id} className="cms-entry-row">
            <span className="cms-thumb cms-thumb-empty" aria-hidden="true">✈</span>
            <button type="button" className="cms-entry-main" onClick={() => openItem(row._id)}>
              <b>{row.subject}</b>
              <small>{row.status === "Sent" ? `Sent ${dateTime(row.sentAt)} to ${row.sentCount ?? 0} of ${row.recipients ?? 0}` : row.status === "Sending" ? `Sending… ${row.sentCount ?? 0} of ${row.recipients ?? 0}` : `Edited ${relativeTime(row.updatedAt)} by ${row.updatedBy.split("@")[0]}`}</small>
            </button>
            <div className="cms-entry-meta"><StatusPill status={row.status} /></div>
          </li>)}
        </ul>}
    </Card>
  </div>;
}

function CampaignEditor({ campaign, subscribed, emailConfigured, siteUrlConfigured, ownerSends }: { campaign: Campaign | null; subscribed: number; emailConfigured: boolean; siteUrlConfigured: boolean; ownerSends: boolean }) {
  const { openItem, canEdit, viewer, setDirty } = useCms();
  const { toast, confirm } = useUi();
  const save = useMutation(api.newsletter.saveCampaign);
  const duplicate = useMutation(api.newsletter.duplicateCampaign);
  const remove = useMutation(api.newsletter.deleteCampaign);
  const sendTest = useMutation(api.newsletter.sendTest);
  const send = useMutation(api.newsletter.sendCampaign);
  const [subject, setSubject] = useState(campaign?.subject === "Untitled newsletter" ? "" : campaign?.subject ?? "");
  const [preheader, setPreheader] = useState(campaign?.preheader ?? "");
  const [body, setBody] = useState(campaign?.body ?? "");
  const [testTo, setTestTo] = useState(viewer.email ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const locked = campaign ? campaign.status === "Sent" || campaign.status === "Sending" : false;
  const editable = canEdit("newsletter") && !locked;
  const dirty = Boolean(campaign) && (subject !== (campaign!.subject === "Untitled newsletter" ? "" : campaign!.subject) || preheader !== (campaign!.preheader ?? "") || body !== campaign!.body);
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const persist = async () => {
    const id = await save({ id: campaign?._id, subject: subject || "Untitled newsletter", preheader: preheader || undefined, body });
    setDirty(false);
    return id as Id<"campaigns">;
  };

  return <div className="cms-page">
    <div className="cms-editor-top">
      <button type="button" className="cms-back" onClick={() => openItem(null)}>← Newsletters</button>
      <div className="cms-editor-state">{dirty && <span className="cms-unsaved">● Unsaved changes</span>}{campaign && <StatusPill status={campaign.status} />}</div>
    </div>
    {campaign?.status === "Sending" && <Notice tone="info" title="Sending now.">{campaign.sentCount ?? 0} of {campaign.recipients ?? 0} delivered so far. This page updates by itself.</Notice>}
    {campaign?.status === "Sent" && <Notice tone="success" title={`Sent ${dateTime(campaign.sentAt)}.`}>{campaign.sentCount ?? 0} delivered{campaign.failedCount ? `, ${campaign.failedCount} failed` : ""}. Duplicate it to send something similar.</Notice>}
    {campaign?.status === "Failed" && <Notice tone="danger" title="Sending stopped.">{campaign.error ?? "Something went wrong."} You can try again.</Notice>}

    <div className="cms-editor-layout">
      <div className="cms-editor-main">
        <Card>
          <div className="cms-stack">
            <TextField label="Subject line" required value={subject} disabled={!editable} maxLength={160} showCount onChange={(event) => setSubject(event.target.value)} placeholder="What's this update about?" />
            <TextField label="Preview text" value={preheader} disabled={!editable} maxLength={140} showCount onChange={(event) => setPreheader(event.target.value)} help="The grey line shown after the subject in most inboxes." />
            <TextArea label="Message" rows={16} value={body} disabled={!editable} onChange={(event) => setBody(event.target.value)}
              help="Blank line between paragraphs · **bold** · [link text](https://…). Links must start with https://." />
          </div>
        </Card>
        <Card title="Preview">
          <div className="cms-email-preview">
            <div className="cms-email-head">the gathering<span>&amp;</span>co.</div>
            <div className="cms-email-body">
              {body.trim() ? body.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).map((part, partIndex) => {
                if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
                const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
                return link ? <a key={partIndex} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a> : part;
              })}</p>) : <p className="cms-quiet">Your message will appear here.</p>}
            </div>
            <div className="cms-email-foot">You&apos;re receiving this because you subscribed on our website. Unsubscribe</div>
          </div>
        </Card>
      </div>
      <aside className="cms-editor-side">
        <Card title="Save & send">
          <div className="cms-publish">
            {editable && <Button variant="secondary" className="cms-block" busy={busy === "save"} onClick={async () => { setBusy("save"); try { const id = await persist(); toast("Saved"); if (!campaign) openItem(id, { replace: true }); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); } }}>Save</Button>}
            {editable && <>
              <TextField label="Send a test to" type="email" value={testTo} onChange={(event) => setTestTo(event.target.value)} />
              <Button variant="ghost" className="cms-block" busy={busy === "test"} disabled={!emailConfigured || !campaign} onClick={async () => { setBusy("test"); try { const id = await persist(); await sendTest({ id, to: testTo }); toast(`Test sent to ${testTo}`); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); } }}>Send test</Button>
              <hr className="cms-rule" />
              {ownerSends ? <p className="cms-hint">An Owner sends newsletters. Save it and let them know it&apos;s ready.</p>
                : <Button variant="primary" className="cms-block" busy={busy === "send"} disabled={!emailConfigured || !siteUrlConfigured || !campaign || subscribed === 0} onClick={async () => {
                  if (!(await confirm({ title: `Send to ${subscribed} ${subscribed === 1 ? "subscriber" : "subscribers"}?`, body: <>“{subject || "Untitled newsletter"}” goes out now. This can&apos;t be undone.</>, confirmLabel: "Send now" }))) return;
                  setBusy("send");
                  try { const id = await persist(); await send({ id }); toast("Sending started"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
                }}>Send to {subscribed} {subscribed === 1 ? "subscriber" : "subscribers"}</Button>}
              {!emailConfigured && <p className="cms-hint">Sending needs a Resend key on Convex.</p>}
              {emailConfigured && !siteUrlConfigured && <p className="cms-hint">Sending needs SITE_URL on Convex for unsubscribe links.</p>}
            </>}
          </div>
        </Card>
        {campaign && <Card>
          <div className="cms-stack">
            <Button variant="ghost" className="cms-block" onClick={async () => { try { const id = await duplicate({ id: campaign._id }); toast("Copy created"); openItem(id); } catch (error) { toast(errorMessage(error), "error"); } }}>Duplicate</Button>
            {editable && <Button variant="ghost" className="cms-block cms-danger-text" onClick={async () => {
              if (!(await confirm({ title: "Delete this newsletter?", confirmLabel: "Delete", tone: "danger" }))) return;
              try { await remove({ id: campaign._id }); setDirty(false); toast("Deleted"); openItem(null); } catch (error) { toast(errorMessage(error), "error"); }
            }}>Delete</Button>}
          </div>
        </Card>}
      </aside>
    </div>
  </div>;
}
