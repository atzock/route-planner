<script lang="ts">
  import { untrack } from 'svelte';
  import { tripLegs } from '#lib/trips.ts';
  import { duration } from '#lib/format.ts';
  import type { planTrip } from '#lib/server/trip.ts';
  import { legParts, timeline, type Leg } from '#lib/timeline.ts';
  import { splitAddress, splitLabel } from '#lib/town.ts';
  import Icon from '#lib/ui/Icon.svelte';
  import RouteMap from '#lib/ui/RouteMap.svelte';

  type Props = {
    result: Awaited<ReturnType<typeof planTrip>>;
    soc: number;
    reserve: number;
    startLabel: string;
    onedit: () => void;
    onshown: () => void;
    onreplan: () => void;
  };
  let { result: planned, soc, reserve, startLabel, onedit, onshown, onreplan }: Props = $props();

  // Der Vorschlag ersetzt auf Wunsch Stopps, Summen und Links; die Route bleibt gleich.
  let useSuggestion = $state(false);
  const result = $derived(useSuggestion && planned.alternative ? { ...planned, ...planned.alternative } : planned);
  const gain = $derived(planned.alternative ? planned.totalS - planned.alternative.totalS : 0);

  $effect(() => untrack(onshown));

  // Die angezeigte Planung unter „Fahrten“ ablegen. Dieselbe Planung wird nur einmal angelegt.
  let added = $state('');
  async function addTrip() {
    const short = (label: string) => label.split(',')[0];
    try {
      const res = await fetch('/fahrten/merken', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // Läuft auch weiter, wenn gleich danach Google Maps aufgeht.
        keepalive: true,
        body: JSON.stringify({
          id: result.departAt + (useSuggestion ? 1 : 0),
          title: `${short(startLabel)} → ${short(result.places[result.places.length - 1])}`,
          carId: result.carId,
          factor: result.factor,
          chargeFactor: result.chargeFactor,
          coldFactor: result.coldFactor,
          legs: tripLegs(soc, result.stops.map((s) => ({ ...s, town: splitAddress(s.address).town })), result.arriveSoc, result.km)
        })
      });
      added = res.ok ? 'Unter „Fahrten“ gespeichert.' : 'Konnte nicht gespeichert werden.';
    } catch {
      added = 'Konnte nicht gespeichert werden.';
    }
  }
  const clock = (afterS: number) =>
    new Date(result.departAt + afterS * 1000).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' });

  const rows = $derived(timeline(soc, result.arriveSoc, result.km, result.stops, result.vias));
  const markers = $derived.by(() => {
    const [startLat, startLon] = result.line[0];
    const [endLat, endLon] = result.line[result.line.length - 1];
    return [
      { lat: startLat, lon: startLon, label: 'A', title: startLabel },
      ...result.vias.map((v) => ({ lat: v.lat, lon: v.lon, label: '•', title: v.label })),
      ...result.stops.map((s, i) => ({ lat: s.lat, lon: s.lon, label: String(i + 1), title: splitAddress(s.address).town })),
      { lat: endLat, lon: endLon, label: 'B', title: result.places[result.places.length - 1] }
    ];
  });
  const euro = (n: number) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const span = (s: number) => (s < 3600 ? `${Math.round(s / 60)} min` : duration(s));
  const num = (n: number, digits = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });
  // Abschnittshöhe grob nach Kilometern.
  const height = (km: number) => Math.round(Math.min(160, 40 + km * 0.45));
</script>

