"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useCms } from "./cms-context";
import { Button, Card, Drawer, EmptyState, PageHeader, SearchInput, Skeleton, StatusPill, dateTime, errorMessage, relativeTime, useUi } from "./cms-ui";

type Person = {
  email: string;
  name: string;
  enquiries: number;
  applications: number;
  registrations: number;
  subscriber: "Subscribed" | "Pending" | "Unsubscribed" | null;
  lastAt: number;
  consentAt: number | null;
};

/** One row per person across enquiries, applications, event registrations and the newsletter. */
export default function PeoplePanel() {
  const { canEdit, openItem, itemId, navigate } = useCms();
  const { toast, confirm } = useUi();
  const [search, setSearch] = useState("");
  const people = useQuery(api.people.list, { search: search || undefined }) as Person[] | undefined;
  const selected = itemId ? people?.find((person) => person.email === itemId) ?? null : null;
  const detail = useQuery(api.people.detail, itemId ? { email: itemId } : "skip");
  const unsubscribe = useMutation(api.people.unsubscribeAll);
  const editable = canEdit("newsletter");

  return <div className="cms-page">
    <PageHeader kicker="Audience" title="People" description="Everyone who has written to us, applied, registered for an event or joined the newsletter, joined by email address." />
    <div className="cms-toolbar"><SearchInput value={search} onChange={setSearch} placeholder="Search by name or email" label="Search people" /></div>
    {people === undefined ? <Card><Skeleton rows={6} /></Card> : people.length === 0
      ? <Card><EmptyState icon="♟" title="No people yet">Enquiries, applications, registrations and subscribers appear here.</EmptyState></Card>
      : <Card padded={false}><div className="cms-table-wrap"><table className="cms-table">
        <thead><tr><th>Person</th><th>Enquiries</th><th>Applications</th><th>Events</th><th>Newsletter</th><th>Last activity</th></tr></thead>
        <tbody>{people.map((person) => <tr key={person.email} className="cms-clickable" onClick={() => openItem(person.email)}>
          <td><button type="button" className="cms-link-button" onClick={(event) => { event.stopPropagation(); openItem(person.email); }}><b>{person.name || person.email.split("@")[0]}</b></button><small className="cms-cell-sub">{person.email}</small></td>
          <td>{person.enquiries || "—"}</td>
          <td>{person.applications || "—"}</td>
          <td>{person.registrations || "—"}</td>
          <td>{person.subscriber ? <StatusPill status={person.subscriber === "Subscribed" ? "Published" : person.subscriber === "Pending" ? "Scheduled" : "Archived"} label={person.subscriber} /> : "—"}</td>
          <td>{relativeTime(person.lastAt)}</td>
        </tr>)}</tbody>
      </table></div></Card>}
    {people && <p className="cms-hint">Showing {people.length} {people.length === 1 ? "person" : "people"}. Open a row to see all contact and consent.</p>}

    <Drawer open={Boolean(selected)} title={selected ? selected.name || selected.email : ""} onClose={() => openItem(null)} wide>
      {selected && <div className="cms-stack">
        <dl className="cms-dl">
          <div><dt>Email</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd></div>
          <div><dt>Consent</dt><dd>{selected.consentAt ? `Given ${dateTime(selected.consentAt)}` : "No recorded consent"}</dd></div>
          <div><dt>Newsletter</dt><dd>{selected.subscriber ?? "Not subscribed"}</dd></div>
        </dl>
        {editable && selected.subscriber !== "Unsubscribed" && <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
          if (!(await confirm({ title: `Unsubscribe ${selected.email} from all newsletter email?`, body: "Event and enquiry emails (such as registration confirmations) still go out.", confirmLabel: "Unsubscribe", tone: "danger" }))) return;
          try { await unsubscribe({ email: selected.email }); toast("Unsubscribed from newsletter email"); } catch (error) { toast(errorMessage(error), "error"); }
        }}>Unsubscribe from all newsletter email</Button>}
        <h3 className="cms-subhead">Messages & applications ({detail ? detail.enquiries.length : "…"})</h3>
        {detail === undefined ? <Skeleton rows={3} /> : detail.enquiries.length === 0 ? <p className="cms-quiet">No enquiries or applications.</p>
          : <ul className="cms-simple-list">{detail.enquiries.map((row) => <li key={row._id}>
            <span><b>{row.kind === "application" ? `Application: ${row.opportunityTitle ?? row.opportunity ?? "Opportunity"}` : `${row.kind} enquiry`}</b><small>{dateTime(row.createdAt)} · {row.kind === "application" ? row.reviewStage ?? "New" : row.stage ?? row.status} · {row.message.slice(0, 90)}</small></span>
            {row.kind === "application" ? <Button size="sm" variant="ghost" onClick={() => navigate("applications", row._id)}>Open</Button> : <Button size="sm" variant="ghost" onClick={() => navigate("enquiries", row._id)}>Open</Button>}
          </li>)}</ul>}
        <h3 className="cms-subhead">Event registrations ({detail ? detail.registrations.length : "…"})</h3>
        {detail === undefined ? <Skeleton rows={2} /> : detail.registrations.length === 0 ? <p className="cms-quiet">No event registrations.</p>
          : <ul className="cms-simple-list">{detail.registrations.map((row) => <li key={row._id}>
            <span><b>{row.eventTitle}</b><small>{dateTime(row.createdAt)} · {row.status} · code {row.code}</small></span>
            <Button size="sm" variant="ghost" onClick={() => navigate("registrations", row.eventId)}>Registrations</Button>
          </li>)}</ul>}
      </div>}
    </Drawer>
  </div>;
}
