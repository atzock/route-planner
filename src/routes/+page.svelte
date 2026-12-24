<script lang="ts">
  import { enhance } from '$app/forms';
  import { untrack } from 'svelte';

  let { form } = $props();
  let start = $state(untrack(() => form?.input?.start ?? ''));
  let vias = $state<string[]>(untrack(() => [...(form?.input?.via ?? [])]));
  let busy = $state(false);
  const result = $derived(form?.result);

  const duration = (s: number) => `${Math.floor(s / 3600)} h ${String(Math.round((s % 3600) / 60) % 60).padStart(2, '0')} min`;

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
  <label class="flex items-center gap-2 text-sm">
    <input type="checkbox" name="mobile" checked={form?.input?.mobile ?? true} />
    Links für den Handy-Browser (max. 3 Zwischenstopps, sonst 9)
  </label>
  <button class="btn" disabled={busy}>{busy ? 'Plane…' : 'Route planen'}</button>
</form>

{#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}

{#if result}
  <section class="card space-y-3">
    <ol class="list-decimal pl-5 text-sm">{#each result.places as p}<li>{p}</li>{/each}</ol>
    <p class="text-lg font-semibold">{Math.round(result.km)} km · {duration(result.driveS)} Fahrt</p>
    {#each result.links as link, i}
      <a class="btn" href={link} target="_blank" rel="noreferrer">
        In Google Maps öffnen{result.links.length > 1 ? ` (Teil ${i + 1}/${result.links.length})` : ''}
      </a>
    {/each}
  </section>
{/if}
