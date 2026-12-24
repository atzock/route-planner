import { json } from '@sveltejs/kit';
import { toSuggestions, type Suggestion } from '#lib/suggest.ts';

// Gleiche Eingaben nicht erneut beim öffentlichen Photon-Server anfragen.
const cache = new Map<string, Suggestion[]>();

/** Vorschläge beim Tippen. Nur für angemeldete Benutzer (siehe hooks.server.ts). */
export const GET = async ({ url }) => {
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 100);
  if (q.length < 3) return json([]);
  const key = q.toLowerCase();
  let found = cache.get(key);
  if (!found) {
    const params = new URLSearchParams({ q, lang: 'de', limit: '15', bbox: '5.8,47.2,15.1,55.1' });
    try {
      const res = await fetch(`https://photon.komoot.io/api/?${params}`, {
        headers: { 'User-Agent': 'ladeplaner' },
        signal: AbortSignal.timeout(5000)
      });
      if (!res.ok) return json([]);
      found = toSuggestions((await res.json()).features);
    } catch {
      return json([]); // Ohne Vorschläge funktioniert die freie Eingabe weiter.
    }
    if (cache.size >= 500) cache.delete(cache.keys().next().value!);
    cache.set(key, found);
  }
  return json(found);
};
