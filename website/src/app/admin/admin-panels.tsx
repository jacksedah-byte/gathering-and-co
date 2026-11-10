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

export function RedirectsPanel() {
  const { canEdit } = useCms();
  const { toast, confirm } = useUi();
  const rows = useQuery(api.site.listRedirects, {}) as Redirect[] | undefined;
  const remove = useMutation(api.site.deleteRedirect);
  const [editing, setEditing] = useState<Redirect | "new" | null>(null);
  const [query, setQuery] = useState("");
  const editable = canEdit("redirects");
  const visible = (rows ?? []).filter((row) => `${row.from} ${row.to} ${row.note ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Redirects" description="Send old or short web addresses to the right page, so links in emails, print and search results keep working."
      actions={editable && <Button variant="primary" icon="+" onClick={() => setEditing("new")}>New redirect</Button>} />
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
    <Drawer open={editing !== null} title={editing === "new" ? "New redirect" : "Edit redirect"} onClose={() => setEditing(null)}>
      {editing !== null && <RedirectForm key={editing === "new" ? "new" : editing._id} row={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
    </Drawer>
  </div>;
}

function RedirectForm({ row, onDone }: { row: Redirect | null; onDone: () => void }) {
  const save = useMutation(api.site.saveRedirect);
  const { toast } = useUi();
  const [from, setFrom] = useState(row?.from ?? "/");
  const [to, setTo] = useState(row?.to ?? "/");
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

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Bin" description="Deleted content, partners and media stay here for 30 days before they're removed for good." />
    <Card padded={false}>
      {rows === undefined ? <div className="cms-pad"><Skeleton rows={4} /></div> : rows.length === 0
        ? <EmptyState icon="✓" title="The bin is empty">Anything you delete shows up here first, so mistakes are easy to undo.</EmptyState>
        : <ul className="cms-entry-list">
          {rows.map((row) => <li key={`${row.kind}-${row.id}`} className="cms-entry-row">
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
  const visible = (rows ?? []).filter((row) => `${row.action} ${row.entity} ${row.title} ${row.actor} ${row.detail ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()));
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
    <div className="cms-toolbar"><SearchInput value={query} onChange={setQuery} placeholder="Search by person, item or action" label="Search activity" /></div>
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
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  if (!isOwner) return <div className="cms-page"><PageHeader kicker="Admin" title="Data & privacy" /><Notice tone="info">Only Owners can look up or delete personal data.</Notice></div>;
  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Data & privacy" description="Answer requests from people about their data, and keep a backup of the website. Supports Kenya's Data Protection Act 2019." />
    <PersonLookup />
    <div className="cms-grid-2">
      <Card title="How long data is kept" description="Old records are removed automatically every night."
        actions={<Button size="sm" variant="ghost" onClick={() => navigate("settings")}>Change</Button>}>
        {settings === undefined ? <Skeleton rows={2} /> : <dl className="cms-dl">
          <div><dt>Closed enquiries</dt><dd>{settings.enquiryRetentionMonths} months after the last activity</dd></div>
          <div><dt>Event registrations</dt><dd>{settings.registrationRetentionMonths} months after the event</dd></div>
          <div><dt>Deleted content</dt><dd>30 days in the Bin</dd></div>
        </dl>}
      </Card>
      <Backup />
    </div>
  </div>;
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

