import { describe, expect, it } from 'vitest';
import { csvRows, parseRegister } from '../src/lib/register';

const head = 'Ladeeinrichtungs-ID;Betreiber;Anzeigename (Karte);Status;Art der Ladeeinrichtung;Nennleistung Ladeeinrichtung [kW];Straße;Hausnummer;Postleitzahl;Ort;Breitengrad;Längengrad;Steckertypen1;Nennleistung Stecker1';
const row = (status: string, type: string, plug: string) =>
  `1;"EnBW; Test";;${status};${type};300;Weg;1;12345;Ort;48,5;9,5;${plug};150`;

describe('Registerimport', () => {
  it('nimmt nur laufende CCS-Schnelllader und fasst Standorte zusammen', async () => {
    const csv = [
      'Vorspann;;',
      head,
      row('In Betrieb', 'Schnellladeeinrichtung', 'DC CCS'),
      row('In Betrieb', 'Schnellladeeinrichtung', 'DC CCS'),
      row('Außer Betrieb', 'Schnellladeeinrichtung', 'DC CCS'),
      row('In Betrieb', 'Normalladeeinrichtung', 'AC Typ 2')
    ].join('\r\n');
    const stations = await parseRegister(csvRows([csv]));
    expect(stations).toHaveLength(1);
    expect(stations[0]).toMatchObject({ operator: 'EnBW; Test', kw: 150, points: 2, lat: 48.5 });
  });
});
