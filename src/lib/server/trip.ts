import { findBackup } from '#lib/backup.ts';
import { coldChargeFactor, parseCurve } from '#lib/charging.ts';
import { profile, toChunks } from '#lib/energy.ts';
import { mapsLinks } from '#lib/maps.ts';
import { plan } from '#lib/planner.ts';
import { DEFAULT_CURVE, findCar, type Settings } from '#lib/settings.ts';
import { alongRoute, type Station } from '#lib/stations.ts';
import { db } from './db.ts';
import { geocode, UserError, type Place } from './geocode.ts';
import { fetchRoute } from './ors.ts';
import type { Tariff } from './settings.ts';
import { temperatures } from './weather.ts';

export type TripInput = {
  start: string;
  ziel: string;
  via: string[];
  /** Koordinaten gewählter Vorschläge, sonst leer */
  startPos: string;
  zielPos: string;
  viaPos: string[];
  soc: number;
  reserve: number;
  target: number;
  temp: number | null;
  /** Abfahrt als Zeitstempel in ms, null = jetzt */
  depart: number | null;
  mobile: boolean;
};

export async function planTrip(input: TripInput, settings: Settings, tariff: Tariff) {
  if (input.soc < input.reserve) throw new UserError('Der Akkustand beim Start liegt unter der Mindestreserve.');
  const stations = db()
    .prepare('SELECT * FROM stations WHERE kw >= ?')
    .all(settings.minStationKw) as unknown as Station[];
  if (!stations.length) throw new UserError('Noch keine Ladesäulen geladen. Der Import läuft eventuell noch.');

  const places: Place[] = [];
  const texts = [input.start, ...input.via, input.ziel];
  const positions = [input.startPos, ...input.viaPos, input.zielPos];
  for (const [i, text] of texts.entries()) places.push(await geocode(text, positions[i]));
  const route = await fetchRoute(places);
  const chunks = toChunks(route.coordinates, route.steps);
  if (!chunks.length) throw new UserError('Start und Ziel liegen praktisch am selben Ort.');

  // Temperatur alle rund 100 km abfragen, sofern nicht vorgegeben.
  const rough = profile(chunks, () => 10, settings);
  const total = rough.km[rough.km.length - 1];
  const count = Math.min(10, Math.ceil(total / 100) + 1);
  const samples = Array.from({ length: count }, (_, i) => {
    const km = (total * i) / Math.max(count - 1, 1);
    const at = Math.max(0, rough.km.findIndex((k) => k >= km) - 1);
    return { lat: chunks[at].lat, lon: chunks[at].lon, afterS: rough.seconds[at], km };
  });
  const departAt = input.depart ?? Date.now();
  const fetched = input.temp === null ? await temperatures(samples, departAt / 1000) : null;
  const temps = samples.map((_, i) => input.temp ?? fetched?.[i] ?? 5);
  const tempAt = (km: number) => temps[Math.round((km / total) * (count - 1))] ?? temps[0];
  const p = profile(chunks, tempAt, settings);
  const meanTemp = temps.reduce((a, b) => a + b, 0) / temps.length;

  const near = alongRoute(stations, chunks, p.km, {
    corridorKm: settings.corridorKm,
    ownMatch: tariff.own_match,
    blocked: settings.blockedOperators
  });
  const base = {
    profile: p,
    stations: near,
    curve: parseCurve(settings.curve) ?? parseCurve(DEFAULT_CURVE)!,
    capacityKwh: settings.capacityKwh,
    startSoc: input.soc,
    reserveSoc: input.reserve,
    targetSoc: input.target,
    stopSeconds: settings.stopMinutes * 60,
    coldFactor: coldChargeFactor(meanTemp),
    chargeTimeFactor: settings.chargeTimeFactor
  };
  const chargeTo = Math.round(settings.chargeToSoc);
  const result = plan({ ...base, preferOwn: true, chargeToSoc: chargeTo });
  if (!result.ok)
    throw new UserError(
      `Keine gültige Route mit ${input.reserve} % Reserve, ${input.target} % am Ziel und Laden bis ${chargeTo} % möglich. Erreichbar sind höchstens rund ${Math.round(result.reachedKm)} von ${Math.round(total)} km. ` +
        'Mit mehr Start-Akku, weniger Reserve oder Akku am Ziel, geringerer Mindestleistung oder größerem Abstand zur Route erneut versuchen.'
    );

  const coord = (i: number) => `${places[i].lat.toFixed(6)},${places[i].lon.toFixed(6)}`;
  const viaKm = input.via.map((_, i) => {
    const index = route.wayPoints[i + 1];
    const lengthM = route.steps.reduce((sum, s) => sum + (s.way_points[1] <= index ? s.distance : 0), 0);
    return { km: lengthM / 1000, coord: coord(i + 1) };
  });

  // Aus einem Planungsergebnis die Angaben für die Anzeige bauen.
  const variant = (result: Extract<ReturnType<typeof plan>, { ok: true }>, chargeTo: number) => {
    // Fahrzeit bis zum Stopp plus alles Laden davor ergibt die Ankunftszeit.
    let waited = 0;
    const stops = result.stops.map((stop) => {
      const s = near[stop.station];
      const kwh = (((stop.departSoc - stop.arriveSoc) / 100) * settings.capacityKwh) / settings.chargeEff;
      const etaS = p.seconds[s.at] + waited;
      waited += stop.chargeSeconds + settings.stopMinutes * 60;
      const spare = findBackup({ lat: s.lat, lon: s.lon, arriveSoc: stop.arriveSoc }, stations, {
        capacityKwh: settings.capacityKwh,
        ownMatch: tariff.own_match,
        blocked: settings.blockedOperators
      });
      return {
        etaS,
        backup: spare && {
          address: spare.station.address,
          name: spare.station.name,
          own: spare.own,
          km: spare.km,
          arriveSoc: spare.arriveSoc,
          link: `https://www.google.com/maps/dir/?api=1&destination=${spare.station.lat.toFixed(6)},${spare.station.lon.toFixed(6)}&travelmode=driving`
        },
        name: s.name,
        operator: s.operator,
        address: s.address,
        kw: s.kw,
        points: s.points,
        own: s.own,
        km: p.km[s.at],
        arriveSoc: stop.arriveSoc,
        departSoc: stop.departSoc,
        chargeSeconds: stop.chargeSeconds,
        kwh,
        cost: kwh * (s.own ? tariff.price_own : tariff.price_roaming),
        lat: s.lat,
        lon: s.lon,
        coord: `${s.lat.toFixed(6)},${s.lon.toFixed(6)}`
      };
    });

    // Zwischenziele und Ladestopps in Fahrtreihenfolge für Google Maps.
    const middle = [...viaKm, ...stops].sort((a, b) => a.km - b.km).map((x) => x.coord);
    const links = mapsLinks([coord(0), ...middle, coord(places.length - 1)], input.mobile ? 3 : 9);
    const chargeS = stops.reduce((sum, s) => sum + s.chargeSeconds, 0);
    return {
      chargeTo,
      stops,
      links,
      km: total + result.detourKm,
      driveS: result.driveSeconds,
      chargeS,
      totalS: result.driveSeconds + chargeS + stops.length * settings.stopMinutes * 60,
      cost: stops.reduce((sum, s) => sum + s.cost, 0),
      arriveSoc: result.arriveSoc
    };
  };
  const main = variant(result, chargeTo);

  // Höchstens ein Vorschlag. Vorrang hat: mit Roaming weniger Stopps.
  let alternative: (typeof main & { roaming: number }) | null = null;
  const roaming = (v: typeof main) => v.stops.filter((s) => !s.own).length;
  const mixed = plan({ ...base, chargeToSoc: chargeTo });
  if (mixed.ok && mixed.stops.length < main.stops.length) {
    const found = variant(mixed, chargeTo);
    alternative = { ...found, roaming: roaming(found) };
  } else if (main.stops.length) {
    // Sonst: bis zu einem niedrigeren Stand laden, wenn das bei gleich vielen Stopps spürbar Zeit spart.
    for (let level = chargeTo - 5; level >= 60; level -= 5) {
      const other = plan({ ...base, preferOwn: true, chargeToSoc: level });
      if (!other.ok || other.stops.length !== main.stops.length) continue;
      const found = variant(other, level);
      if (roaming(found) > roaming(main)) continue;
      if (found.totalS <= main.totalS - 5 * 60 && found.totalS < (alternative?.totalS ?? Infinity))
        alternative = { ...found, roaming: roaming(found) };
    }
  }

  return {
    places: places.map((x) => x.label),
    vias: viaKm.map((v, i) => ({ label: places[i + 1].label, km: v.km, lat: places[i + 1].lat, lon: places[i + 1].lon })),
    // Streckenverlauf für die Karte, ein Punkt je rund 500 m.
    line: [
      [route.coordinates[0][1], route.coordinates[0][0]],
      ...chunks.map((c) => [c.lat, c.lon])
    ] as [number, number][],
    tariff: tariff.name,
    carId: settings.carId,
    car: findCar(settings.carId)!.name,
    departAt,
    factor: settings.factor,
    chargeFactor: settings.chargeTimeFactor,
    coldFactor: coldChargeFactor(meanTemp),
    ...main,
    alternative,
    consumption: (p.kwh[p.kwh.length - 1] / total) * 100,
    temp: meanTemp,
    tempSource: input.temp !== null ? 'vorgegeben' : fetched ? 'Vorhersage' : 'Annahme, Wetterdienst nicht erreichbar'
  };
}
