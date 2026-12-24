<script lang="ts">
  // Linien-Symbole, 24er Raster.
  const paths = {
    bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
    locate: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    plus: 'M12 5v14M5 12h14',
    close: 'M6 6l12 12M18 6 6 18',
    settings: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0M16 4v4M8 10v4M18 16v4',
    logout: 'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10',
    back: 'm15 5-7 7 7 7',
    chevron: 'm9 6 6 6-6 6',
    map: 'M3 11 21 3l-8 18-2-8z'
  };
  let { name, class: cls = 'size-5' }: { name: keyof typeof paths; class?: string } = $props();
</script>

<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={cls} aria-hidden="true">
  <path d={paths[name]} />
</svg>
