import { describe, expect, it } from 'vitest';
import { chargeTable, parseCurve, powerAt } from '../src/lib/charging';
import { chunkEnergyKwh, type Profile } from '../src/lib/energy';
import { plan, type Candidate, type PlanInput } from '../src/lib/planner';
import { DEFAULT_CURVE, DEFAULTS } from '../src/lib/settings';

const curve = parseCurve(DEFAULT_CURVE)!;
const flat = (speedKmh: number, climbM = 0) => ({ distM: 100_000, speedMs: speedKmh / 3.6, climbM, lat: 50, lon: 10 });
const per100 = (speed: number, temp = 20, climb = 0) => chunkEnergyKwh(flat(speed, climb), temp, DEFAULTS).kwh;

/** Gerade Strecke mit konstantem Verbrauch, ein Punkt je km. */
const road = (km: number, kwhPerKm = 0.2): Profile => ({
  km: Array.from({ length: km + 1 }, (_, i) => i),
  kwh: Array.from({ length: km + 1 }, (_, i) => i * kwhPerKm),
  seconds: Array.from({ length: km + 1 }, (_, i) => i * 30)
});
const station = (at: number, own = true, kw = 150): Candidate => ({ at, offsetKm: 0, kw, own, points: 4 });
const input = (over: Partial<PlanInput>): PlanInput => ({
  profile: road(400),
  stations: [],
  curve,
  capacityKwh: 58,
  startSoc: 90,
  reserveSoc: 15,
  stopSeconds: 300,
  coldFactor: 1,
  ...over
});

/** SoC unabhängig vom Planer nachrechnen. */
function replay(p: PlanInput, result: ReturnType<typeof plan>) {
  if (!result.ok) throw new Error('keine Route');
  let soc = p.startSoc;
  let at = 0;
  const arrivals: number[] = [];
  for (const stop of result.stops) {
    const next = p.stations[stop.station].at;
    soc -= ((p.profile.kwh[next] - p.profile.kwh[at]) / p.capacityKwh) * 100;
    arrivals.push(soc);
    expect(stop.arriveSoc).toBeLessThanOrEqual(soc + 1e-9);
    soc = stop.departSoc;
    at = next;
  }
  soc -= ((p.profile.kwh.at(-1)! - p.profile.kwh[at]) / p.capacityKwh) * 100;
  arrivals.push(soc);
  return arrivals;
}

describe('Verbrauch', () => {
  it('liegt in einem plausiblen Bereich', () => {
    expect(per100(100)).toBeGreaterThan(13);
    expect(per100(100)).toBeLessThan(17);
    expect(per100(130)).toBeGreaterThan(18);
    expect(per100(130)).toBeLessThan(24);
  });
  it('steigt mit Tempo, Kälte und Höhe', () => {
    expect(per100(130)).toBeGreaterThan(per100(100));
    expect(per100(100, -5)).toBeGreaterThan(per100(100, 20));
    expect(per100(100, 20, 500)).toBeGreaterThan(per100(100));
    // Bergab wird weniger zurückgewonnen, als bergauf zusätzlich nötig war.
    expect(per100(100) - per100(100, 20, -3000)).toBeLessThan(per100(100, 20, 3000) - per100(100));
  });
  it('begrenzt das Tempo', () => {
    expect(per100(180)).toBeCloseTo(per100(130));
  });
});

describe('Laden', () => {
  it('10–80 % dauert etwa so lange wie angegeben', () => {
    const t = chargeTable(curve, 58, 300);
    expect((t[80] - t[10]) / 60).toBeGreaterThan(25);
    expect((t[80] - t[10]) / 60).toBeLessThan(30);
  });
  it('die Säule begrenzt die Leistung', () => {
    expect(chargeTable(curve, 58, 50)[50]).toBeGreaterThan(chargeTable(curve, 58, 150)[50]);
    expect(powerAt(curve, 20)).toBe(105);
  });
  it('lehnt kaputte Kurven ab', () => {
    expect(parseCurve('0:50, 0:60')).toBeNull();
    expect(parseCurve('abc')).toBeNull();
  });
});

