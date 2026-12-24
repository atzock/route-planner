<script lang="ts">
  import { FIELDS } from '#lib/settings.ts';
  import Icon from '#lib/ui/Icon.svelte';

  let { data, form } = $props();
  const empty = { id: 0, name: '', own_match: '', price_own: 0.5, price_roaming: 0.7, monthly_fee: 0 };
  const rows = $derived([...data.tariffs, empty]);
  const basic = ['reserveSoc', 'capacityKwh', 'maxSpeedKmh', 'minStationKw', 'corridorKm', 'roamingPenaltyMin', 'factor'];
  const groups = [
    { title: 'Planung', fields: FIELDS.filter((f) => basic.includes(f.key)) },
    { title: 'Verbrauchs- und Lademodell', fields: FIELDS.filter((f) => !basic.includes(f.key)) }
  ];
</script>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
{#if form?.saved}<p class="success" role="status">Gespeichert.</p>{/if}

{#snippet row(label: string, name: string, value: string | number, estimated = false, numeric = true)}
  <label class="flex items-center justify-between gap-3 py-2.5">
    <span class="min-w-0 text-[15px]">
      {label}
      {#if estimated}<span class="ml-1 text-xs whitespace-nowrap text-neutral-900 underline decoration-warn decoration-2 underline-offset-4 dark:text-neutral-100">geschätzt</span>{/if}
    </span>
    <input class="input !w-28 shrink-0 text-right tabular-nums" {name} {value} inputmode={numeric ? 'decimal' : 'text'} required />
  </label>
{/snippet}

<form method="POST" action="?/vehicle" class="space-y-4">
  <section class="card">
    <label class="block">
      <span class="label">Mein Ladevertrag</span>
      <select class="input select" name="tariffId" value={data.settings.tariffId}>
        {#each data.tariffs as t}<option value={t.id}>{t.name}</option>{/each}
      </select>
    </label>
  </section>

  {#each groups as group}
    <div>
      <h2 class="group-title">{group.title}</h2>
      <section class="card divide-y divide-line !py-2 dark:divide-line-night">
        {#each group.fields as field}
          {@render row(field.label, field.key, data.settings[field.key], field.estimated)}
        {/each}
      </section>
    </div>
  {/each}

  <section class="card space-y-4">
    <label class="block">
      <span class="label">Ladekurve, Akkustand:kW <span class="text-neutral-900 underline decoration-warn decoration-2 underline-offset-4 dark:text-neutral-100">geschätzt</span></span>
      <textarea class="input" name="curve" rows="3" value={data.settings.curve}></textarea>
    </label>
    <label class="block">
      <span class="label">Gesperrte Betreiber, einer je Zeile</span>
      <textarea class="input" name="blockedOperators" rows="3" value={data.settings.blockedOperators}></textarea>
    </label>
    <p class="text-[13px] text-muted dark:text-muted-night">ID.3 Neo laut Hersteller: 58 kWh nutzbar, WLTP 13,9 kWh/100 km, max. 105 kW, 10–80 % in ca. 26 min.</p>
  </section>

  <button class="btn">Speichern</button>
  <div class="text-center"><button class="btn-quiet" formaction="?/reset" formnovalidate>Auf Standardwerte zurücksetzen</button></div>
</form>

<div>
  <h2 class="group-title">Tarife, Preise in € je kWh</h2>
  <div class="card divide-y divide-line !py-1 dark:divide-line-night">
    {#each rows as t (t.id)}
      <details class="group">
        <summary class="flex min-h-14 list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <span class={t.id ? 'font-medium' : 'font-medium text-accent-strong dark:text-accent'}>{t.id ? t.name : 'Neuer Tarif'}</span>
          <Icon name="chevron" class="size-4 text-muted transition-transform group-open:rotate-90" />
        </summary>
        <form method="POST" action="?/tariff" class="pb-4">
          <input type="hidden" name="id" value={t.id} />
          {@render row('Name', 'name', t.name, false, false)}
          {@render row('Eigene Säulen: Betreiber enthält', 'own_match', t.own_match, false, false)}
          {@render row('Eigene Säulen (€/kWh)', 'price_own', t.price_own)}
          {@render row('Roaming (€/kWh)', 'price_roaming', t.price_roaming)}
          {@render row('Grundgebühr (€/Monat)', 'monthly_fee', t.monthly_fee)}
          <button class="btn mt-2">Tarif speichern</button>
          {#if t.id}<div class="mt-1 text-center"><button class="btn-quiet !text-danger" name="delete" value="1">Tarif löschen</button></div>{/if}
        </form>
      </details>
    {/each}
  </div>
</div>

<p class="px-4 text-[13px] text-muted dark:text-muted-night">
  Ladesäulenregister: {data.stations.toLocaleString('de-DE')} Schnellladestandorte{data.imported ? `, importiert am ${data.imported}` : ''}.
</p>
