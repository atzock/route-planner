<script lang="ts">
  import Contact from '#lib/ui/Contact.svelte';
  let { data } = $props();
</script>

<article class="card legal mx-auto max-w-2xl">
  <h1>Impressum</h1>
  <h2>Angaben gemäß § 5 DDG</h2>
  <Contact imprint={data.imprint} />
  <h2>Verantwortlich für den Inhalt</h2>
  <p>Die oben genannte Person.</p>
  <h2>Haftung für Angaben</h2>
  <p>
    Routen, Ladestopps, Ladezeiten, Preise und Akkustände sind unverbindliche Schätzungen. Ob eine Ladesäule
    verfügbar ist, funktioniert und was das Laden kostet, zeigt nur die App des Anbieters. Prüfe den Akkustand
    während der Fahrt selbst und bediene das Handy nicht am Steuer.
  </p>
  <h2>Externe Links</h2>
  <p>Für Inhalte verlinkter Seiten sind deren Betreiber verantwortlich.</p>
  <h2>Marken</h2>
  <p>Dies ist ein privates Projekt ohne Verbindung zu Volkswagen, EnBW oder Google. Die Namen gehören ihren Inhabern.</p>
  <h2>Datenquellen</h2>
  <p>
    Ladesäulen: Bundesnetzagentur.de (CC BY 4.0, gefiltert und zusammengefasst) · Routing: © openrouteservice.org
    by HeiGIT · Kartendaten und Karte: © OpenStreetMap-Mitwirkende (ODbL) · Suche: Photon (komoot) · Wetter:
    Open-Meteo.com (CC BY 4.0) · Kartendarstellung: Leaflet · Schrift: Inter (OFL)
  </p>
</article>
