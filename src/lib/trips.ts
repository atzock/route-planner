/** Eine Etappe: losfahren mit start, ankommen mit arrive, am Stopp bis depart laden. */
export type Leg = {
  label: string;
  km: number;
  start: number;
  arrive: number;
  /** null am Ziel */
  charge: { depart: number; minutes: number; kw: number } | null;
  actual?: { start: number | null; arrive: number | null; minutes: number | null };
};

/** Womit geplant wurde; nötig, um die Messung später richtig einzuordnen. */
export type TripPlan = { /** fehlt bei Fahrten aus der Zeit mit nur einem Auto */ carId?: string; factor: number; chargeFactor: number; coldFactor: number; legs: Leg[] };

export function tripLegs(
  soc: number,
  stops: { town: string; km: number; arriveSoc: number; departSoc: number; chargeSeconds: number; kw: number }[],
  arriveSoc: number,
  totalKm: number
): Leg[] {
  return [...stops, null].map((stop, i) => ({
    label: stop ? `Stopp ${i + 1}, ${stop.town}` : 'Ziel',
    km: Math.max(0, Math.round((stop?.km ?? totalKm) - (i ? stops[i - 1].km : 0))),
    start: i ? stops[i - 1].departSoc : soc,
    arrive: stop?.arriveSoc ?? arriveSoc,
    charge: stop ? { depart: stop.departSoc, minutes: Math.round(stop.chargeSeconds / 60), kw: stop.kw } : null
  }));
}
