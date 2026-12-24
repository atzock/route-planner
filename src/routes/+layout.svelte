<script lang="ts">
  import '../app.css';
  let { children, data } = $props();
</script>

<main class="mx-auto max-w-lg space-y-4 p-4 pb-16">
  <header class="flex items-center justify-between">
    <a href="/" class="text-xl font-bold">⚡ Ladeplaner</a>
    {#if data.user}
      <nav class="flex items-center gap-2">
        <a class="btn-light" href="/einstellungen">Einstellungen</a>
        <form method="POST" action="/logout"><button class="btn-light">Abmelden</button></form>
      </nav>
    {/if}
  </header>
  {@render children()}
</main>
