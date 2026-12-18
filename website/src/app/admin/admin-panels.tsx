"use client";

import { useMemo, useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import {
  Button,
  Card,
  Drawer,
  EmptyState,
  Notice,
  PageHeader,
  SearchInput,
  Skeleton,
  TextField,
  Toggle,
  dateTime,
  downloadFile,
  errorMessage,
  relativeTime,
  useUi,
} from "./cms-ui";

/* ------------------------------------------------------------------ */
/* Redirects                                                           */
/* ------------------------------------------------------------------ */

type Redirect = Doc<"redirects">;
type RedirectPrefill = { prefillFrom: string; prefillTo: string };
const isPrefill = (value: unknown): value is RedirectPrefill => Boolean(value && typeof value === "object" && "prefillFrom" in value);

export function RedirectsPanel() {
  const { canEdit } = useCms();
  const { toast, confirm } = useUi();
  const rows = useQuery(api.site.listRedirects, {}) as Redirect[] | undefined;
  const missing = useQuery(api.site.listNotFound, {});
  const remove = useMutation(api.site.deleteRedirect);
  const dismissMissing = useMutation(api.site.dismissNotFound);
  const clearMissing = useMutation(api.site.clearNotFound);
  const [editing, setEditing] = useState<Redirect | "new" | RedirectPrefill | null>(null);
  const [query, setQuery] = useState("");
  const editable = canEdit("redirects");
  const visible = (rows ?? []).filter((row) => `${row.from} ${row.to} ${row.note ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Redirects" description="Send old or short web addresses to the right page, so links in emails, print and search results keep working."
      actions={editable && <Button variant="primary" icon="+" onClick={() => setEditing("new")}>New redirect</Button>} />

    <Card title="Broken links" description="Addresses visitors asked for that don't exist. Turn the busy ones into redirects so the old link works again."
      actions={editable && (missing?.rows.length ?? 0) > 0 && <Button size="sm" variant="ghost" onClick={async () => {
        if (!(await confirm({ title: "Clear the broken links list?", body: "New broken addresses will be recorded again from now on. Existing redirects are not changed.", confirmLabel: "Clear list" }))) return;
        try { const count = await clearMissing({}); toast(`${count} removed`); } catch (error) { toast(errorMessage(error), "error"); }
      }}>Clear list</Button>}>
      {missing === undefined ? <Skeleton rows={3} /> : missing.rows.length === 0
        ? <p className="cms-quiet">No broken addresses recorded. The list fills when visitors open an old or wrong link.</p>
        : <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>Missing address</th><th className="cms-num">Visits</th><th>Last seen</th><th>Suggested destination</th><th><span className="cms-visually-hidden">Actions</span></th></tr></thead>
          <tbody>{missing.rows.slice(0, 40).map((row) => <tr key={row.id}>
            <td><code>{row.path}</code></td>
            <td className="cms-num">{row.hits.toLocaleString()}</td>
            <td title={dateTime(row.lastAt)}>{relativeTime(row.lastAt)}</td>
            <td>{row.suggestions.length === 0 ? <span className="cms-quiet">No close match</span> : <>
              <b><code>{row.suggestions[0].path}</code></b>
              <small className="cms-cell-sub">{row.suggestions[0].label} · {row.suggestions[0].reason}</small>
              {row.suggestions.length > 1 && <div className="cms-inline-actions">{row.suggestions.slice(1).map((suggestion) => editable ? <Button key={suggestion.path} size="sm" variant="ghost" title={`${suggestion.label} · ${suggestion.reason}`} onClick={() => setEditing({ prefillFrom: row.path, prefillTo: suggestion.path })}>Or {suggestion.path}</Button> : null)}</div>}
            </>}</td>
            <td className="cms-num">{editable && <div className="cms-inline-actions cms-justify-end">
              <Button size="sm" variant="secondary" onClick={() => setEditing({ prefillFrom: row.path, prefillTo: row.suggestions[0]?.path ?? "/" })}>Create redirect</Button>
              <Button size="sm" variant="ghost" onClick={async () => { try { await dismissMissing({ id: row.id }); toast("Removed from the list"); } catch (error) { toast(errorMessage(error), "error"); } }}>Ignore</Button>
            </div>}</td>
          </tr>)}</tbody>
        </table></div>}
      <p className="cms-hint">Suggestions compare the missing address with every published page and entry. Each broken address is counted once per visit. Creating a redirect removes it from this list.</p>
    </Card>

    {(rows?.length ?? 0) > 6 && <div className="cms-toolbar"><SearchInput value={query} onChange={setQuery} placeholder="Search addresses" label="Search redirects" /></div>}
    <Card padded={false}>
      {rows === undefined ? <div className="cms-pad"><Skeleton rows={4} /></div> : rows.length === 0
        ? <EmptyState icon="↪" title="No redirects yet" action={editable ? <Button variant="primary" onClick={() => setEditing("new")}>Create one</Button> : undefined}>
            Useful when a page moves, or for a short link like /summit that points to an event.
          </EmptyState>
        : <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>From</th><th>To</th><th>Type</th><th className="cms-num">Used</th><th><span className="cms-visually-hidden">Actions</span></th></tr></thead>
          <tbody>{visible.map((row) => <tr key={row._id}>
            <td><code>{row.from}</code>{row.note && <small className="cms-cell-sub">{row.note}</small>}</td>
            <td><code className="cms-break">{row.to}</code></td>
            <td>{row.permanent ? "Permanent" : "Temporary"}</td>
            <td className="cms-num" title={row.lastHitAt ? `Last used ${dateTime(row.lastHitAt)}` : undefined}>{row.hits.toLocaleString()}</td>
            <td className="cms-num">{editable && <div className="cms-inline-actions cms-justify-end">
              <Button size="sm" variant="ghost" onClick={() => setEditing(row)}>Edit</Button>
              <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
                if (!(await confirm({ title: `Delete the redirect from ${row.from}?`, body: "Anyone using the old address will see a “page not found” message.", confirmLabel: "Delete", tone: "danger" }))) return;
                try { await remove({ id: row._id }); toast("Redirect deleted"); } catch (error) { toast(errorMessage(error), "error"); }
              }}>Delete</Button>
            </div>}</td>
          </tr>)}</tbody>
        </table></div>}
    </Card>
    <p className="cms-hint">Redirects take up to a minute to start working.</p>
    <Drawer open={editing !== null} title={editing === "new" ? "New redirect" : isPrefill(editing) ? "New redirect from a broken link" : "Edit redirect"} onClose={() => setEditing(null)}>
      {editing !== null && <RedirectForm key={editing === "new" ? "new" : isPrefill(editing) ? `from-${editing.prefillFrom}` : editing._id} row={editing === "new" || isPrefill(editing) ? null : editing} initial={isPrefill(editing) ? { from: editing.prefillFrom, to: editing.prefillTo } : undefined} onDone={() => setEditing(null)} />}
    </Drawer>
  </div>;
}

function RedirectForm({ row, initial, onDone }: { row: Redirect | null; initial?: { from: string; to: string }; onDone: () => void }) {
  const save = useMutation(api.site.saveRedirect);
  const { toast } = useUi();
  const [from, setFrom] = useState(row?.from ?? initial?.from ?? "/");
  const [to, setTo] = useState(row?.to ?? initial?.to ?? "/");
  const [permanent, setPermanent] = useState(row?.permanent ?? true);
  const [note, setNote] = useState(row?.note ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <form className="cms-stack" onSubmit={async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try { await save({ id: row?._id, from, to, permanent, note: note || undefined }); toast("Redirect saved"); onDone(); } catch (problem) { setError(errorMessage(problem)); } finally { setBusy(false); }
  }}>
    {error && <Notice tone="danger">{error}</Notice>}
    <TextField label="Old address" required value={from} onChange={(event) => setFrom(event.target.value)} help="The path on this website, starting with /, e.g. /summit or /old-page." autoFocus />
    <TextField label="Send people to" required value={to} onChange={(event) => setTo(event.target.value)} help="A page on this website (/events/…) or a full https:// link." />
    <Toggle label="Permanent" help="Use for pages that have moved for good. Turn off for short-term links, like a campaign." checked={permanent} onChange={setPermanent} />
    <TextField label="Note (optional)" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Printed on the 2026 summit flyer" />
    <div className="cms-inline-actions"><Button type="submit" variant="primary" busy={busy}>Save redirect</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
  </form>;
}

/* ------------------------------------------------------------------ */
/* Bin                                                                 */
/* ------------------------------------------------------------------ */

export function BinPanel() {
  const { isOwner, role } = useCms();
  const { toast, confirm } = useUi();
  const rows = useQuery(api.site.listBin, {});
  const restore = useMutation(api.site.restoreFromBin);
  const purge = useMutation(api.site.purgeFromBin);
  const [busy, setBusy] = useState<string | null>(null);
  const [kind, setKind] = useState("all");
  const visible = (rows ?? []).filter((row) => kind === "all" || row.kind === kind);

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Bin" description="Deleted content, partners and media stay here for 30 days before they're removed for good." />
    {rows && rows.length > 0 && <div className="cms-toolbar"><label>Type<select aria-label="Filter bin by type" value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">All types</option><option value="entry">Content</option><option value="page">Pages</option><option value="partner">Partners</option><option value="media">Media</option></select></label></div>}
    <Card padded={false}>
      {rows === undefined ? <div className="cms-pad"><Skeleton rows={4} /></div> : rows.length === 0
        ? <EmptyState icon="✓" title="The bin is empty">Anything you delete shows up here first, so mistakes are easy to undo.</EmptyState>
        : visible.length === 0 ? <EmptyState icon="⌕" title="Nothing of this type in the bin" />
        : <ul className="cms-entry-list">
          {visible.map((row) => <li key={`${row.kind}-${row.id}`} className="cms-entry-row">
            <span className="cms-thumb cms-thumb-empty" aria-hidden="true">{row.kind === "media" ? "▧" : row.kind === "partner" ? "❖" : row.kind === "page" ? "▤" : "≡"}</span>
            <div className="cms-entry-main cms-entry-static">
              <b>{row.title}</b>
              <small>{row.type} · deleted {relativeTime(row.deletedAt)}{row.deletedBy ? ` by ${row.deletedBy.split("@")[0]}` : ""} · removed for good {relativeTime(row.purgeAt)}</small>
            </div>
            <div className="cms-inline-actions">
              {role !== "Viewer" && <Button size="sm" variant="secondary" busy={busy === `r-${row.id}`} onClick={async () => {
                setBusy(`r-${row.id}`);
                try { await restore({ kind: row.kind, id: row.id }); toast(`“${row.title}” restored${row.kind === "entry" || row.kind === "page" ? " as a draft" : ""}`); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
              }}>Restore</Button>}
              {isOwner && <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
                if (!(await confirm({ title: `Delete “${row.title}” for good?`, body: "This can't be undone.", confirmLabel: "Delete for good", tone: "danger" }))) return;
                try { await purge({ kind: row.kind, id: row.id }); toast("Deleted for good"); } catch (error) { toast(errorMessage(error), "error"); }
              }}>Delete for good</Button>}
            </div>
          </li>)}
        </ul>}
    </Card>
  </div>;
}

/* ------------------------------------------------------------------ */
/* Activity                                                            */
/* ------------------------------------------------------------------ */

export function ActivityPanel() {
  const rows = useQuery(api.cms.listActivity, {});
  const [query, setQuery] = useState("");
  const [entity, setEntity] = useState("all");
  const [range, setRange] = useState("all");
  const entities = [...new Set((rows ?? []).map((row) => row.entity))].sort();
  const latestAt = (rows ?? []).reduce((max, row) => Math.max(max, row.createdAt), 0);
  const cutoff = range === "all" || !latestAt ? 0 : latestAt - Number(range) * 86_400_000;
  const visible = (rows ?? []).filter((row) => (entity === "all" || row.entity === entity) && row.createdAt >= cutoff && `${row.action} ${row.entity} ${row.title} ${row.actor} ${row.detail ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
  const groups = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const row of visible) {
      const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Nairobi" }).format(row.createdAt);
      map.set(day, [...(map.get(day) ?? []), row]);
    }
    return [...map.entries()];
  }, [visible]);
  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Activity" description="Who changed what, and when. The latest 300 actions are kept." />
    <div className="cms-toolbar">
      <SearchInput value={query} onChange={setQuery} placeholder="Search by person, item or action" label="Search activity" />
      <div className="cms-toolbar-right">
        <label>Area<select aria-label="Filter activity by area" value={entity} onChange={(event) => setEntity(event.target.value)}><option value="all">All areas</option>{entities.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Date<select aria-label="Filter activity by date" value={range} onChange={(event) => setRange(event.target.value)}><option value="all">All time</option><option value="1">Last 24 hours</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label>
      </div>
    </div>
    {rows === undefined ? <Card><Skeleton rows={8} /></Card> : groups.length === 0 ? <Card><EmptyState icon="↺" title="Nothing to show" /></Card>
      : groups.map(([day, items]) => <Card key={day} title={day}>
        <ul className="cms-activity">
          {items.map((row) => <li key={row._id}>
            <span className="cms-activity-dot" aria-hidden="true" />
            <span><b>{row.action}</b> {row.entity.toLowerCase()} <q>{row.title}</q>{row.detail && <> · {row.detail}</>}<small>{row.actor} · {new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: "Africa/Nairobi" }).format(row.createdAt)}</small></span>
          </li>)}
        </ul>
      </Card>)}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Data & privacy                                                      */
