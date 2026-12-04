# AGENTS.md

## Project Context

This is a **TanStack Start** app (React 19, plain JavaScript — no TypeScript) running on **Node.js** with a local **SQLite** database. It is a private awards pool ("bolão") between friends: editions, categories, nominees, predictions, live ranking and an archive.

Keep changes focused on the user's request and preserve the conventions below. Start with `README.md` for setup and the run/build workflow.

## Stack

- **TanStack Start 1.x** with Vite, file-based routes, server functions and server routes, SSR.
- **Nitro** (`nitro/vite`, preset `node-server`) builds the Node server to `.output/server/index.mjs`.
- **Docker/Dokploy**: `Dockerfile` multi-stage (`node:22-alpine`) and `docker-compose.yml`; DB and uploads live in the `/data` volume (`DB_PATH`, `UPLOAD_DIR`).
- **SQLite** through Node's built-in `node:sqlite` (`DatabaseSync`) — no native compilation.
- **shadcn/ui** components in `src/components/ui/`, Tailwind CSS tokens in `src/index.css` + `tailwind.config.js`.

## Key Files

- `src/routes/__root.jsx`: the HTML document (`<html>`, `<head>` via `HeadContent`, `<Scripts />`) and providers. There is no `index.html`.
- `src/routes/*.jsx`: one page per file (`index.jsx` → `/`, `_authed/palpites.jsx` → `/palpites`). `src/routeTree.gen.ts` is generated on every dev/build run — never edit or commit it.
- `src/routes/api/*.js`: server routes (raw HTTP endpoints).
- `src/routes/_authed.jsx`: the login gate (`ssr: false`, `beforeLoad: requireSignedIn`). Every authenticated page lives under `src/routes/_authed/`.
- `src/routes/login.jsx`, `src/routes/register.jsx`: the app's own auth pages.
- `src/lib/db.server.js`: SQLite connection, schema bootstrap and the entity adapter.
- `src/lib/auth.server.js`: password hashing (scrypt), sessions and session cookie helpers.
- `src/lib/auth-fns.js`: `getCurrentUser`, `login`, `register`, `logout` server functions.
- `src/lib/auth-middleware.js`: `requireUser` (server functions) and `requireUserRoute` (server routes).
- `src/lib/server-fns.js`: data layer for pages (home, ballot, ranking, live, profile, members).
- `src/lib/admin-fns.js`, `src/lib/archive-fns.js`: admin and archive server functions.
- `src/lib/scoring.js`: pure ranking/phase rules.
- `src/lib/uploads.js`: browser helper that posts images to `/api/uploads`.
- `src/router.jsx`: router + per-request QueryClient.

## Data Layer

`src/lib/db.server.js` exposes a Base44-style entity adapter over SQLite:

```js
getDb().entities.Category.filter({ edition_id }, { sort: "order_index", limit: 200 })
getDb().entities.Edition.create(payload)
getDb().entities.Prediction.deleteMany({ edition_id, user_id })
getDb().entities.Participant.list()
```

Supported methods: `list`, `filter`, `get`, `create`, `update`, `delete`, `deleteMany`, `bulkCreate`, `bulkUpdate`. Filters are simple equality matches; sorts use `field` / `-field` strings; `limit` is an integer. Records get `id` (UUID), `created_date` and `updated_date` automatically. Booleans are stored as `0`/`1` and converted back on read.

Schema changes: edit the `ENTITIES`/`SCHEMA` definitions in `src/lib/db.server.js`. The schema is created on startup with `CREATE TABLE IF NOT EXISTS`; there is no migration framework. Keep `password_hash` hidden — it is excluded from `User` reads automatically.

## Authentication and Security

- Sessions are random tokens stored hashed (SHA-256) in `sessions`; the cookie is `HttpOnly`, `SameSite=Lax`, `Secure` in production.
- Passwords use `scrypt` with a per-user salt and `timingSafeEqual`.
- `requireUser` rejects anonymous callers and sets `context.user`. Add it to any server function that needs a session:
  ```js
  createServerFn({ method: "POST" }).middleware([requireUser]).handler(({ context }) => context.user)
  ```
- Admin actions call `assertAdmin(context.user)` (`role === "admin"`).
- Every server function and server route is a public HTTP endpoint: validate input with `.validator(z…)`, never trust ids/roles from the caller, and check ownership or role before reading or writing.
- `Data` is only accessed on the server through `getDb()`. Never import `db.server.js` from a client component.
- The app's own pages call the server only through server functions. Server routes under `src/routes/api/*` are for HTTP endpoints the browser or another service requests directly; add `server: { middleware: [requireUserRoute] }` when they require a session.
- Do not forward, log or return request headers. Secrets belong in environment variables read only in server code (`process.env`); never expose them through `VITE_*`.

## Uploads

- Browser uploads go to `POST /api/uploads` (`src/routes/api/uploads.js`), which requires a session, accepts images up to 5 MB, writes to `data/uploads/` and returns `{ file_url: "/uploads/<file>" }`.
- Files are served by `src/routes/uploads.$file.js`. Use `basename()` before reading to prevent path traversal.

## Client Data Flow

- Reads: `useServerFn` + TanStack Query (`useQuery`). Writes: mutations.
- The router creates a `QueryClient` per request; never share one across requests with a module-level client.
- Lists expected to change (home, ranking, live) poll with `refetchInterval` (6–8 seconds).
- Server and first client render must match: read `window`/`localStorage` only in effects/handlers, and format dates and numbers with an explicit locale and time zone.

## Guidelines

- Write JavaScript/JSX only — no `.ts`/`.tsx` (the generated `src/routeTree.gen.ts` is the sole exception).
- Keep per-user pages under `_authed/` and `ssr: false`; public pages can stay SSR'd.
- Run `npm run lint` before finishing code changes.
- Do not commit `data/`, `.output/`, `dist/`, `.tanstack/` or `.env`.
