<script lang="ts">
  import { enhance } from '$app/forms';
  import { onMount, tick, untrack } from 'svelte';
  import { duration } from '#lib/format.ts';
  import { locationError } from '#lib/location.ts';
  import Icon from '#lib/ui/Icon.svelte';
  import Result from '#lib/ui/Result.svelte';
  import Skeleton from '#lib/ui/Skeleton.svelte';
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
  let editing = $state(false);
  const showResult = $derived(busy || (!!result && !editing));
  const startLabel = $derived(here && form?.input?.start === here ? 'Aktueller Standort' : (result?.places[0] ?? ''));
  let mobileLinks = $state(initial?.mobile ?? true);

  // Am PC gilt das größere Limit von Google Maps, am Handy und Tablet das kleine.
  onMount(() => {
    if (!initial && matchMedia('(pointer: fine)').matches) mobileLinks = false;
  });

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

<form
  method="POST"
  class="space-y-4 {showResult ? 'hidden' : ''}"
  use:enhance={() => {
    busy = true;
    editing = false;
    scrollTo(0, 0);
    return async ({ update }) => {
      await update({ reset: false });
      busy = false;
      await tick();
      if (form?.error) output?.scrollIntoView({ block: 'center' });
      else scrollTo(0, 0);
    };
  }}
>
  <section class="card !p-3">
    <div class="flex items-center gap-2">
      <span class="ml-1 size-3 shrink-0 rounded-full border-[3px] border-accent"></span>
      {#if here}
        <input type="hidden" name="start" value={here} />
        <div class="input flex items-center justify-between !py-1 !pr-1">
          <span class="font-medium text-accent-strong dark:text-accent">Aktueller Standort</span>
          <button type="button" class="icon-btn" aria-label="Standort entfernen" onclick={() => (here = '')}><Icon name="close" class="size-4" /></button>
        </div>
      {:else}
        <PlaceInput name="start" label="Start" placeholder="Start" bind:value={start} bind:pos={startPos} required />
      {/if}
      <button type="button" class="icon-btn !text-accent {locating ? 'animate-pulse' : ''}" aria-label="Meinen Standort verwenden" disabled={locating} onclick={locate}>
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
      <span class="ml-1 size-3 shrink-0 rounded-[3px] bg-accent"></span>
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
          <span class="block text-[13px] text-muted dark:text-muted-night">Maps-Links mit höchstens 3 Zwischenstopps, sonst 9</span>
        </span>
        <input class="size-5 shrink-0 accent-accent" type="checkbox" name="mobile" bind:checked={mobileLinks} />
      </label>
    </div>
  </details>

  <button class="btn" disabled={busy}>
    {#if busy}<span class="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>Plane…{:else}Route planen{/if}
  </button>
</form>

{#if form?.error && !busy}<p bind:this={output} class="error" role="alert">{form.error}</p>{/if}

<div aria-live="polite">
  {#if busy}
    <Skeleton />
  {:else if result && !editing}
    <Result {result} soc={form!.input.soc} reserve={form!.input.reserve} {startLabel} onedit={() => (editing = true)} />
  {/if}
</div>

<footer class="px-4 pt-2 text-center text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-600">
  Ladesäulen: Bundesnetzagentur.de (CC BY 4.0) · Routing: © openrouteservice.org by HeiGIT, Kartendaten ©
  OpenStreetMap-Mitwirkende · Wetter: Open-Meteo.com (CC BY 4.0)
</footer>
