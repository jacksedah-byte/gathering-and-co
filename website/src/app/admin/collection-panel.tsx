"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { ENTRY_STATUSES, EVENT_TYPES, safeLink, slugify, TEAM_GROUPS, validateEntryData, type CollectionDef, type FieldDef } from "../../../convex/collections";
import { useCmsMediaUrl } from "../cms-media";
import { SocialIcon } from "../social-icons";
import { useCms } from "./cms-context";
import { EntryField, type EntryData } from "./entry-fields";
import {
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  SearchInput,
  Skeleton,
  StatusPill,
  Tabs,
  copyText,
  dateTime,
  errorMessage,
  fromLocalInput,
  relativeTime,
  toLocalInput,
  useNow,
  useUi,
} from "./cms-ui";

type EntryStatus = (typeof ENTRY_STATUSES)[number];
type ListRow = {
  id: string;
  title: string;
  slug: string;
  status: EntryStatus;
  order: number;
  group?: string | null;
  category?: string | null;
  subtitle: unknown;
  publishAt?: number;
  unpublishAt?: number;
  updatedAt: number;
  updatedBy: string;
  hasPending: boolean;
  hasPreview: boolean;
  thumbnail: string | null;
  lockedBy: { email: string; name: string } | null;
  search: string;
};

export function CollectionPanel({ collection }: { collection: CollectionDef }) {
  const { itemId } = useCms();
  return itemId ? <EntryEditor key={itemId} def={collection} entryId={itemId === "new" ? null : itemId} /> : <CollectionList def={collection} />;
}

/* ------------------------------------------------------------------ */
/* List                                                                */
/* ------------------------------------------------------------------ */

function subtitleText(def: CollectionDef, value: unknown) {
  if (value === null || value === undefined || value === "") return "";
  const field = def.fields.find((item) => item.key === def.subtitleField);
  if (field?.type === "datetime" && typeof value === "number") return dateTime(value);
  if (field?.type === "date" && typeof value === "string") {
    const at = Date.parse(`${value}T12:00:00+03:00`);
    return Number.isFinite(at) ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(at) : value;
  }
  return String(value);
}

