"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ComponentProps,
  type ReactNode,
} from "react";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithAuth } from "convex/react";
import {
  AuthKitProvider,
  useAccessToken,
  useAuth,
} from "@workos-inc/authkit-nextjs/components";

export const isConvexConfigured = Boolean(process.env.NEXT_PUBLIC_CONVEX_URL);

const CONVEX_URL = process.env.NEXT_PUBLIC_CONVEX_URL || "https://unconfigured.convex.cloud";

// Public visitors use an anonymous client. The CMS gets its own client so the
// signed-in WorkOS token never leaks into, or fights with, public page queries.
const publicConvex = new ConvexReactClient(CONVEX_URL);
let adminConvex: ConvexReactClient | null = null;
function getAdminConvex() {
  adminConvex ??= new ConvexReactClient(CONVEX_URL);
  return adminConvex;
}

export type CmsAuthUser = {
  email: string | null;
  name: string;
  pictureUrl: string | null;
};

type CmsAuthState = {
  enabled: boolean;
  loading: boolean;
  user: CmsAuthUser | null;
  signOut: () => Promise<void>;
};

const signedOutAuth: CmsAuthState = {
  enabled: false,
  loading: false,
  user: null,
  signOut: async () => undefined,
};

const CmsAuthContext = createContext<CmsAuthState>(signedOutAuth);

export function useCmsAuth() {
  return useContext(CmsAuthContext);
}

function useConvexAuthFromAuthKit() {
  const { user, loading: isLoading } = useAuth();
  const { getAccessToken, refresh } = useAccessToken();

  const fetchAccessToken = useCallback(
    async ({
      forceRefreshToken,
    }: {
      forceRefreshToken?: boolean;
    } = {}): Promise<string | null> => {
      if (!user) return null;
      try {
        if (forceRefreshToken) return (await refresh()) ?? null;
        return (await getAccessToken()) ?? null;
      } catch (error) {
        console.error("Failed to get a WorkOS access token.", error);
        return null;
      }
    },
    [user, refresh, getAccessToken],
  );

  return {
    isLoading,
    isAuthenticated: Boolean(user),
    fetchAccessToken,
  };
}

function useUnauthenticatedAuth() {
  return useMemo(
    () => ({
      isLoading: false,
      isAuthenticated: false,
      fetchAccessToken: async () => null,
    }),
    [],
  );
}

function AuthKitBridge({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();

  const auth = useMemo<CmsAuthState>(
    () => ({
      enabled: true,
      loading,
      user: user
        ? {
            email: user.email ?? null,
            name:
              [user.firstName, user.lastName].filter(Boolean).join(" ") ||
              user.email ||
              "CMS admin",
            pictureUrl: user.profilePictureUrl ?? null,
          }
        : null,
      signOut: async () => {
        await signOut({ returnTo: "/" });
      },
    }),
    [user, loading, signOut],
  );

  return (
    <CmsAuthContext.Provider value={auth}>
      <ConvexProviderWithAuth client={getAdminConvex()} useAuth={useConvexAuthFromAuthKit}>
        {children}
      </ConvexProviderWithAuth>
    </CmsAuthContext.Provider>
  );
}

/** Anonymous Convex access for the public website. */
export default function CmsRuntimeProvider({ children }: { children: ReactNode }) {
  return <ConvexProvider client={publicConvex}>{children}</ConvexProvider>;
}

/** WorkOS-authenticated Convex access, used only inside /admin. */
export function CmsAuthProvider({
  children,
  workosEnabled,
  initialAuth,
}: {
  children: ReactNode;
  workosEnabled: boolean;
  initialAuth?: ComponentProps<typeof AuthKitProvider>["initialAuth"];
}) {
  if (!workosEnabled) {
    return (
      <CmsAuthContext.Provider value={signedOutAuth}>
        <ConvexProviderWithAuth client={getAdminConvex()} useAuth={useUnauthenticatedAuth}>
          {children}
        </ConvexProviderWithAuth>
      </CmsAuthContext.Provider>
    );
  }

  return (
    <AuthKitProvider initialAuth={initialAuth}>
      <AuthKitBridge>{children}</AuthKitBridge>
    </AuthKitProvider>
  );
}
