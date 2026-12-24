<div role="status" class="animate-pulse space-y-4">
  <span class="sr-only">Route wird geplant …</span>
  <div class="card grid h-20 grid-cols-3 gap-3">
    {#each [1, 2, 3] as _}<span class="rounded-lg bg-field dark:bg-field-night"></span>{/each}
  </div>
  {#each [1, 2, 3] as _}
    <div class="flex gap-3">
      <div class="flex w-12 shrink-0 flex-col items-center">
        <span class="size-8 rounded-full bg-field dark:bg-field-night"></span>
        <span class="w-1.5 grow bg-field dark:bg-field-night"></span>
      </div>
      <div class="card h-36 grow space-y-3">
        <span class="block h-4 w-2/3 rounded bg-field dark:bg-field-night"></span>
        <span class="block h-3 w-1/2 rounded bg-field dark:bg-field-night"></span>
        <span class="block h-7 w-full rounded bg-field dark:bg-field-night"></span>
      </div>
    </div>
  {/each}
</div>