/* ------------------------------------------------------------------ */

export function PrivacyPanel() {
  const { isOwner, navigate } = useCms();
  if (!isOwner) return <div className="cms-page"><PageHeader kicker="Admin" title="Data & privacy" /><Notice tone="info">Only Owners can look up or delete personal data.</Notice></div>;
  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Data & privacy" description="Answer requests from people about their data, and keep a backup of the website. Supports Kenya's Data Protection Act 2019." />
    <PersonLookup />
    <div className="cms-grid-2">
      <Card title="How long data is kept" description="Old records are removed automatically. The last column shows what the next nightly run would remove."
        actions={<Button size="sm" variant="ghost" onClick={() => navigate("settings")}>Change rules</Button>}>
        <RetentionSummary />
      </Card>
      <Backup />
      <CookieChoices />
      <EmailDelivery />
      <Processors />
    </div>
  </div>;
}

function RetentionSummary() {
  const data = useQuery(api.site.retentionSummary, {});
  if (data === undefined) return <Skeleton rows={3} />;
  return <>
    <div className="cms-table-wrap"><table className="cms-table cms-table-compact">
      <thead><tr><th>Rule</th><th>Kept for</th><th>Due to go</th></tr></thead>
      <tbody>{data.rules.map((rule) => <tr key={rule.key}>
        <td><b>{rule.label}</b><small className="cms-cell-sub">{rule.note}</small></td>
        <td>{rule.months > 0 ? `${rule.months} ${rule.months === 1 ? "month" : "months"}` : "Until removed by hand"}</td>
        <td><b>{rule.candidates}</b></td>
      </tr>)}</tbody>
    </table></div>
    <p className="cms-hint">{data.runsAt}. Counts are a preview; the overnight run checks each record again before deleting it.</p>
  </>;
}

