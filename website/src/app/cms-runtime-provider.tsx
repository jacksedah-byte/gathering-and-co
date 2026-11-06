"use client";

import type { ReactNode } from "react";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuth } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";

export const isConvexConfigured = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);
export const isClerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

const convex = new ConvexReactClient(
  process.env.NEXT_PUBLIC_CONVEX_URL || "https://unconfigured.convex.cloud",
);

function useUnauthenticatedAuth() {
  return {
    isLoading: false,
    isAuthenticated: false,
    fetchAccessToken: async () => null,
  };
}

export default function CmsRuntimeProvider({ children }: { children: ReactNode }) {
  if (isConvexConfigured && isClerkConfigured) {
    return <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!}>
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>{children}</ConvexProviderWithClerk>
    </ClerkProvider>;
  }

  return <ConvexProviderWithAuth client={convex} useAuth={useUnauthenticatedAuth}>{children}</ConvexProviderWithAuth>;
}