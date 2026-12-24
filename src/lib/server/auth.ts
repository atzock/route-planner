import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { db } from './db.ts';

export const SESSION_COOKIE = 'session';
export const SESSION_SECONDS = 60 * 60 * 24 * 30;
const WINDOW_MS = 15 * 60 * 1000;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
let dummyHash: Promise<string> | undefined;

/** Zählt den Versuch und meldet, ob das Limit überschritten ist. */
export function rateLimited(limits: [key: string, max: number][], now = Date.now()): boolean {
  const d = db();
  d.prepare('DELETE FROM login_attempts WHERE ts < ?').run(now - WINDOW_MS);
  const count = d.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE key = ?');
  if (limits.some(([key, max]) => Number(count.get(key)!.n) >= max)) return true;
  const insert = d.prepare('INSERT INTO login_attempts (key, ts) VALUES (?, ?)');
  for (const [key] of limits) insert.run(key, now);
  return false;
}

export async function login(name: string, password: string): Promise<string | null> {
  const user = db().prepare('SELECT id, password_hash FROM users WHERE name = ?').get(name);
  // Auch bei unbekanntem Namen prüfen, damit die Antwortzeit nichts verrät.
  dummyHash ??= hash(randomBytes(16).toString('hex'));
  const ok = await verify(user ? String(user.password_hash) : await dummyHash, password);
  if (!user || !ok) return null;
  const token = randomBytes(32).toString('base64url');
  db().prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
  db()
    .prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)')
    .run(sha(token), user.id, Date.now() + SESSION_SECONDS * 1000);
  return token;
}

export function sessionUser(token: string): { id: number; name: string } | null {
  const row = db()
    .prepare(
      `SELECT u.id, u.name FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires > ?`
    )
    .get(sha(token), Date.now());
  return row ? { id: Number(row.id), name: String(row.name) } : null;
}

export function logout(token: string) {
  db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
}
