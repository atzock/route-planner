<script lang="ts">
  import 'leaflet/dist/leaflet.css';
  import { onMount } from 'svelte';

  type Marker = { lat: number; lon: number; label: string; title: string };
  let { line, markers }: { line: [number, number][]; markers: Marker[] } = $props();
  let element: HTMLDivElement;

  onMount(() => {
    let destroy = () => {};
    let cancelled = false;
    // Nur auf breiten Bildschirmen laden, damit Handys keine Kartenkacheln abrufen.
    const wide = matchMedia('(min-width: 64rem)');
    const show = async () => {
      if (!wide.matches) return;
      wide.removeEventListener('change', show);
      const L = (await import('leaflet')).default;
      if (cancelled) return;
      const map = L.map(element, { scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende',
        // OpenStreetMap verlangt einen Referer, die Seite sendet sonst keinen nach außen.
        referrerPolicy: 'strict-origin-when-cross-origin'
      }).addTo(map);
      const route = L.polyline(line, { color: '#0f9d8a', weight: 5 }).addTo(map);
      for (const m of markers) {
        const text = document.createElement('span');
        text.textContent = m.title;
        L.marker([m.lat, m.lon], {
          title: m.title,
          icon: L.divIcon({ className: 'map-pin', html: m.label, iconSize: [28, 28] })
        })
          .bindPopup(text)
          .addTo(map);
      }
      map.fitBounds(route.getBounds(), { padding: [24, 24] });
      destroy = () => map.remove();
    };
    wide.addEventListener('change', show);
    show();
    return () => {
      cancelled = true;
      wide.removeEventListener('change', show);
      destroy();
    };
  });
</script>

<div bind:this={element} class="isolate hidden h-[calc(100dvh-17rem)] min-h-80 overflow-hidden rounded-2xl border border-line lg:block dark:border-line-night" role="region" aria-label="Karte der Route"></div>
