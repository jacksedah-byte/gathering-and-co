"use client";

import { useEffect, useRef, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { isConvexConfigured, useCmsAuth } from "../cms-runtime-provider";
import {
  CmsAuthLoading,
  CmsSetupScreen,
  CmsSignInScreen,
  CmsTokenErrorScreen,
  CmsUnauthorizedScreen,
} from "./admin-auth";
import { CmsApp } from "./cms-app";
import type { CmsViewer } from "./cms-context";

export default function AdminPage() {
  if (!isConvexConfigured) return <CmsSetupScreen />;
  return <CmsAdminAuthGate />;
}

function CmsAdminAuthGate() {
  const { enabled, loading: workosLoading, user, signOut } = useCmsAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();
  const viewer = useQuery(api.cms.viewer, isAuthenticated ? {} : "skip") as CmsViewer | undefined;
  const touchMember = useMutation(api.cms.touchMember);
  const touchedRef = useRef(false);
  const [convexCheckTimedOut, setConvexCheckTimedOut] = useState(false);
  const waitingForConvex =
    enabled && Boolean(user) && (isLoading || !isAuthenticated || viewer === undefined);

  useEffect(() => {
    if (!isAuthenticated || !viewer?.isAdmin || touchedRef.current) return;
    touchedRef.current = true;
    void touchMember().catch(() => undefined);
  }, [isAuthenticated, viewer?.isAdmin, touchMember]);

  useEffect(() => {
    if (!waitingForConvex) return;
    const timeout = window.setTimeout(() => setConvexCheckTimedOut(true), 15000);
    return () => window.clearTimeout(timeout);
  }, [waitingForConvex]);

  if (!enabled) return <CmsSetupScreen />;
  if (workosLoading) return <CmsAuthLoading />;
  if (!user) return <CmsSignInScreen />;
  if (!isAuthenticated) {
    if (!isLoading || convexCheckTimedOut) return <CmsTokenErrorScreen />;
    return <CmsAuthLoading label="Connecting to Convex…" />;
  }
  if (viewer === undefined) {
    if (convexCheckTimedOut) return <CmsTokenErrorScreen />;
    return <CmsAuthLoading label="Connecting to Convex…" />;
  }
  if (!viewer.isAdmin) {
    return (
      <CmsUnauthorizedScreen
        email={viewer.email ?? user.email}
        emailMissing={viewer.emailMissing}
        onSignOut={() => void signOut()}
      />
    );
  }
  return <CmsApp viewer={viewer} />;
}
