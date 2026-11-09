"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  callback:
    "WorkOS could not complete the sign-in. Check that this site's /callback address is listed under Redirects in the WorkOS dashboard, then try again.",
  sign_in: "The sign-in link could not be created. Check the WorkOS keys in the hosting environment.",
  access_denied: "The sign-in was cancelled or denied.",
};

function useAuthError() {
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("auth_error");
    if (!code) return;
    const frame = requestAnimationFrame(() => {
      setMessage(AUTH_ERROR_MESSAGES[code] ?? `Sign-in failed (${code}). Please try again.`);
      const url = new URL(window.location.href);
      url.searchParams.delete("auth_error");
      window.history.replaceState(null, "", url);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return message;
}

export function CmsAuthLoading({ label = "Checking your secure session…" }: { label?: string }) {
  return (
    <main className="cms-auth-screen">
      <section className="cms-auth-card cms-auth-loading">
        <span className="cms-auth-orbit" aria-hidden="true" />
        <p className="admin-kicker">SECURE WORKSPACE</p>
        <h1>{label}</h1>
        <p>WorkOS AuthKit is confirming your session before the CMS opens.</p>
      </section>
    </main>
  );
}

export function CmsSetupScreen() {
  return (
    <main className="cms-login-shell">
      <section className="cms-login-editorial">
        <Link className="cms-login-brand" href="/">
          <span className="admin-brand-mark">TG</span>
          <span>
            THE GATHERING
            <br />
            <b>& CO.</b>
          </span>
        </Link>
        <div>
          <p className="admin-kicker">CONTENT WORKSPACE</p>
          <h1>
            One place for every
            <br />
            <em>gathering.</em>
          </h1>
          <p>
            The CMS manages pages, partners, media, access and enquiries. Connect WorkOS
            AuthKit and Convex to open the secure workspace.
          </p>
        </div>
        <span className="cms-login-footnote">Nairobi · Across Africa · Beyond</span>
      </section>
      <section className="cms-login-panel">
        <div className="cms-auth-card cms-setup-card">
          <p className="admin-kicker">CMS BACKEND SETUP</p>
          <h1>Connect WorkOS and Convex.</h1>
          <p>
            Add these environment variables in your hosting provider&apos;s environment
            settings, then redeploy and reload this page. The WORKOS_COOKIE_PASSWORD must be
            at least 32 characters.
          </p>
          <code>
            WORKOS_CLIENT_ID
            <br />
            WORKOS_API_KEY
            <br />
            WORKOS_COOKIE_PASSWORD
            <br />
            NEXT_PUBLIC_CONVEX_URL
          </code>
          <p className="cms-setup-note">
            On the Convex deployment, also set <code>WORKOS_CLIENT_ID</code> and{" "}
            <code>CMS_ADMIN_EMAILS</code>, and add an AuthKit JWT template that includes{" "}
            <code>email</code> and <code>email_verified</code>.
          </p>
          <Link className="reference-text-link" href="/">
            Return to website <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

export function CmsSignInScreen() {
  const authError = useAuthError();
  return (
    <main className="cms-login-shell">
      <section className="cms-login-editorial">
        <Link className="cms-login-brand" href="/">
          <span className="admin-brand-mark">TG</span>
          <span>
            THE GATHERING
            <br />
            <b>& CO.</b>
          </span>
        </Link>
        <div>
          <p className="admin-kicker">PRIVATE CONTENT WORKSPACE</p>
          <h1>
            Manage the room
            <br />
            <em>before it fills.</em>
          </h1>
          <p>
            Pages, partners, media, insights and enquiries — edited by the people who
            shape the gatherings, with every change recorded in Convex.
          </p>
          <ul className="cms-login-list">
            <li>
              <span>01</span> Role-based access for owners, editors and viewers
            </li>
            <li>
              <span>02</span> Partner and sponsor carousel, published live
            </li>
            <li>
              <span>03</span> Media library, revisions and activity history
            </li>
          </ul>
        </div>
        <span className="cms-login-footnote">Secure sign-in by WorkOS AuthKit</span>
      </section>
      <section className="cms-login-panel">
        <div className="cms-auth-card cms-signin-card">
          <span className="cms-secure-pill">
            <i /> WORKOS AUTHKIT
          </span>
          <p className="admin-kicker">CMS SIGN IN</p>
          <h1>Welcome back.</h1>
          {authError && (
            <p className="form-error" role="alert">
              {authError}
            </p>
          )}
          <p>
            Continue with an approved email address. WorkOS handles the secure sign-in;
            Convex checks your verified email against the CMS access list.
          </p>
          <a className="cms-auth-button" href="/sign-in?returnTo=/admin">
            Continue with WorkOS <span aria-hidden="true">↗</span>
          </a>
          <p className="cms-auth-small">
            Email verification, passkeys, SSO and multi-factor sign-in are supported by
            your WorkOS AuthKit configuration.
          </p>
          <div className="cms-auth-divider">
            <span>Need access?</span>
          </div>
          <p className="cms-auth-small">
            Ask a CMS owner to add your verified email under <b>Team &amp; access</b>.
          </p>
          <Link className="cms-auth-back" href="/">
            ← Back to the website
          </Link>
        </div>
      </section>
    </main>
  );
}

export function CmsTokenErrorScreen() {
  return (
    <main className="cms-auth-screen">
      <section className="cms-auth-card">
        <p className="admin-kicker">BACKEND CONNECTION</p>
        <h1>WorkOS signed you in, but Convex did not accept the token.</h1>
        <p>
          Confirm that <code>convex/auth.config.ts</code> uses the same WorkOS client ID,
          the AuthKit JWT template has audience access for Convex, and the deployment was
          redeployed after adding <code>WORKOS_CLIENT_ID</code>.
        </p>
        <Link className="admin-primary" href="/sign-in?returnTo=/admin">
          Try signing in again
        </Link>
      </section>
    </main>
  );
}

export function CmsUnauthorizedScreen({
  email,
  emailMissing,
  onSignOut,
}: {
  email: string | null;
  emailMissing: boolean;
  onSignOut: () => void;
}) {
  return (
    <main className="cms-auth-screen">
      <section className="cms-auth-card">
        <p className="admin-kicker">ACCESS NOT GRANTED</p>
        <h1>{emailMissing ? "Your session has no email claim." : "This account isn’t an approved CMS admin."}</h1>
        {emailMissing ? (
          <p>
            Add <code>email</code>, <code>name</code> and <code>email_verified</code> to
            the WorkOS AuthKit JWT template so Convex can match your account against the
            CMS access list, then sign in again.
          </p>
        ) : (
          <p>
            Signed in as {email ?? "an unknown account"}. Ask a CMS owner to add this
            verified email under <b>Team &amp; access</b>, or add it to the Convex{" "}
            <code>CMS_ADMIN_EMAILS</code> allowlist.
          </p>
        )}
        <button className="admin-secondary" type="button" onClick={onSignOut}>
          Sign out
        </button>
      </section>
    </main>
  );
}
