import { describe, expect, it } from 'vitest';
import { toSuggestions, type PhotonFeature } from '../src/lib/suggest';

const feature = (properties: PhotonFeature['properties']): PhotonFeature => ({ geometry: { coordinates: [11.5, 48.1] }, properties });

describe('toSuggestions', () => {
  it('zeigt nur deutsche Treffer ohne Doppelte, Koordinaten als Breite,Länge', () => {
    const hit = { name: 'Rathaus', street: 'Marienplatz', housenumber: '8', postcode: '80331', city: 'München', countrycode: 'DE' };
    const out = toSuggestions([feature(hit), feature(hit), feature({ name: 'Münchhausen', countrycode: 'FR' })]);
    expect(out).toEqual([{ title: 'Rathaus', detail: 'Marienplatz 8, 80331 München', pos: '48.100000,11.500000' }]);
  });
  it('nutzt bei Adressen ohne Namen die Straße als Titel', () => {
    const out = toSuggestions([feature({ street: 'Weg', housenumber: '1', city: 'Ort', countrycode: 'DE' })]);
    expect(out[0]).toMatchObject({ title: 'Weg 1', detail: 'Ort' });
  });
});
