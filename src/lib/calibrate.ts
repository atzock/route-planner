import { chargeTable, type Curve } from './charging.ts';
import type { TripPlan } from './trips.ts';

// Vorwissen, damit eine einzelne Messung die Werte nicht verzieht.
const PRIOR_SOC = 50;
const PRIOR_MINUTES = 30;
const plausible = (ratio: number) => ratio >= 0.6 && ratio <= 1.7;
const result = (sum: number, weight: number, prior: number, count: number) =>
  count ? { factor: Math.round(Math.min(1.8, Math.max(0.6, (prior + sum) / (prior + weight))) * 100) / 100, count } : null;

/** Verbrauchskorrektur aus allen gemessenen Etappen, neueste zuerst. null ohne brauchbare Messung. */
export function consumptionFactor(trips: TripPlan[]) {
  let sum = 0;
  let weight = 0;
  let count = 0;
  for (const trip of trips)
    for (const leg of trip.legs) {
      const { start, arrive } = leg.actual ?? {};
      const planned = leg.start - leg.arrive;
      if (start == null || arrive == null || planned < 10 || !plausible((start - arrive) / planned) || count >= 30) continue;
      sum += trip.factor * (start - arrive);
      weight += planned;
      count++;
    }
  return result(sum, weight, PRIOR_SOC, count);
}

/**
 * Ladezeitkorrektur aus den gemessenen Lademinuten. Erwartet wird die Zeit für den tatsächlichen
 * Akkustand: angekommen mit arrive, weitergefahren mit dem Startwert der nächsten Etappe.
 */
export function chargeTimeFactor(trips: TripPlan[], curve: Curve, capacityKwh: number) {
  let sum = 0;
  let weight = 0;
  let count = 0;
  for (const trip of trips)
    trip.legs.forEach((leg, i) => {
      const { arrive, minutes } = leg.actual ?? {};
      if (!leg.charge || arrive == null || minutes == null || count >= 30) return;
      const depart = trip.legs[i + 1]?.actual?.start ?? leg.charge.depart;
      if (depart - arrive < 10) return;
      const table = chargeTable(curve, capacityKwh, leg.charge.kw, trip.coldFactor, trip.chargeFactor);
      const expected = (table[Math.round(depart)] - table[Math.round(arrive)]) / 60;
      if (!plausible(minutes / expected)) return;
      sum += trip.chargeFactor * minutes;
      weight += expected;
      count++;
    });
  return result(sum, weight, PRIOR_MINUTES, count);
}