function Processors() {
  return <Card title="Who processes your data" description="The outside services the website and CMS send data to. Review this list when your privacy notice changes.">
    <dl className="cms-dl">
      <div><dt>Convex</dt><dd>Hosts the website data, the CMS, form answers, registrations and uploaded files.</dd></div>
      <div><dt>Hosting</dt><dd>Serves the public website.</dd></div>
      <div><dt>Resend</dt><dd>Sends email (enquiry replies, confirmations, reminders, newsletters) when configured. Delivery events come back through its webhook.</dd></div>
      <div><dt>Sent</dt><dd>Sends SMS and WhatsApp event reminders when configured with SENT_API_KEY and SENT_PROJECT_ID.</dd></div>
      <div><dt>Paystack</dt><dd>Handles online ticket payments by card and M-Pesa when configured with PAYSTACK_SECRET_KEY.</dd></div>
      <div><dt>WorkOS</dt><dd>Sign-in for CMS team members.</dd></div>
      <div><dt>Chatwoot</dt><dd>Loads the chat widget, only if a visitor allows chat cookies.</dd></div>
      <div><dt>GatherOS and the Knowledge Hub</dt><dd>Receive enquiries, applications, registrations, subscribers and event changes through Connections.</dd></div>
    </dl>
  </Card>;
}

