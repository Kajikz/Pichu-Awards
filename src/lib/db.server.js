import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";

const DEFAULT_DB_PATH = resolve(process.cwd(), "data", "pichu-awards.sqlite");

const ENTITIES = {
  Edition: {
    table: "editions",
    booleans: ["is_current"],
    columns: [
      "id", "name", "year", "tagline", "event_datetime", "predictions_deadline", "status",
      "is_current", "hero_image", "notes", "created_date", "updated_date", "created_by_id",
    ],
  },
  Category: {
    table: "categories",
    booleans: ["is_goty", "is_narrative", "is_direction", "is_acting"],
    columns: [
      "id", "edition_id", "name", "description", "points", "order_index", "is_goty",
      "is_narrative", "is_direction", "is_acting",
      "winner_nominee_id", "winner_nominee_name", "announced_at", "created_date", "updated_date",
    ],
  },
  Nominee: {
    table: "nominees",
    booleans: [],
    columns: [
      "id", "edition_id", "category_id", "name", "subtitle", "image_url", "order_index",
      "created_date", "updated_date",
    ],
  },
  Prediction: {
    table: "predictions",
    booleans: ["is_favorite"],
    columns: [
      "id", "edition_id", "category_id", "category_name", "nominee_id", "nominee_name",
      "user_id", "participant_id", "is_favorite", "created_date", "updated_date",
    ],
  },
  Participant: {
    table: "participants",
    booleans: ["blocked"],
    columns: [
      "id", "user_id", "display_name", "avatar_url", "blocked", "joined_note",
      "ballot_submitted_at", "created_date", "updated_date",
    ],
  },
  BallotSubmission: {
    table: "ballot_submissions",
    booleans: [],
    columns: ["id", "edition_id", "user_id", "participant_id", "submitted_at", "created_date", "updated_date"],
  },
  User: {
    table: "users",
    booleans: [],
    hidden: ["password_hash"],
    columns: ["id", "email", "full_name", "role", "created_date", "updated_date"],
  },
  AuditLog: {
    table: "audit_logs",
    booleans: [],
    columns: [
      "id", "edition_id", "category_id", "category_name", "action", "previous_result",
      "new_result", "actor_email", "actor_name", "at", "created_date", "updated_date",
    ],
  },
  ArchiveSession: {
    table: "archive_sessions",
    booleans: [],
    columns: ["id", "name", "year", "tagline", "note", "created_date", "updated_date"],
  },
  ArchiveStanding: {
    table: "archive_standings",
    booleans: [],
    columns: ["id", "session_id", "user_id", "name", "points", "order_index", "created_date", "updated_date"],
  },
  AwardSetting: {
    table: "award_settings",
    booleans: ["enabled"],
    columns: ["id", "edition_id", "award_key", "enabled", "created_date", "updated_date"],
  },
  AwardGrant: {
    table: "award_grants",
    booleans: ["revoked"],
    columns: [
      "id", "edition_id", "award_key", "user_id", "participant_id", "metric_value",
      "note", "source", "revoked", "granted_at", "revoked_at", "created_date", "updated_date",
    ],
  },
  MedalGrant: {
    table: "medal_grants",
    booleans: ["revoked"],
    columns: [
      "id", "edition_id", "medal_key", "user_id", "participant_id", "metric_value",
      "note", "source", "revoked", "granted_at", "revoked_at", "created_date", "updated_date",
    ],
  },
  AwardRecalcLog: {
    table: "award_recalc_logs",
    booleans: [],
    columns: [
      "id", "edition_id", "actor_user_id", "actor_name", "reason",
      "granted_awards", "revoked_awards", "granted_medals", "revoked_medals",
      "summary", "created_date", "updated_date",
    ],
  },
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS editions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  year INTEGER NOT NULL,
  tagline TEXT DEFAULT '',
  event_datetime TEXT NOT NULL DEFAULT '',
  predictions_deadline TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'locked', 'live', 'finished', 'upcoming')),
  is_current INTEGER NOT NULL DEFAULT 0,
  hero_image TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_by_id TEXT,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS editions_year_idx ON editions(year DESC);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  points REAL NOT NULL DEFAULT 1,
  order_index INTEGER NOT NULL DEFAULT 0,
  is_goty INTEGER NOT NULL DEFAULT 0,
  is_narrative INTEGER NOT NULL DEFAULT 0,
  is_direction INTEGER NOT NULL DEFAULT 0,
  is_acting INTEGER NOT NULL DEFAULT 0,
  winner_nominee_id TEXT,
  winner_nominee_name TEXT,
  announced_at TEXT,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS categories_edition_idx ON categories(edition_id, order_index);

