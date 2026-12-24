import { fail } from '@sveltejs/kit';
import { mapsLinks } from '#lib/maps.ts';
import { geocode, UserError } from '#lib/server/geocode.ts';
import { fetchRoute } from '#lib/server/ors.ts';

export const actions = {
  default: async ({ request }) => {
    const data = await request.formData();
    const input = {
      start: String(data.get('start') ?? '').trim().slice(0, 200),
      ziel: String(data.get('ziel') ?? '').trim().slice(0, 200),
      via: data.getAll('via').map((v) => String(v).trim().slice(0, 200)).filter(Boolean).slice(0, 5),
      mobile: data.get('mobile') === 'on'
    };
    if (!input.start || !input.ziel) return fail(400, { input, error: 'Bitte Start und Ziel angeben.' });
    try {
      const places = [];
      for (const text of [input.start, ...input.via, input.ziel]) places.push(await geocode(text));
      const route = await fetchRoute(places);
      const points = places.map((p) => `${p.lat.toFixed(6)},${p.lon.toFixed(6)}`);
      return {
        input,
        result: {
          places: places.map((p) => p.label),
          km: route.distanceM / 1000,
          driveS: route.durationS,
          links: mapsLinks(points, input.mobile ? 3 : 9)
        }
      };
    } catch (e) {
      if (e instanceof UserError) return fail(422, { input, error: e.message });
      console.error(e);
      return fail(500, { input, error: 'Die Planung ist fehlgeschlagen. Bitte später erneut versuchen.' });
    }
  }
};
