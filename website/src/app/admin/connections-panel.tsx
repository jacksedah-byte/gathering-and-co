"use client";

import { useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Notice, PageHeader, TextField, dateTime, errorMessage } from "./cms-ui";

/** Owners only: the website's connection with the Knowledge Hub and GatherOS. */
export default function ConnectionsPanel() {
  const status = useQuery(api.tgc.status);
  const connect = useAction(api.tgc.connect);
  const retry = useMutation(api.tgc.retryFailed);
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  if (status === undefined) return <p className="cms-muted">Loading…</p>;
  if (status === null) return <Notice tone="warning" title="Owners only">Only CMS owners can manage connections.</Notice>;
  return (
    <div className="cms-stack">
      <PageHeader kicker="Admin" title="Connections" description="The website sends enquiries, applications, event registrations and newsletter sign-ups to GatherOS as they arrive, and receives events and case studies from GatherOS as drafts for you to check and publish." />
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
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
      <Card title="Connected systems" actions={status.failed > 0 ? <Button size="sm" onClick={() => retry()}>Retry {status.failed} failed</Button> : undefined}>
        {status.peers.length === 0 ? <p className="cms-muted">Not connected yet.</p> : (
          <ul className="cms-list">
            {status.peers.map((p) => <li key={p.name}><strong>{p.label}</strong> · {p.url} · {p.lastSeenAt ? `last message ${dateTime(p.lastSeenAt)}` : "connected"}</li>)}
          </ul>
        )}
        <p className="cms-muted">{status.waiting} waiting to send · {status.failed} failed</p>
        <ul className="cms-list">
          {status.outbox.slice(0, 20).map((m) => <li key={m.id}>{m.status === "sent" ? "✓" : m.status === "failed" ? "✕" : "…"} {m.type} → {m.to} · {dateTime(m.createdAt)}{m.lastError ? ` · ${m.lastError}` : ""}</li>)}
        </ul>
      </Card>
    </div>
  );
}