{#snippet line(leg: Leg)}
  {@const parts = legParts(leg.from, leg.to, reserve)}
  <span class="flex w-1.5 grow flex-col overflow-hidden" aria-hidden="true">
    <span class="bg-accent" style="flex:{parts.ok} 0 0"></span>
    <span class="bg-warn" style="flex:{parts.near} 0 0"></span>
    <span class="bg-danger" style="flex:{parts.low} 0 0"></span>
  </span>
{/snippet}

<!-- PC: links Übersicht und Zeitleiste, rechts füllt die Karte die restliche Breite. -->
<div class="lg:grid lg:grid-cols-[minmax(22rem,30rem)_minmax(0,1fr)] lg:items-start lg:gap-6">
<div class="min-w-0">
  <section>
    <button type="button" class="btn-quiet -ml-3" onclick={onedit}><Icon name="back" />Ändern</button>
    {#if !result.stops.length}
      <div class="card mb-3 border-accent/50 bg-accent/10 dark:border-accent/50 dark:bg-accent/10">
        <h1 class="text-xl font-bold">Du kommst ohne Laden an</h1>
        <p class="mt-1">Am Ziel hast du noch <strong>{result.arriveSoc} %</strong> Akku.</p>
      </div>
    {/if}
    <dl class="card grid grid-cols-3 gap-2 !px-2 text-center">
      {#each [['Gesamtzeit', duration(result.totalS)], ['Ladezeit', duration(result.chargeS)], ['Kosten', euro(result.cost)]] as [label, value]}
        <div class="flex flex-col-reverse">
          <dt class="text-[13px] text-muted dark:text-muted-night">{label}</dt>
          <dd class="text-lg font-bold whitespace-nowrap">{value}</dd>
        </div>
      {/each}
    </dl>
    <p class="mt-2 px-1 text-[13px] text-muted dark:text-muted-night">
      {result.car} · {num(result.km)} km · {duration(result.driveS)} Fahren · {result.stops.length}
      {result.stops.length === 1 ? 'Stopp' : 'Stopps'} · Tarif {result.tariff}{result.stops.length ? ` · Laden bis ${result.chargeTo} %` : ''}
    </p>
    {#if planned.alternative}
      <div class="card mt-3 !border-accent/50 !bg-accent/10">
        {#if planned.alternative.stops.length < planned.stops.length}
          {@const saved = planned.stops.length - planned.alternative.stops.length}
          {@const price = planned.alternative.cost - planned.cost}
          <h2 class="font-semibold">{useSuggestion ? 'Vorschlag übernommen' : 'Vorschlag'}: {saved} {saved === 1 ? 'Stopp' : 'Stopps'} weniger mit Roaming</h2>
          <p class="mt-1 text-sm">
            {planned.alternative.roaming} {planned.alternative.roaming === 1 ? 'Stopp' : 'Stopps'} an fremden Säulen,
            {gain >= 0 ? `${span(gain)} schneller` : `${span(-gain)} langsamer`},
            {euro(Math.abs(price))} {price >= 0 ? 'teurer' : 'günstiger'}.
          </p>
        {:else}
          <h2 class="font-semibold">{useSuggestion ? 'Vorschlag übernommen' : 'Vorschlag'}: nur bis {planned.alternative.chargeTo} % laden</h2>
          <p class="mt-1 text-sm">
            {span(gain)} schneller bei gleich vielen Stopps{planned.cost - planned.alternative.cost >= 0.5 ? ` und ${euro(planned.cost - planned.alternative.cost)} günstiger` : ''}.
            Schont auch den Akku.
          </p>
        {/if}
        <button type="button" class="btn-quiet -ml-3" onclick={() => (useSuggestion = !useSuggestion)}>
          {useSuggestion ? 'Zurück zum ersten Plan' : 'Übernehmen'}
        </button>
      </div>
    {/if}
  </section>

  <div class="action-bar lg:static lg:mt-3 lg:border-0 lg:p-0">
    {#if result.links.length === 1}
      <a class="btn mx-auto max-w-2xl lg:max-w-none" href={result.links[0]} target="_blank" rel="noreferrer" onclick={addTrip}><Icon name="map" />In Google Maps öffnen</a>
    {:else}
      <div class="mx-auto flex max-w-2xl flex-wrap gap-2 lg:max-w-none">
        {#each result.links as link, i}
          <a class="btn min-w-28 flex-1" href={link} target="_blank" rel="noreferrer" onclick={addTrip}><Icon name="map" />Maps {i + 1}/{result.links.length}</a>
        {/each}
      </div>
    {/if}
  </div>
  <ol class="mt-4">
    {#each rows as { point, leg }}
      <li class="flex gap-3">
        <div class="flex w-12 shrink-0 flex-col items-center">
          {#if point.kind === 'stop'}
            <span class="grid size-8 place-items-center rounded-full text-sm font-bold text-white {point.stop.arriveSoc < reserve ? 'bg-danger' : 'bg-accent'}">{point.number}</span>
          {:else if point.kind === 'via'}
            <span class="my-1 size-3 rounded-full border-2 border-accent bg-page dark:bg-night"></span>
          {:else}
            <span class="my-1 size-5 border-[5px] border-accent {point.kind === 'start' ? 'rounded-full' : 'rounded-md'}"></span>
          {/if}
          {#if leg}{@render line(leg)}{/if}
        </div>

        <div class="min-w-0 grow" style={leg ? `min-height:${height(leg.km)}px` : undefined}>
          {#if point.kind === 'start'}
            {@const from = splitLabel(startLabel)}
            <p class="font-semibold">{from.title}</p>
            <p class="text-sm text-muted dark:text-muted-night">Abfahrt {clock(0)} mit <strong>{soc} %</strong></p>
          {:else if point.kind === 'via'}
            <p class="font-medium">{splitLabel(point.label).title}</p>
            <p class="text-sm text-muted dark:text-muted-night">Zwischenziel</p>
          {:else if point.kind === 'end'}
            {@const to = splitLabel(result.places.at(-1) ?? '')}
            <p class="font-semibold">{to.title}</p>
            {#if to.detail}<p class="text-[13px] text-muted dark:text-muted-night">{to.detail}</p>{/if}
            <p class="text-sm text-muted dark:text-muted-night">Ankunft um <strong>{clock(result.totalS)}</strong> mit <strong>{result.arriveSoc} %</strong></p>
          {:else}
            {@const stop = point.stop}
            {@const low = stop.arriveSoc < reserve}
            {@const place = splitAddress(stop.address)}
            <article class="card {low ? '!border-danger !bg-danger/10' : ''}">
              <div class="flex items-baseline justify-between gap-2">
                <h2 class="text-lg font-semibold">{place.town}</h2>
                <span class="shrink-0 text-sm text-muted dark:text-muted-night">an {clock(stop.etaS)}</span>
              </div>
              <p class="text-sm text-muted dark:text-muted-night">{place.street}</p>
              <p class="text-[13px] text-muted dark:text-muted-night">{stop.name}</p>
              {#if low}<p class="mt-2 font-semibold text-danger">⚠ Unter Reserve ({reserve} %)</p>{/if}
              <div class="mt-3 flex items-end justify-between gap-2">
                <p class="text-xl font-bold">{stop.arriveSoc} % <span class="font-normal text-muted dark:text-muted-night">→</span> {stop.departSoc} %</p>
                <p class="text-right"><span class="block font-semibold">{num(stop.chargeSeconds / 60)} min</span><span class="block text-sm">{euro(stop.cost)}</span></p>
              </div>
              <p class="mt-2 text-[13px] text-muted dark:text-muted-night">
                <span class="font-semibold {stop.own ? 'text-accent-strong dark:text-accent' : 'text-neutral-900 underline decoration-warn decoration-2 underline-offset-4 dark:text-neutral-100'}">{stop.own ? 'Eigene Säule' : 'Roaming'}</span>
                · {num(stop.kw)} kW · {stop.points} CCS · {num(stop.kwh, 1)} kWh
              </p>
              {#if stop.backup}
                {@const spare = splitAddress(stop.backup.address)}
                <details class="mt-2 border-t border-line pt-1 dark:border-line-night">
                  <summary class="flex min-h-10 items-center text-sm font-medium text-accent-strong dark:text-accent">Falls belegt oder defekt</summary>
                  <p class="font-medium">{spare.town}</p>
                  <p class="text-sm text-muted dark:text-muted-night">{spare.street} · {stop.backup.name}</p>
                  <p class="mt-1 text-[13px] text-muted dark:text-muted-night">
                    {stop.backup.own ? 'Eigene Säule' : 'Roaming'} · rund {num(stop.backup.km, 1)} km · Ankunft mit etwa {stop.backup.arriveSoc} %
                  </p>
                  <a class="btn-quiet -ml-3" href={stop.backup.link} target="_blank" rel="noreferrer">Dorthin navigieren</a>
                </details>
              {/if}
            </article>
          {/if}
          {#if leg}<p class="py-2 text-[13px] text-muted dark:text-muted-night">{num(leg.km)} km</p>{/if}
        </div>
      </li>
    {/each}
  </ol>

  <button type="button" class="chip mt-4 w-full" onclick={onreplan}>Unterwegs? Ab hier neu planen</button>
  <button type="button" class="chip mt-2 w-full" onclick={addTrip}>Zu Fahrten hinzufügen</button>
  {#if added}<p class="mt-2 text-center text-sm" role="status">{added}</p>{/if}
  <p class="mt-4 px-1 text-[13px] text-muted dark:text-muted-night">
  Geschätzt: {num(result.consumption, 1)} kWh/100 km bei {num(result.temp)} °C ({result.tempSource}). Kosten nur für die
  Ladestopps. Ob eine Roaming-Säule mit deinem Vertrag funktioniert und was sie kostet, zeigt nur die App des Anbieters.
  Belegung und Störungen sind nicht bekannt. Google Maps kann leicht abweichend routen.
</p>
</div>

  <div class="hidden lg:sticky lg:top-16 lg:block">
    {#key useSuggestion}<RouteMap line={result.line} {markers} />{/key}
  </div>
</div>
