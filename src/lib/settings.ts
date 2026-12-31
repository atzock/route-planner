/** Fahrzeug- und Planungswerte. estimated = Schätzwert ohne Herstellerangabe. */
export const FIELDS = [
  { key: 'reserveSoc', label: 'Standard-Reserve', unit: '%', value: 15, min: 0, max: 50, estimated: false, hint: 'Vorauswahl auf der Planungsseite' },
  { key: 'chargeToSoc', label: 'An jedem Stopp laden bis', unit: '%', value: 90, min: 50, max: 100, estimated: false, hint: 'Weniger Stopps gehen vor kürzerer Zeit' },
  { key: 'capacityKwh', label: 'Nutzbare Batterie', unit: 'kWh', value: 58, min: 10, max: 150, estimated: false, hint: '' },
  { key: 'massKg', label: 'Gewicht mit Insassen', unit: 'kg', value: 1850, min: 800, max: 3500, estimated: true, hint: '' },
  { key: 'cdA', label: 'Luftwiderstand', unit: 'm²', value: 0.62, min: 0.3, max: 1.5, estimated: true, hint: 'cW-Wert × Stirnfläche' },
  { key: 'crr', label: 'Rollwiderstandsbeiwert', unit: '', value: 0.009, min: 0.005, max: 0.02, estimated: true, hint: '' },
  { key: 'driveEff', label: 'Wirkungsgrad Antrieb', unit: '0–1', value: 0.88, min: 0.6, max: 1, estimated: true, hint: '' },
  { key: 'recupEff', label: 'Wirkungsgrad Rekuperation', unit: '0–1', value: 0.65, min: 0, max: 0.9, estimated: true, hint: '' },
  { key: 'auxKw', label: 'Nebenverbraucher', unit: 'kW', value: 0.4, min: 0, max: 5, estimated: true, hint: 'ohne Heizung' },
  { key: 'factor', label: 'Verbrauchskorrektur', unit: '×', value: 1, min: 0.6, max: 1.8, estimated: true, hint: '1,1 = 10 % mehr Verbrauch als berechnet' },
  { key: 'chargeTimeFactor', label: 'Ladezeitkorrektur', unit: '×', value: 1, min: 0.6, max: 2, estimated: true, hint: '1,1 = Laden dauert 10 % länger' },
  { key: 'maxSpeedKmh', label: 'Maximales Reisetempo', unit: 'km/h', value: 130, min: 60, max: 160, estimated: false, hint: '' },
  { key: 'chargeEff', label: 'Ladewirkungsgrad', unit: '0–1', value: 0.92, min: 0.7, max: 1, estimated: true, hint: '' },
  { key: 'minStationKw', label: 'Mindestleistung', unit: 'kW', value: 100, min: 50, max: 350, estimated: false, hint: 'gilt je Auto' },
  { key: 'corridorKm', label: 'Abstand zur Route', unit: 'km', value: 3, min: 0.5, max: 10, estimated: false, hint: 'höchstens, Luftlinie' },
  { key: 'stopMinutes', label: 'Zeitverlust je Stopp', unit: 'min', value: 5, min: 0, max: 30, estimated: true, hint: 'Abfahren, Anstecken, Bezahlen' }
] as const;

export type NumberKey = (typeof FIELDS)[number]['key'];

/** Diese Werte hat jedes Auto für sich, alle anderen gelten für alle Autos. */
export const CAR_KEYS = [
  'capacityKwh', 'massKg', 'cdA', 'crr', 'driveEff', 'recupEff', 'auxKw', 'factor',
  'chargeTimeFactor', 'maxSpeedKmh', 'chargeEff', 'minStationKw', 'curve'
] as const;
type CarKey = (typeof CAR_KEYS)[number];
export type Settings = Record<NumberKey, number> & {
  carId: string;
  /** "SoC:kW" Paare, z. B. "0:60, 10:105" */
  curve: string;
  blockedOperators: string;
  tariffId: number;
};

/** Geschätzte Ladekurve: 105 kW Spitze, 10–80 % in etwa 27 min (Herstellerangabe ca. 26 min). */
export const DEFAULT_CURVE = '0:60, 5:100, 10:105, 30:105, 40:100, 50:95, 60:85, 70:72, 80:58, 90:38, 100:15';

export type Car = { id: string; name: string; info: string; values: Partial<Pick<Settings, CarKey>> };

/** Auswählbare Autos. values überschreibt die Werte aus FIELDS. Das erste Auto ist der Standard. */
export const CARS: Car[] = [
  {
    id: 'id3-neo',
    name: 'ID.3 Neo',
    info: 'ID.3 Neo laut Hersteller: 58 kWh nutzbar, WLTP 13,9 kWh/100 km, max. 105 kW, 10–80 % in ca. 26 min.',
    values: {}
  },
  {
    id: 'e-up',
    name: 'e-up!',
    info: 'e-up! ab Ende 2019: 32,3 kWh nutzbar (36,8 brutto), gemessen max. 37 kW, 10–80 % in ca. 49 min. Braucht den CCS-Anschluss.',
    // Fahrwiderstände abgestimmt auf 175 Wh/km bei 110 km/h und 23 °C (ev-database.org).
    // Ladekurve angenähert an den Fastned-Test: Spitze bei 30 %, rund 20 kW bei 75 %.
    values: {
      capacityKwh: 32.3,
      massKg: 1350,
      cdA: 0.7,
      crr: 0.01,
      driveEff: 0.85,
      minStationKw: 50,
      curve: '0:33, 10:35, 30:37, 40:33, 50:29, 60:25, 75:20, 80:16, 90:10, 100:4'
    }
  }
];

export const findCar = (id: unknown) => CARS.find((c) => c.id === id);

export const DEFAULTS: Settings = {
  carId: CARS[0].id,
  ...(Object.fromEntries(FIELDS.map((f) => [f.key, f.value])) as Record<NumberKey, number>),
  curve: DEFAULT_CURVE,
  blockedOperators: '',
  tariffId: 2
};

/** So liegen die Einstellungen in der Datenbank. Früher gab es nur ein Auto, seine Werte standen direkt im Objekt. */
export type StoredSettings = Partial<Settings> & { cars?: Record<string, Partial<Settings>> };

const pickCar = (from: Partial<Settings>) =>
  Object.fromEntries(CAR_KEYS.filter((k) => from[k] !== undefined).map((k) => [k, from[k]])) as Partial<Settings>;

const carValues = (stored: StoredSettings) => stored.cars ?? { [CARS[0].id]: pickCar(stored) };

/** Einstellungen für ein Auto, ohne Angabe für das zuletzt gewählte. */
export function resolveSettings(stored: StoredSettings, carId?: unknown): Settings {
  const car = findCar(carId) ?? findCar(stored.carId) ?? CARS[0];
  const { cars: _, ...shared } = stored;
  return { ...DEFAULTS, ...shared, ...pickCar(DEFAULTS), ...car.values, ...carValues(stored)[car.id], carId: car.id };
}

/** Übernimmt settings für das Auto settings.carId. Die anderen Autos und die Auswahl bleiben, wie sie sind. */
export function mergeSettings(stored: StoredSettings, settings: Settings): StoredSettings {
  const shared = Object.fromEntries(Object.entries(settings).filter(([k]) => !(CAR_KEYS as readonly string[]).includes(k)));
  return {
    ...shared,
    carId: findCar(stored.carId)?.id ?? CARS[0].id,
    cars: { ...carValues(stored), [settings.carId]: pickCar(settings) }
  };
}
