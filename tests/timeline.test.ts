import { describe, expect, it } from 'vitest';
import { legParts, timeline } from '../src/lib/timeline';

describe('legParts', () => {
  it('färbt nur das knappe Ende gelb', () => {
    expect(legParts(80, 15, 15)).toEqual({ ok: 60 / 65, near: 5 / 65, low: 0 });
    expect(legParts(80, 40, 15)).toEqual({ ok: 1, near: 0, low: 0 });
  });
  it('färbt unter der Reserve rot', () => {
    const parts = legParts(30, 10, 15);
    expect(parts.low).toBeCloseTo(0.25);
    expect(parts.near).toBeCloseTo(0.25);
    expect(parts.ok).toBeCloseTo(0.5);
  });
});

describe('timeline', () => {
  it('ordnet Stopps und Zwischenziele und verbindet die Akkustände', () => {
    const rows = timeline(80, 20, 400, [{ km: 200, arriveSoc: 20, departSoc: 70 }], [{ km: 100, label: 'Via' }]);
    expect(rows.map((r) => r.point.kind)).toEqual(['start', 'via', 'stop', 'end']);
    expect(rows[0].leg).toMatchObject({ km: 100, from: 80, to: 50 });
    expect(rows[1].leg).toMatchObject({ km: 100, from: 50, to: 20 });
    expect(rows[2].leg).toMatchObject({ km: 200, from: 70, to: 20 });
    expect(rows[3].leg).toBeNull();
  });
});
