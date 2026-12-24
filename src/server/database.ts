import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS codes (
    email TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS hits (
    key TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX IF NOT EXISTS hits_by_key ON hits (key, expires_at);
`;

export type Database = DatabaseSync;

/** `:memory:` sirve para las pruebas. */
export function openDatabase(file: string): Database {
  if (file !== ":memory:") mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;");
  db.exec(SCHEMA);
  return db;
}

/** Borra lo vencido: códigos, sesiones y contadores. */
export function sweep(db: Database, now = Date.now()) {
  for (const table of ["codes", "sessions", "hits"])
    db.prepare(`DELETE FROM ${table} WHERE expires_at <= ?`).run(now);
}

/** Carpeta con la base y, en desarrollo, los mails de prueba. */
export const dataDir = () => path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR ?? "datos");

// En desarrollo los módulos se recargan: la conexión queda afuera para no abrir muchas.
const shared = globalThis as { armaTuMateDb?: Database };

export function database(): Database {
  shared.armaTuMateDb ??= openDatabase(path.join(dataDir(), "mate.db"));
  return shared.armaTuMateDb;
}
