"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { Button, Card, EmptyState, Notice, PageHeader, SelectField, Skeleton, StatusPill, TextArea, TextField, dateTime, errorMessage, fromLocalInput, relativeTime, toLocalInput, useUi } from "./cms-ui";

type Campaign = Doc<"campaigns">;
type CampaignResult = { delivered: number; opened: number; clicked: number; bounced: number; complained: number; unsubscribed: number };

function webhookUrl() {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  if (!url) return null;
  return `${url.replace(/\/+$/, "").replace(/\.convex\.cloud$/, ".convex.site")}/resend/webhook`;
}

function rate(part: number, whole: number) {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–";
}

export function NewsletterPanel() {
  const { itemId, openItem, canEdit, role } = useCms();
  const { toast } = useUi();
  const campaigns = useQuery(api.newsletter.listCampaigns, {}) as Campaign[] | undefined;
  const status = useQuery(api.newsletter.status, {});
  const results = useQuery(api.newsletter.campaignStats, {});
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  const save = useMutation(api.newsletter.saveCampaign);
  const editable = canEdit("newsletter");

  if (itemId) {
    const campaign = itemId === "new" ? null : campaigns?.find((row) => row._id === itemId);
    if (itemId !== "new" && campaigns === undefined) return <div className="cms-page"><Skeleton rows={8} /></div>;
    if (itemId !== "new" && !campaign) return <div className="cms-page"><EmptyState icon="?" title="Newsletter not found" action={<Button onClick={() => openItem(null)}>All newsletters</Button>} /></div>;
    return <CampaignEditor key={itemId} campaign={campaign ?? null} subscribed={status?.subscribed ?? 0} segments={status?.segments ?? []} emailConfigured={Boolean(status?.emailConfigured)} siteUrlConfigured={Boolean(status?.siteUrlConfigured)} ownerSends={Boolean(settings?.requireApproval) && role !== "Owner"} results={campaign ? results?.stats[campaign._id] ?? null : null} />;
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
              <small>{row.status === "Sent" ? `Sent ${dateTime(row.sentAt)} to ${row.sentCount ?? 0} of ${row.recipients ?? 0}` : row.status === "Sending" ? `Sending… ${row.sentCount ?? 0} of ${row.recipients ?? 0}` : `Edited ${relativeTime(row.updatedAt)} by ${row.updatedBy.split("@")[0]}`}{row.status !== "Draft" && row.status !== "Failed" && results?.stats[row._id] ? ` · ${results.stats[row._id].opened} opened · ${results.stats[row._id].clicked} clicked${results.stats[row._id].bounced ? ` · ${results.stats[row._id].bounced} bounced` : ""}` : ""}</small>
            </button>
            <div className="cms-entry-meta"><StatusPill status={row.status} /></div>
          </li>)}
        </ul>}
    </Card>
    {results && results.problems.length > 0 && <Card title="Bounces and complaints" description="Addresses that could not receive a newsletter, or marked it as spam. Remove an address from Subscribers if it keeps failing.">
      <div className="cms-table-wrap"><table className="cms-table">
        <thead><tr><th>Email</th><th>Problem</th><th>Newsletter</th><th>When</th></tr></thead>
        <tbody>{results.problems.slice(0, 25).map((row) => <tr key={row.id}>
          <td><b>{row.email}</b></td>
          <td>{row.type === "bounced" ? "Bounced" : "Marked as spam"}{row.detail && <small className="cms-cell-sub">{row.detail}</small>}</td>
          <td>{row.campaignSubject}</td>
          <td title={dateTime(row.at)}>{relativeTime(row.at)}</td>
        </tr>)}</tbody>
      </table></div>
    </Card>}
    {results && !results.webhookConfigured && campaigns?.some((row) => row.status !== "Draft" && row.status !== "Failed") && <Notice tone="info" title="Bounce and delivery events are not switched on yet.">Add <code>RESEND_WEBHOOK_SECRET</code> on Convex, then point a Resend webhook at <code>{webhookUrl() ?? "your Convex site address"}/resend/webhook</code> to log bounces, complaints and deliveries automatically. Opens and clicks already work without it.</Notice>}
  </div>;
}

