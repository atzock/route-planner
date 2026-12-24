// Lädt das Ladesäulenregister der Bundesnetzagentur (CC BY 4.0) in die Datenbank.
// Aufruf: node scripts/import-stations.ts [--if-older-than <Tage>] [--file <pfad.csv>]
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { openDb } from '../src/lib/server/schema.ts';
import { csvRows, parseRegister } from '../src/lib/register.ts';

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const db = openDb();
const maxAge = arg('--if-older-than');
const imported = db.prepare("SELECT value FROM meta WHERE key = 'stations_imported'").get();
if (maxAge && imported && Date.now() - Number(imported.value) < Number(maxAge) * 86_400_000) process.exit(0);

let chunks: AsyncIterable<string>;
const file = arg('--file');
if (file) {
  chunks = createReadStream(file, 'utf8');
} else {
  const page = 'https://www.bundesnetzagentur.de/DE/Fachthemen/ElektrizitaetundGas/E-Mobilitaet/start.html';
  const html = await (await fetch(page)).text();
  const links = html.match(/https:\/\/data\.bundesnetzagentur\.de\/[^"']*Ladesaeulenregister[^"']*\.csv/g);
  if (!links) throw new Error('Kein CSV-Link auf der Seite der Bundesnetzagentur gefunden.');
  const url = links.sort().at(-1)!;
  console.log('Lade', url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download fehlgeschlagen: HTTP ${res.status}`);
  chunks = Readable.fromWeb(res.body as never).setEncoding('utf8');
}

const stations = await parseRegister(csvRows(chunks));
if (stations.length < 1000) throw new Error(`Nur ${stations.length} Standorte gelesen, alter Stand bleibt erhalten.`);

const insert = db.prepare('INSERT INTO stations (operator, name, address, lat, lon, kw, points) VALUES (?, ?, ?, ?, ?, ?, ?)');
db.exec('BEGIN');
db.exec('DELETE FROM stations');
for (const s of stations) insert.run(s.operator, s.name, s.address, s.lat, s.lon, s.kw, s.points);
db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('stations_imported', ?)").run(String(Date.now()));
db.exec('COMMIT');
console.log(`${stations.length} Schnellladestandorte importiert.`);
