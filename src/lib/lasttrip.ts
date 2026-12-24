/** Die letzte Fahrt bleibt nur im Browser, für „Ab hier neu planen“ und die Verbrauchskorrektur. */
export type Leg = { label: string; start: number; planned: number };
export type LastTrip = {
  ziel: string;
  zielPos: string;
  via: { text: string; pos: string }[];
  /** Verbrauchskorrektur, mit der geplant wurde */
  factor: number;
  legs: Leg[];
};

export const legs = (soc: number, stops: { town: string; arriveSoc: number; departSoc: number }[], arriveSoc: number): Leg[] =>
  [...stops.map((s, i) => ({ label: `Stopp ${i + 1}, ${s.town}`, arrive: s.arriveSoc })), { label: 'Ziel', arrive: arriveSoc }].map(
    (point, i) => ({ label: point.label, start: i ? stops[i - 1].departSoc : soc, planned: point.arrive })
  );
