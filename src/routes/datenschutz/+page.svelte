<script lang="ts">
  import Contact from '#lib/ui/Contact.svelte';
  let { data } = $props();
</script>

<article class="card legal mx-auto max-w-2xl">
  <h1>Datenschutzerklärung</h1>
  <h2>Verantwortlich</h2>
  <Contact imprint={data.imprint} />

  <h2>Hosting und Auslieferung</h2>
  <p>
    Die Seite läuft auf einem Server von Linode (Akamai). Davor ist Cloudflare geschaltet, das alle Anfragen
    weiterleitet und dabei unter anderem die IP-Adresse verarbeitet; Daten können dabei in die USA übertragen
    werden. Unser Webserver führt kein Zugriffsprotokoll. Bei Fehlern können technische Meldungen gespeichert
    werden. Rechtsgrundlage ist das berechtigte Interesse am sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
  </p>

  <h2>Konto und Anmeldung</h2>
  <p>
    Gespeichert werden Benutzername, Passwort als Argon2-Hash und deine Einstellungen (Art. 6 Abs. 1 lit. b
    DSGVO), bis das Konto gelöscht wird. Zum Schutz vor Passwortraten werden bei Anmeldeversuchen IP-Adresse,
    Benutzername und Zeitpunkt festgehalten und nach 15 Minuten beim nächsten Versuch gelöscht (Art. 6 Abs. 1
    lit. f DSGVO).
  </p>

  <h2>Cookie</h2>
  <p>
    Es gibt nur ein Sitzungs-Cookie, das dich bis zu 30 Tage angemeldet hält. Es ist technisch erforderlich
    (§ 25 Abs. 2 TDDDG), deshalb fragen wir nicht nach einer Einwilligung. Kein Tracking, keine Werbung,
    keine Analyse.
  </p>

  <h2>Routenplanung</h2>
  <p>
    Start, Ziel und Zwischenziele werden zur Berechnung verwendet. Der Server speichert keinen Verlauf, nur
    die Orte, die du selbst in den Einstellungen anlegst. Die letzte Fahrt (Ziel, Zwischenziele, geplante
    Akkustände) merkt sich dein Browser lokal, damit du unterwegs neu planen kannst. Den Standort fragt dein
    Browser nur ab, wenn du den Standortknopf oder „Ab hier neu planen“ antippst. Unser Server gibt dabei weiter:
  </p>
  <ul>
    <li>eingetippten Text ab 3 Zeichen an Photon (komoot, Deutschland) für Vorschläge,</li>
    <li>Adressen und Koordinaten an openrouteservice (HeiGIT, Deutschland) für Adresssuche und Route,</li>
    <li>Punkte entlang der Strecke an Open-Meteo für die Temperatur.</li>
  </ul>
  <p>Diese Dienste erhalten dabei die Adresse unseres Servers, nicht deine IP-Adresse.</p>

  <h2>Karte am großen Bildschirm</h2>
  <p>
    Ab einer breiten Ansicht lädt dein Browser Kartenbilder direkt von OpenStreetMap (OpenStreetMap Foundation,
    Großbritannien). Dabei erfährt OpenStreetMap deine IP-Adresse, die Adresse dieser Seite und den
    Kartenausschnitt. Auf schmalen Bildschirmen wird keine Karte geladen.
  </p>

  <h2>Google Maps</h2>
  <p>
    Erst wenn du „In Google Maps öffnen“ antippst, erhält Google die Koordinaten der Route und verarbeitet sie
    nach seinen eigenen Datenschutzregeln.
  </p>

  <h2>Deine Rechte</h2>
  <p>
    Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit
    und Widerspruch gegen Verarbeitungen aufgrund berechtigten Interesses. Schreib dazu an die oben genannte
    Adresse. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren.
  </p>
</article>
