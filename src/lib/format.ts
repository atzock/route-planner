/** Sekunden als "1 h 05 min". Erst auf Minuten runden, dann in Stunden teilen. */
export function duration(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}
