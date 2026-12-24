import { ORS_API_KEY } from '$app/env/private';

export type Place = { label: string; lat: number; lon: number };

const coords = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

async function query(url: string, headers: Record<string, string>) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()).features as { geometry: { coordinates: number[] }; properties: Record<string, string> }[];
}

/** Adresse oder "Breite,Länge" in einen Ort auflösen. */
export async function geocode(text: string, pos = ''): Promise<Place> {
  // Ein gewählter Vorschlag bringt seine Koordinaten mit.
  const picked = pos.match(coords);
  if (picked) return { label: text, lat: Number(picked[1]), lon: Number(picked[2]) };
  const m = text.match(coords);
  if (m) return { label: `${m[1]}, ${m[2]}`, lat: Number(m[1]), lon: Number(m[2]) };
  const q = new URLSearchParams({ text, size: '1', 'boundary.country': 'DE' });
  let features: Awaited<ReturnType<typeof query>> = [];
  try {
    features = await query(`https://api.heigit.org/pelias/v1/search?${q}`, { Authorization: ORS_API_KEY });
  } catch {
    // HeiGIT hat diese Adresssuche als veraltet markiert, darum Photon als Ausweichdienst.
    const p = new URLSearchParams({ q: text, limit: '5', lang: 'de' });
    const found = await query(`https://photon.komoot.io/api/?${p}`, { 'User-Agent': 'ladeplaner' });
    features = found.filter((f) => f.properties.countrycode === 'DE');
  }
  const f = features[0];
  if (!f) throw new UserError(`Ort nicht gefunden: „${text}“`);
  const props = f.properties;
  const label = props.label ?? [props.name, props.street, props.city].filter(Boolean).join(', ');
  return { label, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
}

/** Fehler, deren Text der Benutzer sehen darf. */
export class UserError extends Error {}
