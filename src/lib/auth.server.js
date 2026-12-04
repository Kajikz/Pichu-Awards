import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { getDb } from "@/lib/db.server";

const SESSION_COOKIE = "pichu_session";
const SESSION_DAYS = 30;
const SESSION_MAX_AGE = SESSION_DAYS * 24 * 60 * 60;
const KEY_LENGTH = 64;
const DUMMY_HASH = hashPassword("this-password-is-never-used");

const normalizeEmail = (email) => String(email ?? "").trim().toLowerCase();

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(String(password), salt, KEY_LENGTH).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  try {
    const [algorithm, salt, hash] = String(stored ?? "").split("$");
    if (algorithm !== "scrypt" || !salt || !hash) return false;
    const expected = Buffer.from(hash, "hex");
    const actual = scryptSync(String(password), salt, expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
});

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name || "",
    role: row.role,
    created_date: row.created_date,
  };
}

export function getSessionToken() {
  return getCookie(SESSION_COOKIE) ?? null;
}

export function setSessionCookie(token) {
  setCookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: SESSION_MAX_AGE,
  });
}

export function clearSessionCookie() {
  deleteCookie(SESSION_COOKIE, sessionCookieOptions());
}

export function createSession(userId) {
  const db = getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString();
  db.sqlite
    .prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(randomBytes(16).toString("hex"), userId, hashToken(token), expiresAt, new Date().toISOString());
  return token;
}

export function deleteSession(token) {
  if (!token) return;
  getDb().sqlite.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

export function getSessionUser() {
  const token = getSessionToken();
  if (!token) return null;

  const db = getDb();
  const row = db.sqlite
    .prepare(
      `SELECT u.id, u.email, u.full_name, u.role, u.created_date, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .get(hashToken(token));

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.sqlite.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
    return null;
  }
  return publicUser(row);
}

export function authenticate(email, password) {
  const db = getDb();
  const row = db.sqlite
    .prepare("SELECT id, email, full_name, role, created_date, password_hash FROM users WHERE email = ?")
    .get(normalizeEmail(email));

  const passwordMatches = verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !passwordMatches) return null;
  return publicUser(row);
}

export async function registerUser({ email, password, fullName }) {
  const db = getDb();
  const cleanEmail = normalizeEmail(email);
  const existing = db.sqlite.prepare("SELECT id FROM users WHERE email = ?").get(cleanEmail);
  if (existing) {
    throw Object.assign(new Error("Este e-mail já está cadastrado."), { status: 409 });
  }

  const count = db.sqlite.prepare("SELECT COUNT(*) AS total FROM users").get().total;
  const role = Number(count) === 0 ? "admin" : "user";
  const timestamp = new Date().toISOString();
  const id = randomBytes(16).toString("hex");
  const name = String(fullName ?? "").trim() || cleanEmail.split("@")[0];

  db.sqlite
    .prepare(
      `INSERT INTO users (id, email, password_hash, full_name, role, created_date, updated_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, cleanEmail, hashPassword(password), name, role, timestamp, timestamp);

  await db.entities.Participant.create({
    user_id: id,
    display_name: name,
    avatar_url: "",
    blocked: false,
  });

  return publicUser({
    id,
    email: cleanEmail,
    full_name: name,
    role,
    created_date: timestamp,
  });
}
