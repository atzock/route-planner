<script lang="ts">
  type Props = { imprint: { name: string; address: string[]; email: string; phone: string } };
  let { imprint }: Props = $props();
  const complete = $derived(!!(imprint.name && imprint.address.length && imprint.email));
</script>

{#if complete}
  <address class="not-italic">
    {imprint.name}<br />
    {#each imprint.address as line}{line}<br />{/each}
    E-Mail: <a class="underline" href="mailto:{imprint.email}">{imprint.email}</a>
    {#if imprint.phone}<br />Telefon: {imprint.phone}{/if}
  </address>
{:else}
  <p class="error">Die Angaben zum Betreiber sind noch nicht ausgefüllt.</p>
{/if}
