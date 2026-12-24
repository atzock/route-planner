import { describe, expect, it } from 'vitest';
import { chargeTimeFactor, consumptionFactor } from '../src/lib/calibrate.ts';
import { chargeTable, parseCurve } from '../src/lib/charging.ts';
import { tripLegs, type TripPlan } from '../src/lib/trips.ts';

const curve = parseCurve('0:100, 100:100')!;
const stop = { town: 'Ulm', km: 100, arriveSoc: 20, departSoc: 90, chargeSeconds: 1500, kw: 300 };
const trip = (): TripPlan => ({ factor: 1, chargeFactor: 1, coldFactor: 1, legs: tripLegs(80, [stop], 40, 250) });
const measure = (arrive: number, minutes: number | null = null) => {
  const t = trip();
  t.legs[0].actual = { start: 80, arrive, minutes };
  return t;
};

describe('Etappen', () => {
  it('bildet Start, Ankunft, Kilometer und Ladung', () => {
    expect(trip().legs.map((l) => [l.label, l.km, l.start, l.arrive, l.charge?.depart ?? null])).toEqual([
      ['Stopp 1, Ulm', 100, 80, 20, 90],
      ['Ziel', 150, 90, 40, null]
    ]);
  });
});

describe('Korrekturwerte', () => {
  it('gibt ohne Messung nichts vor', () => {
    expect(consumptionFactor([trip()])).toBeNull();
    expect(chargeTimeFactor([trip()], curve, 58)).toBeNull();
  });
  it('nähert sich mit jeder Messung dem echten Verbrauch', () => {
    const one = consumptionFactor([measure(8)])!.factor;
    const many = consumptionFactor(Array.from({ length: 10 }, () => measure(8)))!.factor;
    expect(one).toBeGreaterThan(1);
    expect(many).toBeGreaterThan(one);
    expect(many).toBeLessThanOrEqual(1.2);
  });
  it('ignoriert unplausible Werte', () => {
    expect(consumptionFactor([measure(75)])).toBeNull();
  });
  it('rechnet die Ladezeit gegen die Kurve', () => {
    const table = chargeTable(curve, 58, 300);
    const expected = (table[90] - table[20]) / 60;
    expect(chargeTimeFactor([measure(20, expected)], curve, 58)!.factor).toBe(1);
    expect(chargeTimeFactor([measure(20, expected * 1.5)], curve, 58)!.factor).toBeGreaterThan(1.2);
  });
  it('verlängert Ladezeiten mit dem Faktor', () => {
    expect(chargeTable(curve, 58, 300, 1, 1.5)[50]).toBeCloseTo(chargeTable(curve, 58, 300)[50] * 1.5);
  });
});
