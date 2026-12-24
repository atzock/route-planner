import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function openDb(path = process.env.DATABASE_PATH ?? 'data/app.db') {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 10000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS login_attempts (key TEXT NOT NULL, ts INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS login_attempts_key ON login_attempts(key, ts);
    CREATE TABLE IF NOT EXISTS stations (
      operator TEXT NOT NULL, name TEXT NOT NULL, address TEXT NOT NULL,
      lat REAL NOT NULL, lon REAL NOT NULL, kw REAL NOT NULL, points INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS stations_pos ON stations(lat, lon);
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tariffs (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, own_match TEXT NOT NULL,
      price_own REAL NOT NULL, price_roaming REAL NOT NULL, monthly_fee REAL NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS places (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL, label TEXT NOT NULL, pos TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id INTEGER NOT NULL, title TEXT NOT NULL, json TEXT NOT NULL,
      UNIQUE (user_id, plan_id)
    );
    CREATE TABLE IF NOT EXISTS user_settings (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, json TEXT NOT NULL
    );
  `);
  // Startwerte, Stand Dezember 2026. Eigene Säulen laut Drittquellen, Roaming geschätzt.
  if (!db.prepare('SELECT 1 FROM tariffs LIMIT 1').get()) {
    const add = db.prepare('INSERT INTO tariffs (id, name, own_match, price_own, price_roaming, monthly_fee) VALUES (?, ?, ?, ?, ?, ?)');
    add.run(1, 'EnBW mobility+ S', 'EnBW', 0.54, 0.74, 0);
    add.run(2, 'EnBW mobility+ M', 'EnBW', 0.44, 0.74, 5.99);
    add.run(3, 'EnBW mobility+ L', 'EnBW', 0.37, 0.74, 11.99);
  }
  return db;
}
