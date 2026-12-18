"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useCms } from "./cms-context";
import { Button, Card, EmptyState, Notice, PageHeader, Skeleton, StatusPill, dateTime, errorMessage, relativeTime, useUi } from "./cms-ui";

export default function HealthPanel() {
  const { role, isOwner } = useCms();
  const { toast, confirm } = useUi();
  const uptime = useQuery(api.system.uptimeSummary, {});
  const errors = useQuery(api.system.listErrors, {});
  const checkNow = useMutation(api.system.checkNow);
  const solveError = useMutation(api.system.solveError);
  const clearSolved = useMutation(api.system.clearSolvedErrors);
  const [busy, setBusy] = useState<string | null>(null);
  const [showSolved, setShowSolved] = useState(false);
  const editable = role !== "Viewer";

  const runCheck = async () => {
    setBusy("check");
    try {
      await checkNow({});
      toast("Check started. The result shows here in a few seconds.");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  };

  const toggleError = async (id: Id<"errorLog">, solved: boolean) => {
    setBusy(id);
    try {
      await solveError({ id, solved });
      toast(solved ? "Marked as solved" : "Reopened");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  };

  const visibleErrors = (errors?.rows ?? []).filter((row) => showSolved || row.status === "New");

  return <div className="cms-page">
    <PageHeader kicker="Admin" title="Site health" description="Watch that the website is up, and see problems reported by visitors' browsers."
      actions={editable && <Button variant="primary" busy={busy === "check"} onClick={() => void runCheck()}>Check the website now</Button>} />

    <Card title="Uptime" description="The website is checked every five minutes. You get an email when it goes down and when it comes back.">
      {uptime === undefined ? <Skeleton rows={4} /> : <>
        {!uptime.siteUrl && <Notice tone="warning" title="The live address is not set.">Add <code>SITE_URL</code> on Convex so the check knows which address to load.</Notice>}
        <div className="cms-stat-grid">
          <div className={`cms-stat${uptime.state?.up ? " cms-stat-green" : ""}`}>
            <span>Status</span>
            <b style={{ fontSize: 24 }}>{uptime.state ? (uptime.state.up ? "Up" : "Down") : "Not checked yet"}</b>
            <small>{uptime.state ? `Since ${dateTime(uptime.state.since)}` : "The first check runs within five minutes."}</small>
          </div>
          <div className="cms-stat"><span>Last check</span><b style={{ fontSize: 24 }}>{uptime.state ? relativeTime(uptime.state.lastCheckedAt) : "–"}</b><small>{uptime.state ? `${uptime.state.lastMs} ms${uptime.state.lastStatus ? ` · HTTP ${uptime.state.lastStatus}` : ""}` : "Waiting for the first check"}</small></div>
          <div className="cms-stat"><span>Availability today</span><b>{uptime.availability === null ? "–" : `${Math.round(uptime.availability * 1000) / 10}%`}</b><small>{uptime.samplesToday} {uptime.samplesToday === 1 ? "check" : "checks"} in 24 hours</small></div>
          <div className="cms-stat"><span>Average response</span><b>{uptime.averageMs === null ? "–" : `${uptime.averageMs} ms`}</b><small>Over the last 24 hours</small></div>
        </div>
        {uptime.state && !uptime.state.up && <Notice tone="danger" title="The last check could not load the website.">{uptime.checks[0]?.error ?? "The homepage did not answer properly."} Check the hosting dashboard, then run a check again.</Notice>}
        {!uptime.emailConfigured && <p className="cms-hint">To get alert emails, add <code>RESEND_API_KEY</code>, <code>ENQUIRY_FROM_EMAIL</code> and <code>UPTIME_ALERT_EMAIL</code> (or <code>ENQUIRY_NOTIFY_EMAIL</code>) on Convex.</p>}
        {uptime.emailConfigured && !uptime.alertEmailSet && <p className="cms-hint">Add <code>UPTIME_ALERT_EMAIL</code> or <code>ENQUIRY_NOTIFY_EMAIL</code> on Convex so alert emails have somewhere to go.</p>}
        {uptime.emailConfigured && uptime.alertEmailSet && <p className="cms-hint">Alert emails go out when the status changes, never on every failed check. The last 30 days of checks are kept.</p>}
        {uptime.checks.length > 0 && <div className="cms-table-wrap"><table className="cms-table cms-table-compact">
          <thead><tr><th>Check</th><th>Result</th><th>HTTP</th><th className="cms-num">Speed</th></tr></thead>
          <tbody>{uptime.checks.slice(0, 12).map((check) => <tr key={check.at}>
            <td title={dateTime(check.at)}>{relativeTime(check.at)}</td>
            <td>{check.ok ? <span className="cms-pill cms-pill-green">Up</span> : <span className="cms-pill cms-pill-red" title={check.error ?? undefined}>Down</span>}{!check.ok && check.error ? <small className="cms-cell-sub">{check.error}</small> : null}</td>
            <td>{check.status ?? "–"}</td>
            <td className="cms-num">{check.ms} ms</td>
          </tr>)}</tbody>
        </table></div>}
      </>}
    </Card>

    <Card title="Reported errors" description="Problems sent by the public website's error pages and scripts. The latest 150 are kept, grouped by page and message."
      actions={<>
        {errors && errors.solved > 0 && <Button size="sm" variant="ghost" onClick={() => setShowSolved((value) => !value)}>{showSolved ? "Hide solved" : `Show solved (${errors.solved})`}</Button>}
        {isOwner && errors && errors.solved > 0 && <Button size="sm" variant="ghost" busy={busy === "clear"} onClick={async () => {
          if (!(await confirm({ title: "Clear solved errors?", body: "The solved rows are removed from the list. Open problems stay.", confirmLabel: "Clear solved", tone: "danger" }))) return;
          setBusy("clear");
          try { const count = await clearSolved({}); toast(`${count} cleared`); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); }
        }}>Clear solved</Button>}
      </>}>
      {errors === undefined ? <Skeleton rows={4} /> : errors.rows.length === 0
        ? <EmptyState icon="✓" title="No errors reported">When something breaks for a visitor, it shows here with the page and the message.</EmptyState>
        : visibleErrors.length === 0 ? <EmptyState icon="✓" title="Nothing open">All reported errors are marked as solved.</EmptyState>
        : <div className="cms-stack">
          <p className="cms-hint">{errors.open} open · {errors.lastDay} {errors.lastDay === 1 ? "report" : "reports"} in the last 24 hours</p>
          <ul className="cms-list">
            {visibleErrors.map((row) => <li key={row._id}>
              <div className="cms-inline-actions" style={{ justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                <div>
                  <StatusPill status={row.status === "New" ? "Review" : "Published"} label={row.status} />
                  {" "}<b>{row.message}</b>
                  <div className="cms-quiet"><code>{row.path}</code> · {row.source} · seen {row.count} {row.count === 1 ? "time" : "times"} · last {relativeTime(row.lastAt)}{row.digest ? ` · ref ${row.digest}` : ""}</div>
                </div>
                {editable && <Button size="sm" variant="ghost" busy={busy === row._id} onClick={() => void toggleError(row._id, row.status === "New")}>{row.status === "New" ? "Mark solved" : "Reopen"}</Button>}
              </div>
              {row.stack && <details className="cms-details"><summary>Show details</summary><pre className="cms-email-pre">{row.stack}</pre></details>}
            </li>)}
          </ul>
        </div>}
    </Card>
  </div>;
}
