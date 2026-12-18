"use client";

import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Notice, PageHeader, TextField, dateTime, errorMessage, relativeTime } from "./cms-ui";

/** Owners only: the website's connection with the Knowledge Hub and GatherOS. */
export default function ConnectionsPanel() {
  const status = useQuery(api.tgc.status);
  const connect = useAction(api.tgc.connect);
  const runTest = useAction(api.tgc.test);
  const retry = useMutation(api.tgc.retryFailed);
  const [url, setUrl] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ name: string; label: string; ok: boolean; answer?: unknown; error?: string }[] | null>(null);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const messages = useQuery(api.messages.status, {});
  const sendMessageTest = useMutation(api.messages.sendTest);
  const [msgTo, setMsgTo] = useState("");
  const [msgChannel, setMsgChannel] = useState<"sms" | "whatsapp">("sms");
  const [msgBusy, setMsgBusy] = useState(false);
  if (status === undefined) return <p className="cms-muted">Loading…</p>;
  if (status === null) return <Notice tone="warning" title="Owners only">Only CMS owners can manage connections.</Notice>;
  return (
    <div className="cms-stack">
      <PageHeader kicker="Admin" title="Connections" description="The website sends enquiries, applications, event registrations and newsletter sign-ups to GatherOS as they arrive, and receives events and case studies from GatherOS as drafts for you to check and publish." />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
      {testResult && <Notice tone={testResult.every((peer) => peer.ok) ? "success" : "warning"}>
        {testResult.length === 0 ? "No systems are connected yet." : testResult.map((peer) => <span key={peer.name} style={{ display: "block" }}>{peer.ok ? "✓" : "✕"} <strong>{peer.label}</strong>: {peer.ok ? `answered${peer.answer && typeof peer.answer === "object" && "ok" in (peer.answer as object) ? " ✓" : ""}` : peer.error}</span>)}
      </Notice>}
      <Card title="Connect to the Knowledge Hub" description="In the Knowledge Hub, open Administration › Connections, copy its connection address and key, and paste them here.">
        <TextField label="Knowledge Hub connection address" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://name-123.convex.site" />
        <TextField label="Connection key" value={key} onChange={(e) => setKey(e.target.value)} placeholder="tgc_…" />
        <Button variant="primary" busy={busy} disabled={!url} onClick={async () => {
          setBusy(true);
          setMessage(null);
          try {
            const r = await connect({ url, key: key || undefined });
            setMessage({ tone: "success", text: `Connected: ${r.connected.join(", ")}.` });
            setKey("");
          } catch (e) {
            setMessage({ tone: "danger", text: errorMessage(e) });
          } finally {
            setBusy(false);
          }
        }}>Connect</Button>
        <p className="cms-muted">The website’s connection address: <code>{status.selfUrl}</code></p>
      </Card>
      <Card title="Connected systems" actions={<>
        <Button size="sm" variant="ghost" busy={testing} disabled={!status.peers.length} onClick={async () => {
          setTesting(true);
          setMessage(null);
          try {
            const result = await runTest({});
            setTestResult(result.peers);
          } catch (e) {
            setMessage({ tone: "danger", text: errorMessage(e) });
          } finally {
            setTesting(false);
          }
        }}>Send test</Button>
        {status.failed > 0 && <Button size="sm" onClick={() => retry()}>Retry {status.failed} failed</Button>}
      </>}>
        {status.peers.length === 0 ? <p className="cms-muted">Not connected yet.</p> : (
          <ul className="cms-list">
            {status.peers.map((p) => <li key={p.name}><strong>{p.label}</strong> · {p.url} · {p.lastSeenAt ? `last message ${dateTime(p.lastSeenAt)}` : "connected"}</li>)}
          </ul>
        )}
        <p className="cms-muted">{status.waiting} waiting to send · {status.failed} failed</p>
        <h3 className="cms-subhead">Sent from the website</h3>
        {status.outbox.length === 0 ? <p className="cms-muted">Nothing sent yet.</p> : <ul className="cms-list">
          {status.outbox.slice(0, 20).map((m) => <li key={m.id}>{m.status === "sent" ? "✓" : m.status === "failed" ? "✕" : "…"} {m.type} → {m.to} · {dateTime(m.createdAt)}{m.status === "failed" && m.attempts ? ` · tried ${m.attempts} times` : ""}{m.lastError ? <details><summary>Why it failed</summary><code>{m.lastError}</code></details> : null}</li>)}
        </ul>}
        <h3 className="cms-subhead">Received from connected systems</h3>
        {status.inbox.length === 0 ? <p className="cms-muted">Nothing received yet.</p> : <ul className="cms-list">
          {status.inbox.slice(0, 20).map((m) => <li key={m.id}>{m.status === "done" ? "✓" : "✕"} {m.type} from {m.from} · {dateTime(m.receivedAt)}{m.error ? <details><summary>Why it failed</summary><code>{m.error}</code></details> : null}</li>)}
        </ul>}
      </Card>
      <Card title="Text and WhatsApp reminders" description="Event reminders can also go by SMS or WhatsApp through Sent. Each event chooses its channels under Registration → “Also send reminders by”.”">
        {messages === undefined ? <p className="cms-muted">Loading…</p> : <>
          <p className="cms-muted">{messages.configured ? "Message sending is switched on. Reminders go to confirmed guests who gave a phone number." : `Message sending is not set up yet. Add ${[!messages.env.SENT_API_KEY && "SENT_API_KEY", !messages.env.SENT_PROJECT_ID && "SENT_PROJECT_ID"].filter(Boolean).join(" and ")} on Convex.`}</p>
          <form className="cms-inline-form" onSubmit={async (event) => {
            event.preventDefault();
            setMsgBusy(true);
            try {
              const phone = await sendMessageTest({ to: msgTo, channel: msgChannel });
              setMessage({ tone: "success", text: `Test ${msgChannel === "sms" ? "SMS" : "WhatsApp"} message queued for ${phone}. Check the log below in a moment.` });
            } catch (error) {
              setMessage({ tone: "danger", text: errorMessage(error) });
            } finally {
              setMsgBusy(false);
            }
          }}>
            <label>Channel<select aria-label="Message channel" value={msgChannel} onChange={(event) => setMsgChannel(event.target.value as "sms" | "whatsapp")}><option value="sms">SMS</option><option value="whatsapp">WhatsApp</option></select></label>
            <TextField label="Send a test to" required value={msgTo} onChange={(event) => setMsgTo(event.target.value)} placeholder="+254712345678" />
            <Button type="submit" variant="secondary" busy={msgBusy} disabled={!messages.configured}>Send test message</Button>
          </form>
          {messages.rows.length === 0 ? <p className="cms-muted">No messages sent yet.</p> : <div className="cms-table-wrap"><table className="cms-table">
            <thead><tr><th>To</th><th>Channel</th><th>Kind</th><th>Status</th><th>Sent</th></tr></thead>
            <tbody>{messages.rows.slice(0, 12).map((row) => <tr key={row._id}>
              <td><b>{row.to}</b><small className="cms-cell-sub">{row.body.slice(0, 70)}</small></td>
              <td>{row.channel === "sms" ? "SMS" : "WhatsApp"}</td>
              <td>{row.kind}</td>
              <td>{row.status === "sent" ? "✓ Sent" : `✕ Failed${row.error ? ` — ${row.error}` : ""}`}</td>
              <td title={dateTime(row.createdAt)}>{relativeTime(row.createdAt)}</td>
            </tr>)}</tbody>
          </table></div>}
        </>}
      </Card>
    </div>
  );
}
