import { chargeTable, type Curve } from './charging.ts';
import type { Profile } from './energy.ts';

export type Candidate = {
  /** Index im Profil, an dem die Route verlassen wird */
  at: number;
  offsetKm: number;
  kw: number;
  own: boolean;
  points: number;
};

export type PlanInput = {
  profile: Profile;
  stations: Candidate[];
  curve: Curve;
  capacityKwh: number;
  startSoc: number;
  reserveSoc: number;
  /** Mindeststand am Ziel, nie unter der Reserve. */
  targetSoc?: number;
  /** Fester Ladestand an jedem Stopp. Dann zählt die Zahl der Stopps mehr als die Zeit. */
  chargeToSoc?: number;
  stopSeconds: number;
  /** Roaming nur, wenn es ohne nicht geht. Zählt mehr als Stopps und Zeit. */
  preferOwn?: boolean;
  coldFactor: number;
  /** Gemessene Korrektur der Ladezeit */
  chargeTimeFactor?: number;
};

export type Stop = {
  station: number;
  arriveSoc: number;
  departSoc: number;
  chargeSeconds: number;
};

export type Plan =
  | { ok: true; stops: Stop[]; arriveSoc: number; driveSeconds: number; detourKm: number }
  | { ok: false; reachedKm: number };

// Umweg zur Säule: Luftlinie × 1,3 je Richtung, 40 km/h, 0,18 kWh/km (Schätzwerte).
const detourKm = (offset: number) => offset * 1.3;
const DETOUR_KWH_PER_KM = 0.18;
const DETOUR_KMH = 40;
const MIN_CHARGE = 5;
// Wiegt jede Zeitersparnis auf: ein Stopp weniger ist immer besser.
const STOP_PRIORITY = 1e7;
// Wiegt jede Zahl von Stopps auf: lieber öfter an eigenen Säulen als einmal Roaming.
const ROAMING_PRIORITY = 1e9;

/**
 * Kürzeste Gesamtzeit per dynamischer Programmierung über (Säule, Akkustand in ganzen Prozent).
 * Die Fahrzeit entlang der Route ist immer gleich, verglichen werden Laden, Stopps und Umwege.
 * Mit chargeToSoc wird immer genau bis dorthin geladen und die Zahl der Stopps minimiert.
 * Mit preferOwn kommen davor möglichst wenige Roaming-Stopps.
 * Ankunftswerte werden abgerundet, die Reserve gilt auf der ganzen Strecke.
 */
export function plan(input: PlanInput): Plan {
  const { profile, curve, capacityKwh, reserveSoc } = input;
  const order = input.stations.map((_, i) => i).sort((a, b) => input.stations[a].at - input.stations[b].at);
  const last = profile.kwh.length - 1;
  const nodes = [
    { at: 0, half: 0, station: -1 },
    ...order.map((i) => ({ at: input.stations[i].at, half: detourKm(input.stations[i].offsetKm), station: i })),
    { at: last, half: 0, station: -1 }
  ];
  const pct = (kwh: number) => (kwh / capacityKwh) * 100;

  const arrive = nodes.map(() => new Array<number>(101).fill(Infinity));
  const from = nodes.map(() => new Array<{ node: number; dep: number; arr: number } | null>(101).fill(null));
  const tables = new Map<number, number[]>();
  let reached = 0;

  for (let i = 0; i < nodes.length - 1; i++) {
    const node = nodes[i];
    // Günstigste Kosten, um hier mit einem bestimmten Stand loszufahren.
    const depart = new Array<number>(101).fill(Infinity);
    const arrivedWith = new Array<number>(101).fill(-1);
    if (i === 0) {
      depart[Math.floor(input.startSoc)] = 0;
    } else {
      if (!arrive[i].some(Number.isFinite)) continue;
      reached = Math.max(reached, profile.km[node.at]);
      const station = input.stations[node.station];
      let table = tables.get(station.kw);
      if (!table) tables.set(station.kw, (table = chargeTable(curve, capacityKwh, station.kw, input.coldFactor, input.chargeTimeFactor)));
      const fixed = input.chargeToSoc;
      const extra =
        input.stopSeconds +
        (input.preferOwn && !station.own ? ROAMING_PRIORITY : 0) +
        (fixed === undefined ? 0 : STOP_PRIORITY);
      let best = Infinity;
      let bestArr = -1;
      for (let dep = MIN_CHARGE; dep <= 100; dep++) {
        const a = dep - MIN_CHARGE;
        if (arrive[i][a] - table[a] < best) {
          best = arrive[i][a] - table[a];
          bestArr = a;
        }
        if (bestArr >= 0 && (fixed === undefined || dep === fixed)) {
          depart[dep] = best + table[dep] + extra;
          arrivedWith[dep] = bestArr;
        }
      }
    }

    let peak = -Infinity;
    let scanned = node.at;
    for (let j = i + 1; j < nodes.length; j++) {
      const next = nodes[j];
      while (scanned < next.at) peak = Math.max(peak, profile.kwh[++scanned] - profile.kwh[node.at]);
      const along = profile.kwh[next.at] - profile.kwh[node.at];
      const before = pct(node.half * DETOUR_KWH_PER_KM);
      const need = before + pct(along + next.half * DETOUR_KWH_PER_KM);
      const worst = before + Math.max(0, pct(Math.max(peak, along) + next.half * DETOUR_KWH_PER_KM));
      if (before + pct(peak) > 100) break;
      const detourSeconds = ((node.half + next.half) / DETOUR_KMH) * 3600;
      for (let dep = 0; dep <= 100; dep++) {
        if (!Number.isFinite(depart[dep]) || dep - worst < reserveSoc) continue;
        const s = Math.min(100, Math.floor(dep - need));
        if (s < (j === nodes.length - 1 ? Math.max(reserveSoc, input.targetSoc ?? 0) : reserveSoc)) continue;
        const cost = depart[dep] + detourSeconds;
        if (cost < arrive[j][s]) {
          arrive[j][s] = cost;
          from[j][s] = { node: i, dep, arr: arrivedWith[dep] };
        }
      }
    }
  }

  const goal = nodes.length - 1;
  let soc = -1;
  for (let s = 0; s <= 100; s++) if (Number.isFinite(arrive[goal][s]) && (soc < 0 || arrive[goal][s] <= arrive[goal][soc])) soc = s;
  if (soc < 0) return { ok: false, reachedKm: reached };

  const stops: Stop[] = [];
  let detour = 0;
  let step = from[goal][soc]!;
  while (step.node > 0) {
    const node = nodes[step.node];
    const station = input.stations[node.station];
    const table = tables.get(station.kw)!;
    stops.unshift({
      station: node.station,
      arriveSoc: step.arr,
      departSoc: step.dep,
      chargeSeconds: table[step.dep] - table[step.arr]
    });
    detour += 2 * node.half;
    step = from[step.node][step.arr]!;
  }
  return {
    ok: true,
    stops,
    arriveSoc: soc,
    detourKm: detour,
    driveSeconds: profile.seconds[last] + (detour / DETOUR_KMH) * 3600
  };
}
