import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { env } from "../env";

const resolvedPath = path.resolve(process.cwd(), env.appDbPath);
fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

export const appDb = new Database(resolvedPath);
appDb.pragma("journal_mode = WAL");
appDb.pragma("foreign_keys = ON");

appDb.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    sql_text TEXT NOT NULL,
    created_by INTEGER REFERENCES users(id),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS report_params (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    param_name TEXT NOT NULL,
    label TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('date', 'number', 'text', 'select')),
    required INTEGER NOT NULL DEFAULT 1,
    default_value TEXT,
    select_options TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS execution_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    executed_at TEXT NOT NULL DEFAULT (datetime('now')),
    param_values TEXT,
    row_count INTEGER,
    duration_ms INTEGER,
    error TEXT
  );
`);