describe('Ladeplanung', () => {
  const stations = [50, 120, 180, 250, 320].map((km) => station(km));

  it('hält die Reserve an jedem Stopp und am Ziel ein', () => {
    const p = input({ stations });
    const result = plan(p);
    expect(result.ok && result.stops.length).toBeGreaterThan(0);
    for (const soc of replay(p, result)) expect(soc).toBeGreaterThanOrEqual(15);
    expect(result.ok && result.arriveSoc).toBeGreaterThanOrEqual(15);
  });
  it('kommt mit dem gewünschten Rest am Ziel an', () => {
    const p = input({ stations, targetSoc: 50 });
    const result = plan(p);
    expect(replay(p, result).at(-1)).toBeGreaterThanOrEqual(50);
    expect(result.ok && result.arriveSoc).toBeGreaterThanOrEqual(50);
  });
  it('plant für den Zielwert einen Stopp, der sonst unnötig wäre', () => {
    const short = { profile: road(100), stations: [station(50)] };
    const result = plan(input({ ...short, targetSoc: 80 }));
    expect(result.ok && result.stops).toHaveLength(1);
  });
  it('lädt bei festem Ladestand an jedem Stopp genau bis dorthin', () => {
    const p = input({ profile: road(700), stations: Array.from({ length: 13 }, (_, i) => station(50 * (i + 1))), chargeToSoc: 90 });
    const result = plan(p);
    expect(result.ok && result.stops.every((s) => s.departSoc === 90)).toBe(true);
    for (const soc of replay(p, result)) expect(soc).toBeGreaterThanOrEqual(15);
    // 90 % bis 15 % reichen für rund 217 km: 700 km gehen mit drei Stopps, nicht mit zwei.
    expect(result.ok && result.stops).toHaveLength(3);
  });
  it('nimmt für einen Stopp weniger auch längeres Laden in Kauf', () => {
    const base = { profile: road(560), stations: Array.from({ length: 11 }, (_, i) => station(50 * (i + 1))), stopSeconds: 0 };
    const fastest = plan(input(base));
    const fewest = plan(input({ ...base, chargeToSoc: 90 }));
    expect(fastest.ok && fewest.ok && fewest.stops.length <= fastest.stops.length).toBe(true);
    expect(fewest.ok && fewest.stops).toHaveLength(2);
  });
  it('nimmt für eigene Säulen auch einen Stopp mehr in Kauf', () => {
    // Roaming bei km 190 und 380 reicht mit zwei Stopps, eigene Säulen alle 130 km brauchen mehr.
    const stations = [
      { ...station(190), own: false },
      { ...station(380), own: false },
      station(130),
      station(260),
      station(390),
      station(480)
    ];
    const base = { profile: road(560), stations, chargeToSoc: 90 };
    const mixed = plan(input(base));
    const own = plan(input({ ...base, preferOwn: true }));
    expect(mixed.ok && mixed.stops).toHaveLength(2);
    expect(own.ok && own.stops.every((s) => stations[s.station].own)).toBe(true);
    expect(own.ok && own.stops.length).toBeGreaterThan(2);
  });
  it('nutzt Roaming, wenn es ohne nicht geht', () => {
    const stations = [{ ...station(190), own: false }, station(380)];
    const result = plan(input({ profile: road(500), stations, chargeToSoc: 90, preferOwn: true }));
    expect(result.ok && result.stops.map((s) => s.station)).toEqual([0, 1]);
  });
  it('plant ohne Stopp, wenn der Akku reicht', () => {
    const result = plan(input({ profile: road(100), stations: [station(50)] }));
    expect(result.ok && result.stops).toEqual([]);
  });
  it('meldet unmögliche Routen', () => {
    expect(plan(input({ stations: [station(50)] })).ok).toBe(false);
  });
  it('bevorzugt eigene Säulen', () => {
    const p = input({ profile: road(300), stations: [station(150, false), station(152, true)], preferOwn: true });
    const result = plan(p);
    expect(result.ok && result.stops.map((s) => s.station)).toEqual([1]);
  });
  it('unterschreitet die Reserve auch nicht auf einer Passhöhe', () => {
    const profile = road(100);
    profile.kwh = profile.kwh.map((v, i) => v + (i === 50 ? 30 : 0));
    expect(plan(input({ profile, startSoc: 60 })).ok).toBe(false);
  });
  it('bleibt mit Umweg über der Reserve', () => {
    const result = plan(input({ stations: stations.map((s) => ({ ...s, offsetKm: 3 })) }));
    expect(result.ok && result.stops.every((s) => s.arriveSoc >= 15)).toBe(true);
    expect(result.ok && result.detourKm).toBeGreaterThan(0);
  });
});
