import { createCsrfMiddleware, createStart } from "@tanstack/react-start";

// Server functions are same-origin RPC endpoints; this rejects cross-site POSTs
// while allowing same-origin calls from the app.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

// Authentication is enforced per server function/route with `requireUser`,
// reading the local session cookie and SQLite database.
export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
}));
