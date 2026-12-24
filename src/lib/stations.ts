import { haversineM, type Chunk } from './energy.ts';

export type Station = {
  operator: string;
  name: string;
  address: string;
  lat: number;
  lon: number;
  kw: number;
  points: number;
};

export type NearStation = Station & { at: number; offsetKm: number; own: boolean };

const CELL = 0.1;
const cell = (lat: number, lon: number) => `${Math.floor(lat / CELL)}:${Math.floor(lon / CELL)}`;

/** Säulen im Korridor um die Route, je 10 km auf die besten begrenzt. */
export function alongRoute(
  stations: Station[],
  chunks: Chunk[],
  km: number[],
  options: { corridorKm: number; ownMatch: string; blocked: string }
): NearStation[] {
  const grid = new Map<string, number[]>();
  chunks.forEach((c, i) => {
    const key = cell(c.lat, c.lon);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key)!.push(i);
  });
  const blocked = options.blocked.split(/[\n,;]/).map((s) => s.trim().toLowerCase()).filter(Boolean);
  const own = options.ownMatch.trim().toLowerCase();
  const reach = Math.ceil(options.corridorKm / 6) + 1;
  const bins = new Map<string, NearStation[]>();

  for (const station of stations) {
    const operator = station.operator.toLowerCase();
    if (blocked.some((b) => operator.includes(b))) continue;
    let best = Infinity;
    let at = 0;
    const row = Math.floor(station.lat / CELL);
    const col = Math.floor(station.lon / CELL);
    for (let y = row - reach; y <= row + reach; y++)
      for (let x = col - reach; x <= col + reach; x++)
        for (const i of grid.get(`${y}:${x}`) ?? []) {
          const d = haversineM(station.lat, station.lon, chunks[i].lat, chunks[i].lon);
          if (d < best) {
            best = d;
            at = i + 1;
          }
        }
    const offsetKm = best / 1000;
    if (offsetKm > options.corridorKm) continue;
    const near = { ...station, at, offsetKm, own: own !== '' && operator.includes(own) };
    const key = `${Math.floor(km[at] / 10)}:${near.own}`;
    if (!bins.has(key)) bins.set(key, []);
    bins.get(key)!.push(near);
  }
  // Das Auto nutzt höchstens rund 105 kW, darüber zählt der Abstand mehr als die Leistung.
  const rank = (a: NearStation, b: NearStation) =>
    Math.min(b.kw, 110) - Math.min(a.kw, 110) || a.offsetKm - b.offsetKm || b.points - a.points;
  return [...bins.values()].flatMap((bin) => bin.sort(rank).slice(0, 4)).sort((a, b) => a.at - b.at);
}
