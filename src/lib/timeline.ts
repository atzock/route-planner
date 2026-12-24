/** Warnbereich: so viele Prozentpunkte über der Reserve wird die Linie gelb. */
export const NEAR_MARGIN = 5;

/**
 * Anteile (0–1) eines Streckenabschnitts, in denen der Akku gut, knapp oder unter der Reserve ist.
 * Der Stand wird zwischen Abfahrt und Ankunft gleichmäßig fallend angenommen.
 */
export function legParts(from: number, to: number, reserve: number): { ok: number; near: number; low: number } {
  const share = (limit: number) => (to >= limit ? 0 : from <= limit ? 1 : (limit - to) / (from - to));
  const low = share(reserve);
  const belowMargin = share(reserve + NEAR_MARGIN);
  return { ok: 1 - belowMargin, near: belowMargin - low, low };
}

export type TimelineStop = { km: number; arriveSoc: number; departSoc: number };
export type TimelineVia = { km: number; label: string };

export type Point<S> =
  | { kind: 'start'; km: number }
  | { kind: 'via'; km: number; label: string }
  | { kind: 'stop'; km: number; stop: S; number: number }
  | { kind: 'end'; km: number };

export type Leg = { km: number; from: number; to: number };

/** Punkte in Fahrtreihenfolge, jeweils mit dem Abschnitt, der darauf folgt. */
export function timeline<S extends TimelineStop>(
  startSoc: number,
  arriveSoc: number,
  totalKm: number,
  stops: S[],
  vias: TimelineVia[]
): { point: Point<S>; leg: Leg | null }[] {
  const points: Point<S>[] = [
    { kind: 'start', km: 0 },
    ...[
      ...vias.map((v) => ({ kind: 'via' as const, km: v.km, label: v.label })),
      ...stops.map((stop, i) => ({ kind: 'stop' as const, km: stop.km, stop, number: i + 1 }))
    ].sort((a, b) => a.km - b.km),
    { kind: 'end', km: totalKm }
  ];

  // Akkustand an Zwischenzielen kennt das Backend nicht: Er wird nur für die Linienfarbe
  // zwischen zwei bekannten Ständen nach Kilometern geschätzt und nicht angezeigt.
  const soc: number[] = [];
  let fromSoc = startSoc;
  let fromKm = 0;
  points.forEach((point, i) => {
    if (point.kind === 'start') return;
    if (point.kind === 'via') return;
    const toSoc = point.kind === 'stop' ? point.stop.arriveSoc : arriveSoc;
    const at = (km: number) => fromSoc + ((toSoc - fromSoc) * (km - fromKm)) / Math.max(point.km - fromKm, 0.001);
    for (let j = i - 1; j >= 0 && points[j].kind === 'via'; j--) soc[j] = at(points[j].km);
    soc[i] = toSoc;
    if (point.kind === 'stop') {
      fromSoc = point.stop.departSoc;
      fromKm = point.km;
    }
  });

  return points.map((point, i) => {
    const next = points[i + 1];
    if (!next) return { point, leg: null };
    const from = point.kind === 'start' ? startSoc : point.kind === 'stop' ? point.stop.departSoc : soc[i];
    return { point, leg: { km: Math.max(0, next.km - point.km), from, to: soc[i + 1] } };
  });
}
