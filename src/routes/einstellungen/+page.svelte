<script lang="ts">
  import { enhance } from '$app/forms';
  import type { SubmitFunction } from '$app/forms';
  import { FIELDS, type NumberKey } from '#lib/settings.ts';
  import Icon from '#lib/ui/Icon.svelte';
  import PlaceInput from '#lib/ui/PlaceInput.svelte';

  let { data, form } = $props();
  const empty = { id: 0, name: '', own_match: '', price_own: 0.5, price_roaming: 0.7, monthly_fee: 0 };
  const rows = $derived([...data.tariffs, empty]);
  const pick = (...keys: NumberKey[]) => keys.map((key) => FIELDS.find((f) => f.key === key)!);
  const vehicle = pick('capacityKwh', 'maxSpeedKmh', 'factor', 'chargeTimeFactor');
  const stops = pick('minStationKw', 'corridorKm', 'stopMinutes');
  const expert = pick('massKg', 'cdA', 'crr', 'driveEff', 'recupEff', 'auxKw', 'chargeEff');
  const cent = (euro: number) => `${Math.round(euro * 100)} ct`;

  let expertOpen = $state(false);
  let saving = $state(false);
  let placeText = $state('');
  let placePos = $state('');

  // Beim Speichern die Seite nicht neu laden, damit die Scroll-Position bleibt.
  const save: SubmitFunction = ({ action }) => {
    saving = true;
    return async ({ update }) => {
      await update({ reset: false });
      saving = false;
      // Nach dem Zurücksetzen alle Felder frisch aus den gespeicherten Werten aufbauen.
      if (action.search.startsWith('?/reset')) location.reload();
    };
  };
  const savePlace: SubmitFunction = () => {
    return async ({ result, update }) => {
      await update();
      if (result.type === 'success') {
        placeText = '';
        placePos = '';
      }
    };
  };
  const saveTariff: SubmitFunction = ({ formData }) => {
    const isNew = formData.get('id') === '0';
    return async ({ update }) => update({ reset: isNew });
  };
</script>

