<script lang="ts">
  let { form } = $props();
</script>

<form method="POST" class="card space-y-3">
  {#if form?.error}<p class="error" role="alert">{form.error}</p>{/if}
  <label class="block">Benutzername
    <input class="input" name="name" autocomplete="username" autocapitalize="none" value={form?.name ?? ''} required />
  </label>
  <label class="block">Passwort
    <input class="input" name="password" type="password" autocomplete="current-password" required />
  </label>
  <button class="btn">Anmelden</button>
</form>
