"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

/* ------------------------------------------------------------------ */
/* Errors                                                              */
/* ------------------------------------------------------------------ */

/** Turns a Convex error into the sentence the backend wrote for people. */
export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again.") {
  if (!(error instanceof Error)) return fallback;
  const message = error.message
    .replace(/^\[CONVEX [^\]]+\]\s*/, "")
    .replace(/^\[Request ID: [^\]]+\]\s*/, "")
    .replace(/^Server Error\s*/, "")
    .replace(/^Uncaught Error:\s*/, "")
    .split("\n")[0]
    .replace(/\s+at handler.*$/, "")
    .trim();
  return message || fallback;
}

/* ------------------------------------------------------------------ */
/* Toasts and confirmation dialogs                                     */
/* ------------------------------------------------------------------ */

type Tone = "success" | "error" | "info";
type Toast = { id: number; message: string; tone: Tone };
type ConfirmOptions = { title: string; body?: ReactNode; confirmLabel?: string; tone?: "danger" | "default"; requireText?: string };

type UiContext = {
  toast: (message: string, tone?: Tone) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const Ui = createContext<UiContext | null>(null);

export function useUi() {
  const value = useContext(Ui);
  if (!value) throw new Error("useUi must be used inside CmsUiProvider");
  return value;
}

export function CmsUiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const [typed, setTyped] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nextId = useRef(1);

  const toast = useCallback((message: string, tone: Tone = "success") => {
    const id = nextId.current++;
    setToasts((current) => [...current.slice(-3), { id, message, tone }]);
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), tone === "error" ? 7000 : 3600);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => {
    setTyped("");
    setPending({ ...options, resolve });
  }), []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (pending && dialog && !dialog.open) dialog.showModal();
  }, [pending]);

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
    dialogRef.current?.close();
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);
  const blocked = Boolean(pending?.requireText) && typed.trim().toLowerCase() !== pending?.requireText?.toLowerCase();

  return <Ui.Provider value={value}>
    {children}
    <div className="cms-toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((item) => <div key={item.id} className={`cms-toast cms-toast-${item.tone}`} role={item.tone === "error" ? "alert" : "status"}>
        <span aria-hidden="true">{item.tone === "error" ? "!" : item.tone === "info" ? "i" : "✓"}</span>{item.message}
        <button type="button" aria-label="Dismiss" onClick={() => setToasts((current) => current.filter((toastItem) => toastItem.id !== item.id))}>×</button>
      </div>)}
    </div>
    <dialog ref={dialogRef} className="cms-dialog" aria-labelledby="cms-confirm-title" onCancel={(event) => { event.preventDefault(); close(false); }}>
      {pending && <form method="dialog" onSubmit={(event) => { event.preventDefault(); if (!blocked) close(true); }}>
        <h2 id="cms-confirm-title">{pending.title}</h2>
        {pending.body && <div className="cms-dialog-body">{pending.body}</div>}
        {pending.requireText && <TextField label={`Type ${pending.requireText} to confirm`} value={typed} onChange={(event) => setTyped(event.target.value)} autoFocus autoComplete="off" />}
        <div className="cms-dialog-actions">
          <Button type="button" variant="ghost" onClick={() => close(false)} autoFocus={!pending.requireText}>Cancel</Button>
          <Button type="submit" variant={pending.tone === "danger" ? "danger" : "primary"} disabled={blocked}>{pending.confirmLabel ?? "Confirm"}</Button>
        </div>
      </form>}
    </dialog>
  </Ui.Provider>;
}

/** The current time, refreshed every minute. Starts at 0 until the page mounts. */
export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const frame = requestAnimationFrame(tick);
    const timer = window.setInterval(tick, intervalMs);
    return () => { cancelAnimationFrame(frame); window.clearInterval(timer); };
  }, [intervalMs]);
  return now;
}

/** Runs an async action with a busy flag and shows its error as a toast. */
export function useAction() {
  const { toast } = useUi();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async <T,>(action: () => Promise<T>, success?: string): Promise<T | undefined> => {
    setBusy(true);
    try {
      const result = await action();
      if (success) toast(success);
      return result;
    } catch (error) {
      toast(errorMessage(error), "error");
      return undefined;
    } finally {
      setBusy(false);
    }
  }, [toast]);
  return { busy, run };
}

/* ------------------------------------------------------------------ */
/* Layout pieces                                                       */
/* ------------------------------------------------------------------ */

