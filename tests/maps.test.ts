import { describe, expect, it } from 'vitest';
import { mapsLinks } from '../src/lib/maps';

const waypoints = (link: string) => new URL(link).searchParams.get('waypoints')?.split('|') ?? [];

describe('mapsLinks', () => {
  it('baut das geforderte Format', () => {
    expect(mapsLinks(['1,1', '2,2'], 3)).toEqual([
      'https://www.google.com/maps/dir/?api=1&origin=1%2C1&destination=2%2C2&travelmode=driving'
    ]);
  });

  it('teilt lange Routen lückenlos auf', () => {
    const points = Array.from({ length: 10 }, (_, i) => `${i},0`);
    const links = mapsLinks(points, 3);
    expect(links).toHaveLength(3);
    expect(links.every((l) => waypoints(l).length <= 3)).toBe(true);
    const visited = links.flatMap((l, i) => {
      const q = new URL(l).searchParams;
      return [...(i ? [] : [q.get('origin')]), ...waypoints(l), q.get('destination')];
    });
    expect(visited).toEqual(points);
  });
});
