import { ORS_API_KEY } from '$app/env/private';
import { UserError, type Place } from './geocode.ts';

export type OrsRoute = {
  /** [Länge, Breite, Höhe] */
  coordinates: [number, number, number][];
  steps: { distance: number; duration: number; way_points: [number, number] }[];
  /** Index in coordinates je eingegebenem Punkt */
  wayPoints: number[];
  distanceM: number;
  durationS: number;
};

export async function fetchRoute(places: Place[]): Promise<OrsRoute> {
  if (!ORS_API_KEY) throw new UserError('ORS_API_KEY fehlt in der .env.');
  const res = await fetch('https://api.heigit.org/openrouteservice/v2/directions/driving-car/geojson', {
    method: 'POST',
    headers: { Authorization: ORS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ coordinates: places.map((p) => [p.lon, p.lat]), elevation: true }),
    signal: AbortSignal.timeout(30_000)
  });
  if (!res.ok) {
    console.error('ORS', res.status, (await res.text()).slice(0, 300));
    if (res.status === 429 || res.status === 403)
      throw new UserError('Kontingent bei OpenRouteService erschöpft oder Key ungültig.');
    throw new UserError('Für diese Eingaben ließ sich keine Straßenroute berechnen.');
  }
  const feature = (await res.json()).features[0];
  return {
    coordinates: feature.geometry.coordinates,
    steps: feature.properties.segments.flatMap((s: { steps: OrsRoute['steps'] }) => s.steps),
    wayPoints: feature.properties.way_points,
    distanceM: feature.properties.summary.distance,
    durationS: feature.properties.summary.duration
  };
}
