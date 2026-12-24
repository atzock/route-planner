import { haversineM } from './energy.ts';
import type { Station } from './stations.ts';

export type Backup<S> = { station: S; own: boolean; km: number; arriveSoc: number };

/**
 * Ersatzsäule, falls am geplanten Stopp nichts geht: in der Nähe, ein anderer Standort und mit dem Akku,
 * mit dem man dort ankommt, noch erreichbar. Entfernung ist Luftlinie × 1,3 (Schätzwert).
 */
export function findBackup<S extends Station>(
  stop: { lat: number; lon: number; arriveSoc: number },
  stations: S[],
  options: { capacityKwh: number; ownMatch: string; blocked: string }
): Backup<S> | null {
  const blocked = options.blocked.split(/[\n,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const match = options.ownMatch.trim().toLowerCase();
  let best: Backup<S> | null = null;
  let score = Infinity;
  for (const station of stations) {
    if (Math.abs(station.lat - stop.lat) > 0.2 || Math.abs(station.lon - stop.lon) > 0.3) continue;
    const line = haversineM(stop.lat, stop.lon, station.lat, station.lon) / 1000;
    // Unter 150 m zählt als derselbe Standort.
    if (line < 0.15) continue;
    const operator = station.operator.toLowerCase();
    if (blocked.some((b) => operator.includes(b))) continue;
    const km = line * 1.3;
    const arriveSoc = Math.floor(stop.arriveSoc - ((km * 0.18) / options.capacityKwh) * 100);
    if (km > 25 || arriveSoc < 5) continue;
    const own = match !== '' && operator.includes(match);
    // Eigene Säulen dürfen bis zu 10 km weiter weg sein.
    const value = km + (own ? 0 : 10);
    if (value < score) {
      score = value;
      best = { station, own, km, arriveSoc };
    }
  }
  return best;
}
