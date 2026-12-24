/** Fahrzeug- und Planungswerte. estimated = Schätzwert ohne Herstellerangabe. */
export const FIELDS = [
  { key: 'reserveSoc', label: 'Standard-Reserve (%)', value: 15, min: 0, max: 50, estimated: false },
  { key: 'capacityKwh', label: 'Nutzbare Batterie (kWh)', value: 58, min: 10, max: 150, estimated: false },
  { key: 'massKg', label: 'Gewicht mit Insassen (kg)', value: 1850, min: 800, max: 3500, estimated: true },
  { key: 'cdA', label: 'Luftwiderstand cW × Stirnfläche (m²)', value: 0.62, min: 0.3, max: 1.5, estimated: true },
  { key: 'crr', label: 'Rollwiderstandsbeiwert', value: 0.009, min: 0.005, max: 0.02, estimated: true },
  { key: 'driveEff', label: 'Wirkungsgrad Antrieb (0–1)', value: 0.88, min: 0.6, max: 1, estimated: true },
  { key: 'recupEff', label: 'Wirkungsgrad Rekuperation (0–1)', value: 0.65, min: 0, max: 0.9, estimated: true },
  { key: 'auxKw', label: 'Nebenverbraucher ohne Heizung (kW)', value: 0.4, min: 0, max: 5, estimated: true },
  { key: 'factor', label: 'Verbrauchskorrektur (1 = Modell)', value: 1, min: 0.6, max: 1.8, estimated: true },
  { key: 'maxSpeedKmh', label: 'Maximales Reisetempo (km/h)', value: 130, min: 60, max: 160, estimated: false },
  { key: 'chargeEff', label: 'Ladewirkungsgrad (0–1)', value: 0.92, min: 0.7, max: 1, estimated: true },
  { key: 'minStationKw', label: 'Mindestleistung Ladesäule (kW)', value: 100, min: 50, max: 350, estimated: false },
  { key: 'corridorKm', label: 'Max. Abstand zur Route (km, Luftlinie)', value: 3, min: 0.5, max: 10, estimated: false },
  { key: 'stopMinutes', label: 'Zeitverlust je Stopp (min)', value: 5, min: 0, max: 30, estimated: true },
  { key: 'roamingPenaltyMin', label: 'Bevorzugung eigener Säulen (min je Roaming-Stopp)', value: 10, min: 0, max: 60, estimated: false }
] as const;

export type NumberKey = (typeof FIELDS)[number]['key'];
export type Settings = Record<NumberKey, number> & {
  /** "SoC:kW" Paare, z. B. "0:60, 10:105" */
  curve: string;
  blockedOperators: string;
  tariffId: number;
};

/** Geschätzte Ladekurve: 105 kW Spitze, 10–80 % in etwa 27 min (Herstellerangabe ca. 26 min). */
export const DEFAULT_CURVE = '0:60, 5:100, 10:105, 30:105, 40:100, 50:95, 60:85, 70:72, 80:58, 90:38, 100:15';

export const DEFAULTS: Settings = {
  ...(Object.fromEntries(FIELDS.map((f) => [f.key, f.value])) as Record<NumberKey, number>),
  curve: DEFAULT_CURVE,
  blockedOperators: '',
  tariffId: 2
};
