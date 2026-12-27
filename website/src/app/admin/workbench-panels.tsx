"use client";

/** Content calendar, editorial board, and find and replace. */
import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { useCms, type SectionId } from "./cms-context";
import { Button, Card, EmptyState, Notice, PageHeader, SelectField, Skeleton, TextArea, TextField, Toggle, useAction, useNow, useUi } from "./cms-ui";

const TZ = "Africa/Nairobi";
const ymd = (t: number) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
const KIND_LABEL: Record<string, string> = {
  event: "Event", deadline: "Deadline", publish: "Goes live", unpublish: "Comes down", published: "Published",
  newsletter: "Newsletter", season: "Season", popup: "Pop-up", announcement: "Announcement", task: "Task",
};

/* ------------------------------------------------------------------ */
/* Content calendar                                                    */
/* ------------------------------------------------------------------ */

export function CalendarPanel() {
  const { navigate } = useCms();
  const [cursor, setCursor] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const [view, setView] = useState<"month" | "list">("month");
  const [hidden, setHidden] = useState<string[]>([]);
  const first = new Date(Date.UTC(cursor.y, cursor.m, 1, -3));
  const gridStart = new Date(first.getTime() - ((first.getUTCDay() + 6) % 7) * 86_400_000);
  const days = Array.from({ length: 42 }, (_, i) => new Date(gridStart.getTime() + i * 86_400_000 + 12 * 3_600_000));
  const from = gridStart.getTime(), to = from + 42 * 86_400_000;
  const items = useQuery(api.workbench.calendar, { from, to });
  const shown = (items ?? []).filter((i) => !hidden.includes(i.kind));
  const byDay = useMemo(() => {
    const map = new Map<string, typeof shown>();
    for (const it of shown) {
      const start = it.at, end = Math.min(it.end ?? it.at, to);
      for (let t = start; t <= end; t += 86_400_000) {
        const k = ymd(Math.max(t, from));
        map.set(k, [...(map.get(k) ?? []), it]);
        if (!it.end) break;
      }
    }
    return map;
  }, [shown, from, to]);
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(Date.UTC(cursor.y, cursor.m, 15));
  const now = useNow();
  const today = now ? ymd(now) : "";
  const kinds = [...new Set((items ?? []).map((i) => i.kind))];
  const open = (it: { section: string; ref?: string }) => navigate(it.section as SectionId, it.ref ?? null);

  return <div className="cms-workbench">
    <PageHeader kicker="Plan" title="Content calendar" description="Everything with a date in one place: events, application deadlines, scheduled publishing, newsletters, seasons, pop-ups, announcements and editorial tasks." actions={<>
      <Button size="sm" variant="ghost" onClick={() => setCursor((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}>← Previous</Button>
      <Button size="sm" variant="ghost" onClick={() => { const n = new Date(); setCursor({ y: n.getFullYear(), m: n.getMonth() }); }}>Today</Button>
      <Button size="sm" variant="ghost" onClick={() => setCursor((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}>Next →</Button>
      <Button size="sm" variant={view === "month" ? "primary" : "secondary"} onClick={() => setView("month")}>Month</Button>
      <Button size="sm" variant={view === "list" ? "primary" : "secondary"} onClick={() => setView("list")}>List</Button>
    </>} />
    <div className="cms-cal-head"><h2>{monthLabel}</h2>
      <div className="cms-cal-legend">{kinds.map((k) => <button key={k} type="button" className={`cms-cal-chip kind-${k} ${hidden.includes(k) ? "is-off" : ""}`} onClick={() => setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]))}>{KIND_LABEL[k] ?? k}</button>)}</div>
    </div>
    {!items ? <Skeleton rows={6} /> : view === "month" ? (
      <div className="cms-cal-grid" role="grid" aria-label={monthLabel}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="cms-cal-dow" role="columnheader">{d}</div>)}
        {days.map((d) => {
          const k = ymd(d.getTime());
          const list = byDay.get(k) ?? [];
          const inMonth = d.getUTCMonth() === cursor.m;
          return <div key={k} role="gridcell" className={`cms-cal-day ${inMonth ? "" : "is-out"} ${k === today ? "is-today" : ""}`}>
            <span className="cms-cal-num">{Number(k.slice(8))}</span>
            {list.slice(0, 4).map((it, i) => <button key={i} type="button" className={`cms-cal-item kind-${it.kind}`} title={`${KIND_LABEL[it.kind] ?? it.kind}: ${it.title}${it.detail ? ` (${it.detail})` : ""}`} onClick={() => open(it)}>{it.title}</button>)}
            {list.length > 4 && <span className="cms-cal-more">+{list.length - 4} more</span>}
          </div>;
        })}
      </div>
    ) : shown.length ? (
      <Card padded={false}><ul className="cms-cal-list">{shown.map((it, i) => <li key={i}>
        <time>{new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(it.at)}</time>
        <span className={`cms-cal-chip kind-${it.kind}`}>{KIND_LABEL[it.kind] ?? it.kind}</span>
        <button type="button" className="cms-link-button" onClick={() => open(it)}>{it.title}</button>
        {it.detail && <em>{it.detail}</em>}
      </li>)}</ul></Card>
    ) : <EmptyState icon="◷" title="Nothing dated in these weeks">Add events, schedule publishing or set due dates on tasks, and they appear here.</EmptyState>}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Editorial board                                                     */
