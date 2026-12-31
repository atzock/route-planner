<script lang="ts">
  import { enhance } from '$app/forms';
  import { onMount, tick, untrack } from 'svelte';
  import { duration } from '#lib/format.ts';
  import { locationError } from '#lib/location.ts';
  import Icon from '#lib/ui/Icon.svelte';
  import Result from '#lib/ui/Result.svelte';
  import Skeleton from '#lib/ui/Skeleton.svelte';
  import PlaceInput from '#lib/ui/PlaceInput.svelte';
  import { commonPrefix, splitLabel } from '#lib/town.ts';
  import type { LastTrip } from '#lib/lasttrip.ts';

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
  let reserve = $state(untrack(() => initial?.reserve ?? data.reserve));
  let target = $state(untrack(() => initial?.target ?? data.reserve));
  let busy = $state(false);
  let locating = $state(false);
  let locateMessage = $state('');
  let output = $state<HTMLElement>();
  const result = $derived(form?.result);
  let editing = $state(false);
  const showResult = $derived(busy || (!!result && !editing));
  const startLabel = $derived(here && form?.input?.start === here ? 'Aktueller Standort' : (result?.places[0] ?? ''));
  let mobileLinks = $state(initial?.mobile ?? true);
  const RESERVES = [10, 15, 20, 25];
  let custom = $state(untrack(() => !RESERVES.includes(reserve)));
  let tariffId = $state(untrack(() => initial?.tariffId ?? data.tariffId));

  let carId = $state(untrack(() => initial?.carId ?? data.carId));

  let departText = $state('');
  const departValue = $derived(departText ? new Date(departText).getTime() : '');
  let field = $state<'start' | 'ziel'>('ziel');
  let hint = $state('');
  let socInput = $state<HTMLInputElement>();
  let last = $state<LastTrip | null>(null);
  const storageKey = untrack(() => `letzte-fahrt:${data.user?.name ?? ''}`);

  function usePlace(place: { label: string; pos: string }) {
    if (field === 'start') {
      here = '';
      start = place.label;
      startPos = place.pos;
      field = 'ziel';
    } else {
      ziel = place.label;
      zielPos = place.pos;
    }
  }

  // Für „Ab hier neu planen“, auch nachdem die Seite neu geladen wurde.
  function remember() {
    const input = form!.input;
    last = { ziel: input.ziel, zielPos: input.zielPos, via: input.via.map((text, i) => ({ text, pos: input.viaPos[i] ?? '' })) };
    try {
      localStorage.setItem(storageKey, JSON.stringify(last));
    } catch {
      // Speicher voll oder gesperrt: dann eben ohne.
    }
  }

  async function replan() {
    if (!last) return;
    ziel = last.ziel;
    zielPos = last.zielPos;
    vias = last.via.map((v) => ({ id: nextVia++, ...v }));
    departText = '';
    editing = true;
    hint = 'Trag deinen Akkustand von jetzt ein. Zwischenziele, an denen du schon warst, bitte entfernen.';
    locate();
    await tick();
    socInput?.focus();
    socInput?.scrollIntoView({ block: 'center' });
  }

  // Günstigste Grundgebühr zuerst: S, M, L.
  const plans = $derived([...data.tariffs].sort((a, b) => a.monthly_fee - b.monthly_fee));
  const prefix = $derived(commonPrefix(data.tariffs.map((t) => t.name)));

  function setReserve(value: number) {
    reserve = value;
    target = Math.max(target, value);
  }

  // Am PC gilt das größere Limit von Google Maps, am Handy und Tablet das kleine.
  onMount(() => {
    if (!initial && matchMedia('(pointer: fine)').matches) mobileLinks = false;
    if (last) return;
    try {
      last = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    } catch {
      last = null;
    }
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
  action="?/plan"
  class="mx-auto max-w-2xl space-y-4 pb-28 {showResult ? 'hidden' : 'lg:grid lg:max-w-6xl lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0 lg:pt-12 lg:pb-0'}"
  use:enhance={() => {
    busy = true;
    hint = '';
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
  <div class="space-y-4">
  {#if last}
    <button type="button" class="chip w-full !justify-start gap-2 !text-accent-strong dark:!text-accent" onclick={replan}>
      <Icon name="locate" class="size-4 shrink-0" />
      <span class="truncate">Ab hier neu planen: {splitLabel(last.ziel).title}</span>
    </button>
  {/if}
  <section class="card !p-3">
    <div class="flex items-center gap-2" onfocusin={() => (field = 'start')}>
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
        <span class="ml-1 size-3 shrink-0 rounded-full bg-muted/50"></span>
        <PlaceInput name="via" label="Zwischenziel {i + 1}" placeholder="Zwischenziel {i + 1}" bind:value={via.text} bind:pos={via.pos} />
        <button type="button" class="icon-btn" aria-label="Zwischenziel entfernen" onclick={() => vias.splice(i, 1)}><Icon name="close" class="size-4" /></button>
      </div>
    {/each}

    <div class="mt-2 flex items-center gap-2" onfocusin={() => (field = 'ziel')}>
      <span class="ml-1 size-3 shrink-0 rounded-[3px] bg-accent"></span>
      <PlaceInput name="ziel" label="Ziel" placeholder="Wohin?" bind:value={ziel} bind:pos={zielPos} required />
      <button type="button" class="icon-btn" aria-label="Zwischenziel hinzufügen" disabled={vias.length >= 5} onclick={() => vias.push({ id: nextVia++, text: '', pos: '' })}><Icon name="plus" /></button>
    </div>
  </section>

  {#if data.places.length}
    <div class="flex flex-wrap gap-2" aria-label="Gespeicherte Orte">
      {#each data.places as place}
        <button type="button" class="chip" onclick={() => usePlace(place)}>{place.name}</button>
      {/each}
    </div>
  {/if}

  {#if hint}<p class="success" role="status">{hint}</p>{/if}

  {#if locateMessage}<p class="error" role="alert">{locateMessage}</p>{/if}

  <section class="card">
    <label class="block">
      <span class="flex items-baseline justify-between">
        <span class="font-medium">Akku jetzt</span>
        <span class="text-3xl font-bold">{soc} %</span>
      </span>
      <input bind:this={socInput} class="slider" type="range" name="soc" min="0" max="100" bind:value={soc} />
    </label>
  </section>

  </div>

  <div class="space-y-4">
  {#if form?.error && !busy}<p bind:this={output} class="error" role="alert">{form.error}</p>{/if}

  <fieldset>
    <legend class="group-title">Auto</legend>
    <div class="grid auto-cols-fr grid-flow-col gap-2">
      {#each data.cars as car}
        <label class="chip cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-accent {carId === car.id ? 'chip-on' : ''}">
          <input class="sr-only" type="radio" name="car" value={car.id} bind:group={carId} />{car.name}
        </label>
      {/each}
    </div>
  </fieldset>

  <fieldset>
    <legend class="group-title">Ladevertrag{prefix ? ` · ${prefix}` : ''}</legend>
    <div class={plans.length <= 4 ? 'grid auto-cols-fr grid-flow-col gap-2' : 'flex flex-wrap gap-2'}>
      {#each plans as t}
        <label class="chip cursor-pointer has-focus-visible:ring-2 has-focus-visible:ring-accent {tariffId === t.id ? 'chip-on' : ''}">
          <input class="sr-only" type="radio" name="tariff" value={t.id} bind:group={tariffId} />{prefix ? t.name.slice(prefix.length + 1) : t.name}
        </label>
      {/each}
    </div>
  </fieldset>

  <fieldset>
    <legend class="group-title">Reserve</legend>
    <input type="hidden" name="reserve" value={reserve} />
    <div class="grid grid-cols-5 gap-2">
      {#each RESERVES as value}
        {@const on = !custom && reserve === value}
        <button type="button" class="chip !px-1 {on ? 'chip-on' : ''}" aria-pressed={on} onclick={() => { custom = false; setReserve(value); }}>{value} %</button>
      {/each}
      <button type="button" class="chip !px-1 {custom ? 'chip-on' : ''}" aria-pressed={custom} onclick={() => (custom = true)}>Andere</button>
    </div>
    {#if custom}
      <label class="mt-2 flex items-center gap-3">
        <input class="slider" type="range" min="0" max="50" aria-label="Reserve in Prozent" bind:value={() => reserve, setReserve} />
        <span class="w-14 shrink-0 text-right text-lg font-bold">{reserve} %</span>
      </label>
    {/if}
  </fieldset>

  <details class="card group !py-0">
    <summary class="flex min-h-14 list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
      Optionen
      <Icon name="chevron" class="size-4 text-muted transition-transform group-open:rotate-90 dark:text-muted-night" />
    </summary>
    <div class="space-y-4 pb-4">
      <label class="block">
        <span class="flex items-baseline justify-between">
          <span class="font-medium">Akku am Ziel, mindestens</span>
          <span class="text-xl font-bold">{target} %</span>
        </span>
        <input class="slider" type="range" name="target" min="0" max="90" bind:value={target} oninput={() => (target = Math.max(target, reserve))} />
      </label>
      <label class="block">
        <span class="label">Abfahrt (leer = jetzt)</span>
        <input class="input" type="datetime-local" bind:value={departText} />
        <input type="hidden" name="depart" value={departValue} />
      </label>
      <label class="block">
        <span class="label">Außentemperatur in °C</span>
        <input class="input" name="temp" type="number" min="-30" max="45" step="1" placeholder="Automatisch aus Vorhersage" value={form?.input?.temp ?? ''} />
      </label>
      <label class="flex min-h-12 items-center justify-between gap-4">
        <span>
          <span class="block">Für den Handy-Browser</span>
          <span class="block text-[13px] text-muted dark:text-muted-night">Maps-Links mit höchstens 3 Zwischenstopps, sonst 9</span>
        </span>
        <input class="size-6 shrink-0 accent-accent" type="checkbox" name="mobile" bind:checked={mobileLinks} />
      </label>
    </div>
  </details>

  <div class="action-bar lg:static lg:border-0 lg:p-0">
    <button class="btn mx-auto max-w-2xl lg:max-w-none" disabled={busy}>Route planen</button>
  </div>
  </div>
</form>

<div aria-live="polite">
  {#if busy}
    <Skeleton />
  {:else if result && !editing}
    <Result {result} soc={form!.input.soc} reserve={form!.input.reserve} {startLabel} onedit={() => (editing = true)} onshown={remember} onreplan={replan} />
  {/if}
</div>

<footer class="px-4 pt-2 text-center text-[11px] leading-relaxed text-muted dark:text-muted-night">
  Ladesäulen: Bundesnetzagentur.de (CC BY 4.0) · Routing: © openrouteservice.org by HeiGIT, Kartendaten ©
  OpenStreetMap-Mitwirkende · Wetter: Open-Meteo.com (CC BY 4.0)
</footer>