function CampaignEditor({ campaign, subscribed, segments, emailConfigured, siteUrlConfigured, ownerSends, results }: { campaign: Campaign | null; subscribed: number; segments: { source: string; count: number }[]; emailConfigured: boolean; siteUrlConfigured: boolean; ownerSends: boolean; results: CampaignResult | null }) {
  const { openItem, canEdit, viewer, setDirty } = useCms();
  const { toast, confirm } = useUi();
  const save = useMutation(api.newsletter.saveCampaign);
  const duplicate = useMutation(api.newsletter.duplicateCampaign);
  const remove = useMutation(api.newsletter.deleteCampaign);
  const sendTest = useMutation(api.newsletter.sendTest);
  const send = useMutation(api.newsletter.sendCampaign);
  const schedule = useMutation(api.newsletter.scheduleCampaign);
  const [subject, setSubject] = useState(campaign?.subject === "Untitled newsletter" ? "" : campaign?.subject ?? "");
  const [preheader, setPreheader] = useState(campaign?.preheader ?? "");
  const [body, setBody] = useState(campaign?.body ?? "");
  const [audience, setAudience] = useState(campaign?.audience ?? "");
  const [sendAt, setSendAt] = useState(toLocalInput(campaign?.scheduledAt));
  const [testTo, setTestTo] = useState(viewer.email ?? "");
  const [busy, setBusy] = useState<string | null>(null);
  const locked = campaign ? campaign.status === "Sent" || campaign.status === "Sending" : false;
  const editable = canEdit("newsletter") && !locked;
  const targetCount = audience ? segments.find((segment) => segment.source === audience)?.count ?? 0 : subscribed;
  const dirty = Boolean(campaign) && (subject !== (campaign!.subject === "Untitled newsletter" ? "" : campaign!.subject) || preheader !== (campaign!.preheader ?? "") || body !== campaign!.body || audience !== (campaign!.audience ?? "") || sendAt !== toLocalInput(campaign!.scheduledAt));
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  const persist = async () => {
    const at = fromLocalInput(sendAt) ?? null;
    const id = await save({ id: campaign?._id, subject: subject || "Untitled newsletter", preheader: preheader || undefined, body, audience: audience || undefined, scheduledAt: at });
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
    {campaign && campaign.status === "Draft" && campaign.scheduledAt && <Notice tone="info" title={`Scheduled for ${dateTime(campaign.scheduledAt)}.`}>It goes out automatically to the chosen group. Change or cancel the time below.</Notice>}
    {campaign && results && campaign.status !== "Draft" && <Card title="Results" description="Opens and clicks are measured with a small invisible image and wrapped links. Some inboxes block these, so real reads may be a little higher.">
      <div className="cms-stat-grid">
        <div className="cms-stat"><span>Delivered</span><b>{results.delivered}</b><small>{campaign.sentCount ?? 0} sent</small></div>
        <div className="cms-stat"><span>Opened</span><b>{results.opened}</b><small>{rate(results.opened, results.delivered || campaign.sentCount || 0)} of delivered</small></div>
        <div className="cms-stat"><span>Clicked</span><b>{results.clicked}</b><small>{rate(results.clicked, results.delivered || campaign.sentCount || 0)} of delivered</small></div>
        <div className="cms-stat"><span>Bounced</span><b>{results.bounced}</b><small>Not delivered</small></div>
        <div className="cms-stat"><span>Complaints</span><b>{results.complained}</b><small>Marked as spam</small></div>
        <div className="cms-stat"><span>Unsubscribed</span><b>{results.unsubscribed}</b><small>After this newsletter</small></div>
      </div>
    </Card>}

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
              <SelectField label="Send to" value={audience} options={[{ value: "", label: `All subscribers (${subscribed})` }, ...segments.map((segment) => ({ value: segment.source, label: `${segment.source} (${segment.count})` }))]} onChange={(event) => setAudience(event.target.value)} help="Groups follow where each person signed up." />
              <TextField label="Send a test to" type="email" value={testTo} onChange={(event) => setTestTo(event.target.value)} />
              <Button variant="ghost" className="cms-block" busy={busy === "test"} disabled={!emailConfigured || !campaign} onClick={async () => { setBusy("test"); try { const id = await persist(); await sendTest({ id, to: testTo }); toast(`Test sent to ${testTo}`); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); } }}>Send test</Button>
              <hr className="cms-rule" />
              {ownerSends ? <p className="cms-hint">An Owner sends newsletters. Save it and let them know it&apos;s ready.</p>
                : <>
                  <Button variant="primary" className="cms-block" busy={busy === "send"} disabled={!emailConfigured || !siteUrlConfigured || !campaign || targetCount === 0} onClick={async () => {
                    if (!(await confirm({ title: `Send to ${targetCount} ${targetCount === 1 ? "subscriber" : "subscribers"}?`, body: <>“{subject || "Untitled newsletter"}” goes out now. This can&apos;t be undone.</>, confirmLabel: "Send now" }))) return;
                    setBusy("send");
                    try { const id = await persist(); await send({ id }); toast("Sending started"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
                  }}>Send to {targetCount} {targetCount === 1 ? "subscriber" : "subscribers"}</Button>
                  <TextField label="Or send later (Nairobi time)" type="datetime-local" value={sendAt} onChange={(event) => setSendAt(event.target.value)} help="Saved with the newsletter. Clear it to cancel a scheduled send." />
                  {sendAt && <Button variant="secondary" className="cms-block" busy={busy === "schedule"} disabled={!emailConfigured || !siteUrlConfigured || !campaign || targetCount === 0} onClick={async () => {
                    setBusy("schedule");
                    try { const id = await persist(); await schedule({ id, at: fromLocalInput(sendAt) ?? null }); toast("Send time saved"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
                  }}>Save send time</Button>}
                </>}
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