/* ------------------------------------------------------------------ */

type Status = "To do" | "In progress" | "Review" | "Done";
type Priority = "Low" | "Normal" | "High";
const COLUMNS: Status[] = ["To do", "In progress", "Review", "Done"];
type Draft = { id?: Id<"cmsTasks">; title: string; notes: string; status: Status; priority: Priority; assignee: string; dueDate: string; link: string };
const blank = (status: Status = "To do"): Draft => ({ title: "", notes: "", status, priority: "Normal", assignee: "", dueDate: "", link: "" });

export function BoardPanel() {
  const { canEdit: canEditArea, viewer } = useCms();
  const canEdit = canEditArea();
  const tasks = useQuery(api.workbench.listTasks, {});
  const save = useMutation(api.workbench.saveTask);
  const remove = useMutation(api.workbench.deleteTask);
  const { run, busy } = useAction();
  const { confirm } = useUi();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [mine, setMine] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const list = (tasks ?? []).filter((t) => !mine || t.assignee === (viewer.email ?? "").toLowerCase());
  const now = useNow();
  const today = now ? ymd(now) : "";

  const move = (id: Id<"cmsTasks">, status: Status) => {
    const t = tasks?.find((x) => x._id === id);
    if (!t || t.status === status) return;
    void run(() => save({ id, title: t.title, notes: t.notes, status, priority: t.priority, assignee: t.assignee, dueDate: t.dueDate, link: t.link, order: Date.now() }));
  };

  return <div className="cms-workbench">
    <PageHeader kicker="Plan" title="Editorial board" description="Tasks for the website team: what needs writing, checking or publishing, who has it and when it is due. Due dates show on the content calendar." actions={<>
      <Toggle label="Only mine" checked={mine} onChange={setMine} />
      {canEdit && <Button variant="primary" onClick={() => setDraft(blank())}>New task</Button>}
    </>} />
    {!tasks ? <Skeleton rows={5} /> : <div className="cms-board">
      {COLUMNS.map((col) => {
        const items = list.filter((t) => t.status === col);
        return <section key={col} className={`cms-board-col ${dragId ? "is-target" : ""}`} onDragOver={(e) => { if (canEdit) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); if (dragId) move(dragId as Id<"cmsTasks">, col); setDragId(null); }} aria-label={col}>
          <header><h3>{col}</h3><span>{items.length}</span>{canEdit && col !== "Done" && <button type="button" aria-label={`Add a task to ${col}`} onClick={() => setDraft(blank(col))}>+</button>}</header>
          {items.map((t) => {
            const overdue = t.dueDate && t.dueDate < today && t.status !== "Done";
            return <article key={t._id} className={`cms-task prio-${t.priority.toLowerCase()}`} draggable={canEdit} onDragStart={() => setDragId(t._id)} onDragEnd={() => setDragId(null)}>
              <button type="button" className="cms-task-open" onClick={() => setDraft({ id: t._id, title: t.title, notes: t.notes ?? "", status: t.status, priority: t.priority, assignee: t.assignee ?? "", dueDate: t.dueDate ?? "", link: t.link ?? "" })}>
                <b>{t.title}</b>
                {t.notes && <p>{t.notes.slice(0, 120)}{t.notes.length > 120 ? "…" : ""}</p>}
                <span className="cms-task-meta">
                  {t.priority !== "Normal" && <i className={`cms-task-prio prio-${t.priority.toLowerCase()}`}>{t.priority}</i>}
                  {t.dueDate && <i className={overdue ? "is-overdue" : undefined}>{overdue ? "Overdue · " : "Due "}{t.dueDate}</i>}
                  {t.assignee && <i>{t.assignee.split("@")[0]}</i>}
                </span>
              </button>
              {canEdit && <select aria-label="Move to" value={t.status} onChange={(e) => move(t._id, e.target.value as Status)}>{COLUMNS.map((c) => <option key={c}>{c}</option>)}</select>}
            </article>;
          })}
          {!items.length && <p className="cms-board-empty">Nothing here.</p>}
        </section>;
      })}
    </div>}
    {draft && <div className="cms-modal-backdrop" role="presentation" onClick={() => setDraft(null)}>
      <div className="cms-modal" role="dialog" aria-modal="true" aria-label={draft.id ? "Edit task" : "New task"} onClick={(e) => e.stopPropagation()}>
        <h2>{draft.id ? "Edit task" : "New task"}</h2>
        <TextField label="Task" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required maxLength={160} />
        <TextArea label="Notes" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} rows={4} />
        <div className="cms-form-grid">
          <SelectField label="Status" value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value as Status })} options={COLUMNS.map((c) => ({ value: c, label: c }))} half />
          <SelectField label="Priority" value={draft.priority} onChange={(e) => setDraft({ ...draft, priority: e.target.value as Priority })} options={["Low", "Normal", "High"].map((c) => ({ value: c, label: c }))} half />
          <TextField label="Assigned to (company email)" type="email" value={draft.assignee} onChange={(e) => setDraft({ ...draft, assignee: e.target.value })} half />
          <TextField label="Due date" type="date" value={draft.dueDate} onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} half />
        </div>
        <TextField label="Link (page, CMS item or document)" value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} placeholder="/events/the-gathering-summit" />
        <div className="cms-modal-actions">
          {draft.id && canEdit && <Button variant="danger" onClick={async () => { if (await confirm({ title: "Delete this task?", body: "It can't be brought back.", confirmLabel: "Delete" })) { await run(() => remove({ id: draft.id! }), "Task deleted"); setDraft(null); } }}>Delete</Button>}
          <span style={{ flex: 1 }} />
          <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
          {canEdit && <Button variant="primary" busy={busy} onClick={async () => { const ok = await run(() => save({ id: draft.id, title: draft.title, notes: draft.notes, status: draft.status, priority: draft.priority, assignee: draft.assignee, dueDate: draft.dueDate, link: draft.link }), draft.id ? "Task saved" : "Task added"); if (ok) setDraft(null); }}>Save</Button>}
        </div>
      </div>
    </div>}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Find and replace                                                    */
