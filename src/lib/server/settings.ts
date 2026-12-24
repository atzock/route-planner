import { DEFAULTS, type Settings } from '#lib/settings.ts';
import { db } from './db.ts';

export type Tariff = { id: number; name: string; own_match: string; price_own: number; price_roaming: number; monthly_fee: number };

export function getSettings(userId: number): Settings {
  const row = db().prepare('SELECT json FROM user_settings WHERE user_id = ?').get(userId);
  return { ...DEFAULTS, ...(row ? JSON.parse(String(row.json)) : {}) };
}

export function saveSettings(userId: number, settings: Settings) {
  db()
    .prepare('INSERT INTO user_settings (user_id, json) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET json = excluded.json')
    .run(userId, JSON.stringify(settings));
}

export const tariffs = () =>
  db().prepare('SELECT * FROM tariffs ORDER BY name').all().map((r) => ({ ...r })) as unknown as Tariff[];

export type SavedPlace = { id: number; name: string; label: string; pos: string };
export const savedPlaces = (userId: number) =>
  db().prepare('SELECT id, name, label, pos FROM places WHERE user_id = ? ORDER BY name').all(userId).map((r) => ({ ...r })) as unknown as SavedPlace[];
