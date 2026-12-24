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
  { key: 'maxSpeedKmh', label: 'Maximales Reisetempo', unit: 'km/h', value: 130, min: 60, max: 160, estimated: false, hint: '' },
  { key: 'chargeEff', label: 'Ladewirkungsgrad', unit: '0–1', value: 0.92, min: 0.7, max: 1, estimated: true, hint: '' },
  { key: 'minStationKw', label: 'Mindestleistung', unit: 'kW', value: 100, min: 50, max: 350, estimated: false, hint: '' },
  { key: 'corridorKm', label: 'Abstand zur Route', unit: 'km', value: 3, min: 0.5, max: 10, estimated: false, hint: 'höchstens, Luftlinie' },
  { key: 'stopMinutes', label: 'Zeitverlust je Stopp', unit: 'min', value: 5, min: 0, max: 30, estimated: true, hint: 'Abfahren, Anstecken, Bezahlen' },
  { key: 'roamingPenaltyMin', label: 'Eigene Säulen bevorzugen', unit: 'min', value: 10, min: 0, max: 60, estimated: false, hint: 'Zeitaufschlag je Roaming-Stopp' }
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
