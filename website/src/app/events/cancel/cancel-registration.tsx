"use client";

import { Md } from "../../cms-render";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { isConvexConfigured } from "../../cms-runtime-provider";

export default function CancelRegistration() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [state, setState] = useState<{ done: boolean; message: string; error: boolean }>({ done: false, message: "", error: false });
  const [busy, setBusy] = useState(false);
  const cancel = useMutation(api.events.cancelByCode);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isConvexConfigured) return;
    setBusy(true);
    try {
      const result = await cancel({ code });
      setState({ done: true, error: false, message: result.alreadyCancelled ? "This registration was already cancelled." : `Your registration${result.event ? ` for ${result.event}` : ""} has been cancelled. Thank you for letting us know.` });
    } catch (error) {
      setState({ done: false, error: true, message: error instanceof Error ? error.message.replace(/^.*Uncaught Error: /, "").split("\n")[0] : "Something went wrong." });
    } finally {
      setBusy(false);
    }
  };

  if (state.done) return <div className="cms-register-card cms-narrow" role="status"><h2><Md text={state.message} /></h2><Link className="text-link" href="/events">See other events</Link></div>;
  return <form className="cms-register-card cms-register-form cms-narrow" onSubmit={submit}>
    <label>Registration code<input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} required minLength={6} maxLength={12} autoComplete="off" spellCheck={false} /></label>
    <p className="cms-muted">The code is in your confirmation email.</p>
    {state.error && <p className="form-error" role="alert"><Md text={state.message} /></p>}
    <button className="button button-dark" type="submit" disabled={busy || !isConvexConfigured}>{busy ? "Cancelling…" : "Cancel my registration"}</button>
  </form>;
}