function CookieChoices() {
  const data = useQuery(api.site.cookieConsentSummary, {});
  return <Card title="Cookie choices" description="What visitors chose on the cookie banner. Only anonymous counts are kept, with no names or contact details.">
    {data === undefined ? <Skeleton rows={2} /> : <>
      <dl className="cms-dl">
        <div><dt>Choices recorded</dt><dd>{data.shown}{data.shown >= 200 ? "+" : ""}</dd></div>
        <div><dt>Allowed analytics</dt><dd>{data.analytics}</dd></div>
        <div><dt>Allowed chat</dt><dd>{data.chat}</dd></div>
      </dl>
      {data.recent.length > 0 && <ul className="cms-plain-list">{data.recent.slice(0, 8).map((row) => <li key={row._id}>{dateTime(row.createdAt)} · analytics {row.analytics ? "on" : "off"} · chat {row.chat ? "on" : "off"}{row.sourcePath ? ` · ${row.sourcePath}` : ""}</li>)}</ul>}
    </>}
  </Card>;
}

function EmailDelivery() {
  const data = useQuery(api.emailLog.list, {});
  const sendTest = useMutation(api.emailLog.sendTest);
  const { toast } = useUi();
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState(false);
  return <Card title="Email delivery" description="Every email the website tried to send. Send a test to check that messages reach the inbox.">
    {data === undefined ? <Skeleton rows={3} /> : <div className="cms-stack">
      <p className="cms-quiet">{data.configured ? `Sending as ${data.sender}.` : "Email sending is not set up yet. Add a Resend key and sender address on Convex."}{data.configured && !data.siteUrl ? " SITE_URL is missing, so links in emails may not work." : ""}</p>
      <form className="cms-inline-form" onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try { await sendTest({ to }); toast("Test email queued. Check the log below in a minute."); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(false); }
      }}>
        <TextField label="Send a test email to" type="email" required value={to} onChange={(event) => setTo(event.target.value)} placeholder="you@example.com" />
        <Button type="submit" variant="secondary" busy={busy} disabled={!data.configured}>Send test</Button>
      </form>
      {data.rows.length === 0 ? <p className="cms-quiet">No emails sent yet.</p>
        : <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>Email</th><th>Kind</th><th>Status</th><th>Sent</th></tr></thead>
          <tbody>{data.rows.slice(0, 15).map((row) => <tr key={row._id}>
            <td><b>{row.to}</b><small className="cms-cell-sub">{row.subject}</small></td>
            <td>{row.kind}</td>
            <td>{row.status === "sent" ? "✓ Sent" : `✕ Failed${row.error ? ` — ${row.error}` : ""}`}</td>
            <td title={dateTime(row.createdAt)}>{relativeTime(row.createdAt)}</td>
          </tr>)}</tbody>
        </table></div>}
    </div>}
  </Card>;
}

