<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import Icon from '#lib/ui/Icon.svelte';
  let { children, data } = $props();
  const inSettings = $derived(page.url.pathname === '/einstellungen');
  // Handy: eine Spalte, Tablet: breiter, PC: zwei Spalten.
  const width = $derived(inSettings ? 'max-w-lg md:max-w-3xl lg:max-w-5xl' : 'max-w-lg md:max-w-2xl lg:max-w-6xl');
</script>

{#if data.user}
  <header class="sticky top-0 z-10 bg-neutral-100/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150 dark:bg-black/70">
    <div class="mx-auto flex h-14 items-center justify-between px-3 md:px-4 {width}">
      {#if inSettings}
        <a href="/" class="btn-quiet"><Icon name="back" />Planen</a>
        <span class="font-semibold">Einstellungen</span>
        <span class="w-20"></span>
      {:else}
        <a href="/" class="flex items-center gap-2 pl-2 text-lg font-semibold tracking-tight">
          <span class="grid size-8 place-items-center rounded-[10px] bg-emerald-600 text-white"><Icon name="bolt" class="size-4.5" /></span>
          Ladeplaner
        </a>
        <nav class="flex items-center">
          <a class="icon-btn" href="/einstellungen" aria-label="Einstellungen"><Icon name="settings" /></a>
          <form method="POST" action="/logout"><button class="icon-btn" aria-label="Abmelden"><Icon name="logout" /></button></form>
        </nav>
      {/if}
    </div>
  </header>
{/if}

<main class="mx-auto space-y-4 px-4 pt-2 pb-[calc(3rem+env(safe-area-inset-bottom))] md:px-6 {width}">
  {@render children()}
</main>
