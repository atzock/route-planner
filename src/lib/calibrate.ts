/**
 * Neue Verbrauchskorrektur aus einer gefahrenen Etappe. Nur die halbe Abweichung zählt, damit eine einzelne
 * Fahrt (Stau, Gegenwind) den Wert nicht verzieht. null = Etappe zu kurz oder Angabe unplausibel.
 */
export function calibrate(factor: number, startSoc: number, plannedSoc: number, actualSoc: number): number | null {
  const planned = startSoc - plannedSoc;
  if (!(planned >= 20)) return null;
  const ratio = (startSoc - actualSoc) / planned;
  if (!(ratio >= 0.6 && ratio <= 1.6)) return null;
  return Math.round(Math.min(1.8, Math.max(0.6, factor * (1 + (ratio - 1) / 2))) * 100) / 100;
}
