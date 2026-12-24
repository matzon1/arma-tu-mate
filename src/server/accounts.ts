import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { sweep, type Database } from "./database";
import { DAY, HOUR, MINUTE, takeTurn } from "./limits";

export interface User {
  id: string;
  name: string;
  email: string;
}

const CODE_LIFE = 10 * MINUTE;
const MAX_ATTEMPTS = 5;
export const SESSION_LIFE = 90 * DAY;

const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const isSame = (a: string, b: string) => timingSafeEqual(Buffer.from(a), Buffer.from(b));

export function parseEmail(raw: unknown): string | null {
  const email = String(raw ?? "").trim().toLowerCase();
  const looksRight = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:".]{2,}$/.test(email);
  return looksRight && email.length <= 254 ? email : null;
}

export type CodeRequest = { ok: true; code: string } | { ok: false; reason: "espera" | "limite" };

/** Prepara un código de un solo uso. Es igual para quien se registra y para quien vuelve. */
export function requestCode(
  db: Database,
  { email, name, ip }: { email: string; name: string; ip: string },
  now = Date.now(),
): CodeRequest {
  sweep(db, now);
  if (!takeTurn(db, `codigo-ip:${digest(ip)}`, 30, HOUR, now)) return { ok: false, reason: "limite" };
  if (!takeTurn(db, `codigo-seguido:${digest(email)}`, 1, 40_000, now)) return { ok: false, reason: "espera" };
  if (!takeTurn(db, `codigo:${digest(email)}`, 6, HOUR, now)) return { ok: false, reason: "limite" };
  const code = String(randomInt(1_000_000)).padStart(6, "0");
  db.prepare(
    "INSERT OR REPLACE INTO codes (email, name, hash, attempts, expires_at) VALUES (?, ?, ?, 0, ?)",
  ).run(email, name, digest(`${email}:${code}`), now + CODE_LIFE);
  return { ok: true, code };
}

/** Si el código es bueno, crea la cuenta (o entra a la que ya estaba) y abre una sesión. */
export function redeemCode(
  db: Database,
  { email, code }: { email: string; code: string },
  now = Date.now(),
): { user: User; token: string } | null {
  const pending = db
    .prepare("SELECT name, hash, attempts FROM codes WHERE email = ? AND expires_at > ?")
    .get(email, now) as { name: string; hash: string; attempts: number } | undefined;
  if (!pending) return null;
  if (!isSame(pending.hash, digest(`${email}:${code}`))) {
    if (pending.attempts + 1 >= MAX_ATTEMPTS) db.prepare("DELETE FROM codes WHERE email = ?").run(email);
    else db.prepare("UPDATE codes SET attempts = attempts + 1 WHERE email = ?").run(email);
    return null;
  }
  db.prepare("DELETE FROM codes WHERE email = ?").run(email);
  const { id } = db
    .prepare(
      `INSERT INTO users (id, email, name, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (email) DO UPDATE SET name = excluded.name RETURNING id`,
    )
    .get(randomUUID(), email, pending.name, now) as { id: string };
  const token = randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .run(digest(token), id, now + SESSION_LIFE);
  return { user: { id, email, name: pending.name }, token };
}

export function findUser(db: Database, token: string, now = Date.now()): User | null {
  const user = db
    .prepare(
      `SELECT users.id, users.name, users.email FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = ? AND sessions.expires_at > ?`,
    )
    .get(digest(token), now) as User | undefined;
  return user ? { ...user } : null;
}

export function closeSession(db: Database, token: string) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(digest(token));
}

/** Se lleva también sus sesiones. */
export function deleteUser(db: Database, id: string) {
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
}
