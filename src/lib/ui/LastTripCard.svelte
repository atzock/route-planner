<script lang="ts">
  import type { LastTrip } from '#lib/lasttrip.ts';

  let { trip, onreplan, onused }: { trip: LastTrip; onreplan: () => void; onused: () => void } = $props();
  let index = $state(0);
  let actual = $state<number | null>(null);
  let message = $state('');
  const leg = $derived(trip.legs[Math.min(index, trip.legs.length - 1)]);

  async function send() {
    if (actual === null || !leg) return;
    try {
      const res = await fetch('/calibrate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ factor: trip.factor, start: leg.start, planned: leg.planned, actual })
      });
      const { factor } = await res.json();
      if (factor === null) {
        message = 'Damit kann ich nicht rechnen: Die Etappe braucht mindestens 20 % Akku und ein plausibles Ergebnis.';
        return;
      }
      message = `Gespeichert. Verbrauchskorrektur jetzt ${factor.toLocaleString('de-DE')}.`;
      onused();
    } catch {
      message = 'Speichern fehlgeschlagen. Bitte noch einmal versuchen.';
    }
  }
</script>

<section class="card space-y-3">
  <div>
    <h2 class="font-semibold">Letzte Fahrt</h2>
    <p class="truncate text-sm text-muted dark:text-muted-night">nach {trip.ziel}</p>
  </div>
  <button type="button" class="chip w-full" onclick={onreplan}>Ab hier neu planen</button>

  {#if leg && !message.startsWith('Gespeichert')}
    <details>
      <summary class="flex min-h-12 items-center text-sm font-medium text-accent-strong dark:text-accent">
        Angekommen? Verbrauch nachjustieren
      </summary>
      <div class="space-y-3 pt-1">
        <label class="block">
          <span class="label">Wo bist du angekommen?</span>
          <select class="input select" bind:value={index}>
            {#each trip.legs as l, i}<option value={i}>{l.label} (geplant {l.planned} %)</option>{/each}
          </select>
        </label>
        <label class="block">
          <span class="label">Tatsächlicher Akkustand in %</span>
          <input class="input" type="number" min="0" max="100" inputmode="numeric" bind:value={actual} />
        </label>
        <p class="text-[13px] text-muted dark:text-muted-night">Gilt, wenn du die Etappe mit {leg.start} % begonnen hast.</p>
        <button type="button" class="btn" disabled={actual === null} onclick={send}>Übernehmen</button>
      </div>
    </details>
  {/if}
  {#if message}<p class="text-sm" role="status">{message}</p>{/if}
</section>
