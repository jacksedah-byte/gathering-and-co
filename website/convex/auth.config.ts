import type { AuthConfig, AuthProvider } from "convex/server";

const clientId = process.env.WORKOS_CLIENT_ID;

if (!clientId) {
  throw new Error(
    "WORKOS_CLIENT_ID must be set on the Convex deployment before deploying Convex auth config.",
  );
}

export default {
  providers: [
    {
      type: "customJwt",
      issuer: "https://api.workos.com/",
      algorithm: "RS256",
      jwks: `https://api.workos.com/sso/jwks/${clientId}`,
      applicationID: clientId,
    } satisfies AuthProvider,
    {
      type: "customJwt",
      issuer: `https://api.workos.com/user_management/${clientId}`,
      algorithm: "RS256",
      jwks: `https://api.workos.com/sso/jwks/${clientId}`,
    } satisfies AuthProvider,
  ],
} satisfies AuthConfig;