function CollectionList({ def }: { def: CollectionDef }) {
  const { openItem, canEdit, role } = useCms();
  const { toast, confirm } = useUi();
  const rows = useQuery(api.content.listEntries, { collection: def.key }) as ListRow[] | undefined;
  const overview = useQuery(api.content.overview, {});
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  const seed = useMutation(api.content.seedCollection);
  const reorder = useMutation(api.content.reorderEntries);
  const duplicate = useMutation(api.content.duplicateEntry);
  const remove = useMutation(api.content.deleteEntry);
  const setStatus = useMutation(api.content.setEntryStatus);
  const [filter, setFilter] = useState<"All" | EntryStatus>("All");
  const [eventType, setEventType] = useState("All");
  const [query, setQuery] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const bulk = useMutation(api.content.bulkEntries);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState<string | null>(null);
  const toggleSelected = (id: string) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const runBulk = async (action: "publish" | "unpublish" | "bin") => {
    const ids = selected.filter((id) => visibleIds.includes(id));
    if (!ids.length) return;
    if (action === "bin" && !(await confirm({ title: `Move ${ids.length} ${ids.length === 1 ? "item" : "items"} to the bin?`, body: "Published items disappear from the website straight away. You can restore them from the Bin for 30 days.", confirmLabel: "Move to bin", tone: "danger" }))) return;
    setBulkBusy(action);
    try {
      const result = await bulk({ collection: def.key, ids: ids as Id<"entries">[], action });
      toast(`${result.done} ${result.done === 1 ? "item" : "items"} ${action === "bin" ? "moved to the bin" : action === "publish" ? "published" : "unpublished"}${result.skipped ? ` · ${result.skipped} skipped (need fixing or review)` : ""}`);
      setSelected([]);
    } catch (error) { toast(errorMessage(error), "error"); } finally { setBulkBusy(null); }
  };
  const [localOrder, setLocalOrder] = useState<string[] | null>(null);
  const seededRef = useRef(false);
  const editable = canEdit(def.key);
  const needsApproval = Boolean(settings?.requireApproval) && role !== "Owner";

  // The first time a collection is opened, bring the website's current items into the CMS.
  useEffect(() => {
    if (seededRef.current || !overview || !editable || !def.seeds.length) return;
    const alreadyImported = overview.seeded.includes(def.key) || Boolean(rows && rows.length);
    // Already imported: still check once for built-in items added to the website since.
    if (alreadyImported && !def.seeds.some((item) => item.addedLater)) return;
    seededRef.current = true;
    void seed({ collection: def.key }).then((result) => {
      if (result.seeded) toast(`Imported ${result.seeded} ${result.seeded === 1 ? def.singular.toLowerCase() : def.label.toLowerCase()} from the current website.`, "info");
    }).catch(() => { seededRef.current = false; });
  }, [overview, editable, def, rows, seed, toast]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { All: rows?.length ?? 0 };
    for (const status of ENTRY_STATUSES) result[status] = rows?.filter((row) => row.status === status).length ?? 0;
    return result;
  }, [rows]);

  const ordered = useMemo(() => {
    if (!rows) return [];
    if (!localOrder) return rows;
    const byId = new Map(rows.map((row) => [row.id, row]));
    const list = localOrder.map((id) => byId.get(id)).filter((row): row is ListRow => Boolean(row));
    return [...list, ...rows.filter((row) => !localOrder.includes(row.id))];
  }, [rows, localOrder]);

  const grouped = def.key === "team";
  const groupOf = (row: ListRow) => row.group || "Leadership";
  const groupRank = (row: ListRow) => { const i = TEAM_GROUPS.findIndex((g) => g.key === groupOf(row)); return i < 0 ? TEAM_GROUPS.length : i; };
  const visible = (grouped ? [...ordered].sort((a, b) => groupRank(a) - groupRank(b)) : ordered).filter((row) => (filter === "All" || row.status === filter) && (def.key !== "events" || eventType === "All" || (row.category || "Other") === eventType) && (!query.trim() || row.search.includes(query.trim().toLowerCase())));
  const visibleIds = visible.map((row) => row.id);
  const selectedVisible = selected.filter((id) => visibleIds.includes(id));
  const canReorder = editable && def.sortBy === "order" && filter === "All" && !query.trim() && ordered.length > 1;

  const commitOrder = async (ids: string[]) => {
    setLocalOrder(ids);
    try {
      await reorder({ collection: def.key, ids: ids as Id<"entries">[] });
      toast("Order saved");
    } catch (error) {
      toast(errorMessage(error), "error");
    } finally {
      setLocalOrder(null);
    }
  };
  /** The order of every row, kept in group order for the team so each group reads from the top. */
  const fullOrder = () => (grouped ? [...ordered].sort((a, b) => groupRank(a) - groupRank(b)) : ordered).map((row) => row.id);
  const move = (id: string, direction: -1 | 1) => {
    const ids = fullOrder();
    const byId = new Map(ordered.map((row) => [row.id, row]));
    const index = ids.indexOf(id);
    const target = index + direction;
    // Within a group, only swap with a neighbour in the same group.
    if (grouped && byId.get(ids[target]) && groupOf(byId.get(ids[target])!) !== groupOf(byId.get(id)!)) return;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void commitOrder(ids);
  };

  return <div className="cms-page">
    <PageHeader
      kicker={def.group}
      title={def.label}
      description={def.description}
      actions={<>
        {def.listPath && <a className="cms-button cms-button-ghost cms-button-md" href={def.listPath} target="_blank" rel="noopener noreferrer">View on website</a>}
        {editable && <Button variant="primary" icon="+" onClick={() => openItem("new")}>New {def.singular.toLowerCase()}</Button>}
      </>}
    />
    {!editable && role !== "Viewer" && <Notice tone="info">You can view {def.label.toLowerCase()} but not change them. Ask an Owner for access.</Notice>}
    {editable && needsApproval && <Notice tone="info" title="Changes are reviewed before they go live.">You can create drafts and submit them for review. An Owner publishes them.</Notice>}

    <div className="cms-toolbar">
      <Tabs label="Filter by status" value={filter} onChange={setFilter}
        tabs={(["All", ...ENTRY_STATUSES] as const).filter((status) => status === "All" || counts[status] > 0 || status === "Published" || status === "Draft").map((status) => ({ value: status, label: status, badge: counts[status] }))} />
      <div className="cms-toolbar-right">
        {def.key === "events" && <select aria-label="Filter by event type" value={eventType} onChange={(event) => setEventType(event.target.value)}>
          <option value="All">All event types</option>
          {EVENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
        </select>}
        <SearchInput value={query} onChange={setQuery} placeholder={`Search ${def.label.toLowerCase()}`} label={`Search ${def.label}`} />
      </div>
    </div>

    {editable && selectedVisible.length > 0 && <div className="cms-bulk-bar" role="region" aria-label="Bulk actions">
      <span><b>{selectedVisible.length}</b> selected</span>
      <Button size="sm" variant="secondary" busy={bulkBusy === "publish"} onClick={() => void runBulk("publish")}>Publish</Button>
      <Button size="sm" variant="ghost" busy={bulkBusy === "unpublish"} onClick={() => void runBulk("unpublish")}>Unpublish</Button>
      <Button size="sm" variant="ghost" className="cms-danger-text" busy={bulkBusy === "bin"} onClick={() => void runBulk("bin")}>Move to bin</Button>
      <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button>
    </div>}

    <Card padded={false}>
      {rows === undefined ? <div className="cms-pad"><Skeleton rows={5} /></div>
        : rows.length === 0 ? <EmptyState icon={def.icon} title={`No ${def.label.toLowerCase()} yet`} action={editable ? <Button variant="primary" icon="+" onClick={() => openItem("new")}>Add the first {def.singular.toLowerCase()}</Button> : undefined}>
            {def.description}
          </EmptyState>
        : visible.length === 0 ? <EmptyState icon="⌕" title="Nothing matches" action={<Button variant="ghost" onClick={() => { setFilter("All"); setEventType("All"); setQuery(""); }}>Clear filters</Button>}>Try another word, status or event type.</EmptyState>
        : <ul className="cms-entry-list" aria-label={def.label}>
          {visible.map((row, index) => <Fragment key={row.id}>
          {grouped && (index === 0 || groupOf(visible[index - 1]) !== groupOf(row)) && <li className="cms-group-heading" aria-hidden="true">{TEAM_GROUPS.find((g) => g.key === groupOf(row))?.label ?? groupOf(row)}</li>}
          <li
            className={`cms-entry-row${dragId === row.id ? " cms-dragging" : ""}`}
            draggable={canReorder}
            onDragStart={() => setDragId(row.id)}
            onDragEnd={() => setDragId(null)}
            onDragOver={(event) => { if (canReorder && dragId) event.preventDefault(); }}
            onDrop={() => {
              if (!dragId || dragId === row.id) return;
              const dragged = ordered.find((item) => item.id === dragId);
              if (grouped && dragged && groupOf(dragged) !== groupOf(row)) { setDragId(null); toast("Drag within the same group. To move someone to another group, change “Show under” on their page."); return; }
              const ids = fullOrder().filter((id) => id !== dragId);
              ids.splice(ids.indexOf(row.id), 0, dragId);
              setDragId(null);
              void commitOrder(ids);
            }}
          >
            {editable && <input type="checkbox" className="cms-row-check" aria-label={`Select ${row.title}`} checked={selected.includes(row.id)} onChange={() => toggleSelected(row.id)} />}
            {canReorder && <span className="cms-drag-handle" aria-hidden="true" title="Drag to reorder">⠿</span>}
            <Thumb src={row.thumbnail} icon={def.icon} />
            <button type="button" className="cms-entry-main" onClick={() => openItem(row.id)}>
              <b>{row.title}</b>
              <small>
                {subtitleText(def, row.subtitle) || (def.routeBase ? `${def.routeBase}/${row.slug}` : "")}
              </small>
            </button>
            <div className="cms-entry-meta">
              {def.key === "events" && row.category && <span className="cms-pill">{row.category}</span>}
              {row.hasPending && <StatusPill status="Review" label="Changes waiting" />}
              {row.lockedBy && <span className="cms-pill cms-pill-amber" title={`${row.lockedBy.name} is editing`}>✎ {row.lockedBy.name.split(" ")[0]}</span>}
              <StatusPill status={row.status} label={row.status === "Scheduled" && row.publishAt ? `Scheduled · ${dateTime(row.publishAt)}` : undefined} />
              <span className="cms-entry-updated" title={`${dateTime(row.updatedAt)} by ${row.updatedBy}`}>{relativeTime(row.updatedAt)}</span>
            </div>
            <div className="cms-entry-actions">
              {canReorder && <>
                <button type="button" className="cms-icon-button" aria-label={`Move ${row.title} up`} disabled={index === 0 || (grouped && groupOf(visible[index - 1]) !== groupOf(row))} onClick={() => move(row.id, -1)}>↑</button>
                <button type="button" className="cms-icon-button" aria-label={`Move ${row.title} down`} disabled={index === visible.length - 1 || (grouped && groupOf(visible[index + 1]) !== groupOf(row))} onClick={() => move(row.id, 1)}>↓</button>
              </>}
              <RowMenu label={row.title} items={[
                { label: "Edit", onSelect: () => openItem(row.id) },
                ...(def.routeBase && row.status === "Published" ? [{ label: "View on website", href: `${def.routeBase}/${row.slug}` }] : []),
                ...(editable ? [{ label: "Duplicate", onSelect: async () => { try { const id = await duplicate({ id: row.id as Id<"entries"> }); toast("Copy created as a draft"); openItem(id); } catch (error) { toast(errorMessage(error), "error"); } } }] : []),
                ...(editable && !needsApproval && row.status === "Published" ? [{ label: "Unpublish", onSelect: async () => { try { await setStatus({ id: row.id as Id<"entries">, status: "Draft" }); toast("Moved back to drafts"); } catch (error) { toast(errorMessage(error), "error"); } } }] : []),
                ...(editable && !needsApproval && (row.status === "Draft" || row.status === "Review") ? [{ label: "Publish now", onSelect: async () => { try { await setStatus({ id: row.id as Id<"entries">, status: "Published" }); toast("Published"); } catch (error) { toast(errorMessage(error), "error"); } } }] : []),
                ...(editable ? [{ label: "Move to bin", danger: true, onSelect: async () => {
                  if (!(await confirm({ title: `Move “${row.title}” to the bin?`, body: row.status === "Published" ? "It will disappear from the website straight away. You can restore it from the Bin for 30 days." : "You can restore it from the Bin for 30 days.", confirmLabel: "Move to bin", tone: "danger" }))) return;
                  try { await remove({ id: row.id as Id<"entries"> }); toast("Moved to the bin"); } catch (error) { toast(errorMessage(error), "error"); }
                } }] : []),
              ]} />
            </div>
          </li></Fragment>)}
        </ul>}
    </Card>
    {canReorder && <p className="cms-hint">Drag rows or use the arrows to change the order shown on the website{grouped ? ", within each group" : ""}.</p>}
  </div>;
}