CREATE TABLE IF NOT EXISTS nominees (
  id TEXT PRIMARY KEY,
  edition_id TEXT REFERENCES editions(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  order_index INTEGER NOT NULL DEFAULT 0,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS nominees_category_idx ON nominees(category_id, order_index);
CREATE INDEX IF NOT EXISTS nominees_edition_idx ON nominees(edition_id);

CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  display_name TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  blocked INTEGER NOT NULL DEFAULT 0,
  joined_note TEXT DEFAULT '',
  ballot_submitted_at TEXT,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS predictions (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  category_name TEXT DEFAULT '',
  nominee_id TEXT NOT NULL REFERENCES nominees(id) ON DELETE CASCADE,
  nominee_name TEXT DEFAULT '',
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id TEXT REFERENCES participants(id) ON DELETE CASCADE,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL,
  UNIQUE (edition_id, user_id, category_id)
);
CREATE INDEX IF NOT EXISTS predictions_edition_user_idx ON predictions(edition_id, user_id);
CREATE INDEX IF NOT EXISTS predictions_category_idx ON predictions(category_id);

CREATE TABLE IF NOT EXISTS ballot_submissions (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id TEXT REFERENCES participants(id) ON DELETE CASCADE,
  submitted_at TEXT NOT NULL,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL,
  UNIQUE (edition_id, user_id)
);
CREATE INDEX IF NOT EXISTS ballot_submissions_edition_idx ON ballot_submissions(edition_id, user_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  edition_id TEXT,
  category_id TEXT,
  category_name TEXT DEFAULT '',
  action TEXT NOT NULL,
  previous_result TEXT DEFAULT '',
  new_result TEXT DEFAULT '',
  actor_email TEXT DEFAULT '',
  actor_name TEXT DEFAULT '',
  at TEXT NOT NULL,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_logs_at_idx ON audit_logs(at DESC);

CREATE TABLE IF NOT EXISTS archive_sessions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  year INTEGER NOT NULL,
  tagline TEXT DEFAULT '',
  note TEXT DEFAULT '',
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS archive_sessions_year_idx ON archive_sessions(year DESC);

CREATE TABLE IF NOT EXISTS archive_standings (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES archive_sessions(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  points REAL NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS archive_standings_session_idx ON archive_standings(session_id, order_index);

CREATE TABLE IF NOT EXISTS award_settings (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  award_key TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL,
  UNIQUE (edition_id, award_key)
);
CREATE INDEX IF NOT EXISTS award_settings_edition_idx ON award_settings(edition_id);

CREATE TABLE IF NOT EXISTS award_grants (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  award_key TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id TEXT REFERENCES participants(id) ON DELETE SET NULL,
  metric_value REAL,
  note TEXT DEFAULT '',
  source TEXT NOT NULL DEFAULT 'auto',
  revoked INTEGER NOT NULL DEFAULT 0,
  granted_at TEXT,
  revoked_at TEXT,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS award_grants_edition_idx ON award_grants(edition_id, award_key);
CREATE INDEX IF NOT EXISTS award_grants_user_idx ON award_grants(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS award_grants_active_uq ON award_grants(edition_id, award_key, user_id) WHERE revoked = 0;

CREATE TABLE IF NOT EXISTS medal_grants (
  id TEXT PRIMARY KEY,
  edition_id TEXT NOT NULL REFERENCES editions(id) ON DELETE CASCADE,
  medal_key TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  participant_id TEXT REFERENCES participants(id) ON DELETE SET NULL,
  metric_value REAL,
  note TEXT DEFAULT '',
  source TEXT NOT NULL DEFAULT 'auto',
  revoked INTEGER NOT NULL DEFAULT 0,
  granted_at TEXT,
  revoked_at TEXT,
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS medal_grants_edition_idx ON medal_grants(edition_id, medal_key);
CREATE INDEX IF NOT EXISTS medal_grants_user_idx ON medal_grants(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS medal_grants_active_uq ON medal_grants(edition_id, medal_key, user_id) WHERE revoked = 0;

CREATE TABLE IF NOT EXISTS award_recalc_logs (
  id TEXT PRIMARY KEY,
  edition_id TEXT REFERENCES editions(id) ON DELETE CASCADE,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT DEFAULT '',
  reason TEXT DEFAULT '',
  granted_awards INTEGER NOT NULL DEFAULT 0,
  revoked_awards INTEGER NOT NULL DEFAULT 0,
  granted_medals INTEGER NOT NULL DEFAULT 0,
  revoked_medals INTEGER NOT NULL DEFAULT 0,
  summary TEXT DEFAULT '',
  created_date TEXT NOT NULL,
  updated_date TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS award_recalc_logs_edition_idx ON award_recalc_logs(edition_id, created_date DESC);
`;

const now = () => new Date().toISOString();
const asSql = (value) => {
  if (value === undefined) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
};
const quote = (identifier) => `"${identifier.replaceAll('"', '""')}"`;
const placeholders = (values) => values.map(() => "?").join(", ");

function transaction(sqlite, action) {
  sqlite.exec("BEGIN");
  try {
    const result = action();
    sqlite.exec("COMMIT");
    return result;
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  }
}

function assertColumn(entity, column) {
  if (!entity.columns.includes(column)) throw new Error(`Unknown column "${column}" for ${entity.table}`);
}

function rowToRecord(entity, row) {
  if (!row) return row;
  const out = { ...row };
  for (const field of entity.booleans) {
    if (field in out) out[field] = !!out[field];
  }
  for (const field of entity.hidden ?? []) delete out[field];
  return out;
}

// The public API mirrors Base44's entities: every method returns a Promise. All of
// the work is synchronous SQLite, so there are no real awaits inside a transaction.
function createEntityApi(sqlite, entity) {
  const read = (row) => rowToRecord(entity, row);
  const all = (statement, params = []) => sqlite.prepare(statement).all(...params).map(read);

  const where = (query = {}) => {
    const conditions = [];
    const params = [];
    for (const [column, value] of Object.entries(query ?? {})) {
      assertColumn(entity, column);
      if (value === undefined) continue;
      if (value === null) {
        conditions.push(`${quote(column)} IS NULL`);
      } else {
        conditions.push(`${quote(column)} = ?`);
        params.push(asSql(value));
      }
    }
    return { conditions, params };
  };

  const filterSync = (query = {}, options = {}) => {
    const { conditions, params } = where(query);
    let sql = `SELECT * FROM ${quote(entity.table)}`;
    if (conditions.length) sql += ` WHERE ${conditions.join(" AND ")}`;

    if (options.sort) {
      const order = String(options.sort)
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const desc = part.startsWith("-");
          const column = desc ? part.slice(1) : part;
          assertColumn(entity, column);
          return `${quote(column)} ${desc ? "DESC" : "ASC"}`;
        });
      if (order.length) sql += ` ORDER BY ${order.join(", ")}`;
    }

    if (Number.isInteger(options.limit) && options.limit > 0) {
      sql += " LIMIT ?";
      params.push(options.limit);
    }

    return all(sql, params);
  };

  const getSync = (id) => {
    const row = sqlite.prepare(`SELECT * FROM ${quote(entity.table)} WHERE id = ?`).get(id);
    if (!row) {
      throw Object.assign(new Error(`${entity.table} record not found`), { status: 404 });
    }
    return read(row);
  };

  const createSync = (payload) => {
    const timestamp = now();
    const record = {
      ...payload,
      id: payload.id || randomUUID(),
      created_date: payload.created_date || timestamp,
      updated_date: payload.updated_date || timestamp,
    };
    const columns = Object.keys(record).filter((column) => entity.columns.includes(column));
    const values = columns.map((column) => asSql(record[column]));
    const sql = `INSERT INTO ${quote(entity.table)} (${columns.map(quote).join(", ")}) VALUES (${placeholders(columns)}) RETURNING *`;
    return read(sqlite.prepare(sql).get(...values));
  };

  const updateSync = (id, patch = {}) => {
    const columns = Object.keys(patch).filter((column) => column !== "id" && entity.columns.includes(column));
    if (!columns.length) return getSync(id);
    const values = columns.map((column) => asSql(patch[column]));
    const assignments = columns.map((column) => `${quote(column)} = ?`);
    if (entity.columns.includes("updated_date")) {
      assignments.push(`${quote("updated_date")} = ?`);
      values.push(now());
    }
    values.push(id);
    const sql = `UPDATE ${quote(entity.table)} SET ${assignments.join(", ")} WHERE id = ? RETURNING *`;
    const row = sqlite.prepare(sql).get(...values);
    if (!row) {
      throw Object.assign(new Error(`${entity.table} record not found`), { status: 404 });
    }
    return read(row);
  };

  return {
    async list(options = {}) {
      return filterSync({}, options);
    },

    async filter(query = {}, options = {}) {
      return filterSync(query, options);
    },

    async get(id) {
      return getSync(id);
    },

    async create(payload) {
      return createSync(payload);
    },

    async update(id, patch = {}) {
      return updateSync(id, patch);
    },

    async delete(id) {
      sqlite.prepare(`DELETE FROM ${quote(entity.table)} WHERE id = ?`).run(id);
      return { id };
    },

    async deleteMany(query = {}) {
      const { conditions, params } = where(query);
      let sql = `DELETE FROM ${quote(entity.table)}`;
      if (conditions.length) sql += ` WHERE ${conditions.join(" AND ")}`;
      const result = sqlite.prepare(sql).run(...params);
      return { deleted: Number(result.changes) };
    },

    async bulkCreate(records = []) {
      if (!records.length) return [];
      return transaction(sqlite, () => records.map((item) => createSync(item)));
    },

    async bulkUpdate(records = []) {
      if (!records.length) return [];
      return transaction(sqlite, () => records.map(({ id, ...patch }) => updateSync(id, patch)));
    },
  };
}

// The first schema only allowed upcoming/live/finished. Rebuild the table once
// so the manual edition status (draft/open/locked/live/finished) works on
// databases created before that control existed.
function migrateEditionStatus(sqlite) {
  const row = sqlite
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'editions'")
    .get();
  if (!row?.sql || row.sql.includes("'draft'")) return;

  sqlite.exec("PRAGMA foreign_keys = OFF;");
  sqlite.exec("BEGIN");
  try {
    sqlite.exec(`
      CREATE TABLE editions_new (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        year INTEGER NOT NULL,
        tagline TEXT DEFAULT '',
        event_datetime TEXT NOT NULL DEFAULT '',
        predictions_deadline TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'locked', 'live', 'finished', 'upcoming')),
        is_current INTEGER NOT NULL DEFAULT 0,
        hero_image TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        created_by_id TEXT,
        created_date TEXT NOT NULL,
        updated_date TEXT NOT NULL
      );
    `);
    sqlite.exec(`
      INSERT INTO editions_new (
        id, name, year, tagline, event_datetime, predictions_deadline, status, is_current,
        hero_image, notes, created_by_id, created_date, updated_date
      )
      SELECT
        id, name, year, tagline, event_datetime, predictions_deadline, status, is_current,
        hero_image, notes, created_by_id, created_date, updated_date
      FROM editions;
    `);
    sqlite.exec("DROP TABLE editions;");
    sqlite.exec("ALTER TABLE editions_new RENAME TO editions;");
    sqlite.exec("CREATE INDEX IF NOT EXISTS editions_year_idx ON editions(year DESC);");
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  } finally {
    sqlite.exec("PRAGMA foreign_keys = ON;");
  }
}

// Backfill per-edition ballot submissions from existing predictions so older
// "submitted" ballots keep working after moving submission state out of the
// global participant record.
function migrateBallotSubmissions(sqlite) {
  const hasTable = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'ballot_submissions'")
    .get();
  if (!hasTable) return;

  const hasParticipantColumn = sqlite
    .prepare("PRAGMA table_info(predictions)")
    .all()
    .some((col) => col.name === "participant_id");
  const participantExpr = hasParticipantColumn ? "MAX(p.participant_id)" : "NULL";

  sqlite
    .prepare(
      `
      INSERT OR IGNORE INTO ballot_submissions (
        id, edition_id, user_id, participant_id, submitted_at, created_date, updated_date
      )
      SELECT
        lower(hex(randomblob(16))),
        p.edition_id,
        p.user_id,
        ${participantExpr},
        COALESCE(MAX(p.updated_date), MAX(p.created_date), ?),
        ?,
        ?
      FROM predictions p
      GROUP BY p.edition_id, p.user_id
    `,
    )
    .run(now(), now(), now());
}

function migrateArchiveStandingUser(sqlite) {
  const hasTable = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'archive_standings'")
    .get();
  if (!hasTable) return;
  const hasColumn = sqlite
    .prepare("PRAGMA table_info(archive_standings)")
    .all()
    .some((col) => col.name === "user_id");
  if (!hasColumn) {
    sqlite.exec("ALTER TABLE archive_standings ADD COLUMN user_id TEXT REFERENCES users(id) ON DELETE SET NULL;");
  }
  sqlite.exec("CREATE INDEX IF NOT EXISTS archive_standings_user_idx ON archive_standings(user_id);");
}

function migrateCategoryAwardFields(sqlite) {
  const hasTable = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'categories'")
    .get();
  if (!hasTable) return;
  const cols = new Set(sqlite.prepare("PRAGMA table_info(categories)").all().map((col) => col.name));
  if (!cols.has("is_narrative")) sqlite.exec("ALTER TABLE categories ADD COLUMN is_narrative INTEGER NOT NULL DEFAULT 0;");
  if (!cols.has("is_direction")) sqlite.exec("ALTER TABLE categories ADD COLUMN is_direction INTEGER NOT NULL DEFAULT 0;");
  if (!cols.has("is_acting")) sqlite.exec("ALTER TABLE categories ADD COLUMN is_acting INTEGER NOT NULL DEFAULT 0;");
}

function migratePredictionFavorite(sqlite) {
  const hasTable = sqlite
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'predictions'")
    .get();
  if (!hasTable) return;
  const cols = new Set(sqlite.prepare("PRAGMA table_info(predictions)").all().map((col) => col.name));
  if (!cols.has("is_favorite")) sqlite.exec("ALTER TABLE predictions ADD COLUMN is_favorite INTEGER NOT NULL DEFAULT 0;");
}

function initialize(sqlite) {
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec("PRAGMA busy_timeout = 5000;");
  sqlite.exec(SCHEMA);
  migrateEditionStatus(sqlite);
  migrateBallotSubmissions(sqlite);
  migrateArchiveStandingUser(sqlite);
  migrateCategoryAwardFields(sqlite);
  migratePredictionFavorite(sqlite);
}

export function createDb(path = process.env.DB_PATH || DEFAULT_DB_PATH) {
  mkdirSync(dirname(path), { recursive: true });
  const sqlite = new DatabaseSync(path);
  initialize(sqlite);

  const entities = Object.fromEntries(
    Object.entries(ENTITIES).map(([name, entity]) => [name, createEntityApi(sqlite, entity)]),
  );

  return {
    path,
    sqlite,
    entities,
    close: () => sqlite.close(),
  };
}

export function getDb() {
  const existing = globalThis.__pichuAwardsDb;
  if (existing?.entities?.AwardGrant && existing?.entities?.MedalGrant && existing?.entities?.AwardSetting) {
    return existing;
  }
  if (existing?.close) {
    try {
      existing.close();
    } catch {
      // ignore stale handle
    }
  }
  globalThis.__pichuAwardsDb = createDb();
  return globalThis.__pichuAwardsDb;
}