{#snippet estimated()}
  <span class="ml-1 rounded-md bg-warn/20 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap">geschätzt</span>
{/snippet}

{#snippet number(name: string, label: string, value: number, unit: string, hint: string = '', guess: boolean = false)}
  <label class="flex items-center justify-between gap-3 py-3">
    <span class="min-w-0">
      <span class="text-[15px] font-medium">{label}</span>{' '}{#if guess}{@render estimated()}{/if}
      {#if hint}<span class="block text-[13px] text-muted dark:text-muted-night">{hint}</span>{/if}
    </span>
    <span class="relative w-28 shrink-0 sm:w-32">
      <input class="input text-right {unit ? 'pr-14' : ''}" {name} {value} inputmode="decimal" required />
      <span class="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted dark:text-muted-night">{unit}</span>
    </span>
  </label>
{/snippet}

{#snippet card(title: string, fields: typeof vehicle)}
  <div>
    <h2 class="group-title">{title}</h2>
    <div class="card divide-y divide-line !py-1 dark:divide-line-night">
      {#each fields as f}{@render number(f.key, f.label, data.settings[f.key], f.unit, f.hint, f.estimated)}{/each}
    </div>
  </div>
{/snippet}

<div class="space-y-4 pb-32 xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start xl:gap-6 xl:space-y-0 xl:pb-0">
  {#key data.car.id}
  <form method="POST" action="?/vehicle&auto={data.car.id}" class="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0" use:enhance={save}>
    <div class="space-y-4">
      <div>
        <h2 class="group-title">Standardwerte</h2>
        <div class="card divide-y divide-line !py-1 dark:divide-line-night">
          <label class="block py-3">
            <span class="mb-1.5 block text-[15px] font-medium">Ladevertrag</span>
            <select class="input select" name="tariffId" value={data.settings.tariffId}>
              {#each data.tariffs as t}<option value={t.id}>{t.name}</option>{/each}
            </select>
          </label>
          {#each pick('reserveSoc', 'chargeToSoc') as f}{@render number(f.key, f.label, data.settings[f.key], f.unit, f.hint)}{/each}
        </div>
      </div>
      <nav class="grid auto-cols-fr grid-flow-col gap-2" aria-label="Auto auswählen">
        {#each data.cars as car (car.id)}
          {@const on = car.id === data.car.id}
          <a class="chip {on ? 'chip-on' : ''}" href="?auto={car.id}" aria-current={on ? 'true' : undefined} data-sveltekit-noscroll data-sveltekit-replacestate>{car.name}</a>
        {/each}
      </nav>
      {@render card(`Fahrzeug · ${data.car.name}`, vehicle)}
      <p class="px-1 text-[13px] text-muted dark:text-muted-night">
        Beide Korrekturen berechnet die App aus deinen Einträgen unter <a class="underline" href="/fahrten">Fahrten</a> und überschreibt sie dann.
      </p>
      <p class="px-1 text-[13px] text-muted dark:text-muted-night">
        {data.car.info}
      </p>
    </div>

    <div class="space-y-4">
      <div>
        {@render card('Ladestopps', stops)}
        <label class="card mt-2 block">
          <span class="mb-1.5 block text-[15px] font-medium">Gesperrte Betreiber</span>
          <textarea class="input" name="blockedOperators" rows="2" placeholder="Ein Name je Zeile" value={data.settings.blockedOperators}></textarea>
        </label>
      </div>

      <div class="card !py-0">
        <button type="button" class="flex min-h-14 w-full items-center justify-between text-left" aria-expanded={expertOpen} onclick={() => (expertOpen = !expertOpen)}>
          <span>
            <span class="block font-medium">Verbrauch und Ladekurve</span>
            <span class="block text-[13px] text-muted dark:text-muted-night">{data.car.name}, für Fortgeschrittene, alles Schätzwerte</span>
          </span>
          <Icon name="chevron" class="size-4 text-muted transition-transform {expertOpen ? 'rotate-90' : ''}" />
        </button>
        <!-- Nur ausgeblendet, damit die Werte trotzdem mitgespeichert werden. -->
        <div class="divide-y divide-line border-t border-line dark:divide-line-night dark:border-line-night {expertOpen ? '' : 'hidden'}">
          {#each expert as f}{@render number(f.key, f.label, data.settings[f.key], f.unit, f.hint)}{/each}
          <label class="block py-3">
            <span class="mb-1.5 block text-[15px] font-medium">Ladekurve</span>
            <textarea class="input" name="curve" rows="3" value={data.settings.curve}></textarea>
            <span class="mt-1 block text-[13px] text-muted dark:text-muted-night">Paare aus Akkustand:kW, mit Komma getrennt</span>
          </label>
        </div>
      </div>
    </div>

    <div class="action-bar lg:sticky lg:bottom-0 lg:col-span-2 lg:px-0">
      <div class="mx-auto max-w-2xl lg:max-w-none" aria-live="polite">
        {#if form?.error}<p class="error mb-2 !py-2" role="alert">{form.error}</p>{/if}
        {#if form?.saved && !saving}<p class="success mb-2 !py-2 text-center" role="status">Gespeichert.</p>{/if}
        <div class="flex items-center gap-2 lg:justify-end">
          <button
            class="btn-quiet shrink-0"
            formaction="?/reset&auto={data.car.id}"
            formnovalidate
            onclick={(e) => confirm(`Standardwerte, Ladestopps und ${data.car.name} zurücksetzen?`) || e.preventDefault()}
          >
            Zurücksetzen
          </button>
          <button class="btn lg:max-w-xs" disabled={saving}>Speichern</button>
        </div>
      </div>
    </div>
  </form>
  {/key}

  <div>
    <h2 class="group-title">Gespeicherte Orte</h2>
    <div class="card mb-4 space-y-3">
      {#each data.places as place (place.id)}
        <form method="POST" action="?/place" class="flex items-center gap-2" use:enhance>
          <span class="min-w-0 grow">
            <span class="block font-medium">{place.name}</span>
            <span class="block truncate text-[13px] text-muted dark:text-muted-night">{place.label}</span>
          </span>
          <button class="icon-btn" name="delete" value={place.id} aria-label="{place.name} löschen"><Icon name="close" class="size-4" /></button>
        </form>
      {/each}
      <form method="POST" action="?/place" class="space-y-2" use:enhance={savePlace}>
        <input class="input" name="name" placeholder="Name, z. B. Zuhause" aria-label="Name des Orts" maxlength="30" required />
        <div class="flex"><PlaceInput name="place" label="Adresse des Orts" placeholder="Adresse" bind:value={placeText} bind:pos={placePos} required /></div>
        <button class="chip w-full">Ort speichern</button>
      </form>
    </div>

    <h2 class="group-title">Tarife</h2>
    <div class="card divide-y divide-line !py-1 dark:divide-line-night">
      {#each rows as t (t.id)}
        <details class="group">
          <summary class="flex min-h-16 list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <span class="min-w-0">
              {#if t.id}
                <span class="block font-medium">{t.name}</span>
                <span class="block text-[13px] text-muted dark:text-muted-night">{cent(t.price_own)} eigene · {cent(t.price_roaming)} Roaming je kWh</span>
              {:else}
                <span class="font-medium text-accent-strong dark:text-accent">+ Neuer Tarif</span>
              {/if}
            </span>
            <Icon name="chevron" class="size-4 shrink-0 text-muted transition-transform group-open:rotate-90" />
          </summary>
          <form method="POST" action="?/tariff" class="space-y-3 pb-4" use:enhance={saveTariff}>
            <input type="hidden" name="id" value={t.id} />
            <label class="block"><span class="label">Name</span><input class="input" name="name" value={t.name} required /></label>
            <label class="block"><span class="label">Eigene Säulen: Betreiber enthält</span><input class="input" name="own_match" value={t.own_match} required /></label>
            <div class="grid grid-cols-3 gap-2">
              <label class="block"><span class="label">Eigene €/kWh</span><input class="input !px-3" name="price_own" inputmode="decimal" value={t.price_own} required /></label>
              <label class="block"><span class="label">Roaming €/kWh</span><input class="input !px-3" name="price_roaming" inputmode="decimal" value={t.price_roaming} required /></label>
              <label class="block"><span class="label">€ im Monat</span><input class="input !px-3" name="monthly_fee" inputmode="decimal" value={t.monthly_fee} required /></label>
            </div>
            <button class="btn">Tarif speichern</button>
            {#if t.id}
              <div class="text-center">
                <button class="btn-quiet !text-danger" name="delete" value="1" onclick={(e) => confirm(`Tarif „${t.name}“ löschen?`) || e.preventDefault()}>Tarif löschen</button>
              </div>
            {/if}
          </form>
        </details>
      {/each}
    </div>
    <p class="mt-3 px-1 text-[13px] text-muted dark:text-muted-night">
      Ladesäulenregister: {data.stations.toLocaleString('de-DE')} Schnellladestandorte{data.imported ? `, importiert am ${data.imported}` : ''}.
    </p>
  </div>
</div>