function Thumb({ src, icon }: { src: string | null; icon: string }) {
  return src ? <span className="cms-thumb" style={{ backgroundImage: `url("${src}")` }} aria-hidden="true" /> : <span className="cms-thumb cms-thumb-empty" aria-hidden="true">{icon}</span>;
}

type MenuItem = { label: string; onSelect?: () => void | Promise<void>; href?: string; danger?: boolean };

export function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", escape); };
  }, [open]);
  return <div className="cms-menu" ref={ref}>
    <button type="button" className="cms-icon-button" aria-label={`Actions for ${label}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)}>⋯</button>
    {open && <div className="cms-menu-panel" role="menu">
      {items.map((item) => item.href
        ? <a key={item.label} role="menuitem" href={item.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}>{item.label}</a>
        : <button key={item.label} role="menuitem" type="button" className={item.danger ? "cms-danger-text" : undefined} onClick={() => { setOpen(false); void item.onSelect?.(); }}>{item.label}</button>)}
    </div>}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

type Draft = { title: string; slug: string; status: EntryStatus; publishAt?: number; unpublishAt?: number; data: EntryData };
type FieldGroup = NonNullable<FieldDef["group"]>;
const GROUP_ORDER: FieldGroup[] = ["Content", "Case study", "Media", "Details", "Registration", "Applications", "SEO"];
const GROUP_LABEL: Partial<Record<FieldGroup, string>> = { Media: "Photos & media" };

function EntryEditor({ def, entryId }: { def: CollectionDef; entryId: string | null }) {
  const { openItem, canEdit, role, setDirty, isOwner } = useCms();
  const { toast, confirm } = useUi();
  const entry = useQuery(api.content.getEntry, entryId ? { id: entryId } : "skip");
  const osInfo = useQuery(api.events.gatherosInfo, def.key === "events" ? {} : "skip");
  const linkOs = useMutation(api.events.linkToOsEvent);
  const createOs = useMutation(api.events.createInOs);
  const [osLink, setOsLink] = useState("");
  const [osBusy, setOsBusy] = useState<string | null>(null);
  const allLinkIssues = useQuery(api.content.linkIssues, {});
  const entryIssues = useMemo(() => (allLinkIssues ?? []).filter((issue) => entry && issue.entryId === entry.id), [allLinkIssues, entry]);
  const settings = useQuery(api.site.getAdminCmsSettings, {});
  const save = useMutation(api.content.saveEntry);
  const resolvePending = useMutation(api.content.resolvePending);
  const restoreRevision = useMutation(api.content.restoreEntryRevision);
  const createPreview = useMutation(api.content.createPreviewLink);
  const revokePreview = useMutation(api.content.revokePreviewLink);
  const remove = useMutation(api.content.deleteEntry);
  const heartbeat = useMutation(api.content.heartbeat);
  const releaseLock = useMutation(api.content.releaseLock);

  const [draft, setDraft] = useState<Draft | null>(entryId ? null : { title: "", slug: "", status: "Draft", data: {} });
  const [baseline, setBaseline] = useState<string>(entryId ? "" : JSON.stringify({ title: "", slug: "", status: "Draft", data: {} }));
  const [slugTouched, setSlugTouched] = useState(Boolean(entryId));
  const [group, setGroup] = useState<FieldGroup>("Content");
  const [busy, setBusy] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [showErrors, setShowErrors] = useState(false);
  const [others, setOthers] = useState<{ name: string; email: string }[]>([]);
  const [viewPending, setViewPending] = useState(false);
  const [autosave, setAutosave] = useState<{ at: number; draft: Draft } | null>(null);
  const [autosaveAt, setAutosaveAt] = useState<number | null>(null);
  const [autosaveChecked, setAutosaveChecked] = useState(false);
  const autosaveKey = `tgc-cms-draft:${def.key}:${entryId ?? "new"}`;

  const editable = canEdit(def.key);
  const needsApproval = Boolean(settings?.requireApproval) && role !== "Owner";
  const isLive = entry ? entry.status === "Published" || entry.status === "Scheduled" : false;
  const editingLiveAsEditor = Boolean(entry) && needsApproval && isLive;

  // Load the saved entry into the form once.
  useEffect(() => {
    if (!entry || draft) return;
    const source = entry.pending && viewPending ? { title: entry.pending.title, data: entry.pending.data as EntryData } : { title: entry.title, data: entry.data };
    const next: Draft = { title: source.title, slug: entry.slug, status: entry.status as EntryStatus, publishAt: entry.publishAt ?? undefined, unpublishAt: entry.unpublishAt ?? undefined, data: source.data };
    const frame = requestAnimationFrame(() => { setDraft(next); setBaseline(JSON.stringify(next)); });
    return () => cancelAnimationFrame(frame);
  }, [entry, draft, viewPending]);

  const dirty = draft !== null && JSON.stringify(draft) !== baseline;
  useEffect(() => { setDirty(dirty); return () => setDirty(false); }, [dirty, setDirty]);

  // Autosave: keep unsaved edits in this browser, so a closed tab does not lose work.
  useEffect(() => {
    if (autosaveChecked || !draft) return;
    const frame = requestAnimationFrame(() => {
      setAutosaveChecked(true);
      try {
        const raw = window.localStorage.getItem(autosaveKey);
        if (!raw) return;
        const saved = JSON.parse(raw) as { at?: number; draft?: Draft };
        if (!saved?.draft || typeof saved.at !== "number") return;
        if (entry && saved.at <= entry.updatedAt) { window.localStorage.removeItem(autosaveKey); return; }
        if (JSON.stringify(saved.draft) === baseline) return;
        setAutosave({ at: saved.at, draft: saved.draft });
      } catch { /* storage blocked or full */ }
    });
    return () => cancelAnimationFrame(frame);
  }, [autosaveChecked, draft, autosaveKey, entry, baseline]);

  useEffect(() => {
    if (!autosaveChecked || !draft || !editable || !dirty) return;
    const timer = window.setTimeout(() => {
      try {
        const at = Date.now();
        window.localStorage.setItem(autosaveKey, JSON.stringify({ at, draft }));
        setAutosaveAt(at);
      } catch { /* storage blocked or full */ }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [autosaveChecked, draft, dirty, editable, autosaveKey]);

  // Edit lock: tell others this item is open, and see who else is editing.
  useEffect(() => {
    if (!entryId || !editable) return;
    const resource = `entry:${entryId}`;
    let alive = true;
    const beat = () => heartbeat({ resource }).then((list) => { if (alive) setOthers(list); }).catch(() => undefined);
    void beat();
    const timer = window.setInterval(beat, 25_000);
    return () => { alive = false; window.clearInterval(timer); void releaseLock({ resource }).catch(() => undefined); };
  }, [entryId, editable, heartbeat, releaseLock]);

  const groups = useMemo(() => {
    const present = new Set(def.fields.map((field) => field.group ?? "Content"));
    return GROUP_ORDER.filter((name) => present.has(name));
  }, [def]);

  const fieldErrors = useMemo(() => {
    if (!showErrors || !draft) return {} as Record<string, string>;
    const result: Record<string, string> = {};
    for (const field of def.fields) {
      const value = draft.data[field.key];
      const empty = value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0) || (field.type === "boolean" && field.required && value !== true);
      if (field.required && empty) result[field.key] = field.type === "boolean" ? "Confirm this before publishing." : "Required before publishing.";
    }
    return result;
  }, [showErrors, draft, def]);

  const groupHasError = (name: FieldGroup) => def.fields.some((field) => (field.group ?? "Content") === name && fieldErrors[field.key]);

  const update = (patch: Partial<Draft>) => setDraft((current) => (current ? { ...current, ...patch } : current));
  const setField = (key: string, value: unknown) => setDraft((current) => (current ? { ...current, data: { ...current.data, [key]: value } } : current));

  const submit = useCallback(async (status: EntryStatus, label: string) => {
    if (!draft) return;
    const goingLive = status === "Published" || status === "Scheduled";
    const problems = validateEntryData(def, draft.data, { forPublish: goingLive });
    if (draft.title.trim().length < 2) { problems.unshift(`Give this ${def.singular.toLowerCase()} a ${def.titleLabel ?? "title"} in the large box at the top of the page.`); window.setTimeout(() => document.getElementById("entry-title")?.focus(), 0); }
    if (status === "Scheduled" && (!draft.publishAt || draft.publishAt <= Date.now())) problems.push("Choose a future publish date and time.");
    if (problems.length) {
      setErrors(problems);
      setShowErrors(true);
      const firstGroup = groups.find((name) => def.fields.some((field) => (field.group ?? "Content") === name && field.required && (draft.data[field.key] === undefined || draft.data[field.key] === "" || (Array.isArray(draft.data[field.key]) && (draft.data[field.key] as unknown[]).length === 0))));
      if (firstGroup) setGroup(firstGroup);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setErrors([]);
    if (goingLive && entryIssues.length > 0 && !(await confirm({ title: "Publish with broken links or missing images?", body: `${entryIssues.length} ${entryIssues.length === 1 ? "problem was" : "problems were"} found in this item: ${entryIssues.slice(0, 3).map((issue) => issue.value).join(", ")}${entryIssues.length > 3 ? " and more" : ""}. You can fix them first or publish anyway.`, confirmLabel: "Publish anyway" }))) return;
    setBusy(label);
    try {
      const slug = draft.slug.trim() || slugify(draft.title);
      const result = await save({
        id: entryId ?? undefined,
        collection: def.key,
        title: draft.title,
        slug,
        status,
        publishAt: status === "Scheduled" ? draft.publishAt : undefined,
        unpublishAt: draft.unpublishAt,
        data: draft.data,
      });
      const next = { ...draft, slug: result.slug, status: result.pending ? draft.status : status };
      setDraft(next);
      setBaseline(JSON.stringify(next));
      setDirty(false);
      try { window.localStorage.removeItem(autosaveKey); } catch { /* storage blocked */ }
      setAutosave(null);
      setAutosaveAt(null);
      toast(result.pending ? "Changes sent to an Owner for approval. The live version stays as it is until then." : status === "Published" ? "Published. The website updates within a minute." : status === "Scheduled" ? `Scheduled for ${dateTime(draft.publishAt)}` : status === "Review" ? "Submitted for review" : "Saved");
      if (!entryId) openItem(result.id, { replace: true });
    } catch (error) {
      const message = errorMessage(error);
      setErrors([message]);
      toast(message, "error");
    } finally {
      setBusy(null);
    }
  }, [draft, def, entryId, groups, save, toast, openItem, setDirty, confirm, entryIssues, autosaveKey]);

  // Ctrl/Cmd+S saves, keeping the current status.
  const saveRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    const status = (entry?.status as EntryStatus | undefined) ?? "Draft";
    saveRef.current = () => { if (editable && !busy && draft) void submit(editingLiveAsEditor ? status : draft.status, "save"); };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (entryId && entry === null) {
    return <div className="cms-page"><EmptyState icon="?" title="This item no longer exists" action={<Button onClick={() => openItem(null)}>Back to {def.label.toLowerCase()}</Button>}>It may have been moved to the bin.</EmptyState></div>;
  }
  if (!draft) return <div className="cms-page"><Skeleton rows={8} /></div>;

  const currentStatus = (entry?.status as EntryStatus | undefined) ?? "Draft";
  const disabled = !editable || Boolean(busy);
  const publicUrl = def.routeBase && entry ? `${def.routeBase}/${entry.slug}` : null;
  const fields = def.fields.filter((field) => (field.group ?? "Content") === group);
  const mediaFields = def.fields.filter((field) => field.group === "Media" && (field.type === "image" || field.type === "gallery" || field.type === "file"));
  const galleryCount = def.fields.filter((field) => field.type === "gallery").reduce((total, field) => total + (Array.isArray(draft.data[field.key]) ? (draft.data[field.key] as unknown[]).length : 0), 0);
  const photoCount = mediaFields.filter((field) => field.type === "image" && draft.data[field.key]).length + galleryCount;
  const hasConsentField = def.fields.some((field) => field.key === "photoConsent");
  const consentMissing = hasConsentField && galleryCount > 0 && draft.data.photoConsent !== true;

  return <div className="cms-page cms-editor-page">
    <div className="cms-editor-top">
      <button type="button" className="cms-back" onClick={() => openItem(null)}>← {def.label}</button>
      <div className="cms-editor-state">
        {dirty ? <span className="cms-unsaved" role="status">● Unsaved changes</span> : entry ? <span className="cms-quiet">Saved {relativeTime(entry.updatedAt)}</span> : null}
        {dirty && autosaveAt && <span className="cms-quiet">Draft kept in this browser {new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(autosaveAt)}</span>}
        <StatusPill status={currentStatus} />
      </div>
    </div>

    {autosave && !dirty && <Notice tone="info" title={`Unsaved draft from ${dateTime(autosave.at)} found in this browser.`}
      action={<div className="cms-inline-actions">
        <Button size="sm" variant="secondary" onClick={() => { setDraft(autosave.draft); setAutosave(null); toast("Draft restored. Save it to keep it."); }}>Restore draft</Button>
        <Button size="sm" variant="ghost" onClick={() => { try { window.localStorage.removeItem(autosaveKey); } catch { /* storage blocked */ } setAutosave(null); }}>Discard</Button>
      </div>}>
      It was kept here before the page closed. The saved version on the server has not changed.
    </Notice>}

    {others.length > 0 && <Notice tone="warning" title={`${others.map((other) => other.name).join(", ")} ${others.length === 1 ? "is" : "are"} editing this right now.`}>
      If you both save, the last save wins. Coordinate before making changes.
    </Notice>}
    {entry?.pending && <>
      {(() => {
        const changes = diffEntry(def, entry);
        return changes.length > 0 ? <details className="cms-diff" open={changes.length <= 4}>
          <summary>Compare changes ({changes.length} {changes.length === 1 ? "field" : "fields"} differ from the live version)</summary>
          <table className="cms-table cms-table-compact">
            <thead><tr><th>Field</th><th>Live version</th><th>Submitted changes</th></tr></thead>
            <tbody>{changes.map((change) => <tr key={change.label}>
              <th scope="row">{change.label}</th>
              <td className="cms-diff-old">{change.before}</td>
              <td className="cms-diff-new">{change.after}</td>
            </tr>)}</tbody>
          </table>
        </details> : <p className="cms-hint">The submitted changes match the live version.</p>;
      })()}
    </>}
    {entry?.pending && <Notice tone="warning" title={`${entry.pending.submittedBy} submitted changes ${relativeTime(entry.pending.submittedAt)}.`}
      action={<div className="cms-inline-actions">
        <Button size="sm" variant="ghost" onClick={() => { setViewPending((value) => !value); setDraft(null); }}>{viewPending ? "Show live version" : "Show their changes"}</Button>
        {isOwner && <>
          <Button size="sm" variant="success" busy={busy === "approve"} onClick={async () => { setBusy("approve"); try { await resolvePending({ id: entry.id, approve: true }); setDraft(null); setViewPending(false); toast("Changes approved and live"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); } }}>Approve</Button>
          <Button size="sm" variant="ghost" busy={busy === "decline"} onClick={async () => { if (!(await confirm({ title: "Decline these changes?", body: "The submitted changes will be discarded. The live version stays as it is.", confirmLabel: "Decline", tone: "danger" }))) return; setBusy("decline"); try { await resolvePending({ id: entry.id, approve: false }); setDraft(null); setViewPending(false); toast("Changes declined"); } catch (error) { toast(errorMessage(error), "error"); } finally { setBusy(null); } }}>Decline</Button>
        </>}
      </div>}>
      {viewPending ? "You're looking at the submitted changes." : "The website still shows the live version below."}{!isOwner && " An Owner will review them."}
    </Notice>}
    {editingLiveAsEditor && !entry?.pending && <Notice tone="info">This item is live. When you save, your changes go to an Owner for approval and the website keeps the current version until then.</Notice>}
    {errors.length > 0 && <Notice tone="danger" title={errors.length === 1 ? "One thing to fix" : `${errors.length} things to fix`}><ul className="cms-error-list">{errors.map((error) => <li key={error}>{error}</li>)}</ul></Notice>}

    <div className="cms-editor-layout">
      <div className="cms-editor-main">
        <div className="cms-title-field">
          <label htmlFor="entry-title" className="cms-visually-hidden">{def.singular} {def.titleLabel ?? "title"}</label>
          <input id="entry-title" value={draft.title} disabled={disabled} placeholder={def.titlePlaceholder ?? `${def.singular} ${def.titleLabel ?? "title"}`} maxLength={200} autoFocus={!entryId}
            onChange={(event) => update({ title: event.target.value, ...(slugTouched ? {} : { slug: slugify(event.target.value) }) })} />
          {def.routeBase && <div className="cms-slug">
            <span>{def.routeBase}/</span>
            <input aria-label="Web address" value={draft.slug} disabled={disabled || editingLiveAsEditor} placeholder={slugify(draft.title) || "web-address"}
              onChange={(event) => { setSlugTouched(true); update({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-") }); }} />
            {publicUrl && entry?.status === "Published" && <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="cms-slug-open">Open</a>}
          </div>}
        </div>

        {groups.length > 1 && <Tabs label="Field groups" value={group} onChange={setGroup} tabs={groups.map((name) => ({ value: name, label: <>{GROUP_LABEL[name] ?? name}{name === "Media" && photoCount > 0 && <span className="cms-tab-count"> {photoCount}</span>}{groupHasError(name) && <span className="cms-tab-error" aria-label="has problems"> !</span>}</> }))} />}

        {group === "Content" && mediaFields.length > 0 && <Card className="cms-photo-strip" title="Photos">
          <div className="cms-form-grid">
            {mediaFields.filter((field) => field.type === "image").map((field) => <EntryField key={field.key} field={field} value={draft.data[field.key]} disabled={disabled} error={fieldErrors[field.key]} onChange={(value) => setField(field.key, value)} />)}
          </div>
          {mediaFields.some((field) => field.type === "gallery" || field.type === "file") && <div className="cms-photo-strip-more">
            <p>{galleryCount > 0 ? `${galleryCount} ${galleryCount === 1 ? "photo" : "photos"} in the gallery.` : "No gallery photos yet."} {consentMissing && <b>{"They won't show on the website until you confirm consent."}</b>}</p>
            <Button size="sm" variant="secondary" onClick={() => setGroup("Media")}>{galleryCount > 0 ? "Manage gallery photos" : "Add gallery photos"}</Button>
          </div>}
        </Card>}

        {group === "Media" && consentMissing && <Notice tone="warning" title="These photos aren't on the website yet.">Tick “People in these photos agreed to publication” below, then save, and they will appear on the page.</Notice>}

        <Card className="cms-fields-card">
          {group === "SEO" && <SearchPreview def={def} draft={draft} />}
          <div className="cms-form-grid">
            {fields.map((field) => <EntryField key={field.key} field={field} value={draft.data[field.key]} disabled={disabled} error={fieldErrors[field.key]} onChange={(value) => setField(field.key, value)} />)}
          </div>
        </Card>
      </div>

      <aside className="cms-editor-side" aria-label="Publishing">
        {def.key === "team" && <Card title="Preview"><TeamCardPreview draft={draft} /></Card>}
        <Card title="Publishing">
          <PublishControls
            draft={draft}
            currentStatus={currentStatus}
            editable={editable}
            needsApproval={needsApproval}
            editingLiveAsEditor={editingLiveAsEditor}
            busy={busy}
            onUpdate={update}
            onSubmit={(status, label) => void submit(status, label)}
          />
        </Card>

        {entry && editable && <Card title="Share a preview" description="A private link that shows this item before it's published, to anyone who has it.">
          {entry.previewToken ? <>
            <div className="cms-copy-row"><input readOnly value={`${window.location.origin}/preview/${entry.previewToken}`} aria-label="Preview link" onFocus={(event) => event.target.select()} /><Button size="sm" onClick={async () => toast(await copyText(`${window.location.origin}/preview/${entry.previewToken}`) ? "Link copied" : "Copy the link from the box", "info")}>Copy</Button></div>
            <div className="cms-inline-actions">
              <a className="cms-button cms-button-ghost cms-button-sm" href={`/preview/${entry.previewToken}`} target="_blank" rel="noopener noreferrer">Open</a>
              <Button size="sm" variant="ghost" onClick={async () => { try { await createPreview({ id: entry.id, regenerate: true }); toast("New link created. The old one no longer works."); } catch (error) { toast(errorMessage(error), "error"); } }}>New link</Button>
              <Button size="sm" variant="ghost" className="cms-danger-text" onClick={async () => { try { await revokePreview({ id: entry.id }); toast("Preview link turned off"); } catch (error) { toast(errorMessage(error), "error"); } }}>Turn off</Button>
            </div>
          </> : <Button size="sm" onClick={async () => { try { await createPreview({ id: entry.id }); toast("Preview link created"); } catch (error) { toast(errorMessage(error), "error"); } }}>Create preview link</Button>}
          {dirty && <p className="cms-hint">Save first — the preview shows the last saved version.</p>}
        </Card>}

        {def.key === "events" && entry && (() => {
          const osCode = typeof entry.data.gatherosCode === "string" ? entry.data.gatherosCode : "";
          const live = osInfo?.live.find((row) => row.code === osCode);
          const fromOs = entry.pending?.submittedBy === "GatherOS";
          return <Card title="GatherOS" description="Link this event to GatherOS to show live numbers and receive updates as drafts.">
            {osInfo === undefined ? <Skeleton rows={2} /> : <div className="cms-stack">
              <p className="cms-quiet">{osCode ? <>Linked to code <b>{osCode}</b>.</> : "Not linked to GatherOS yet."}</p>
              {fromOs && <p className="cms-hint">GatherOS sent changes that wait for review at the top of this page.</p>}
              {live && <dl className="cms-dl">
                <div><dt>Confirmed</dt><dd>{live.confirmed}{live.capacity ? ` of ${live.capacity}` : ""}</dd></div>
                <div><dt>Waitlisted</dt><dd>{live.waitlisted}</dd></div>
                <div><dt>Checked in</dt><dd>{live.checkedIn}</dd></div>
                <div><dt>Tickets sold</dt><dd>{live.ticketsSold}</dd></div>
                <div><dt>Updated</dt><dd>{dateTime(live.updatedAt)}</dd></div>
              </dl>}
              {!live && osCode && <p className="cms-hint">Numbers arrive when GatherOS sends this event&apos;s first update.</p>}
              <div className="cms-inline-actions">
                {osInfo.osUrl && osCode && <a className="cms-button cms-button-ghost cms-button-sm" href={osInfo.osUrl} target="_blank" rel="noopener noreferrer">Open in GatherOS</a>}
                {editable && !osCode && <Button size="sm" variant="ghost" busy={osBusy === "create"} onClick={async () => {
                  setOsBusy("create");
                  try { await createOs({ id: entry.id }); toast("Sent to GatherOS. It appears there as a draft."); } catch (error) { toast(errorMessage(error), "error"); } finally { setOsBusy(null); }
                }}>Create in GatherOS</Button>}
                {editable && osCode && <Button size="sm" variant="ghost" busy={osBusy === "unlink"} onClick={async () => {
                  try { await linkOs({ id: entry.id, code: null }); setDraft(null); toast("Unlinked from GatherOS"); } catch (error) { toast(errorMessage(error), "error"); } finally { setOsBusy(null); }
                }}>Unlink</Button>}
              </div>
              {editable && <div className="cms-copy-row">
                <input aria-label="GatherOS event code" value={osLink} placeholder="Paste a GatherOS event code to link" onChange={(event) => setOsLink(event.target.value)} />
                <Button size="sm" variant="secondary" busy={osBusy === "link"} disabled={!osLink.trim()} onClick={async () => {
                  setOsBusy("link");
                  try { await linkOs({ id: entry.id, code: osLink.trim() }); setOsLink(""); setDraft(null); toast("Linked to GatherOS"); } catch (error) { toast(errorMessage(error), "error"); } finally { setOsBusy(null); }
                }}>{osCode ? "Change link" : "Link"}</Button>
              </div>}
              {osInfo.live.filter((row) => row.code !== osCode && !osInfo.linked.some((item) => item.code === row.code)).length > 0 && editable && <p className="cms-hint">GatherOS codes with recent numbers: {osInfo.live.filter((row) => row.code !== osCode && !osInfo.linked.some((item) => item.code === row.code)).slice(0, 6).map((row) => `${row.code}${row.title ? ` (${row.title})` : ""}`).join(", ")}</p>}
            </div>}
          </Card>;
        })()}

        {entry && <Card title="History" description="Earlier versions are kept each time this is saved.">
          {entry.revisions.length === 0 ? <p className="cms-quiet">No earlier versions yet.</p> : <ol className="cms-history">
            {entry.revisions.slice(0, 20).map((revision) => <li key={revision.id}>
              <span><b>{revision.title}</b><small>{dateTime(revision.savedAt)} · {revision.savedBy.split("@")[0]} · {revision.status}</small></span>
              {editable && !editingLiveAsEditor && <Button size="sm" variant="ghost" onClick={async () => {
                if (!(await confirm({ title: "Restore this version?", body: "The current version is kept in history, so you can undo this.", confirmLabel: "Restore" }))) return;
                try { await restoreRevision({ revisionId: revision.id }); setDraft(null); toast("Version restored"); } catch (error) { toast(errorMessage(error), "error"); }
              }}>Restore</Button>}
            </li>)}
          </ol>}
          <p className="cms-meta-line">Created {dateTime(entry.createdAt)} by {entry.createdBy}<br />Last change {dateTime(entry.updatedAt)} by {entry.updatedBy}</p>
        </Card>}

        {entry && <Card title="Links & photos" description="Checks internal links and image files used in this item.">
          {allLinkIssues === undefined ? <Skeleton rows={2} /> : entryIssues.length === 0
            ? <p className="cms-quiet">No broken links or missing images found.</p>
            : <>
              <p className="cms-hint">{entryIssues.length} {entryIssues.length === 1 ? "issue" : "issues"} found. Fix them before publishing if you can.</p>
              <ul className="cms-check-list">{entryIssues.slice(0, 10).map((issue, index) => <li key={`${issue.where}-${issue.value}-${index}`}>
                <span className="cms-check-plain"><span aria-hidden="true">{issue.kind === "image" ? "▧" : "⚲"}</span><span><b>{issue.value}</b><small>{issue.message}</small></span></span>
              </li>)}</ul>
              {entryIssues.length > 10 && <p className="cms-hint">And {entryIssues.length - 10} more.</p>}
            </>}
        </Card>}

        {entry && editable && <Button variant="ghost" className="cms-danger-text cms-block" onClick={async () => {
          if (!(await confirm({ title: `Move “${entry.title}” to the bin?`, body: "You can restore it from the Bin for 30 days.", confirmLabel: "Move to bin", tone: "danger" }))) return;
          try { await remove({ id: entry.id }); setDirty(false); toast("Moved to the bin"); openItem(null); } catch (error) { toast(errorMessage(error), "error"); }
        }}>Move to bin</Button>}
      </aside>
    </div>
    {editable && <div className="cms-mobile-save" role="region" aria-label="Save">
      <span>{dirty ? "● Unsaved changes" : "All changes saved"}</span>
      <Button variant="primary" size="sm" disabled={!dirty || Boolean(busy)} busy={busy === "save"} onClick={() => saveRef.current()}>{editingLiveAsEditor ? "Submit changes" : "Save"}</Button>
    </div>}
  </div>;
}

function PublishControls({ draft, currentStatus, editable, needsApproval, editingLiveAsEditor, busy, onUpdate, onSubmit }: {
  draft: Draft; currentStatus: EntryStatus; editable: boolean; needsApproval: boolean; editingLiveAsEditor: boolean; busy: string | null;
  onUpdate: (patch: Partial<Draft>) => void; onSubmit: (status: EntryStatus, label: string) => void;
}) {
  const now = useNow();
  const [scheduling, setScheduling] = useState(currentStatus === "Scheduled");
  const [showUnpublish, setShowUnpublish] = useState(Boolean(draft.unpublishAt));
  if (!editable) return <p className="cms-quiet">You have view-only access.</p>;

  if (editingLiveAsEditor) {
    return <div className="cms-publish">
      <p className="cms-quiet">Live on the website. Your edits are reviewed before they replace it.</p>
      <Button variant="primary" className="cms-block" busy={busy === "submit"} onClick={() => onSubmit(currentStatus, "submit")}>Submit changes for approval</Button>
    </div>;
  }
  if (needsApproval) {
    return <div className="cms-publish">
      <p className="cms-quiet">{currentStatus === "Review" ? "Waiting for an Owner to publish." : "Save as a draft, then submit it when it's ready."}</p>
      <Button variant="secondary" className="cms-block" busy={busy === "draft"} onClick={() => onSubmit("Draft", "draft")}>Save draft</Button>
      <Button variant="primary" className="cms-block" busy={busy === "review"} onClick={() => onSubmit("Review", "review")}>{currentStatus === "Review" ? "Update submission" : "Submit for review"}</Button>
    </div>;
  }

  const live = currentStatus === "Published";
  return <div className="cms-publish">
    {!live && <div className="cms-schedule">
      <label className="cms-inline-check"><input type="checkbox" checked={scheduling} onChange={(event) => { setScheduling(event.target.checked); if (!event.target.checked) onUpdate({ publishAt: undefined }); }} />Schedule for later</label>
      {scheduling && <input type="datetime-local" aria-label="Publish date and time (Nairobi time)" value={toLocalInput(draft.publishAt)} min={toLocalInput(now)} onChange={(event) => onUpdate({ publishAt: fromLocalInput(event.target.value) })} />}
    </div>}
    <div className="cms-schedule">
      <label className="cms-inline-check"><input type="checkbox" checked={showUnpublish} onChange={(event) => { setShowUnpublish(event.target.checked); if (!event.target.checked) onUpdate({ unpublishAt: undefined }); }} />Take down automatically</label>
      {showUnpublish && <input type="datetime-local" aria-label="Unpublish date and time (Nairobi time)" value={toLocalInput(draft.unpublishAt)} min={toLocalInput(now)} onChange={(event) => onUpdate({ unpublishAt: fromLocalInput(event.target.value) })} />}
    </div>
    {live ? <>
      <Button variant="primary" className="cms-block" busy={busy === "update"} onClick={() => onSubmit("Published", "update")}>Update live version</Button>
      <Button variant="ghost" className="cms-block" busy={busy === "unpublish"} onClick={() => onSubmit("Draft", "unpublish")}>Unpublish</Button>
    </> : scheduling ? <>
      <Button variant="primary" className="cms-block" busy={busy === "schedule"} disabled={!draft.publishAt} onClick={() => onSubmit("Scheduled", "schedule")}>{currentStatus === "Scheduled" ? "Update schedule" : "Schedule"}</Button>
      <Button variant="ghost" className="cms-block" busy={busy === "draft"} onClick={() => onSubmit("Draft", "draft")}>Save as draft</Button>
    </> : <>
      <Button variant="primary" className="cms-block" busy={busy === "publish"} onClick={() => onSubmit("Published", "publish")}>Publish</Button>
      <Button variant="secondary" className="cms-block" busy={busy === "draft"} onClick={() => onSubmit(currentStatus === "Archived" ? "Archived" : "Draft", "draft")}>Save {currentStatus === "Archived" ? "" : "draft"}</Button>
    </>}
    {currentStatus !== "Archived" && currentStatus !== "Draft" && !live && <Button variant="ghost" size="sm" onClick={() => onSubmit("Archived", "archive")}>Archive</Button>}
    <p className="cms-hint">Press Ctrl+S (⌘S on Mac) to save at any time.</p>
  </div>;
}

/* ------------------------------------------------------------------ */
/* Field-by-field compare                                              */
/* ------------------------------------------------------------------ */

type DiffRow = { label: string; before: string; after: string };

function showFieldValue(value: unknown): string {
  if (value === undefined || value === null || value === "") return "(empty)";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value.length > 240 ? `${value.slice(0, 240)}…` : value;
  if (Array.isArray(value)) {
    if (!value.length) return "(empty)";
    if (value.every((item) => typeof item === "string" || typeof item === "number")) {
      const text = value.join(", ");
      return text.length > 240 ? `${text.slice(0, 240)}…` : text;
    }
    return `${value.length} ${value.length === 1 ? "item" : "items"}`;
  }
  const text = JSON.stringify(value);
  return text.length > 240 ? `${text.slice(0, 240)}…` : text;
}

/** Lists each field where the submitted changes differ from the live version. */
function diffEntry(def: CollectionDef, entry: { title: string; data: unknown; pending: { title: string; data: unknown } | null }): DiffRow[] {
  if (!entry.pending) return [];
  const rows: DiffRow[] = [];
  if (entry.title !== entry.pending.title) {
    rows.push({ label: def.titleLabel ?? "Title", before: showFieldValue(entry.title), after: showFieldValue(entry.pending.title) });
  }
  const before = (entry.data && typeof entry.data === "object" ? entry.data : {}) as Record<string, unknown>;
  const after = (entry.pending.data && typeof entry.pending.data === "object" ? entry.pending.data : {}) as Record<string, unknown>;
  const keys = [...new Set([...def.fields.map((field) => field.key), ...Object.keys(before), ...Object.keys(after)])];
  for (const key of keys) {
    if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
    const label = def.fields.find((field) => field.key === key)?.label ?? key;
    rows.push({ label, before: showFieldValue(before[key]), after: showFieldValue(after[key]) });
  }
  return rows;
}

function SearchPreview({ def, draft }: { def: CollectionDef; draft: Draft }) {
  const image = useCmsMediaUrl(typeof draft.data.socialImage === "string" ? draft.data.socialImage : typeof draft.data.coverImage === "string" ? draft.data.coverImage : typeof draft.data.heroImage === "string" ? draft.data.heroImage : undefined);
  const title = (typeof draft.data.seoTitle === "string" && draft.data.seoTitle) || draft.title || "Untitled";
  const description = (typeof draft.data.seoDescription === "string" && draft.data.seoDescription)
    || (["summary", "excerpt", "description", "lead"].map((key) => draft.data[key]).find((value) => typeof value === "string" && value) as string | undefined)
    || "Add a search description so people know what they'll find.";
  return <div className="cms-seo-preview">
    <p className="cms-kicker">How it may look in Google</p>
    <div className="cms-serp">
      <small>thegatheringandco.online{def.routeBase ? ` › ${def.routeBase.slice(1)} › ${draft.slug || slugify(draft.title)}` : ""}</small>
      <b>{title.length > 60 ? `${title.slice(0, 58)}…` : title} | The Gathering & Co.</b>
      <p>{description.length > 160 ? `${description.slice(0, 157)}…` : description}</p>
    </div>
    <p className="cms-kicker">When shared on WhatsApp or LinkedIn</p>
    <div className="cms-share-card">
      <span style={image ? { backgroundImage: `url("${image}")` } : undefined}>{image ? "" : "No image"}</span>
      <div><b>{title}</b><small>{description.slice(0, 110)}</small></div>
    </div>
  </div>;
}

/** What the team member's card looks like on Our Team, updated as you type. */
function TeamCardPreview({ draft }: { draft: Draft }) {
  const d = draft.data;
  const photo = useCmsMediaUrl(typeof d.photo === "string" ? d.photo : undefined);
  const name = draft.title.trim() || "Full name";
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const links: { platform: string; href: string }[] = [];
  const add = (platform: string, value: unknown) => { const href = safeLink(value); if (href && !links.some((l) => l.href === href)) links.push({ platform, href }); };
  add("LinkedIn", d.linkedin);
  if (Array.isArray(d.socials)) for (const row of d.socials as Record<string, unknown>[]) add(typeof row.platform === "string" && row.platform ? row.platform : "Other", row.url);
  if (typeof d.email === "string" && d.email) add("Email", `mailto:${d.email}`);
  const groupLabel = TEAM_GROUPS.find((g) => g.key === (d.group || "Leadership"))?.label ?? "Leadership";
  const bio = (typeof d.shortBio === "string" && d.shortBio) || (typeof d.bio === "string" && d.bio) || "";
  return <div className="cms-team-preview">
    <p className="cms-kicker">Shown under {groupLabel}</p>
    <div className="member-card">
      <div className="member-head">
        {photo ? <div className="member-photo" style={{ backgroundImage: `url("${photo}")`, backgroundSize: "cover", backgroundPosition: "center" }} /> : <div className="member-photo member-initials" aria-hidden="true">{initials || "?"}</div>}
        <div><h3>{name}</h3>{typeof d.role === "string" && d.role && <p className="member-role">{d.role}</p>}</div>
      </div>
      {bio && <p className="cms-team-preview-bio">{bio.length > 220 ? `${bio.slice(0, 217)}…` : bio}</p>}
      {links.length > 0 && <ul className="team-socials">{links.map((l) => <li key={l.href}><span title={l.platform}><SocialIcon platform={l.platform} /></span></li>)}</ul>}
    </div>
  </div>;
}