type Found = { email: string; export: unknown; counts: { subscribers: number; enquiries: number; registrations: number; cmsAccount: number } };

function PersonLookup() {
  const convex = useConvex();
  const erase = useMutation(api.site.erasePersonalData);
  const { toast, confirm } = useUi();
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const total = found ? found.counts.subscribers + found.counts.enquiries + found.counts.registrations : 0;

  return <Card title="Find someone's data" description="When someone asks what you hold about them, or asks you to delete it.">
    <form className="cms-inline-form" onSubmit={async (event) => {
      event.preventDefault();
      setBusy("find"); setError(""); setFound(null);
      try { setFound(await convex.query(api.site.findPersonalData, { email }) as Found); } catch (problem) { setError(errorMessage(problem)); } finally { setBusy(null); }
    }}>
      <TextField label="Email address" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
      <Button type="submit" variant="secondary" busy={busy === "find"}>Search</Button>
    </form>
    {error && <Notice tone="danger">{error}</Notice>}
    {found && <div className="cms-found">
      <ul className="cms-found-counts">
        <li><b>{found.counts.enquiries}</b> enquiries (with notes)</li>
        <li><b>{found.counts.registrations}</b> event registrations</li>
        <li><b>{found.counts.subscribers}</b> newsletter subscription</li>
        {found.counts.cmsAccount > 0 && <li><b>CMS account</b> — remove it under Team & access first</li>}
      </ul>
      {total === 0 ? <p className="cms-quiet">Nothing is stored for {found.email}.</p> : <div className="cms-inline-actions">
        <Button variant="secondary" onClick={() => downloadFile(`personal-data-${found.email}.json`, JSON.stringify(found.export, null, 2), "application/json")}>Download their data (JSON)</Button>
        <Button variant="danger" busy={busy === "erase"} disabled={found.counts.cmsAccount > 0} onClick={async () => {
          if (!(await confirm({ title: `Delete everything about ${found.email}?`, body: "Their enquiries, notes, registrations and subscription are deleted for good. Download a copy first if you need to send it to them.", confirmLabel: "Delete their data", tone: "danger", requireText: found.email }))) return;
          setBusy("erase");
          try { const result = await erase({ email: found.email, confirm: found.email }); toast(`Deleted ${result.enquiries} enquiries, ${result.registrations} registrations and ${result.subscribers} subscription.`); setFound(null); setEmail(""); } catch (problem) { toast(errorMessage(problem), "error"); } finally { setBusy(null); }
        }}>Delete their data</Button>
      </div>}
    </div>}
  </Card>;
}

function Backup() {
  const convex = useConvex();
  const logBackup = useMutation(api.site.logBackup);
  const { toast } = useUi();
  const [personal, setPersonal] = useState(false);
  const [busy, setBusy] = useState(false);
  return <Card title="Backup" description="Download all content, settings and media links as one file. Keep it somewhere safe.">
    <div className="cms-stack">
      <Toggle label="Include personal data" help="Enquiries, subscribers and registrations. Store this file securely." checked={personal} onChange={setPersonal} />
      <Button variant="secondary" busy={busy} onClick={async () => {
        setBusy(true);
        try {
          const backup = await convex.query(api.site.exportBackup, { includePersonalData: personal });
          await logBackup({ includePersonalData: personal });
          downloadFile(`gathering-and-co-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json");
          toast("Backup downloaded");
        } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(false); }
      }}>Download backup</Button>
    </div>
  </Card>;
}

