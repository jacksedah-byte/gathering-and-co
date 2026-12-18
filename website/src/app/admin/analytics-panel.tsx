"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useCms } from "./cms-context";
import { Button, Card, EmptyState, Notice, PageHeader, Skeleton, Tabs, TextField, downloadFile, errorMessage, toCsv, useUi } from "./cms-ui";

type Day = { day: string; views: number; enquiries: number };

export function AnalyticsPanel() {
  const { navigate, role } = useCms();
  const { toast } = useUi();
  const [days, setDays] = useState<"7" | "30" | "90">("30");
  const data = useQuery(api.site.analyticsSummary, { days: Number(days) });
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  const saveGoals = useMutation(api.site.saveGoalLabels);
  const [renaming, setRenaming] = useState(false);
  const [labels, setLabels] = useState<{ goal: string; label: string }[]>([]);
  const [savingLabels, setSavingLabels] = useState(false);
  const canRename = role !== "Viewer";

  const startRename = () => {
    if (!data) return;
    setLabels(data.goals.map((goal) => ({ goal: goal.goal, label: goal.label })));
    setRenaming(true);
  };
  const saveNames = async () => {
    setSavingLabels(true);
    try {
      await saveGoals({ labels });
      setRenaming(false);
      toast("Goal names saved");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setSavingLabels(false);
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const rows: (string | number)[][] = [
      ["Report", `Last ${days} days`],
      ["Page views", data.totalViews],
      ["Enquiries", data.totalEnquiries],
      ["Conversion rate", `${(data.conversion * 100).toFixed(2)}%`],
      ["Event registrations", data.totalRegistrations],
      [],
      ["Day", "Page views", "Enquiries"],
      ...data.days.map((day) => [day.day, day.views, day.enquiries]),
      [],
      ["Funnel step", "Count"],
      ...data.funnel.map((step) => [step.label, step.count]),
      [],
      ["Goal", "Count"],
      ...data.goals.map((goal) => [goal.label, goal.count]),
      [],
      ["Most visited page", "Views"],
      ...data.topPages.map((row) => [row.label, row.count]),
      [],
      ["Traffic source", "Views"],
      ...data.topSources.map((row) => [row.label, row.count]),
      [],
      ["Enquiries by source", "Enquiries"],
      ...data.enquirySources.map((row) => [row.label, row.count]),
      [],
      ["Pages enquiries were sent from", "Enquiries"],
      ...data.enquiryPages.map((row) => [row.label, row.count]),
      [],
      ["Pages that led to enquiries", "Enquiries"],
      ...data.landingPages.map((row) => [row.label, row.count]),
      [],
      ["Pages where goals happen", "Count"],
      ...data.goalPages.map((row) => [row.label, row.count]),
    ];
    downloadFile(`analytics-${days}-days-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows));
  };

  return <div className="cms-page">
    <PageHeader kicker="Audience" title="Analytics" description="Cookie-free visit counts and where enquiries come from. No personal data is collected."
      actions={<>
        <Button variant="ghost" onClick={exportCsv} disabled={!data}>Export CSV</Button>
        <Tabs label="Period" value={days} onChange={setDays} tabs={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} />
      </>} />
    {settings && !settings.analyticsEnabled && <Notice tone="warning" title="Visit counting is switched off." action={<button type="button" className="cms-link-button" onClick={() => navigate("settings")}>Open settings</button>}>Turn it on in Settings to start counting visits.</Notice>}
    {data === undefined ? <Card><Skeleton rows={8} /></Card> : <>
      <div className="cms-stat-grid">
        <div className="cms-stat"><span>Page views</span><b>{data.totalViews.toLocaleString()}</b><small>Last {days} days</small></div>
        <div className="cms-stat cms-stat-green"><span>Enquiries</span><b>{data.totalEnquiries.toLocaleString()}</b><small>From all forms</small></div>
        <div className="cms-stat"><span>Conversion</span><b>{(data.conversion * 100).toFixed(2)}%</b><small>Enquiries per page view</small></div>
        <div className="cms-stat"><span>Event registrations</span><b>{data.totalRegistrations.toLocaleString()}</b><small>Last {days} days</small></div>
      </div>
      <Card title="Funnel" description="From a page view to a registration or enquiry.">
        <div className="cms-stat-grid">{data.funnel.map((step) => <div className="cms-stat" key={step.label}><span>{step.label}</span><b>{step.count.toLocaleString()}</b></div>)}</div>
      </Card>
      <Card title="Goals" description="Actions that lead to work: counted anonymously when someone clicks them. Rename them to match what your team calls each action."
        actions={canRename && !renaming && <Button size="sm" variant="ghost" onClick={startRename}>Rename goals</Button>}>
        {renaming ? <div className="cms-stack">
          <div className="cms-form-grid">
            {labels.map((row, index) => <TextField key={row.goal} label={`Name for “${row.goal}”`} half value={row.label} maxLength={60} onChange={(event) => setLabels(labels.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)))} />)}
          </div>
          <div className="cms-inline-actions">
            <Button variant="primary" busy={savingLabels} onClick={() => void saveNames()}>Save goal names</Button>
            <Button variant="ghost" onClick={() => setRenaming(false)}>Cancel</Button>
          </div>
        </div> : <div className="cms-stat-grid">{data.goals.map((g) => <div className={`cms-stat${g.goal === "whatsapp" || g.goal === "start-project" ? " cms-stat-green" : ""}`} key={g.goal}><span>{g.label}</span><b>{g.count.toLocaleString()}</b></div>)}</div>}
        <p className="cms-hint">Visits from browsers signed in to the CMS are not counted. Change this in the account menu under “Don&apos;t count my visits”.</p>
      </Card>
      <Card title="Page views per day">
        <BarChart days={data.days} pick="views" label="views" tone="navy" />
      </Card>
      <Card title="Enquiries per day">
        <BarChart days={data.days} pick="enquiries" label="enquiries" tone="green" />
      </Card>
      <div className="cms-grid-2">
        <Card title="Most visited pages"><Ranked rows={data.topPages} empty="No visits recorded yet." /></Card>
        <Card title="Where visitors come from"><Ranked rows={data.topSources} empty="No referrers recorded yet." /></Card>
        <Card title="Enquiries by source" description="From the utm_source on the link people followed, or “website”."><Ranked rows={data.enquirySources} empty="No enquiries in this period." /></Card>
        <Card title="Pages enquiries were sent from"><Ranked rows={data.enquiryPages} empty="No enquiries in this period." /></Card>
        <Card title="Pages that led to enquiries" description="The first page people opened in the visit that ended in an enquiry."><Ranked rows={data.landingPages} empty="No enquiries with a landing page yet." /></Card>
        <Card title="Pages where goals happen" description="WhatsApp, calls, emails, bookings, Start a project, registrations and downloads."><Ranked rows={data.goalPages} empty="No goal clicks yet." /></Card>
      </div>
      <p className="cms-hint">Tip: add <code>?utm_source=linkedin&amp;utm_campaign=summit</code> to links you share, and enquiries from them are labelled here.</p>
    </>}
  </div>;
}

function shortDay(day: string) {
  const at = Date.parse(`${day}T12:00:00+03:00`);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(at);
}

function BarChart({ days, pick, label, tone }: { days: Day[]; pick: "views" | "enquiries"; label: string; tone: "navy" | "green" }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((day) => day[pick]));
  const total = days.reduce((sum, day) => sum + day[pick], 0);
  if (total === 0) return <EmptyState icon="▁" title={`No ${label} in this period`} />;
  const width = 1100, height = 180, pad = 32;
  const step = (width - pad) / days.length;
  const bar = Math.max(2, step - 2);
  const ticks = [0, Math.round(max / 2), max];
  const active = hover !== null ? days[hover] : null;
  return <figure className="cms-chart">
    <div className="cms-chart-readout" aria-live="polite">{active ? <><b>{active[pick].toLocaleString()}</b> {label} · {shortDay(active.day)}</> : <><b>{total.toLocaleString()}</b> {label} in total</>}</div>
    <svg viewBox={`0 0 ${width} ${height + 22}`} role="img" aria-label={`${label} per day, highest ${max}`} onMouseLeave={() => setHover(null)}>
      {ticks.map((tick) => { const y = height - (tick / max) * (height - 10); return <g key={tick}><line x1={pad} x2={width} y1={y} y2={y} className="cms-chart-grid" /><text x={pad - 6} y={y + 4} textAnchor="end" className="cms-chart-axis">{tick}</text></g>; })}
      {days.map((day, index) => {
        const value = day[pick];
        const h = value ? Math.max(3, (value / max) * (height - 10)) : 0;
        const x = pad + index * step + 1;
        return <g key={day.day} onMouseEnter={() => setHover(index)}>
          <rect x={pad + index * step} y={0} width={step} height={height} fill="transparent" />
          {h > 0 && <rect x={x} y={height - h} width={bar} height={h} rx={Math.min(4, bar / 2)} className={`cms-chart-bar cms-chart-${tone}${hover === index ? " cms-chart-hover" : ""}`} />}
        </g>;
      })}
      <line x1={pad} x2={width} y1={height} y2={height} className="cms-chart-base" />
      {[0, Math.floor(days.length / 2), days.length - 1].map((index) => <text key={index} x={pad + index * step + step / 2} y={height + 16} textAnchor="middle" className="cms-chart-axis">{shortDay(days[index].day)}</text>)}
    </svg>
    <details className="cms-details"><summary>Show as a table</summary>
      <table className="cms-table cms-table-compact"><thead><tr><th>Day</th><th className="cms-num">{label}</th></tr></thead>
        <tbody>{days.filter((day) => day[pick]).map((day) => <tr key={day.day}><td>{shortDay(day.day)}</td><td className="cms-num">{day[pick]}</td></tr>)}</tbody></table>
    </details>
  </figure>;
}

function Ranked({ rows, empty }: { rows: { label: string; count: number }[]; empty: string }) {
  if (!rows.length) return <p className="cms-quiet">{empty}</p>;
  const max = rows[0].count || 1;
  return <ol className="cms-ranked">
    {rows.map((row) => <li key={row.label}>
      <span className="cms-ranked-label" title={row.label}>{row.label}</span>
      <span className="cms-ranked-bar" aria-hidden="true"><span style={{ width: `${(row.count / max) * 100}%` }} /></span>
      <b>{row.count.toLocaleString()}</b>
    </li>)}
  </ol>;
}
