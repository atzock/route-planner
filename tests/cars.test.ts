import { describe, expect, it } from 'vitest';
import { chargeTable, parseCurve } from '../src/lib/charging';
import { chunkEnergyKwh } from '../src/lib/energy';
import { CARS, DEFAULTS, FIELDS, mergeSettings, resolveSettings } from '../src/lib/settings';

const { cars: _, carId: __, ...old } = { ...DEFAULTS, cars: undefined, factor: 1.12, reserveSoc: 20 };

describe('Autos', () => {
  it('haben gültige Werte und Ladekurven', () => {
    for (const car of CARS) {
      const s = resolveSettings({}, car.id);
      expect(parseCurve(s.curve)).not.toBeNull();
      for (const f of FIELDS) {
        expect(s[f.key]).toBeGreaterThanOrEqual(f.min);
        expect(s[f.key]).toBeLessThanOrEqual(f.max);
      }
    }
  });
  it('e-up!: Verbrauch und Ladezeit passen zu den Messwerten', () => {
    const s = resolveSettings({}, 'e-up');
    const highway = { distM: 100_000, speedMs: 110 / 3.6, climbM: 0, lat: 50, lon: 10 };
    // ev-database: 17,5 kWh/100 km bei 23 °C, 22,3 bei −10 °C, 10–80 % in 49 min
    expect(Math.abs(chunkEnergyKwh(highway, 23, s).kwh - 17.5)).toBeLessThan(1);
    expect(Math.abs(chunkEnergyKwh(highway, -10, s).kwh - 22.3)).toBeLessThan(1.5);
    const t = chargeTable(parseCurve(s.curve)!, s.capacityKwh, 50);
    expect(Math.abs((t[80] - t[10]) / 60 - 49)).toBeLessThan(3);
  });
});

describe('Einstellungen je Auto', () => {
  it('übernimmt alte Einstellungen für den ID.3, nicht für den e-up!', () => {
    expect(resolveSettings(old)).toMatchObject({ carId: 'id3-neo', factor: 1.12, capacityKwh: 58, reserveSoc: 20 });
    expect(resolveSettings(old, 'e-up')).toMatchObject({ carId: 'e-up', factor: 1, capacityKwh: 32.3, reserveSoc: 20 });
  });
  it('ändert nur das gespeicherte Auto und nicht die Auswahl', () => {
    const stored = mergeSettings(old, { ...resolveSettings(old, 'e-up'), factor: 1.3, reserveSoc: 10 });
    expect(resolveSettings(stored)).toMatchObject({ carId: 'id3-neo', factor: 1.12, reserveSoc: 10 });
    expect(resolveSettings(stored, 'e-up')).toMatchObject({ factor: 1.3, capacityKwh: 32.3, reserveSoc: 10 });
  });
  it('fällt bei unbekanntem Auto auf die Auswahl zurück', () => {
    expect(resolveSettings({ ...mergeSettings({}, DEFAULTS), carId: 'e-up' }, 'quatsch').carId).toBe('e-up');
    expect(resolveSettings({}, 'quatsch').carId).toBe('id3-neo');
  });
});
