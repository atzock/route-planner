import type { Station } from './stations.ts';

/** CSV mit Semikolon und Anführungszeichen, zeilenweise aus einem Stream. */
export async function* csvRows(chunks: AsyncIterable<string> | Iterable<string>): AsyncGenerator<string[]> {
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false; // gerade ein Anführungszeichen innerhalb eines Feldes in Anführungszeichen gesehen
  for await (const chunk of chunks) {
    for (const ch of chunk) {
      if (closed) {
        closed = false;
        if (ch === '"') {
          field += '"';
          continue;
        }
        quoted = false;
      }
      if (quoted) {
        if (ch === '"') closed = true;
        else field += ch;
      } else if (ch === '"' && field === '') quoted = true;
      else if (ch === ';') {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field.replace(/\r$/, ''));
        yield row;
        row = [];
        field = '';
      } else field += ch;
    }
  }
  if (field || row.length) yield [...row, field];
}

const num = (s: string | undefined) => Number((s ?? '').trim().replace(',', '.'));

/** Nur laufende Schnelllader mit CCS, Einträge desselben Betreibers am selben Ort zusammengefasst. */
export async function parseRegister(rows: AsyncIterable<string[]>): Promise<Station[]> {
  let col: Map<string, number> | undefined;
  const sites = new Map<string, Station>();
  for await (const row of rows) {
    if (!col) {
      if (row[0]?.replace('\uFEFF', '') === 'Ladeeinrichtungs-ID') col = new Map(row.map((name, i) => [name.trim(), i]));
      continue;
    }
    const get = (name: string) => (row[col!.get(name) ?? -1] ?? '').trim();
    if (get('Status') !== 'In Betrieb' || get('Art der Ladeeinrichtung') !== 'Schnellladeeinrichtung') continue;
    let kw = 0;
    let points = 0;
    for (let i = 1; i <= 6; i++) {
      if (!/CCS|Combo/i.test(get(`Steckertypen${i}`))) continue;
      points++;
      kw = Math.max(kw, ...get(`Nennleistung Stecker${i}`).split(';').map(num).filter((n) => n > 0));
    }
    const device = num(get('Nennleistung Ladeeinrichtung [kW]'));
    if (device > 0) kw = Math.min(kw, device);
    const lat = num(get('Breitengrad'));
    const lon = num(get('Längengrad'));
    if (!points || !(kw >= 50) || !(lat > 45 && lat < 56) || !(lon > 5 && lon < 16)) continue;
    const operator = get('Betreiber');
    const key = `${operator}|${lat.toFixed(3)}|${lon.toFixed(3)}`;
    const site = sites.get(key);
    if (site) {
      site.points += points;
      site.kw = Math.max(site.kw, kw);
    } else {
      sites.set(key, {
        operator,
        name: get('Anzeigename (Karte)') || operator,
        address: `${get('Straße')} ${get('Hausnummer').replace(/^0$/, '')}`.trim() + `, ${get('Postleitzahl')} ${get('Ort')}`,
        lat,
        lon,
        kw,
        points
      });
    }
  }
  return [...sites.values()];
}
