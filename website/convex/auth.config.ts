import type { AuthConfig, AuthProvider } from "convex/server";

const domain = process.env.CLERK_JWT_ISSUER_DOMAIN;

if (!domain) {
  throw new Error("CLERK_JWT_ISSUER_DOMAIN must be set before deploying Convex auth config.");
}

export default {
  providers: [{ domain, applicationID: "convex" } satisfies AuthProvider],
} satisfies AuthConfig;