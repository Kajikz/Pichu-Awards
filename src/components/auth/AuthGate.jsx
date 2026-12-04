import { redirect } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { authQuery } from "@/lib/AuthContext";

/**
 * The login gate for the pathless layout route (src/routes/_authed.jsx), which gates
 * every route under src/routes/_authed/:
 *
 *   createFileRoute("/_authed")({ ssr: false, beforeLoad: requireSignedIn, errorComponent: AuthGateError })
 *
 * `beforeLoad` reads the visitor from the router context (the QueryClient's cached
 * `authQuery`, shared with useAuth()), so a child's loader never runs anonymously.
 */
export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  throw redirect({ to: "/login", search: { returnTo: location.href }, reloadDocument: true });
}

export function AuthGateError({ error }) {
  return <DefaultCatchBoundary error={error} />;
}
