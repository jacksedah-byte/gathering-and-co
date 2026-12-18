"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { Button, Card, EmptyState, PageHeader, SearchInput, Skeleton, StatusPill, Tabs, dateTime, downloadFile, errorMessage, relativeTime, toCsv, useNow, useUi } from "./cms-ui";

type Subscriber = Doc<"subscribers">;

export default function SubscribersPanel() {
  const { canEdit, navigate } = useCms();
  const { toast, confirm } = useUi();
  const subscribers = useQuery(api.cms.listSubscribers, {}) as Subscriber[] | undefined;
  const updateStatus = useMutation(api.cms.updateSubscriberStatus);
  const remove = useMutation(api.cms.deleteSubscriber);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | Subscriber["status"]>("Subscribed");
  const pendingCount = (subscribers ?? []).filter((row) => row.status === "Pending").length;
  const editable = canEdit("newsletter");
  const now = useNow();

  const visible = useMemo(() => (subscribers ?? [])
    .filter((row) => filter === "All" || row.status === filter)
    .filter((row) => `${row.email} ${row.source}`.toLowerCase().includes(query.trim().toLowerCase())), [subscribers, filter, query]);

  const thisMonth = (subscribers ?? []).filter((row) => row.createdAt > now - 30 * 86_400_000 && row.status === "Subscribed").length;

  return <div className="cms-page">
    <PageHeader kicker="Audience" title="Subscribers" description="People who joined the newsletter from the website footer. Each sign-up records the consent they gave."
      actions={<>
        <Button variant="ghost" disabled={!visible.length} onClick={() => downloadFile(`subscribers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv([["Email", "Status", "Source", "Subscribed", "Consent"], ...visible.map((row) => [row.email, row.status, row.source, dateTime(row.createdAt), row.consentText ?? ""])]))}>Export CSV</Button>
        <Button variant="primary" onClick={() => navigate("newsletter")}>Write a newsletter</Button>
      </>} />
    <div className="cms-stat-grid cms-stat-grid-compact">
      <div className="cms-stat cms-stat-green"><span>Subscribed</span><b>{subscribers?.filter((row) => row.status === "Subscribed").length ?? "–"}</b></div>
      <div className="cms-stat"><span>New in 30 days</span><b>{subscribers ? thisMonth : "–"}</b></div>
      <div className="cms-stat"><span>Waiting to confirm</span><b>{subscribers ? pendingCount : "–"}</b></div>
      <div className="cms-stat"><span>Unsubscribed</span><b>{subscribers?.filter((row) => row.status === "Unsubscribed").length ?? "–"}</b></div>
    </div>
    <div className="cms-toolbar">
      <Tabs label="Filter subscribers" value={filter} onChange={setFilter} tabs={[{ value: "Subscribed", label: "Subscribed" }, { value: "Pending", label: "Pending", badge: pendingCount || undefined }, { value: "Unsubscribed", label: "Unsubscribed" }, { value: "All", label: "All" }]} />
      <SearchInput value={query} onChange={setQuery} placeholder="Search email or source" label="Search subscribers" />
    </div>
    <Card padded={false}>
      {subscribers === undefined ? <div className="cms-pad"><Skeleton rows={5} /></div> : subscribers.length === 0
        ? <EmptyState icon="✉" title="No subscribers yet">The sign-up form is in the website footer. You can switch it on or off in Settings.</EmptyState>
        : visible.length === 0 ? <EmptyState icon="⌕" title="Nobody matches" />
        : <div className="cms-table-wrap"><table className="cms-table">
          <thead><tr><th>Email</th><th>Status</th><th>Joined</th><th>Source</th><th><span className="cms-visually-hidden">Actions</span></th></tr></thead>
          <tbody>{visible.map((row) => <tr key={row._id}>
            <td><b>{row.email}</b>{row.consentAt && <small className="cms-cell-sub">Consent recorded {dateTime(row.consentAt)}</small>}</td>
            <td><StatusPill status={row.status} /></td>
            <td title={dateTime(row.createdAt)}>{relativeTime(row.createdAt)}</td>
            <td>{row.source}</td>
            <td className="cms-num">{editable && <div className="cms-inline-actions cms-justify-end">
              <Button size="sm" variant="ghost" onClick={async () => {
                try { await updateStatus({ id: row._id, status: row.status === "Subscribed" ? "Unsubscribed" : "Subscribed" }); toast(row.status === "Subscribed" ? "Unsubscribed" : "Resubscribed"); } catch (error) { toast(errorMessage(error), "error"); }
              }}>{row.status === "Subscribed" ? "Unsubscribe" : row.status === "Pending" ? "Send confirmation again" : "Resubscribe"}</Button>
              <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => {
                if (!(await confirm({ title: `Delete ${row.email}?`, body: "Their subscription and consent record are deleted for good.", confirmLabel: "Delete", tone: "danger" }))) return;
                try { await remove({ id: row._id }); toast("Subscriber deleted"); } catch (error) { toast(errorMessage(error), "error"); }
              }}>Delete</Button>
            </div>}</td>
          </tr>)}</tbody>
        </table></div>}
    </Card>
  </div>;
}
