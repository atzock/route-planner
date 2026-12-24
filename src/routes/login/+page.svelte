<script lang="ts">
  import Icon from '#lib/ui/Icon.svelte';
  let { form } = $props();
</script>

<div class="mx-auto flex min-h-[85dvh] max-w-sm flex-col justify-center gap-5">
  <div class="text-center">
    <span class="mx-auto grid size-16 place-items-center rounded-[20px] bg-accent text-white"><Icon name="bolt" class="size-8" /></span>
    <h1 class="mt-4 text-3xl font-bold tracking-tight">Ladeplaner</h1>
    <p class="mt-1 text-muted dark:text-muted-night">Ladestopps für deinen ID.3</p>
  </div>
  {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
  <form method="POST" class="card space-y-3">
    <input class="input" name="name" aria-label="Benutzername" placeholder="Benutzername" autocomplete="username" autocapitalize="none" value={form?.name ?? ''} required />
    <input class="input" name="password" type="password" aria-label="Passwort" placeholder="Passwort" autocomplete="current-password" required />
    <button class="btn">Anmelden</button>
  </form>
</div>
