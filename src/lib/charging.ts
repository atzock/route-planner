export type Curve = [soc: number, kw: number][];

export function parseCurve(text: string): Curve | null {
  const points = text.split(',').map((p) => p.trim().split(':').map(Number));
  const valid =
    points.length >= 2 &&
    points.every((p, i) => p.length === 2 && p[0] >= 0 && p[0] <= 100 && p[1] > 0 && (i === 0 || p[0] > points[i - 1][0]));
  return valid ? (points as Curve) : null;
}

export function powerAt(curve: Curve, soc: number): number {
  if (soc <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [s1, p1] = curve[i];
    const [s0, p0] = curve[i - 1];
    if (soc <= s1) return p0 + ((p1 - p0) * (soc - s0)) / (s1 - s0);
  }
  return curve[curve.length - 1][1];
}

/** Sekunden von 0 % bis zu jedem vollen Prozentwert an einer Säule mit stationKw. */
export function chargeTable(curve: Curve, capacityKwh: number, stationKw: number, coldFactor = 1, timeFactor = 1): number[] {
  const table = [0];
  for (let soc = 0; soc < 100; soc++) {
    const kw = Math.min(powerAt(curve, soc + 0.5) * coldFactor, stationKw);
    table.push(table[soc] + (((capacityKwh / 100) * 3600) / kw) * timeFactor);
  }
  return table;
}

/** Kalte Batterie lädt langsamer (grobe Schätzung). */
export const coldChargeFactor = (tempC: number) => Math.min(1, Math.max(0.6, 1 - (10 - tempC) * 0.02));