export function PageHeader({ kicker, title, description, actions }: { kicker?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return <header className="cms-page-header">
    <div>
      {kicker && <p className="cms-kicker">{kicker}</p>}
      <h1>{title}</h1>
      {description && <p className="cms-page-description">{description}</p>}
    </div>
    {actions && <div className="cms-page-actions">{actions}</div>}
  </header>;
}

export function Card({ title, description, actions, children, className, padded = true }: { title?: ReactNode; description?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string; padded?: boolean }) {
  return <section className={`cms-surface${padded ? "" : " cms-surface-flush"}${className ? ` ${className}` : ""}`}>
    {(title || actions) && <div className="cms-surface-head"><div>{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div>{actions && <div className="cms-surface-actions">{actions}</div>}</div>}
    {children}
  </section>;
}

export function EmptyState({ icon = "○", title, children, action }: { icon?: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="cms-empty-state">
    <span aria-hidden="true">{icon}</span>
    <h3>{title}</h3>
    {children && <p>{children}</p>}
    {action}
  </div>;
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return <div className="cms-loading" role="status" aria-live="polite"><span className="cms-spinner" aria-hidden="true" />{label}…</div>;
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return <div className="cms-skeleton" aria-hidden="true">{Array.from({ length: rows }, (_, index) => <span key={index} />)}</div>;
}

export function Notice({ tone = "info", title, children, action }: { tone?: "info" | "warning" | "success" | "danger"; title?: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return <div className={`cms-notice cms-notice-${tone}`} role={tone === "danger" ? "alert" : undefined}>
    <span className="cms-notice-icon" aria-hidden="true">{tone === "warning" || tone === "danger" ? "!" : tone === "success" ? "✓" : "i"}</span>
    <div>{title && <b>{title}</b>}{children && <div>{children}</div>}</div>
    {action && <div className="cms-notice-action">{action}</div>}
  </div>;
}

const STATUS_TONE: Record<string, string> = {
  Published: "green",
  Live: "green",
  Confirmed: "green",
  Sent: "green",
  Won: "green",
  Subscribed: "green",
  Active: "green",
  Scheduled: "blue",
  Review: "amber",
  Sending: "amber",
  Waitlist: "amber",
  Draft: "grey",
  New: "blue",
  Contacted: "blue",
  "Meeting booked": "blue",
  "Proposal sent": "amber",
  Reviewing: "blue",
  Shortlisted: "amber",
  Interview: "amber",
  "Offer made": "amber",
  Hired: "green",
  "Not progressing": "red",
  Withdrawn: "grey",
  Archived: "grey",
  Unsubscribed: "grey",
  Disabled: "grey",
  Lost: "red",
  "Not a fit": "grey",
  Cancelled: "red",
  Failed: "red",
};

export function StatusPill({ status, label }: { status: string; label?: string }) {
  return <span className={`cms-pill cms-pill-${STATUS_TONE[status] ?? "grey"}`}>{label ?? status}</span>;
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { value: T; label: ReactNode; badge?: number | string }[]; value: T; onChange: (value: T) => void; label: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return <div className="cms-tabs" role="tablist" aria-label={label}>
    {tabs.map((tab, index) => <button
      key={tab.value}
      ref={(element) => { refs.current[index] = element; }}
      type="button"
      role="tab"
      aria-selected={value === tab.value}
      tabIndex={value === tab.value ? 0 : -1}
      className={value === tab.value ? "cms-tab cms-tab-active" : "cms-tab"}
      onClick={() => onChange(tab.value)}
      onKeyDown={(event) => {
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const next = (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
        onChange(tabs[next].value);
        refs.current[next]?.focus();
      }}
    >{tab.label}{tab.badge !== undefined && tab.badge !== 0 && <span className="cms-tab-badge">{tab.badge}</span>}</button>)}
  </div>;
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "success";
  size?: "sm" | "md";
  busy?: boolean;
  icon?: ReactNode;
};

export function Button({ variant = "secondary", size = "md", busy, icon, children, className, disabled, type = "button", ...props }: ButtonProps) {
  return <button
    type={type}
    className={`cms-button cms-button-${variant} cms-button-${size}${className ? ` ${className}` : ""}`}
    disabled={disabled || busy}
    aria-busy={busy || undefined}
    {...props}
  >
    {busy ? <span className="cms-spinner" aria-hidden="true" /> : icon ? <span className="cms-button-icon" aria-hidden="true">{icon}</span> : null}
    {children}
  </button>;
}

export function LinkButton({ href, children, variant = "secondary", external, size = "md" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "ghost"; external?: boolean; size?: "sm" | "md" }) {
  return <a className={`cms-button cms-button-${variant} cms-button-${size}`} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}{external && <span className="sr-only"> (opens in a new tab)</span>}</a>;
}

/* ------------------------------------------------------------------ */
/* Form fields                                                         */
/* ------------------------------------------------------------------ */

type FieldShellProps = { label: ReactNode; help?: ReactNode; error?: string; required?: boolean; half?: boolean; children: (id: string, describedBy?: string) => ReactNode; counter?: { value: number; max: number } };

export function FieldShell({ label, help, error, required, half, children, counter }: FieldShellProps) {
  const id = useId();
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  return <div className={`cms-field${half ? " cms-field-half" : ""}${error ? " cms-field-invalid" : ""}`}>
    <label htmlFor={id}>{label}{required && <span className="cms-required" aria-hidden="true"> *</span>}</label>
    {children(id, describedBy)}
    <div className="cms-field-meta">
      {help && <small id={helpId}>{help}</small>}
      {counter && <small className={counter.value > counter.max ? "cms-counter cms-counter-over" : "cms-counter"} aria-live="polite">{counter.value}/{counter.max}</small>}
    </div>
    {error && <p className="cms-field-error" id={errorId} role="alert">{error}</p>}
  </div>;
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; help?: ReactNode; error?: string; half?: boolean; showCount?: boolean };

export function TextField({ label, help, error, half, showCount, required, maxLength, value, ...props }: TextFieldProps) {
  return <FieldShell label={label} help={help} error={error} required={required} half={half} counter={showCount && maxLength ? { value: String(value ?? "").length, max: maxLength } : undefined}>
    {(id, describedBy) => <input id={id} aria-describedby={describedBy} aria-invalid={Boolean(error) || undefined} required={required} maxLength={maxLength} value={value} {...props} />}
  </FieldShell>;
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; help?: ReactNode; error?: string; showCount?: boolean };

export function TextArea({ label, help, error, showCount, required, maxLength, value, rows = 4, ...props }: TextAreaProps) {
  return <FieldShell label={label} help={help} error={error} required={required} counter={showCount && maxLength ? { value: String(value ?? "").length, max: maxLength } : undefined}>
    {(id, describedBy) => <textarea id={id} rows={rows} aria-describedby={describedBy} aria-invalid={Boolean(error) || undefined} required={required} maxLength={maxLength} value={value} {...props} />}
  </FieldShell>;
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: ReactNode; help?: ReactNode; error?: string; half?: boolean; options: (string | { value: string; label: string })[]; placeholder?: string };

export function SelectField({ label, help, error, half, options, placeholder, required, ...props }: SelectProps) {
  return <FieldShell label={label} help={help} error={error} required={required} half={half}>
    {(id, describedBy) => <select id={id} aria-describedby={describedBy} required={required} {...props}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => typeof option === "string" ? <option key={option} value={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>}
  </FieldShell>;
}

export function Toggle({ label, help, checked, onChange, disabled }: { label: ReactNode; help?: ReactNode; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  const id = useId();
  return <div className="cms-toggle-field">
    <button id={id} type="button" role="switch" aria-checked={checked} className={checked ? "cms-switch cms-switch-on" : "cms-switch"} onClick={() => onChange(!checked)} disabled={disabled}><span /></button>
    <label htmlFor={id}><b>{label}</b>{help && <small>{help}</small>}</label>
  </div>;
}

export function SearchInput({ value, onChange, placeholder, label }: { value: string; onChange: (value: string) => void; placeholder: string; label: string }) {
  return <div className="cms-search">
    <span aria-hidden="true">⌕</span>
    <input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={label} />
  </div>;
}

/* ------------------------------------------------------------------ */
/* Drawer                                                              */
/* ------------------------------------------------------------------ */

export function Drawer({ open, title, onClose, children, footer, wide }: { open: boolean; title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return <dialog ref={ref} className={`cms-drawer${wide ? " cms-drawer-wide" : ""}`} aria-label={typeof title === "string" ? title : undefined} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === ref.current) onClose(); }}>
    {open && <div className="cms-drawer-inner">
      <header className="cms-drawer-head"><h2>{title}</h2><button type="button" className="cms-icon-button" aria-label="Close" onClick={onClose}>×</button></header>
      <div className="cms-drawer-body">{children}</div>
      {footer && <footer className="cms-drawer-foot">{footer}</footer>}
    </div>}
  </dialog>;
}

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

export function relativeTime(at: number | null | undefined) {
  if (!at) return "—";
  const diff = Date.now() - at;
  const abs = Math.abs(diff);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (abs < 60_000) return diff >= 0 ? "just now" : "in a moment";
  if (abs < 3_600_000) return rtf.format(-Math.round(diff / 60_000), "minute");
  if (abs < 86_400_000) return rtf.format(-Math.round(diff / 3_600_000), "hour");
  if (abs < 7 * 86_400_000) return rtf.format(-Math.round(diff / 86_400_000), "day");
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" }).format(at);
}

export function dateTime(at: number | null | undefined) {
  if (!at) return "—";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" }).format(at);
}

/** Converts between a timestamp and the value of a datetime-local input, in Nairobi time (UTC+3). */
export function toLocalInput(at: number | undefined | null) {
  if (!at) return "";
  return new Date(at + 3 * 3600_000).toISOString().slice(0, 16);
}

export function fromLocalInput(value: string) {
  if (!value) return undefined;
  const at = Date.parse(`${value}:00+03:00`);
  return Number.isFinite(at) ? at : undefined;
}

export function downloadFile(filename: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob([type.startsWith("text/csv") ? `﻿${content}` : content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((row) => row.map((cell) => {
      const text = cell === null || cell === undefined ? "" : String(cell);
      // Neutralise spreadsheet formulas in exported text.
      const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    }).join(","))
    .join("\n");
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
