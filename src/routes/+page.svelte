<script lang="ts">
  import { enhance } from '$app/forms';
  import { onMount, tick, untrack } from 'svelte';
  import { duration } from '#lib/format.ts';
  import { locationError } from '#lib/location.ts';
  import Icon from '#lib/ui/Icon.svelte';
  import PlaceInput from '#lib/ui/PlaceInput.svelte';

  let { form, data } = $props();
  const initial = untrack(() => form?.input);
  let start = $state(initial?.start ?? '');
  let here = $state(''); // Koordinaten, wenn der eigene Standort gewählt ist
  let startPos = $state(initial?.startPos ?? '');
  let ziel = $state(initial?.ziel ?? '');
  let zielPos = $state(initial?.zielPos ?? '');
  let vias = $state((initial?.via ?? []).map((text, i) => ({ id: i, text, pos: initial?.viaPos?.[i] ?? '' })));
  let nextVia = untrack(() => vias.length);
  let soc = $state(initial?.soc ?? 80);
  let reserve = $state(initial?.reserve ?? 15);
  let target = $state(initial?.target ?? 15);
  let busy = $state(false);
  let locating = $state(false);
  let locateMessage = $state('');
  let output = $state<HTMLElement>();
  const result = $derived(form?.result);
  let mobileLinks = $state(initial?.mobile ?? true);

  // Am PC gilt das größere Limit von Google Maps, am Handy und Tablet das kleine.
  onMount(() => {
    if (!initial && matchMedia('(pointer: fine)').matches) mobileLinks = false;
  });

  const euro = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const num = (n: number, digits = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

  function locate() {
    locateMessage = '';
    if (!navigator.geolocation) {
      locateMessage = 'Dieser Browser kann den Standort nicht ermitteln.';
      return;
    }
    locating = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        here = `${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`;
        locating = false;
      },
      (e) => {
        locateMessage = locationError(e.code, navigator.userAgent);
        locating = false;
      },
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 60_000 }
    );
  }
</script>

