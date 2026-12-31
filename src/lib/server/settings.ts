import { mergeSettings, resolveSettings, type Settings, type StoredSettings } from '#lib/settings.ts';
import { db } from './db.ts';

export type Tariff = { id: number; name: string; own_match: string; price_own: number; price_roaming: number; monthly_fee: number };

function read(userId: number): StoredSettings {
  const row = db().prepare('SELECT json FROM user_settings WHERE user_id = ?').get(userId);
  return row ? JSON.parse(String(row.json)) : {};
}

function write(userId: number, stored: StoredSettings) {
  db()
    .prepare('INSERT INTO user_settings (user_id, json) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET json = excluded.json')
    .run(userId, JSON.stringify(stored));
}

/** Einstellungen für ein bestimmtes Auto, ohne Angabe für das zuletzt gewählte. */
export const getSettings = (userId: number, carId?: unknown): Settings => resolveSettings(read(userId), carId);

/** Speichert die Werte für settings.carId, ohne die Auswahl des Autos zu ändern. */
export const saveSettings = (userId: number, settings: Settings) => write(userId, mergeSettings(read(userId), settings));

/** Merkt sich das Auto für die nächste Planung. */
export function selectCar(userId: number, carId: string) {
  const stored = read(userId);
  if (resolveSettings(stored).carId !== carId) write(userId, { ...mergeSettings(stored, resolveSettings(stored)), carId });
}

export const tariffs = () =>
  db().prepare('SELECT * FROM tariffs ORDER BY name').all().map((r) => ({ ...r })) as unknown as Tariff[];

export type SavedPlace = { id: number; name: string; label: string; pos: string };
export const savedPlaces = (userId: number) =>
  db().prepare('SELECT id, name, label, pos FROM places WHERE user_id = ? ORDER BY name').all(userId).map((r) => ({ ...r })) as unknown as SavedPlace[];
