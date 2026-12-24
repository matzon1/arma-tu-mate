import { createHash } from "node:crypto";
import type { Database } from "./database";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** Cuenta un uso de `key`. Devuelve `false`, sin contarlo, si ya llegó a `max` en `period`. */
export function takeTurn(db: Database, key: string, max: number, period: number, now = Date.now()) {
  const { used } = db
    .prepare("SELECT count(*) AS used FROM hits WHERE key = ? AND expires_at > ?")
    .get(key, now) as { used: number };
  if (used >= max) return false;
  db.prepare("INSERT INTO hits (key, expires_at) VALUES (?, ?)").run(key, now + period);
  return true;
}

/** De quién recibe solo queda una huella, para no llenarlo de mails; la dirección no se guarda. */
export function canWriteTo(db: Database, userId: string, friend: string, now = Date.now()) {
  const trace = createHash("sha256").update(friend).digest("hex");
  return takeTurn(db, `mail:${userId}`, 20, DAY, now) && takeTurn(db, `amigo:${trace}`, 3, DAY, now);
}
