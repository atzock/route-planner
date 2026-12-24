<script lang="ts">
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';
  import { duration } from '#lib/format.ts';

  let { form, data } = $props();
  let start = $state(untrack(() => form?.input?.start ?? ''));
  let vias = $state<string[]>(untrack(() => [...(form?.input?.via ?? [])]));
  let busy = $state(false);
  const result = $derived(form?.result);


  const euro = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const num = (n: number, digits = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

  function locate() {
    navigator.geolocation?.getCurrentPosition(
      (p) => (start = `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`),
      () => alert('Standort nicht verfügbar.')
    );
  }
</script>

<form
  method="POST"
  class="card space-y-3"
  use:enhance={() => {
    busy = true;
    return async ({ update }) => {
      await update({ reset: false });
      busy = false;
    };
  }}
>
  <label class="block">Start
    <input class="input" name="start" bind:value={start} required />
  </label>
  <button type="button" class="btn-light" onclick={locate}>📍 Mein Standort</button>
  {#each vias as _, i}
    <div class="flex items-end gap-2">
      <label class="block grow">Zwischenziel {i + 1}
        <input class="input" name="via" bind:value={vias[i]} />
      </label>
      <button type="button" class="btn-light" aria-label="Zwischenziel entfernen" onclick={() => vias.splice(i, 1)}>✕</button>
    </div>
  {/each}
  {#if vias.length < 5}
    <button type="button" class="btn-light" onclick={() => vias.push('')}>+ Zwischenziel</button>
  {/if}
  <label class="block">Ziel
    <input class="input" name="ziel" value={form?.input?.ziel ?? ''} required />
  </label>
  <div class="grid grid-cols-2 gap-3">
    <label class="block">Akku am Start (%)
      <input class="input" name="soc" type="number" inputmode="numeric" min="0" max="100" value={form?.input?.soc ?? 80} required />
    </label>
    <label class="block">Reserve (%)
      <input class="input" name="reserve" type="number" inputmode="numeric" min="0" max="80" value={form?.input?.reserve ?? 15} required />
    </label>
  </div>
  <label class="block">Ladetarif
    <select class="input" name="tariff" value={form?.input?.tariffId ?? data.tariffId}>
      {#each data.tariffs as t}<option value={t.id}>{t.name}</option>{/each}
    </select>
  </label>
  <label class="block">Außentemperatur °C (leer = Vorhersage)
    <input class="input" name="temp" type="number" min="-30" max="45" step="1" value={form?.input?.temp ?? ''} />
  </label>
  <label class="flex items-center gap-2 text-sm">
    <input type="checkbox" name="mobile" checked={form?.input?.mobile ?? true} />
    Links für den Handy-Browser (max. 3 Zwischenstopps, sonst 9)
  </label>
  <button class="btn" disabled={busy}>{busy ? 'Plane…' : 'Route planen'}</button>
</form>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

{#if result}
  <section class="card space-y-2">
    <ol class="list-decimal pl-5 text-sm">{#each result.places as p}<li>{p}</li>{/each}</ol>
    <p class="text-lg font-semibold">{duration(result.totalS)} · {num(result.km)} km · {euro(result.cost)}</p>
    <p class="text-sm">
      {duration(result.driveS)} Fahrt, {duration(result.chargeS)} Laden, {result.stops.length} Stopp(s).
      Ankunft mit {result.arriveSoc} %.
    </p>
    <p class="text-sm text-slate-500">
      Geschätzt: {num(result.consumption, 1)} kWh/100 km bei {num(result.temp)} °C ({result.tempSource}). Kosten: nur die
      Ladestopps, Tarif {result.tariff}.
    </p>
  </section>

  {#each result.stops as stop, i}
    <section class="card space-y-1">
      <div class="flex items-start justify-between gap-2">
        <h2 class="font-semibold">{i + 1}. {stop.name}</h2>
        <span
          class="shrink-0 rounded-full px-2 py-0.5 text-xs {stop.own
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'}"
        >
          {stop.own ? 'Eigene Säule' : 'Roaming'}
        </span>
      </div>
      <p class="text-sm text-slate-500">
        {stop.address}<br />{stop.operator} · {num(stop.kw)} kW · {stop.points} CCS · km {num(stop.km)}
      </p>
      <p class="font-medium">{stop.arriveSoc} % → {stop.departSoc} % · {num(stop.chargeSeconds / 60)} min</p>
      <p class="text-sm">{num(stop.kwh, 1)} kWh · {euro(stop.cost)}</p>
    </section>
  {/each}

  <section class="space-y-2">
    {#each result.links as link, i}
      <a class="btn" href={link} target="_blank" rel="noreferrer">
        In Google Maps öffnen{result.links.length > 1 ? ` (Teil ${i + 1}/${result.links.length})` : ''}
      </a>
    {/each}
    <p class="text-xs text-slate-500">
      Google Maps berechnet die Strecke selbst, sie kann leicht abweichen. Ob eine Roaming-Säule mit deinem Vertrag
      funktioniert und was sie kostet, zeigt nur die App des Anbieters. Belegung und Störungen sind nicht bekannt.
    </p>
  </section>
{/if}

<footer class="text-xs text-slate-500">
  Ladesäulen: Bundesnetzagentur.de (CC BY 4.0) · Routing: © openrouteservice.org by HeiGIT, Kartendaten ©
  OpenStreetMap-Mitwirkende · Wetter: Open-Meteo.com (CC BY 4.0)
</footer>
