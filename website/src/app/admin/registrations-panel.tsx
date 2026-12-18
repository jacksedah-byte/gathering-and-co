"use client";

import { useMemo, useState } from "react";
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
  Skeleton,
  StatusPill,
  Tabs,
  TextArea,
  TextField,
  Toggle,
  dateTime,
  downloadFile,
  errorMessage,
  relativeTime,
  toCsv,
  useNow,
  useUi,
} from "./cms-ui";

type Registration = Doc<"registrations">;

export function RegistrationsPanel() {
  const { itemId, openItem, navigate } = useCms();
  const events = useQuery(api.events.registrationSummary, {});
  const now = useNow();
  const selected = itemId ? events?.find((event) => event.id === itemId) : undefined;

  if (itemId) {
    if (events === undefined) return <div className="cms-page"><Skeleton rows={6} /></div>;
    if (!selected) return <div className="cms-page"><EmptyState icon="?" title="Event not found" action={<Button onClick={() => openItem(null)}>All events</Button>}>It may have been deleted, or registration was switched off.</EmptyState></div>;
    return <GuestList event={selected} />;
  }

  return <div className="cms-page">
    <PageHeader kicker="Events" title="Registrations" description="Guest lists for events that take registrations on this website. Check people in at the door from a phone." />
    {events === undefined ? <Card><Skeleton rows={4} /></Card>
      : events.length === 0 ? <Card><EmptyState icon="✓" title="No events take registrations here yet" action={<Button variant="primary" onClick={() => navigate("events", "new")}>Create an event</Button>}>
          In an event, set Registration to “On this site” and a form appears on its page.
        </EmptyState></Card>
      : <div className="cms-tile-grid">
        {events.map((event) => {
          const past = event.startsAt ? event.startsAt < now : false;
          const fill = event.capacity ? Math.min(100, Math.round((event.confirmed / event.capacity) * 100)) : null;
          return <button type="button" key={event.id} className="cms-event-card" onClick={() => openItem(event.id)}>
            <span className="cms-date-chip">{event.startsAt ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(event.startsAt) : "TBC"}</span>
            <span className="cms-event-body">
              <b>{event.title}</b>
              <small>{event.startsAt ? dateTime(event.startsAt) : "No date yet"}{past ? " · past" : ""}</small>
              <span className="cms-event-stats"><span><b>{event.confirmed}</b> registered</span>{event.waitlist > 0 && <span><b>{event.waitlist}</b> waiting</span>}<span><b>{event.checkedIn}</b> checked in</span></span>
              {fill !== null && <span className="cms-meter" role="meter" aria-valuenow={fill} aria-valuemin={0} aria-valuemax={100} aria-label="Capacity used"><span style={{ width: `${fill}%` }} /></span>}
            </span>
            <StatusPill status={event.status} />
          </button>;
        })}
      </div>}
  </div>;
}

type EventSummary = { id: Id<"entries">; title: string; status: string; startsAt: number | null; capacity: number | null; confirmed: number; waitlist: number; checkedIn: number };

