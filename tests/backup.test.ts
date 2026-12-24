import { describe, expect, it } from 'vitest';
import { findBackup } from '../src/lib/backup.ts';
import { calibrate } from '../src/lib/calibrate.ts';
import { legs } from '../src/lib/lasttrip.ts';

const station = (lat: number, operator = 'EnBW') => ({ operator, name: operator, address: '', lat, lon: 10, kw: 150, points: 4 });
const stop = { lat: 50, lon: 10, arriveSoc: 15 };
const options = { capacityKwh: 58, ownMatch: 'enbw', blocked: '' };

describe('Ersatzsäule', () => {
  it('nimmt nicht denselben Standort', () => {
    expect(findBackup(stop, [station(50.0005)], options)).toBeNull();
  });
  it('zieht eine etwas weitere eigene Säule dem Roaming vor', () => {
    const result = findBackup(stop, [station(50.01, 'Andere'), station(50.05)], options);
    expect(result?.own).toBe(true);
    expect(result!.arriveSoc).toBeLessThan(15);
  });
  it('schlägt nichts Unerreichbares oder Gesperrtes vor', () => {
    expect(findBackup({ ...stop, arriveSoc: 6 }, [station(50.1)], options)).toBeNull();
    expect(findBackup(stop, [station(50.05)], { ...options, blocked: 'enbw' })).toBeNull();
  });
});

describe('Verbrauchskorrektur', () => {
  it('übernimmt die halbe Abweichung', () => {
    expect(calibrate(1, 90, 30, 18)).toBe(1.1);
    expect(calibrate(1, 90, 30, 42)).toBe(0.9);
  });
  it('lehnt kurze Etappen und Unsinn ab', () => {
    expect(calibrate(1, 80, 70, 60)).toBeNull();
    expect(calibrate(1, 90, 30, 95)).toBeNull();
  });
});

describe('letzte Fahrt', () => {
  it('bildet Etappen mit Start- und Planwert', () => {
    expect(legs(80, [{ town: 'Ulm', arriveSoc: 20, departSoc: 90 }], 35)).toEqual([
      { label: 'Stopp 1, Ulm', start: 80, planned: 20 },
      { label: 'Ziel', start: 90, planned: 35 }
    ]);
  });
});
