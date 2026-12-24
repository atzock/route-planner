<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { Suggestion } from '#lib/suggest.ts';

  type Props = {
    name: string;
    label: string;
    placeholder: string;
    value: string;
    /** Koordinaten des gewählten Vorschlags, leer bei freier Eingabe */
    pos: string;
    required?: boolean;
  };
  let { name, label, placeholder, value = $bindable(), pos = $bindable(), required = false }: Props = $props();
  const id = $props.id();

  let items = $state<Suggestion[]>([]);
  let open = $state(false);
  let active = $state(-1);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request: AbortController | undefined;

  function stop() {
    clearTimeout(timer);
    request?.abort();
  }
  onDestroy(stop);

  function typed() {
    pos = '';
    active = -1;
    stop();
    const q = value.trim();
    if (q.length < 3) {
      items = [];
      return;
    }
    timer = setTimeout(async () => {
      request = new AbortController();
      try {
        const res = await fetch(`/suggest?q=${encodeURIComponent(q)}`, { signal: request.signal });
        items = res.ok ? await res.json() : [];
        open = true;
      } catch {
        // abgebrochen oder offline
      }
    }, 300);
  }

  function choose(item: Suggestion) {
    stop();
    value = [item.title, item.detail].filter(Boolean).join(', ');
    pos = item.pos;
    items = [];
    open = false;
  }

  function close() {
    stop();
    open = false;
  }

  function key(event: KeyboardEvent) {
    if (!open || !items.length) return;
    if (event.key === 'ArrowDown') active = (active + 1) % items.length;
    else if (event.key === 'ArrowUp') active = (active <= 0 ? items.length : active) - 1;
    else if (event.key === 'Enter' && active >= 0) choose(items[active]);
    else if (event.key === 'Escape') close();
    else return;
    event.preventDefault();
  }
</script>

<div class="relative min-w-0 grow">
  <input
    class="input"
    {name}
    {placeholder}
    {required}
    bind:value
    oninput={typed}
    onkeydown={key}
    onfocus={() => (open = true)}
    onblur={close}
    aria-label={label}
    role="combobox"
    aria-expanded={open && items.length > 0}
    aria-controls="{id}-list"
    aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
    aria-autocomplete="list"
    autocomplete="off"
    enterkeyhint="search"
  />
  <input type="hidden" name="{name}_pos" value={pos} />
  <ul
    id="{id}-list"
    role="listbox"
    aria-label="Vorschläge"
    class="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-2xl border border-line bg-surface py-1 dark:border-line-night dark:bg-surface-night {open && items.length ? '' : 'hidden'}"
  >
    {#each items as item, i}
      <!-- mousedown verhindern, sonst verliert das Feld den Fokus vor dem Klick. -->
      <li
        id="{id}-{i}"
        role="option"
        aria-selected={i === active}
        class="cursor-pointer px-3.5 py-2.5 active:bg-field dark:active:bg-field-night {i === active ? 'bg-field dark:bg-field-night' : ''}"
        onmousedown={(e) => e.preventDefault()}
        onclick={() => choose(item)}
        onkeydown={key}
      >
        <span class="block truncate text-[15px] font-medium">{item.title}</span>
        <span class="block truncate text-[13px] text-muted dark:text-muted-night">{item.detail}</span>
      </li>
    {/each}
  </ul>
</div>