function GuestList({ event }: { event: EventSummary }) {
  const { openItem, canEdit, navigate } = useCms();
  const { toast, confirm } = useUi();
  const rows = useQuery(api.events.listRegistrations, { eventId: event.id }) as Registration[] | undefined;
  const checkIn = useMutation(api.events.checkIn);
  const setPayment = useMutation(api.events.setPaymentStatus);
  const updateStatus = useMutation(api.events.updateRegistration);
  const remove = useMutation(api.events.deleteRegistration);
  const [tab, setTab] = useState<"all" | "Confirmed" | "Waitlist" | "Cancelled">("all");
  const [query, setQuery] = useState("");
  const [doorMode, setDoorMode] = useState(false);
  const [adding, setAdding] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const editable = canEdit("registrations");

  const visible = useMemo(() => (rows ?? [])
    .filter((row) => (doorMode ? row.status === "Confirmed" : tab === "all" || row.status === tab))
    .filter((row) => !query.trim() || `${row.name} ${row.email} ${row.organisation ?? ""} ${row.code}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => doorMode ? a.name.localeCompare(b.name) : b.createdAt - a.createdAt), [rows, tab, query, doorMode]);

  const toggleCheckIn = async (row: Registration) => {
    try { await checkIn({ id: row._id, undo: Boolean(row.checkedInAt) }); toast(row.checkedInAt ? `${row.name} un-checked` : `${row.name} checked in`); } catch (error) { toast(errorMessage(error), "error"); }
  };

  const exportCsv = () => {
    const data = [["Name", "Email", "Phone", "Organisation", "Status", "Ticket", "Price", "Payment", "Checked in", "Registered", "Code"]];
    for (const row of rows ?? []) data.push([row.name, row.email, row.phone ?? "", row.organisation ?? "", row.status, row.ticket ?? "", row.ticketPrice ?? "", row.paymentStatus ?? "", row.checkedInAt ? dateTime(row.checkedInAt) : "", dateTime(row.createdAt), row.code]);
    downloadFile(`${event.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-guests.csv`, toCsv(data));
  };

  return <div className="cms-page">
    <button type="button" className="cms-back" onClick={() => openItem(null)}>← All events</button>
    <PageHeader kicker="Registrations" title={event.title} description={event.startsAt ? dateTime(event.startsAt) : undefined}
      actions={<>
        <Button variant="ghost" onClick={() => navigate("events", event.id)}>Edit event</Button>
        <Button variant="ghost" onClick={exportCsv} disabled={!rows?.length}>Export CSV</Button>
        {editable && <Button variant="ghost" onClick={() => setEmailing(true)} disabled={!rows?.some((row) => row.status === "Confirmed")}>Email guests</Button>}
        {editable && <Button variant="primary" icon="+" onClick={() => setAdding(true)}>Add guest</Button>}
      </>} />

    <div className="cms-stat-grid cms-stat-grid-compact">
      <div className="cms-stat"><span>Registered</span><b>{event.confirmed}{event.capacity ? <small> / {event.capacity}</small> : null}</b></div>
      <div className="cms-stat"><span>Waitlist</span><b>{event.waitlist}</b></div>
      <div className="cms-stat cms-stat-green"><span>Checked in</span><b>{event.checkedIn}</b><small>{event.confirmed ? `${Math.round((event.checkedIn / event.confirmed) * 100)}% of guests` : ""}</small></div>
    </div>

    <div className="cms-toolbar">
      {doorMode ? <p className="cms-door-title">Door check-in: tap a name to check them in.</p>
        : <Tabs label="Filter guests" value={tab} onChange={setTab} tabs={[
          { value: "all", label: "All", badge: rows?.length },
          { value: "Confirmed", label: "Confirmed", badge: rows?.filter((row) => row.status === "Confirmed").length },
          { value: "Waitlist", label: "Waitlist", badge: rows?.filter((row) => row.status === "Waitlist").length },
          { value: "Cancelled", label: "Cancelled", badge: rows?.filter((row) => row.status === "Cancelled").length },
        ]} />}
      <div className="cms-toolbar-right">
        <SearchInput value={query} onChange={setQuery} placeholder={doorMode ? "Type a name or code" : "Search guests"} label="Search guests" />
        {editable && <Toggle label="Door mode" checked={doorMode} onChange={setDoorMode} />}
      </div>
    </div>

    {rows === undefined ? <Card><Skeleton rows={6} /></Card>
      : rows.length === 0 ? <Card><EmptyState icon="✓" title="No registrations yet">Share the event page. Registrations appear here as they come in.</EmptyState></Card>
      : doorMode ? <ul className="cms-door-list">
        {visible.map((row) => <li key={row._id}>
          <button type="button" className={row.checkedInAt ? "cms-door-in" : ""} onClick={() => void toggleCheckIn(row)} aria-pressed={Boolean(row.checkedInAt)}>
            <span className="cms-door-check" aria-hidden="true">{row.checkedInAt ? "✓" : ""}</span>
            <span><b>{row.name}</b><small>{row.organisation || row.email} · {row.code}</small></span>
            <span className="cms-door-time">{row.checkedInAt ? new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: "Africa/Nairobi" }).format(row.checkedInAt) : "Check in"}</span>
          </button>
        </li>)}
        {!visible.length && <li className="cms-quiet">No confirmed guest matches “{query}”.</li>}
      </ul>
      : <Card padded={false}><div className="cms-table-wrap"><table className="cms-table">
        <thead><tr><th>Guest</th><th>Status</th><th>Ticket</th><th>Checked in</th><th>Registered</th><th><span className="cms-visually-hidden">Actions</span></th></tr></thead>
        <tbody>
          {visible.map((row) => <tr key={row._id}>
            <td><b>{row.name}</b><small className="cms-cell-sub">{row.email}{row.organisation ? ` · ${row.organisation}` : ""}{row.phone ? ` · ${row.phone}` : ""}</small></td>
            <td>{editable ? <select aria-label={`Status for ${row.name}`} value={row.status} onChange={async (change) => { try { await updateStatus({ id: row._id, status: change.target.value as Registration["status"] }); toast("Status updated"); } catch (error) { toast(errorMessage(error), "error"); } }}>
              <option>Confirmed</option><option>Waitlist</option><option>Cancelled</option></select> : <StatusPill status={row.status} />}</td>
            <td>{row.ticket ? <><b>{row.ticket}</b><small className="cms-cell-sub">{row.ticketPrice ?? "Free"}</small>{row.paymentStatus && row.paymentStatus !== "Free" && (editable
              ? <select aria-label={`Payment for ${row.name}`} value={row.paymentStatus} onChange={async (change) => { try { await setPayment({ id: row._id, paymentStatus: change.target.value as "Unpaid" | "Paid" }); toast("Payment updated"); } catch (error) { toast(errorMessage(error), "error"); } }}><option>Unpaid</option><option>Paid</option></select>
              : <small className="cms-cell-sub">{row.paymentStatus}</small>)}</> : "—"}</td>
            <td>{row.status === "Confirmed" && editable ? <Button size="sm" variant={row.checkedInAt ? "success" : "secondary"} onClick={() => void toggleCheckIn(row)}>{row.checkedInAt ? "✓ In" : "Check in"}</Button> : row.checkedInAt ? "✓" : "—"}</td>
            <td title={dateTime(row.createdAt)}>{relativeTime(row.createdAt)}</td>
            <td className="cms-num">{editable && <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
              if (!(await confirm({ title: `Remove ${row.name} from the guest list?`, body: "Their registration is deleted. If someone is waiting, the first person on the waitlist gets their place.", confirmLabel: "Remove", tone: "danger" }))) return;
              try { await remove({ id: row._id }); toast("Guest removed"); } catch (error) { toast(errorMessage(error), "error"); }
            }}>Remove</Button>}</td>
          </tr>)}
        </tbody>
      </table></div>{!visible.length && <EmptyState icon="⌕" title="Nobody matches">Try another name.</EmptyState>}</Card>}

    <Drawer open={adding} title="Add a guest" onClose={() => setAdding(false)}>
      {adding && <AddGuest eventId={event.id} onDone={() => setAdding(false)} />}
    </Drawer>
    <Drawer open={emailing} title="Email guests" onClose={() => setEmailing(false)}>
      {emailing && <EmailGuests eventId={event.id} eventTitle={event.title} onDone={() => setEmailing(false)} />}
    </Drawer>
  </div>;
}

function EmailGuests({ eventId, eventTitle, onDone }: { eventId: Id<"entries">; eventTitle: string; onDone: () => void }) {
  const send = useMutation(api.events.emailRegistrants);
  const { toast } = useUi();
  const [subject, setSubject] = useState(`Update about ${eventTitle}`);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <form className="cms-stack" onSubmit={async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const count = await send({ eventId, subject, message });
      toast(`Sending to ${count} confirmed ${count === 1 ? "guest" : "guests"}`);
      onDone();
    } catch (problem) { setError(errorMessage(problem)); } finally { setBusy(false); }
  }}>
    <p className="cms-quiet">Goes to every confirmed guest of this event. Use <code>{"{name}"}</code> for their first name. The same email is logged under Data &amp; privacy → Email delivery.</p>
    {error && <Notice tone="danger">{error}</Notice>}
    <TextField label="Subject" required value={subject} onChange={(event) => setSubject(event.target.value)} />
    <TextArea label="Message" rows={8} required value={message} onChange={(event) => setMessage(event.target.value)} />
    <div className="cms-inline-actions"><Button type="submit" variant="primary" busy={busy}>Send to confirmed guests</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
  </form>;
}

function AddGuest({ eventId, onDone }: { eventId: Id<"entries">; onDone: () => void }) {
  const add = useMutation(api.events.addRegistration);
  const status = useQuery(api.crm.status, {});
  const { toast } = useUi();
  const [form, setForm] = useState({ name: "", email: "", phone: "", organisation: "" });
  const [sendEmail, setSendEmail] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <form className="cms-stack" onSubmit={async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await add({ eventId, name: form.name, email: form.email, phone: form.phone || undefined, organisation: form.organisation || undefined, sendEmail: sendEmail && Boolean(status?.emailConfigured) });
      toast(`${form.name} added`);
      onDone();
    } catch (problem) { setError(errorMessage(problem)); } finally { setBusy(false); }
  }}>
    <p className="cms-quiet">For guests who registered by phone, email or at the door. They&apos;re added as confirmed, even if the event is full.</p>
    {error && <Notice tone="danger">{error}</Notice>}
    <TextField label="Full name" required value={form.name} autoFocus onChange={(event) => setForm({ ...form, name: event.target.value })} />
    <TextField label="Email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
    <TextField label="Phone" type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
    <TextField label="Organisation" value={form.organisation} onChange={(event) => setForm({ ...form, organisation: event.target.value })} />
    {status?.emailConfigured ? <Toggle label="Email them a confirmation" checked={sendEmail} onChange={setSendEmail} /> : <p className="cms-hint">Confirmation emails start working once email sending is set up.</p>}
    <div className="cms-inline-actions"><Button type="submit" variant="primary" busy={busy}>Add guest</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
  </form>;
}
