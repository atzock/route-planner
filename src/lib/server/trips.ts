import { chargeTimeFactor, consumptionFactor } from '#lib/calibrate.ts';
import { parseCurve } from '#lib/charging.ts';
import { CARS, DEFAULT_CURVE, findCar } from '#lib/settings.ts';
import type { Leg, TripPlan } from '#lib/trips.ts';
import { db } from './db.ts';
import { getSettings, saveSettings } from './settings.ts';

export type Trip = TripPlan & { carId: string; id: number; title: string; time: number };

export const listTrips = (userId: number): Trip[] =>
  db()
    .prepare('SELECT id, plan_id, title, json FROM trips WHERE user_id = ? ORDER BY plan_id DESC LIMIT 100')
    .all(userId)
    .map((r) => ({ carId: CARS[0].id, ...JSON.parse(String(r.json)), id: Number(r.id), title: String(r.title), time: Number(r.plan_id) }));

const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && v >= min && v <= max ? v : null);

/** Prüft die vom Browser gemeldete Planung. Dieselbe Planung (plan_id) wird nur einmal angelegt. */
export function addTrip(userId: number, body: any): boolean {
  const legs: Leg[] = [];
  for (const l of Array.isArray(body?.legs) && body.legs.length <= 30 ? body.legs : []) {
    const [km, start, arrive] = [num(l?.km, 0, 5000), num(l?.start, 0, 100), num(l?.arrive, 0, 100)];
    if (km === null || start === null || arrive === null) return false;
    const c = l.charge;
    const [depart, minutes, kw] = [num(c?.depart, 0, 100), num(c?.minutes, 0, 600), num(c?.kw, 1, 1000)];
    const charge = depart !== null && minutes !== null && kw !== null ? { depart, minutes, kw } : null;
    legs.push({ label: String(l.label ?? '').slice(0, 100), km, start, arrive, charge });
  }
  const planId = num(body?.id, 0, 1e14);
  const [factor, chargeFactor, coldFactor] = [num(body?.factor, 0.6, 1.8), num(body?.chargeFactor, 0.6, 2), num(body?.coldFactor, 0.5, 1)];
  const title = String(body?.title ?? '').slice(0, 200);
  const car = findCar(body?.carId);
  if (!car || !legs.length || planId === null || factor === null || chargeFactor === null || coldFactor === null || !title) return false;
  db()
    .prepare('INSERT OR IGNORE INTO trips (user_id, plan_id, title, json) VALUES (?, ?, ?, ?)')
    .run(userId, planId, title, JSON.stringify({ carId: car.id, factor, chargeFactor, coldFactor, legs }));
  return true;
}

const measured = (trip: TripPlan) => trip.legs.some((l) => l.actual);

/** Speichert die echten Werte einer Fahrt (values = null löscht sie) und berechnet die Korrekturen für ihr Auto neu. */
export function changeTrip(userId: number, id: number, values: Leg['actual'][] | null) {
  const trip = listTrips(userId).find((t) => t.id === id);
  if (!trip) return;
  const had = measured(trip);
  if (values) {
    const legs = trip.legs.map((l, i) => {
      const v = values[i];
      const any = v && (v.arrive !== null || v.minutes !== null || v.start !== null);
      return { ...l, actual: any ? v : undefined };
    });
    db()
      .prepare('UPDATE trips SET json = ? WHERE id = ? AND user_id = ?')
      .run(JSON.stringify({ carId: trip.carId, factor: trip.factor, chargeFactor: trip.chargeFactor, coldFactor: trip.coldFactor, legs }), id, userId);
  } else db().prepare('DELETE FROM trips WHERE id = ? AND user_id = ?').run(id, userId);

  const trips = listTrips(userId).filter((t) => t.carId === trip.carId);
  const settings = getSettings(userId, trip.carId);
  const curve = parseCurve(settings.curve) ?? parseCurve(DEFAULT_CURVE)!;
  const consumption = consumptionFactor(trips);
  const charging = chargeTimeFactor(trips, curve, settings.capacityKwh);
  // Waren vorher Messungen da und jetzt keine mehr, gilt wieder der Ausgangswert.
  if (consumption) settings.factor = consumption.factor;
  else if (had) settings.factor = 1;
  if (charging) settings.chargeTimeFactor = charging.factor;
  else if (had) settings.chargeTimeFactor = 1;
  saveSettings(userId, settings);
}
