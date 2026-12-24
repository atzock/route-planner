<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import Icon from '#lib/ui/Icon.svelte';
  let { children, data } = $props();
  const inSettings = $derived(page.url.pathname === '/einstellungen');
  // Am PC wird die Monitorbreite genutzt, am Handy bleibt es eine Spalte.
  const width = $derived(
    inSettings ? 'max-w-lg md:max-w-2xl lg:max-w-6xl xl:max-w-[100rem]' : 'max-w-lg md:max-w-2xl lg:max-w-[120rem]'
  );
</script>

{#if data.user}
  <header class="sticky top-0 z-10 bg-page pt-[env(safe-area-inset-top)] dark:bg-night">
    <div class="mx-auto flex h-14 items-center justify-between px-3 md:px-4 {width}">
      {#if inSettings}
        <a href="/" class="btn-quiet"><Icon name="back" />Planen</a>
        <span class="font-semibold">Einstellungen</span>
        <span class="w-20"></span>
      {:else}
        <a href="/" class="flex min-h-12 items-center gap-2 pl-2 text-lg font-semibold tracking-tight" aria-label="Ladeplaner, Startseite">
          <span class="grid size-8 place-items-center rounded-xl bg-accent text-white"><Icon name="bolt" class="size-4.5" /></span>
          <span class="hidden sm:inline">Ladeplaner</span>
        </a>
        <nav class="flex rounded-2xl bg-field dark:bg-field-night" aria-label="Bereiche">
          {#each [['/', 'Planen'], ['/fahrten', 'Fahrten']] as [href, label]}
            {@const on = page.url.pathname === href}
            <a {href} class="flex min-h-12 items-center rounded-2xl border px-5 text-[15px] font-semibold {on ? 'border-accent bg-surface text-accent-strong dark:bg-surface-night dark:text-accent' : 'border-transparent text-muted dark:text-muted-night'}" aria-current={on ? 'page' : undefined}>{label}</a>
          {/each}
        </nav>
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
  <nav class="flex justify-center gap-2 text-[13px] text-muted dark:text-muted-night {page.url.pathname === '/' ? 'pb-28 lg:pb-0' : ''}" aria-label="Rechtliches">
    <a class="flex min-h-12 items-center px-3 underline underline-offset-4" href="/impressum">Impressum</a>
    <a class="flex min-h-12 items-center px-3 underline underline-offset-4" href="/datenschutz">Datenschutz</a>
  </nav>
</main>
