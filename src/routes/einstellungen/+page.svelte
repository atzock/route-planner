<script lang="ts">
  import { FIELDS } from '#lib/settings.ts';

  let { data, form } = $props();
  const empty = { id: 0, name: '', own_match: '', price_own: 0.5, price_roaming: 0.7, monthly_fee: 0 };
  const rows = $derived([...data.tariffs, empty]);
</script>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
{#if form?.saved}<p class="rounded-xl bg-emerald-100 p-3 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">Gespeichert.</p>{/if}

<form method="POST" action="?/vehicle" class="card space-y-3">
  <h2 class="font-semibold">VW ID.3 Neo Life und Planung</h2>
  <label class="block">Mein Ladevertrag
    <select class="input" name="tariffId" value={data.settings.tariffId}>
      {#each data.tariffs as t}<option value={t.id}>{t.name}</option>{/each}
    </select>
  </label>
  {#each FIELDS as field}
    <label class="block">{field.label}
      {#if field.estimated}<span class="text-xs text-amber-600">geschätzt</span>{/if}
      <input class="input" name={field.key} inputmode="decimal" value={data.settings[field.key]} required />
    </label>
  {/each}
  <label class="block">Ladekurve, Akkustand:kW <span class="text-xs text-amber-600">geschätzt</span>
    <textarea class="input" name="curve" rows="3" value={data.settings.curve}></textarea>
  </label>
  <label class="block">Gesperrte Betreiber (ein Name oder Teil davon je Zeile)
    <textarea class="input" name="blockedOperators" rows="3" value={data.settings.blockedOperators}></textarea>
  </label>
  <p class="text-xs text-slate-500">
    Herstellerangaben: 58 kWh nutzbar, WLTP 13,9 kWh/100 km, max. 105 kW, 10–80 % in ca. 26 min.
  </p>
  <button class="btn">Speichern</button>
  <button class="btn-light" formaction="?/reset" formnovalidate>Auf Standardwerte zurücksetzen</button>
</form>

<h2 class="font-semibold">Tarife (Preise in € je kWh)</h2>
{#each rows as t (t.id)}
  <details class="card">
    <summary>{t.id ? t.name : '+ Neuer Tarif'}</summary>
    <form method="POST" action="?/tariff" class="mt-2 space-y-2">
      <input type="hidden" name="id" value={t.id} />
      <label class="block">Name<input class="input" name="name" value={t.name} required /></label>
      <label class="block">Eigene Säulen: Betreiber enthält<input class="input" name="own_match" value={t.own_match} required /></label>
      <label class="block">Eigene Säulen (€/kWh)<input class="input" name="price_own" inputmode="decimal" value={t.price_own} required /></label>
      <label class="block">Roaming (€/kWh)<input class="input" name="price_roaming" inputmode="decimal" value={t.price_roaming} required /></label>
      <label class="block">Grundgebühr (€/Monat)<input class="input" name="monthly_fee" inputmode="decimal" value={t.monthly_fee} required /></label>
      <button class="btn">Speichern</button>
      {#if t.id}<button class="btn-light" name="delete" value="1">Löschen</button>{/if}
    </form>
  </details>
{/each}

<p class="text-xs text-slate-500">
  Ladesäulenregister: {data.stations} Schnellladestandorte{data.imported ? `, importiert am ${data.imported}` : ''}.
</p>
