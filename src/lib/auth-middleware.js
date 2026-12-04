import { createMiddleware } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";
import { getSessionUser } from "@/lib/auth.server";

// Add this to a server function that needs a signed-in caller; it rejects anonymous
// callers and sets `context.user`:
//   createServerFn().middleware([requireUser]).handler(({ context }) => context.user.id)
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const user = getSessionUser();
  if (!user) {
    setResponseStatus(401);
    throw Object.assign(new Error("Unauthorized"), { status: 401, code: "UNAUTHORIZED" });
  }
  return next({ context: { user } });
});

// The same for a server route: `server: { middleware: [requireUserRoute], handlers }`
// answers anonymous callers with 401 and sets `context.user`.
export const requireUserRoute = createMiddleware({ type: "request" }).server(async ({ next }) => {
  const user = getSessionUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return next({ context: { user } });
});
