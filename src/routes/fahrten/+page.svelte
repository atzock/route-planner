<script lang="ts">
  import { enhance } from '$app/forms';
  import Icon from '#lib/ui/Icon.svelte';

  let { data, form } = $props();
  const num = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
  const date = (ms: number) =>
    new Date(ms).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' });
</script>

<div class="mx-auto max-w-2xl space-y-4 lg:max-w-6xl lg:pt-4">
  <div class="space-y-4 lg:grid lg:grid-cols-2 lg:items-center lg:gap-6 lg:space-y-0">
  <section class="card divide-y divide-line !py-1 dark:divide-line-night">
    {#each data.cars as car (car.id)}
      <div class="grid grid-cols-3 items-center gap-2 py-3 text-center">
        <h2 class="text-left font-semibold">{car.name}</h2>
        <div>
          <p class="text-lg font-bold">{num(car.factor)} ×</p>
          <p class="text-[13px] text-muted dark:text-muted-night">Verbrauch</p>
        </div>
        <div>
          <p class="text-lg font-bold">{num(car.chargeFactor)} ×</p>
          <p class="text-[13px] text-muted dark:text-muted-night">Ladezeit</p>
        </div>
      </div>
    {/each}
  </section>
  <p class="px-1 text-[13px] text-muted dark:text-muted-night">
    Trag ein, was das Auto wirklich angezeigt hat. Je mehr Etappen, desto genauer plant die App, für jedes Auto getrennt. Fahrten landen hier,
    wenn du sie in Google Maps öffnest oder im Ergebnis „Zu Fahrten hinzufügen“ antippst.
  </p>
  </div>

  {#if !data.trips.length}
    <p class="card text-center">Noch keine Fahrten.</p>
  {/if}

  {#each data.trips as trip (trip.id)}
    {@const done = trip.legs.filter((l) => l.actual?.arrive != null).length}
    <details class="card group !py-0" open={form?.saved === trip.id}>
      <summary class="flex min-h-16 list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <span class="min-w-0">
          <span class="block truncate font-medium">{trip.title}</span>
          <span class="block text-[13px] text-muted dark:text-muted-night">{data.cars.find((c) => c.id === trip.carId)?.name} · {date(trip.time)} · {done} von {trip.legs.length} Etappen eingetragen</span>
        </span>
        <Icon name="chevron" class="size-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <form method="POST" action="?/save" class="space-y-4 pb-4" use:enhance={() => ({ update }) => update({ reset: false })}>
        <input type="hidden" name="id" value={trip.id} />
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {#each trip.legs as leg, i}
          <fieldset class="border-t border-line pt-3 dark:border-line-night">
            <legend class="sr-only">{leg.label}</legend>
            <p class="font-medium">{leg.label}</p>
            <p class="mb-2 text-[13px] text-muted dark:text-muted-night">
              {leg.km} km · geplant {leg.start} % → {leg.arrive} %{leg.charge ? `, ${leg.charge.minutes} min bis ${leg.charge.depart} %` : ''}
            </p>
            <div class="grid grid-cols-3 gap-2">
              <label><span class="label">Start %</span><input class="input !px-3" name="start" inputmode="numeric" value={leg.actual?.start ?? leg.start} /></label>
              <label><span class="label">Ankunft %</span><input class="input !px-3" name="arrive" inputmode="numeric" value={leg.actual?.arrive ?? ''} /></label>
              {#if leg.charge}
                <label><span class="label">Geladen, min</span><input class="input !px-3" name="minutes" inputmode="numeric" value={leg.actual?.minutes ?? ''} /></label>
              {:else}
                <input type="hidden" name="minutes" value="" />
              {/if}
            </div>
          </fieldset>
        {/each}
        </div>
        <button class="btn mx-auto max-w-sm">Speichern</button>
        {#if form?.saved === trip.id}<p class="success text-center" role="status">Gespeichert, Korrekturen neu berechnet.</p>{/if}
        <div class="text-center">
          <button class="btn-quiet !text-danger" formaction="?/delete" onclick={(e) => confirm('Diese Fahrt löschen?') || e.preventDefault()}>Fahrt löschen</button>
        </div>
      </form>
    </details>
  {/each}
</div>
