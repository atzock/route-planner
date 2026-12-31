# Ladeplaner

Plant Schnellladestopps für den VW ID.3 Neo Life (58 kWh) und den VW e-up! (32,3 kWh) und gibt die Route als Google-Maps-Link aus.
Deutsche Oberfläche fürs Handy. SvelteKit, TypeScript, Tailwind, SQLite.

## Start mit Docker

```sh
cp .env.example .env        # ORS_API_KEY eintragen, ORIGIN anpassen
chmod 600 .env
docker compose up -d --build
docker compose exec app node scripts/user.ts add <name>
```

Die App lauscht nur auf `127.0.0.1:3100`, davor gehört ein Reverse Proxy mit HTTPS. Beispiel Caddy:

```
laden.atzock.de {
	reverse_proxy 127.0.0.1:3100
}
```

Beim ersten Start wird das Ladesäulenregister geladen (rund 60 MB, etwa eine Minute), danach wöchentlich.

## Impressum und Datenschutz

`/impressum` und `/datenschutz` sind ohne Anmeldung erreichbar. Name, Anschrift und E-Mail kommen aus
`IMPRINT_*` in der `.env`; danach `docker compose up -d`. Die Texte sind eine Vorlage, keine Rechtsberatung,
und müssen angepasst werden, wenn sich Datenflüsse oder Hoster ändern.

## Benutzer

`docker compose exec app node scripts/user.ts add|passwd|delete <name>` oder `list`.
Es gibt keine Registrierung. Login: höchstens 10 Versuche je Adresse und 20 je Name in 15 Minuten.

## Autos

Das Auto wählst du auf der Planungsseite; die letzte Wahl bleibt. Akku, Verbrauch, Ladekurve, Mindestleistung der Säule
und die gelernten Korrekturen gelten je Auto, Reserve, Tarif und Ladestand für alle.
Weitere Autos kommen als Eintrag in `CARS` in `src/lib/settings.ts` dazu.

Beim e-up! stammen die Eckwerte von ev-database.org (Akku, Verbrauch, Ladezeit) und aus dem Fastned-Test (Ladekurve).
Fahrwiderstände und Kurvenpunkte sind daran angenähert.

## So wird gerechnet

- **Verbrauch:** je 500 m aus Luft- und Rollwiderstand, Höhenunterschied (mit Rekuperation), Heizung/Klima und
  Tempo aus dem Routing. Temperatur laut Vorhersage oder von Hand.
- **Laden:** Ladekurve, begrenzt durch die Leistung der Säule, langsamer bei Kälte.
- **Eigene Säulen:** Roaming wird nur geplant, wenn es ohne nicht geht. Spart Roaming einen Stopp, erscheint das als Vorschlag.
- **Unterwegs:** Je Stopp eine Ersatzsäule, „Ab hier neu planen“ mit dem Standort, Ankunftszeiten zur gewählten Abfahrt.
- **Fahrten:** Echte Akkustände und Lademinuten je Etappe eintragen; daraus werden Verbrauchs- und Ladezeitkorrektur berechnet.
- **Gespeicherte Orte** in den Einstellungen; die Seite lässt sich auf den Homescreen legen.
- **Ladestand:** An jedem Stopp wird bis zu einem festen Wert geladen (Standard 90 %, in den Einstellungen änderbar).
  Die Planung nimmt dann zuerst möglichst wenige Stopps und danach die kürzeste Zeit. Reicht ein niedrigerer Stand
  bei gleich vielen Stopps und spart mindestens 5 Minuten, zeigt das Ergebnis ihn als Vorschlag zum Übernehmen.
- **Am Ziel:** Ein eigener Mindeststand ist einstellbar (nie unter der Reserve).
- **Optimierung:** dynamische Programmierung über Säulen und Akkustand (ganze Prozent, abgerundet).
  Minimiert Fahr- und Ladezeit plus Zeitverlust je Stopp. Die Reserve gilt auf der ganzen Strecke.

## Grenzen

- Ladekurve, Fahrwiderstände, Heizleistung und Umwege sind **Schätzwerte** (in den Einstellungen änderbar).
- Nur Deutschland. Keine Live-Belegung, keine Störungsmeldungen.
- EnBW bietet keine offene Schnittstelle (keine gefunden). „Roaming“ heißt: anderer Betreiber laut Register;
  ob der Vertrag dort gilt und was es kostet, zeigt die EnBW-App. Preise sind editierbare Startwerte.
- Google Maps berechnet die Strecke zwischen den Punkten selbst.

## Datenquellen

- Ladesäulen: Bundesnetzagentur.de, CC BY 4.0
- Routing und Höhen: openrouteservice.org (HeiGIT), Kartendaten © OpenStreetMap-Mitwirkende
- Vorschläge beim Tippen: photon.komoot.io (über den eigenen Server, ab 3 Zeichen)
- Adresssuche: HeiGIT Pelias (als veraltet markiert), ersatzweise photon.komoot.io
- Wetter: Open-Meteo.com, CC BY 4.0, nur nicht-kommerzielle Nutzung

## Entwicklung

```sh
npm ci
npm test && npm run check
npm run dev                 # liest .env
npm run user -- add <name>
```