<div class="lg:grid lg:grid-cols-[25rem_minmax(0,1fr)] lg:items-start lg:gap-6">
<form
  method="POST"
  class="space-y-4 lg:sticky lg:top-16"
  use:enhance={() => {
    busy = true;
    return async ({ update }) => {
      await update({ reset: false });
      busy = false;
      await tick();
      if (!matchMedia('(min-width: 64rem)').matches) output?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }}
>
  <section class="card !p-3">
    <div class="flex items-center gap-2">
      <span class="ml-1 size-3 shrink-0 rounded-full border-[3px] border-emerald-600"></span>
      {#if here}
        <input type="hidden" name="start" value={here} />
        <div class="input flex items-center justify-between !py-1 !pr-1">
          <span class="font-medium text-emerald-700 dark:text-emerald-400">Aktueller Standort</span>
          <button type="button" class="icon-btn" aria-label="Standort entfernen" onclick={() => (here = '')}><Icon name="close" class="size-4" /></button>
        </div>
      {:else}
        <PlaceInput name="start" label="Start" placeholder="Start" bind:value={start} bind:pos={startPos} required />
      {/if}
      <button type="button" class="icon-btn !text-emerald-600 {locating ? 'animate-pulse' : ''}" aria-label="Meinen Standort verwenden" disabled={locating} onclick={locate}>
        <Icon name="locate" />
      </button>
    </div>

    {#each vias as via, i (via.id)}
      <div class="mt-2 flex items-center gap-2">
        <span class="ml-1 size-3 shrink-0 rounded-full bg-neutral-300 dark:bg-neutral-600"></span>
        <PlaceInput name="via" label="Zwischenziel {i + 1}" placeholder="Zwischenziel {i + 1}" bind:value={via.text} bind:pos={via.pos} />
        <button type="button" class="icon-btn" aria-label="Zwischenziel entfernen" onclick={() => vias.splice(i, 1)}><Icon name="close" class="size-4" /></button>
      </div>
    {/each}

    <div class="mt-2 flex items-center gap-2">
      <span class="ml-1 size-3 shrink-0 rounded-[3px] bg-emerald-600"></span>
      <PlaceInput name="ziel" label="Ziel" placeholder="Wohin?" bind:value={ziel} bind:pos={zielPos} required />
      <button type="button" class="icon-btn" aria-label="Zwischenziel hinzufügen" disabled={vias.length >= 5} onclick={() => vias.push({ id: nextVia++, text: '', pos: '' })}><Icon name="plus" /></button>
    </div>
  </section>

  {#if locateMessage}<p class="error" role="alert">{locateMessage}</p>{/if}

  <section class="card space-y-3">
    <label class="block">
      <span class="flex items-baseline justify-between">
        <span class="font-medium">Akku beim Start</span>
        <span class="text-2xl font-semibold tracking-tight tabular-nums">{soc} %</span>
      </span>
      <input class="slider" type="range" name="soc" min="0" max="100" bind:value={soc} />
    </label>
    <label class="block">
      <span class="flex items-baseline justify-between">
        <span class="font-medium">Mindestreserve</span>
        <span class="text-2xl font-semibold tracking-tight tabular-nums">{reserve} %</span>
      </span>
      <input class="slider" type="range" name="reserve" min="0" max="50" bind:value={reserve} oninput={() => (target = Math.max(target, reserve))} />
    </label>
    <label class="block">
      <span class="flex items-baseline justify-between">
        <span class="font-medium">Akku am Ziel, mindestens</span>
        <span class="text-2xl font-semibold tracking-tight tabular-nums">{target} %</span>
      </span>
      <input class="slider" type="range" name="target" min="0" max="90" bind:value={target} oninput={() => (target = Math.max(target, reserve))} />
    </label>
  </section>

  <details class="card group !py-0">
    <summary class="flex list-none items-center justify-between py-4 font-medium [&::-webkit-details-marker]:hidden">
      Optionen
      <Icon name="chevron" class="size-4 text-neutral-400 transition-transform group-open:rotate-90" />
    </summary>
    <div class="space-y-4 pb-5">
      <label class="block">
        <span class="label">Ladetarif</span>
        <select class="input select" name="tariff" value={form?.input?.tariffId ?? data.tariffId}>
          {#each data.tariffs as t}<option value={t.id}>{t.name}</option>{/each}
        </select>
      </label>
      <label class="block">
        <span class="label">Außentemperatur in °C</span>
        <input class="input" name="temp" type="number" min="-30" max="45" step="1" placeholder="Automatisch aus Vorhersage" value={form?.input?.temp ?? ''} />
      </label>
      <label class="flex items-center justify-between gap-4">
        <span>
          <span class="block">Für den Handy-Browser</span>
          <span class="block text-[13px] text-neutral-500">Maps-Links mit höchstens 3 Zwischenstopps, sonst 9</span>
        </span>
        <input class="size-5 shrink-0 accent-emerald-600" type="checkbox" name="mobile" bind:checked={mobileLinks} />
      </label>
    </div>
  </details>

  <button class="btn" disabled={busy}>
    {#if busy}<span class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>Plane…{:else}Route planen{/if}
  </button>
</form>

<div bind:this={output} class="mt-4 scroll-mt-16 space-y-4 lg:mt-0" aria-live="polite">
  {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

  {#if !result && !form?.error}
    <div class="hidden min-h-96 place-items-center rounded-3xl border-2 border-dashed border-neutral-300 text-neutral-400 lg:grid dark:border-neutral-800 dark:text-neutral-600">
      <p class="flex flex-col items-center gap-3"><Icon name="map" class="size-8" />Deine Ladestopps erscheinen hier.</p>
    </div>
  {/if}

  {#if result}
    <section class="card">
      <p class="text-[34px] leading-tight font-bold tracking-tight">{duration(result.totalS)}</p>
      <dl class="mt-4 grid grid-cols-3 gap-2 text-center">
        {#each [['Strecke', `${num(result.km)} km`], ['Ladekosten', euro(result.cost)], ['Am Ziel', `${result.arriveSoc} %`]] as [label, value]}
          <div class="rounded-2xl bg-neutral-100 px-1 py-3 dark:bg-neutral-800">
            <dd class="font-semibold tabular-nums">{value}</dd>
            <dt class="text-xs text-neutral-500">{label}</dt>
          </div>
        {/each}
      </dl>
      <p class="mt-3 text-sm text-neutral-500">
        {duration(result.driveS)} Fahren · {duration(result.chargeS)} Laden · {result.stops.length}
        {result.stops.length === 1 ? 'Stopp' : 'Stopps'}
      </p>
    </section>

    <ol class="card">
      <li class="relative pb-5 pl-9">
        <span class="absolute top-1 left-1.5 size-3 rounded-full border-[3px] border-emerald-600"></span>
        <span class="absolute top-5 bottom-0 left-[11px] w-0.5 bg-neutral-200 dark:bg-neutral-700"></span>
        <p class="font-medium">{here && form?.input?.start === here ? 'Aktueller Standort' : result.places[0]}</p>
        <p class="text-sm text-neutral-500">Start mit {form?.input?.soc} %</p>
      </li>
      {#snippet waypoints(from: number, to: number)}
        {#each result.vias.filter((v) => v.km > from && v.km <= to) as via}
          <li class="relative pb-5 pl-9">
            <span class="absolute top-1 left-1.5 size-3 rounded-full bg-neutral-300 dark:bg-neutral-600"></span>
            <span class="absolute top-5 bottom-0 left-[11px] w-0.5 bg-neutral-200 dark:bg-neutral-700"></span>
            <p class="font-medium">{via.label}</p>
            <p class="text-sm text-neutral-500">Zwischenziel · km {num(via.km)}</p>
          </li>
        {/each}
      {/snippet}
      {#each result.stops as stop, i}
        {@render waypoints(result.stops[i - 1]?.km ?? -1, stop.km)}
        <li class="relative pb-6 pl-9">
          <span class="absolute top-0.5 left-0 grid size-6 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">{i + 1}</span>
          <span class="absolute top-7 bottom-0 left-[11px] w-0.5 bg-neutral-200 dark:bg-neutral-700"></span>
          <div class="flex items-start justify-between gap-2">
            <h2 class="min-w-0 font-semibold">{stop.address}</h2>
            <span
              class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium {stop.own
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}"
            >
              {stop.own ? 'Eigene Säule' : 'Roaming'}
            </span>
          </div>
          <p class="text-sm text-neutral-500">{stop.name} · {num(stop.kw)} kW · {stop.points} CCS · km {num(stop.km)}</p>
          <div class="relative mt-3 h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800" role="img" aria-label="Von {stop.arriveSoc} auf {stop.departSoc} Prozent">
            <span class="absolute inset-y-0 left-0 bg-emerald-200 dark:bg-emerald-900" style="width:{stop.departSoc}%"></span>
            <span class="absolute inset-y-0 left-0 bg-emerald-600" style="width:{stop.arriveSoc}%"></span>
          </div>
          <div class="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
            <span class="font-semibold">{stop.arriveSoc} % → {stop.departSoc} %</span>
            <span class="font-semibold">{num(stop.chargeSeconds / 60)} min</span>
          </div>
          <p class="text-right text-sm text-neutral-500 tabular-nums">{num(stop.kwh, 1)} kWh · {euro(stop.cost)}</p>
        </li>
      {/each}
      {@render waypoints(result.stops.at(-1)?.km ?? -1, Infinity)}
      <li class="relative pl-9">
        <span class="absolute top-1 left-1.5 size-3 rounded-[3px] bg-emerald-600"></span>
        <p class="font-medium">{result.places.at(-1)}</p>
        <p class="text-sm text-neutral-500">Ankunft mit {result.arriveSoc} %</p>
      </li>
    </ol>

    <div class="space-y-2">
      {#each result.links as link, i}
        <a class="btn" href={link} target="_blank" rel="noreferrer">
          <Icon name="map" />In Google Maps öffnen{result.links.length > 1 ? ` (${i + 1}/${result.links.length})` : ''}
        </a>
      {/each}
    </div>

    <p class="px-4 text-[13px] text-neutral-500">
      Geschätzt: {num(result.consumption, 1)} kWh/100 km bei {num(result.temp)} °C ({result.tempSource}). Kosten nur für die
      Ladestopps im Tarif {result.tariff}. Ob eine Roaming-Säule mit deinem Vertrag funktioniert und was sie kostet, zeigt
      nur die App des Anbieters. Belegung und Störungen sind nicht bekannt. Google Maps kann leicht abweichend routen.
    </p>
  {/if}
</div>
</div>

<footer class="px-4 pt-2 text-center text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-600">
  Ladesäulen: Bundesnetzagentur.de (CC BY 4.0) · Routing: © openrouteservice.org by HeiGIT, Kartendaten ©
  OpenStreetMap-Mitwirkende · Wetter: Open-Meteo.com (CC BY 4.0)
</footer>