/* ------------------------------------------------------------------ */

export function ReplacePanel() {
  const { role, navigate } = useCms();
  const [text, setText] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [replacement, setReplacement] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const result = useQuery(api.workbench.findText, submitted.length >= 2 ? { text: submitted, matchCase } : "skip");
  const replace = useMutation(api.workbench.replaceText);
  const { run, busy } = useAction();
  const { confirm } = useUi();
  const owner = role === "Owner";
  const groups = useMemo(() => {
    const m = new Map<string, { kind: "entry" | "page"; id: string; title: string; where: string; hits: NonNullable<typeof result>["hits"] }>();
    for (const h of result?.hits ?? []) {
      const key = `${h.kind}:${h.id}`;
      const g = m.get(key) ?? { kind: h.kind, id: h.id, title: h.title, where: h.where, hits: [] };
      g.hits.push(h);
      m.set(key, g);
    }
    return [...m.values()];
  }, [result]);
  const chosen = groups.filter((g) => picked[`${g.kind}:${g.id}`] !== false);

  return <div className="cms-workbench">
    <PageHeader kicker="Tools" title="Find and replace" description="Search every page and collection item for a word or phrase, for example an old email address, a renamed programme or a misspelt name, then replace it everywhere at once." />
    <Card>
      <form className="cms-replace-form" onSubmit={(e) => { e.preventDefault(); setSubmitted(text.trim()); setPicked({}); }}>
        <TextField label="Find" value={text} onChange={(e) => setText(e.target.value)} placeholder="info@thegatheringandco.online" />
        <TextField label="Replace with" value={replacement} onChange={(e) => setReplacement(e.target.value)} placeholder="hello@thegatheringandco.online" />
        <Toggle label="Match capital letters" checked={matchCase} onChange={setMatchCase} />
        <Button type="submit" variant="primary">Search</Button>
      </form>
      <p className="cms-hint">Links to files, images, ids and web addresses of pages are never changed. Every changed collection item keeps its previous version in its history.</p>
    </Card>
    {submitted && !result && <Skeleton rows={4} />}
    {result && (groups.length ? <>
      <div className="cms-replace-bar">
        <b>{result.total} match{result.total === 1 ? "" : "es"} in {groups.length} item{groups.length === 1 ? "" : "s"}</b>
        <Button size="sm" variant="ghost" onClick={() => setPicked(Object.fromEntries(groups.map((g) => [`${g.kind}:${g.id}`, false])))}>Untick all</Button>
        <Button size="sm" variant="ghost" onClick={() => setPicked({})}>Tick all</Button>
        <span style={{ flex: 1 }} />
        {owner ? <Button variant="primary" busy={busy} disabled={!chosen.length} onClick={async () => {
          if (!(await confirm({ title: `Replace in ${chosen.length} item${chosen.length === 1 ? "" : "s"}?`, body: `“${submitted}” becomes “${replacement || "(nothing)"}”. Changes go live straight away.`, confirmLabel: "Replace" }))) return;
          const r = await run(() => replace({ text: submitted, replacement, matchCase, targets: chosen.map((g) => ({ kind: g.kind, id: g.id })) }));
          if (r) { setSubmitted(""); setTimeout(() => setSubmitted(text.trim()), 50); }
        }}>Replace in {chosen.length} item{chosen.length === 1 ? "" : "s"}</Button> : <Notice tone="info">Only an Owner can replace text.</Notice>}
      </div>
      <Card padded={false}><ul className="cms-replace-list">{groups.map((g) => {
        const key = `${g.kind}:${g.id}`;
        return <li key={key}>
          <label className="cms-replace-pick"><input type="checkbox" checked={picked[key] !== false} onChange={(e) => setPicked({ ...picked, [key]: e.target.checked })} /> <b>{g.title}</b> <em>{g.where}</em></label>
          {g.kind === "entry" && <button type="button" className="cms-link-button" onClick={() => navigate(g.where as SectionId, g.id)}>Open</button>}
          <ul>{g.hits.slice(0, 4).map((h, i) => <li key={i}><code>{h.field}</code> <span dangerouslySetInnerHTML={{ __html: highlight(h.snippet, submitted, matchCase) }} /></li>)}</ul>
        </li>;
      })}</ul></Card>
    </> : <EmptyState icon="⌕" title="No matches">Nothing on the site contains “{submitted}”.</EmptyState>)}
  </div>;
}

function escapeHtml(s: string) { return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!); }
function highlight(snippet: string, needle: string, matchCase: boolean) {
  const safe = escapeHtml(snippet);
  const re = new RegExp(escapeHtml(needle).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "g" : "gi");
  return safe.replace(re, (m) => `<mark>${m}</mark>`);
}
