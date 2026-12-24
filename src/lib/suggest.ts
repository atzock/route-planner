export type Suggestion = { title: string; detail: string; pos: string };

export type PhotonFeature = {
  geometry: { coordinates: number[] };
  properties: Partial<Record<'name' | 'street' | 'housenumber' | 'postcode' | 'city' | 'state' | 'countrycode', string>>;
};

/** Photon-Treffer für die Vorschlagsliste: nur Deutschland, ohne Doppelte. */
export function toSuggestions(features: PhotonFeature[], limit = 5): Suggestion[] {
  const seen = new Map<string, Suggestion>();
  for (const { geometry, properties: p } of features) {
    if (p.countrycode !== 'DE') continue;
    const street = [p.street, p.housenumber].filter(Boolean).join(' ');
    const title = p.name ?? street;
    if (!title) continue;
    const town = [p.postcode, p.city].filter(Boolean).join(' ');
    const detail = [p.name ? street : '', town || p.state].filter(Boolean).join(', ');
    const [lon, lat] = geometry.coordinates;
    const key = `${title}|${detail}`;
    if (!seen.has(key)) seen.set(key, { title, detail, pos: `${lat.toFixed(6)},${lon.toFixed(6)}` });
  }
  return [...seen.values()].slice(0, limit);
}
