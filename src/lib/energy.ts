import type { Settings } from './settings.ts';

export type LonLatEle = [number, number, number];
export type Step = { distance: number; duration: number; way_points: [number, number] };
export type Chunk = { distM: number; speedMs: number; climbM: number; lat: number; lon: number };

export function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(a));
}

/** Route in Abschnitte von rund 500 m zerlegen. Das glättet auch das Rauschen der Höhendaten. */
export function toChunks(coords: LonLatEle[], steps: Step[], sizeM = 500): Chunk[] {
  const chunks: Chunk[] = [];
  let dist = 0;
  let time = 0;
  let startEle = coords[0][2];
  const flush = ([lon, lat, ele]: LonLatEle) => {
    if (dist === 0) return;
    chunks.push({ distM: dist, speedMs: dist / time, climbM: ele - startEle, lat, lon });
    dist = time = 0;
    startEle = ele;
  };
  for (const step of steps) {
    const speed = step.duration > 0 ? step.distance / step.duration : 8;
    for (let i = step.way_points[0]; i < step.way_points[1]; i++) {
      const [a, b] = [coords[i], coords[i + 1]];
      const d = haversineM(a[1], a[0], b[1], b[0]);
      dist += d;
      time += d / Math.max(speed, 1);
      if (dist >= sizeM) flush(b);
    }
  }
  flush(coords[coords.length - 1]);
  return chunks;
}

/** Heizung bzw. Klimaanlage in kW (Schätzung). */
export const climateKw = (tempC: number) =>
  tempC < 15 ? Math.min(3.5, (15 - tempC) * 0.15) : tempC > 24 ? Math.min(2, (tempC - 24) * 0.12) : 0;

/** Energie aus der Batterie für einen Abschnitt in kWh. Negativ bedeutet Rückgewinnung. */
export function chunkEnergyKwh(c: Chunk, tempC: number, s: Settings): { kwh: number; seconds: number } {
  const g = 9.81;
  const v = Math.min(c.speedMs, s.maxSpeedKmh / 3.6);
  const seconds = c.distM / v;
  const airDensity = 1.2041 * (293.15 / (273.15 + tempC));
  const rolling = s.crr * (1 + Math.max(0, 20 - tempC) * 0.006);
  const force = 0.5 * airDensity * s.cdA * v * v + rolling * s.massKg * g;
  const wheel = force * c.distM + s.massKg * g * c.climbM;
  const drive = wheel > 0 ? wheel / s.driveEff : wheel * s.recupEff;
  const aux = (s.auxKw + climateKw(tempC)) * 1000 * seconds;
  return { kwh: ((drive + aux) / 3_600_000) * s.factor, seconds };
}

export type Profile = { km: number[]; kwh: number[]; seconds: number[] };

/** Aufsummierte Strecke, Energie und Zeit. Index 0 ist der Start. */
export function profile(chunks: Chunk[], tempAtKm: (km: number) => number, s: Settings): Profile {
  const p: Profile = { km: [0], kwh: [0], seconds: [0] };
  chunks.forEach((c, i) => {
    const e = chunkEnergyKwh(c, tempAtKm(p.km[i]), s);
    p.km.push(p.km[i] + c.distM / 1000);
    p.kwh.push(p.kwh[i] + e.kwh);
    p.seconds.push(p.seconds[i] + e.seconds);
  });
  return p;
}
