import { describe, expect, it } from 'vitest';
import { findBackup } from '../src/lib/backup.ts';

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

